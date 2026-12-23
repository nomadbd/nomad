import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
    const vapidSubject = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com';

    if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing required environment variables' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

    const { notification_id, title, body, url, type, user_ids } = await req.json();

    if (!Array.isArray(user_ids) || user_ids.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, sent: 0, failed: 0, deactivated: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { data: subscriptions, error: fetchError } = await supabase
      .from('push_subscriptions')
      .select('id, user_id, subscription, failure_count')
      .in('user_id', user_ids)
      .eq('is_active', true);

    if (fetchError) {
      return new Response(
        JSON.stringify({ ok: false, error: fetchError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ ok: true, sent: 0, failed: 0, deactivated: 0 }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = JSON.stringify({
      id: notification_id || null,
      title: title || 'NOMAD',
      body: body || 'You have a new private update.',
      url: url || '/',
      type: type || 'INFO',
      tag: notification_id ? `notif-${notification_id}` : undefined,
      timestamp: Date.now(),
    });

    let sent = 0;
    let failed = 0;
    let deactivated = 0;
    const now = new Date().toISOString();

    await Promise.allSettled(
      subscriptions.map(async (row) => {
        try {
          await webpush.sendNotification(row.subscription, payload, {
            TTL: 86400,
          });
          sent += 1;
          await supabase
            .from('push_subscriptions')
            .update({
              failure_count: 0,
              last_error: null,
              last_success_at: now,
              updated_at: now,
            })
            .eq('id', row.id);
        } catch (err: any) {
          failed += 1;
          const statusCode = err?.statusCode ?? err?.status;
          const isGone = statusCode === 404 || statusCode === 410;
          const nextFailureCount = (row.failure_count || 0) + 1;

          if (isGone) {
            deactivated += 1;
          }

          await supabase
            .from('push_subscriptions')
            .update({
              is_active: isGone ? false : true,
              failure_count: nextFailureCount,
              last_error: err?.message || `HTTP ${statusCode || 'ERROR'}`,
              last_failed_at: now,
              updated_at: now,
            })
            .eq('id', row.id);
        }
      })
    );

    return new Response(
      JSON.stringify({ ok: true, sent, failed, deactivated }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
