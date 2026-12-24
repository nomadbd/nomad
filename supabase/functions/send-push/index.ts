import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushRequestBody {
  user_ids?: string[];
  broadcast?: boolean;
  title: string;
  body: string;
  url?: string;
  tag?: string;
  type?: string;
  renotify?: boolean;
  notification_id?: string;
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

const ALLOWED_ROLES = new Set(["ADMIN", "MANAGER", "STAFF"]);
const seenNotifications = new Map<string, number>();
const DEDUPE_TTL_MS = 5 * 60 * 1000;

function isDuplicateNotification(notificationId?: string): boolean {
  if (!notificationId) return false;
  const now = Date.now();
  for (const [key, ts] of seenNotifications.entries()) {
    if (now - ts > DEDUPE_TTL_MS) seenNotifications.delete(key);
  }
  if (seenNotifications.has(notificationId)) return true;
  seenNotifications.set(notificationId, now);
  return false;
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
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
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

async function importVapidPrivateKey(rawPrivateKey: string, rawPublicKey: string): Promise<CryptoKey> {
  const pubBytes = base64UrlToUint8Array(rawPublicKey);
  if (pubBytes.length !== 65 || pubBytes[0] !== 0x04) {
    throw new Error(`Invalid VAPID public key format (len=${pubBytes.length})`);
  }
  const dBytes = base64UrlToUint8Array(rawPrivateKey);
  if (dBytes.length !== 32) throw new Error(`Invalid VAPID private key length: ${dBytes.length}`);

  const jwk: JsonWebKey = {
    kty: "EC",
    crv: "P-256",
    x: uint8ArrayToBase64Url(pubBytes.slice(1, 33)),
    y: uint8ArrayToBase64Url(pubBytes.slice(33, 65)),
    d: uint8ArrayToBase64Url(dBytes),
    ext: true,
  };
  return await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
}

function derSignatureToJose(der: Uint8Array): Uint8Array {
  if (der.length === 64) return der;
  if (der[0] !== 0x30) return der;
  let offset = 2;
  if (der[1] & 0x80) offset = 2 + (der[1] & 0x7f);
  const readInt = (): Uint8Array => {
    if (der[offset] !== 0x02) throw new Error("Invalid DER signature");
    const len = der[offset + 1];
    const start = offset + 2;
    const slice = der.slice(start, start + len);
    offset = start + len;
    const out = new Uint8Array(32);
    if (slice.length > 32) out.set(slice.slice(slice.length - 32), 0);
    else out.set(slice, 32 - slice.length);
    return out;
  };
  return concatBytes(readInt(), readInt());
}

async function createVapidAuthHeader(endpoint: string, subject: string, publicKey: string, privateKey: string): Promise<string> {
  const origin = new URL(endpoint).origin;
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const header = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const payload = uint8ArrayToBase64Url(new TextEncoder().encode(JSON.stringify({ aud: origin, exp, sub: subject })));
  const unsignedToken = `${header}.${payload}`;
  const key = await importVapidPrivateKey(privateKey, publicKey);
  const rawSig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsignedToken));
  const jwt = `${unsignedToken}.${uint8ArrayToBase64Url(derSignatureToJose(new Uint8Array(rawSig)))}`;
  const cleanPub = cleanBase64Url(publicKey).replace(/=+$/, "");
  return `vapid t=${jwt}, k=${cleanPub}`;
}

async function hmacSha256(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, data));
}

async function hkdfExpand(prk: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  return (await hmacSha256(prk, concatBytes(info, new Uint8Array([1])))).slice(0, length);
}

async function encryptPayloadAes128Gcm(plaintext: string, p256dhB64Url: string, authB64Url: string): Promise<Uint8Array> {
  const clientPublicKeyBytes = base64UrlToUint8Array(p256dhB64Url);
  const authSecret = base64UrlToUint8Array(authB64Url);
  if (clientPublicKeyBytes.length !== 65 || clientPublicKeyBytes[0] !== 0x04) {
    throw new Error(`Invalid p256dh key format (len=${clientPublicKeyBytes.length})`);
  }
  const clientPublicKey = await crypto.subtle.importKey("raw", clientPublicKeyBytes, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const serverKeyPair = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const serverPublicKeyBytes = new Uint8Array(await crypto.subtle.exportKey("raw", serverKeyPair.publicKey));
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: clientPublicKey }, serverKeyPair.privateKey, 256));
  const encoder = new TextEncoder();
  const authInfo = concatBytes(encoder.encode("WebPush: info\0"), clientPublicKeyBytes, serverPublicKeyBytes);
  const ikm = await hkdfExpand(await hmacSha256(authSecret, sharedSecret), authInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmacSha256(salt, ikm);
  const cek = await hkdfExpand(prk, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdfExpand(prk, encoder.encode("Content-Encoding: nonce\0"), 12);
  const paddedPayload = concatBytes(encoder.encode(plaintext), new Uint8Array([2]));
  const aesKey = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, paddedPayload));
  const header = new Uint8Array(16 + 4 + 1 + serverPublicKeyBytes.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096, false);
  header[20] = serverPublicKeyBytes.length;
  header.set(serverPublicKeyBytes, 21);
  return concatBytes(header, ciphertext);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

  const authorization = req.headers.get("Authorization");
  const bearer = authorization?.match(/^Bearer\s+(\S+)$/i);
  if (!bearer) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: jsonHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY");
    const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY");
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@example.com";
    if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
      return new Response(JSON.stringify({ error: "Missing required Supabase or VAPID environment secrets" }), { status: 500, headers: jsonHeaders });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const { data: userData, error: userError } = await supabase.auth.getUser(bearer[1]);
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Invalid JWT" }), { status: 401, headers: jsonHeaders });
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .maybeSingle();
    const callerRole = profile?.role;
    if (profileError || typeof callerRole !== "string" || !ALLOWED_ROLES.has(callerRole)) {
      return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: jsonHeaders });
    }

    const body = await req.json() as PushRequestBody;
    const { user_ids, broadcast = false, title, body: messageBody, url = "/", tag = "enterprise-push", type = "general", renotify = true, notification_id } = body;
    const hasTargets = Array.isArray(user_ids) && user_ids.length > 0 && user_ids.every((id) => typeof id === "string" && id.trim().length > 0);

    if (broadcast && callerRole !== "ADMIN") {
      return new Response(JSON.stringify({ error: "Only ADMIN may broadcast" }), { status: 403, headers: jsonHeaders });
    }
    if (broadcast && hasTargets) {
      return new Response(JSON.stringify({ error: "Specify user_ids or broadcast, not both" }), { status: 400, headers: jsonHeaders });
    }
    if (!hasTargets && !broadcast) {
      return new Response(JSON.stringify({ error: "Provide non-empty user_ids; ADMIN may set broadcast: true" }), { status: 400, headers: jsonHeaders });
    }

    if (isDuplicateNotification(notification_id)) {
      return new Response(JSON.stringify({ sent: 0, cleaned: 0, failed: 0, total: 0, deduplicated: true }), { headers: jsonHeaders });
    }

    let query = supabase.from("push_subscriptions").select("id, user_id, endpoint, failure_count, subscription").eq("is_active", true);
    if (hasTargets) query = query.in("user_id", user_ids!);
    const { data, error } = await query;
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: jsonHeaders });

    const subscriptions = (data ?? []) as SubscriptionRow[];
    const payloadText = JSON.stringify({ id: notification_id || null, title, body: messageBody, url, tag, type, renotify });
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
        await supabase.from("push_subscriptions").update({ failure_count: (sub.failure_count ?? 0) + 1, last_error: "Missing subscription endpoint or keys", last_failed_at: nowIso, updated_at: nowIso }).eq("id", sub.id);
        continue;
      }
      try {
        const encryptedBody = await encryptPayloadAes128Gcm(payloadText, p256dh, auth);
        const authHeader = await createVapidAuthHeader(endpoint, vapidSubject, vapidPublicKey, vapidPrivateKey);
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { Authorization: authHeader, TTL: "86400", "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream" },
          body: encryptedBody as unknown as BodyInit,
        });
        if (response.ok || response.status === 201) {
          sent++;
          await supabase.from("push_subscriptions").update({ failure_count: 0, last_error: null, last_success_at: nowIso, updated_at: nowIso }).eq("id", sub.id);
        } else if (response.status === 404 || response.status === 410) {
          cleaned++;
          await supabase.from("push_subscriptions").update({ is_active: false, failure_count: (sub.failure_count ?? 0) + 1, last_error: `HTTP ${response.status}`, last_failed_at: nowIso, updated_at: nowIso }).eq("id", sub.id);
        } else {
          failed++;
          const errText = await response.text().catch(() => "");
          await supabase.from("push_subscriptions").update({ failure_count: (sub.failure_count ?? 0) + 1, last_error: `HTTP ${response.status}${errText ? `: ${errText.slice(0, 120)}` : ""}`, last_failed_at: nowIso, updated_at: nowIso }).eq("id", sub.id);
        }
      } catch (err) {
        failed++;
        const e = err as Error;
        console.error("PUSH_ERR:", e?.name, e?.message, e?.stack);
        await supabase.from("push_subscriptions").update({ failure_count: (sub.failure_count ?? 0) + 1, last_error: `${e?.name || "Error"}: ${e?.message || String(err)}`.slice(0, 200), last_failed_at: nowIso, updated_at: nowIso }).eq("id", sub.id);
      }
    }
    return new Response(JSON.stringify({ sent, cleaned, failed, total: subscriptions.length }), { headers: jsonHeaders });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: jsonHeaders });
  }
});