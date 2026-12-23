import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushRequestBody {
  user_ids?: string[];
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

interface SubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string | null;
  failure_count: number | null;
  subscription: {
    endpoint?: string;
    keys?: {
      p256dh?: string;
      auth?: string;
    };
  } | null;
}

function cleanBase64Url(input: string): string {
  return input.trim().replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64NoPad = cleanBase64Url(base64Url).replace(/=+$/, "");
  const padding = "=".repeat((4 - (base64NoPad.length % 4)) % 4);
  const rawData = atob(base64NoPad + padding);
  return Uint8Array.from(rawData, (char) => char.charCodeAt(0));
}

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.length;
  }
  return out;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function importVapidPrivateKey(rawKey: string): Promise<CryptoKey> {
  const trimmed = rawKey.trim();
  if (trimmed.includes("BEGIN PRIVATE KEY")) {
    return await crypto.subtle.importKey(
      "pkcs8",
      pemToArrayBuffer(trimmed),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );
  }

  const keyBytes = base64UrlToUint8Array(trimmed);
  if (keyBytes.length !== 32) {
    throw new Error(`Invalid VAPID private key length: ${keyBytes.length}`);
  }

  const pkcs8Header = new Uint8Array([
    0x30, 0x41, 0x02, 0x01, 0x00, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48,
    0xce, 0x3d, 0x02, 0x01, 0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03,
    0x01, 0x07, 0x04, 0x27, 0x30, 0x25, 0x02, 0x01, 0x01, 0x04, 0x20,
  ]);
  const pkcs8 = concatBytes(pkcs8Header, keyBytes);

  return await crypto.subtle.importKey(
    "pkcs8",
    pkcs8.buffer,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
}

function derSignatureToJose(der: Uint8Array): Uint8Array {
  if (der.length === 64) return der;
  if (der[0] !== 0x30) return der;

  let offset = 2;
  if (der[1] & 0x80) {
    offset = 2 + (der[1] & 0x7f);
  }

  const readInt = (): Uint8Array => {
    if (der[offset] !== 0x02) throw new Error("Invalid DER signature");
    const len = der[offset + 1];
    const start = offset + 2;
    const slice = der.slice(start, start + len);
    offset = start + len;
    const out = new Uint8Array(32);
    if (slice.length > 32) {
      out.set(slice.slice(slice.length - 32), 0);
    } else {
      out.set(slice, 32 - slice.length);
    }
    return out;
  };

  return concatBytes(readInt(), readInt());
}

async function createVapidAuthHeader(
  endpoint: string,
  subject: string,
  publicKey: string,
  privateKey: string,
): Promise<string> {
  const origin = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;

  const header = uint8ArrayToBase64Url(
    new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })),
  );
  const payload = uint8ArrayToBase64Url(
    new TextEncoder().encode(JSON.stringify({ aud: origin, exp, sub: subject })),
  );
  const unsignedToken = `${header}.${payload}`;

  const key = await importVapidPrivateKey(privateKey);
  const rawSig = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(unsignedToken),
  );
  const joseSig = derSignatureToJose(new Uint8Array(rawSig));
  const jwt = `${unsignedToken}.${uint8ArrayToBase64Url(joseSig)}`;

  return `vapid t=${jwt}, k=${cleanBase64Url(publicKey).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, data));
}

async function hkdfExpand(prk: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const okm = await hmacSha256(prk, concatBytes(info, new Uint8Array([1])));
  return okm.slice(0, length);
}

async function encryptPayloadAes128Gcm(
  plaintext: string,
  p256dhB64Url: string,
  authB64Url: string,
): Promise<Uint8Array> {
  const clientPublicKeyBytes = base64UrlToUint8Array(p256dhB64Url);
  const authSecret = base64UrlToUint8Array(authB64Url);

  if (clientPublicKeyBytes.length !== 65 || clientPublicKeyBytes[0] !== 0x04) {
    throw new Error(`Invalid p256dh key format (len=${clientPublicKeyBytes.length})`);
  }

  const clientPublicKey = await crypto.subtle.importKey(
    "raw",
    clientPublicKeyBytes,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );

  const serverKeyPair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"],
  );

  const serverPublicKeyBytes = new Uint8Array(
    await crypto.subtle.exportKey("raw", serverKeyPair.publicKey),
  );

  const sharedSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: "ECDH", public: clientPublicKey },
      serverKeyPair.privateKey,
      256,
    ),
  );

  const encoder = new TextEncoder();
  const authInfo = concatBytes(
    encoder.encode("WebPush: info\0"),
    clientPublicKeyBytes,
    serverPublicKeyBytes,
  );
  const prkKey = await hmacSha256(authSecret, sharedSecret);
  const ikm = await hkdfExpand(prkKey, authInfo, 32);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacSha256(salt, ikm);

  const cek = await hkdfExpand(prk, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfExpand(prk, encoder.encode("Content-Encoding: nonce\0"), 12);

  const paddedPayload = concatBytes(encoder.encode(plaintext), new Uint8Array([2]));

  const aesKey = await crypto.subtle.importKey(
    "raw",
    cek,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );

  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce, tagLength: 128 },
      aesKey,
      paddedPayload,
    ),
  );

  const rs = 4096;
  const header = new Uint8Array(16 + 4 + 1 + serverPublicKeyBytes.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, rs, false);
  header[20] = serverPublicKeyBytes.length;
  header.set(serverPublicKeyBytes, 21);

  return concatBytes(header, ciphertext);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com";

    if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ error: "Missing required Supabase or VAPID environment secrets" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { user_ids, title, body, url = "/", tag = "enterprise-push" }: PushRequestBody =
      await req.json();

    let query = supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, failure_count, subscription")
      .eq("is_active", true);

    if (user_ids && user_ids.length > 0) {
      query = query.in("user_id", user_ids);
    }

    const { data, error } = await query;
    if (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const subscriptions = (data ?? []) as SubscriptionRow[];
    const payloadText = JSON.stringify({ title, body, url, tag });

    let sent = 0;
    let cleaned = 0;
    let failed = 0;

    for (const sub of subscriptions) {
      const endpoint = sub.subscription?.endpoint || sub.endpoint;
      const p256dh = sub.subscription?.keys?.p256dh;
      const auth = sub.subscription?.keys?.auth;
      const nowIso = new Date().toISOString();

      if (!endpoint || !p256dh || !auth) {
        failed++;
        await supabase
          .from("push_subscriptions")
          .update({
            failure_count: (sub.failure_count ?? 0) + 1,
            last_error: "Missing subscription endpoint or keys",
            last_failed_at: nowIso,
            updated_at: nowIso,
          })
          .eq("id", sub.id);
        continue;
      }

      try {
        const encryptedBody = await encryptPayloadAes128Gcm(payloadText, p256dh, auth);
        const authHeader = await createVapidAuthHeader(
          endpoint,
          vapidSubject,
          vapidPublicKey,
          vapidPrivateKey,
        );

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            Authorization: authHeader,
            TTL: "86400",
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
          },
          body: encryptedBody,
        });

        if (response.ok || response.status === 201) {
          sent++;
          await supabase
            .from("push_subscriptions")
            .update({
              failure_count: 0,
              last_error: null,
              last_success_at: nowIso,
              updated_at: nowIso,
            })
            .eq("id", sub.id);
        } else if (response.status === 404 || response.status === 410) {
          cleaned++;
          await supabase
            .from("push_subscriptions")
            .update({
              is_active: false,
              failure_count: (sub.failure_count ?? 0) + 1,
              last_error: `HTTP ${response.status}`,
              last_failed_at: nowIso,
              updated_at: nowIso,
            })
            .eq("id", sub.id);
        } else {
          failed++;
          const errText = await response.text().catch(() => "");
          await supabase
            .from("push_subscriptions")
            .update({
              failure_count: (sub.failure_count ?? 0) + 1,
              last_error: `HTTP ${response.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`,
              last_failed_at: nowIso,
              updated_at: nowIso,
            })
            .eq("id", sub.id);
        }
      } catch (err) {
        failed++;
        await supabase
          .from("push_subscriptions")
          .update({
            failure_count: (sub.failure_count ?? 0) + 1,
            last_error: String(err).slice(0, 200),
            last_failed_at: nowIso,
            updated_at: nowIso,
          })
          .eq("id", sub.id);
      }
    }

    return new Response(
      JSON.stringify({ sent, cleaned, failed, total: subscriptions.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
