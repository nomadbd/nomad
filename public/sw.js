const PUSH_ASSETS = {
  icon: '/push/brand.jpg',
  badge: '/push/badge.png',
};

const NOTIFICATIONS_PATH = '/notifications';
const MESSAGES_PATH = '/messages';

function isAdminPath(pathname = '') {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function resolveSafeNotificationUrl(rawUrl, type = '') {
  const normalizedType = String(type || '').toUpperCase();
  const fallbackPath =
    normalizedType === 'MESSAGE' ? MESSAGES_PATH : NOTIFICATIONS_PATH;

  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return new URL(fallbackPath, self.location.origin).href;
  }

  const trimmed = rawUrl.trim();

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    const parsed = new URL(trimmed, self.location.origin);
    if (isAdminPath(parsed.pathname)) {
      return new URL(fallbackPath, self.location.origin).href;
    }
    return parsed.href;
  }

  try {
    const parsed = new URL(trimmed, self.location.origin);
    if (parsed.origin !== self.location.origin || isAdminPath(parsed.pathname)) {
      return new URL(fallbackPath, self.location.origin).href;
    }
    return parsed.href;
  } catch {
    return new URL(fallbackPath, self.location.origin).href;
  }
}

function isUserViewingMessages(clientList, data) {
  const type = String(data?.type || '').toUpperCase();
  if (type !== 'MESSAGE') return false;

  return clientList.some((client) => {
    try {
      const url = new URL(client.url);
      if (url.origin !== self.location.origin || isAdminPath(url.pathname)) {
        return false;
      }
      const onMessagesRoute =
        url.pathname === MESSAGES_PATH ||
        url.pathname.startsWith(`${MESSAGES_PATH}/`) ||
        url.searchParams.get('tab') === 'messages';
      return (
        onMessagesRoute &&
        client.visibilityState === 'visible' &&
        (client.focused || clientList.length === 1)
      );
    } catch {
      return false;
    }
  });
}

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch {
    const text = event.data.text();
    data = { body: text || 'You have a new private update.' };
  }

  const type = data.type || 'general';
  const title = data.title || 'NOMAD';
  const targetUrl = resolveSafeNotificationUrl(data.url, type);

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        if (isUserViewingMessages(clientList, data)) {
          return;
        }

        const options = {
          body: data.body || 'You have a new private update.',
          icon: data.icon || PUSH_ASSETS.icon,
          badge: data.badge || PUSH_ASSETS.badge,
          tag: data.tag || undefined,
          renotify: Boolean(data.renotify ?? data.tag),
          requireInteraction: Boolean(data.requireInteraction),
          timestamp: data.timestamp || Date.now(),
          data: {
            url: targetUrl,
            id: data.id || null,
            type,
          },
        };

        return self.registration.showNotification(title, options);
      })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notifData = event.notification.data || {};
  const resolvedUrl = resolveSafeNotificationUrl(notifData.url, notifData.type);

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === resolvedUrl && 'focus' in client) {
            return client.focus();
          }
        }

        const sameOriginClient = clientList.find((client) => {
          try {
            const url = new URL(client.url);
            return url.origin === self.location.origin && !isAdminPath(url.pathname);
          } catch {
            return false;
          }
        });

        if (
          sameOriginClient &&
          'navigate' in sameOriginClient &&
          'focus' in sameOriginClient
        ) {
          return sameOriginClient
            .navigate(resolvedUrl)
            .then(() => sameOriginClient.focus())
            .catch(() => self.clients.openWindow(resolvedUrl));
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(resolvedUrl);
        }
      })
  );
});

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const oldKey = event.oldSubscription?.options?.applicationServerKey;
        if (!oldKey) return;

        const newSubscription = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: oldKey,
        });

        const clientList = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });

        for (const client of clientList) {
          client.postMessage({
            type: 'PUSH_SUBSCRIPTION_CHANGED',
            oldEndpoint: event.oldSubscription?.endpoint || null,
            newSubscription: newSubscription.toJSON(),
          });
        }
      } catch {
        return;
      }
    })()
  );
});
