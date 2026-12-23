import { supabase } from '../supabaseClient';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface PushActionResult {
  ok: boolean;
  message?: string;
}

export interface SubscribePushOptions {
  role?: 'customer' | 'partner' | 'ambassador';
  enabledMessage?: string;
  disabledMessage?: string;
}

async function getPushRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration('/sw.js');
  if (existing) return existing;
  return navigator.serviceWorker.getRegistration();
}

export async function subscribeUserToPush(
  options?: SubscribePushOptions
): Promise<PushActionResult> {
  try {
    if (
      !('serviceWorker' in navigator) ||
      !('PushManager' in window) ||
      typeof Notification === 'undefined'
    ) {
      return {
        ok: false,
        message: 'This browser does not support push notifications.',
      };
    }

    if (Notification.permission === 'denied') {
      return {
        ok: false,
        message: 'Notification permission is blocked in browser site settings.',
      };
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        ok: false,
        message:
          permission === 'denied'
            ? 'Notification permission was blocked.'
            : 'Notification permission was not granted.',
      };
    }

    const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!publicKey) {
      return { ok: false, message: 'VITE_VAPID_PUBLIC_KEY is missing.' };
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { ok: false, message: 'User session not found.' };
    }

    const serialized = subscription.toJSON();
    const endpoint = subscription.endpoint || serialized.endpoint;
    if (!endpoint) {
      return { ok: false, message: 'Invalid push subscription endpoint.' };
    }

    const now = new Date().toISOString();
    const payload: Record<string, any> = {
      user_id: user.id,
      endpoint,
      subscription: serialized,
      updated_at: now,
    };

    if (options?.role) {
      payload.role = options.role;
    }

    let { error } = await supabase
      .from('push_subscriptions')
      .upsert(payload, { onConflict: 'endpoint' });

    if (error && /column|conflict|constraint/i.test(error.message || '')) {
      const fallbackPayload: Record<string, any> = {
        user_id: user.id,
        subscription: serialized,
        updated_at: now,
      };
      const fallback = await supabase
        .from('push_subscriptions')
        .upsert(fallbackPayload, { onConflict: 'user_id' });
      error = fallback.error;
    }

    if (error) {
      return { ok: false, message: `Database error: ${error.message}` };
    }

    return {
      ok: true,
      message: options?.enabledMessage || 'Push notifications enabled.',
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Failed to enable push notifications.',
    };
  }
}

export async function isUserSubscribed(): Promise<boolean> {
  if (
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    typeof Notification === 'undefined'
  ) {
    return false;
  }
  if (Notification.permission !== 'granted') return false;

  try {
    const registration = await getPushRegistration();
    if (!registration) return false;

    const subscription = await registration.pushManager.getSubscription();
    return Boolean(subscription);
  } catch (error) {
    console.error('Error checking push subscription:', error);
    return false;
  }
}

export async function unsubscribeUserFromPush(
  options?: SubscribePushOptions
): Promise<PushActionResult> {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      return { ok: false, message: 'Push notifications are not supported.' };
    }

    const registration = await getPushRegistration();
    if (!registration) {
      return {
        ok: true,
        message: options?.disabledMessage || 'Push notifications disabled.',
      };
    }

    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        let query = supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id);

        if (endpoint) {
          const { error: endpointError } = await supabase
            .from('push_subscriptions')
            .delete()
            .eq('user_id', user.id)
            .eq('endpoint', endpoint);

          if (endpointError && /column/i.test(endpointError.message || '')) {
            const { error: fallbackError } = await query;
            if (fallbackError) {
              return {
                ok: false,
                message: `Database error: ${fallbackError.message}`,
              };
            }
          } else if (endpointError) {
            return {
              ok: false,
              message: `Database error: ${endpointError.message}`,
            };
          }
        } else {
          const { error } = await query;
          if (error) {
            return { ok: false, message: `Database error: ${error.message}` };
          }
        }
      }
    }

    return {
      ok: true,
      message: options?.disabledMessage || 'Push notifications disabled.',
    };
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Failed to disable push notifications.',
    };
  }
}
