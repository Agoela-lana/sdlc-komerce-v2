/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

const swParams = new URLSearchParams(self.location.search);
const swConfig = {
  apiKey: swParams.get('apiKey') || '',
  authDomain: swParams.get('authDomain') || '',
  projectId: swParams.get('projectId') || '',
  storageBucket: swParams.get('storageBucket') || '',
  messagingSenderId: swParams.get('messagingSenderId') || '',
  appId: swParams.get('appId') || '',
};

let messaging = null;
if (swConfig.apiKey && swConfig.projectId && swConfig.messagingSenderId && swConfig.appId) {
  firebase.initializeApp(swConfig);
  messaging = firebase.messaging();
}

const broadcastChannel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fcm-push-channel') : null;

function stripHtmlTags(str) {
  if (!str) return '';
  return String(str)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function toSafeActionUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/inbox';
  try {
    const parsed = new URL(rawUrl.trim(), self.location.origin);
    if (parsed.origin !== self.location.origin) return '/inbox';
    return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/inbox';
  } catch {
    return '/inbox';
  }
}

async function handlePushPayload(payload) {
  try {
    if (broadcastChannel) broadcastChannel.postMessage(payload);
  } catch {
    // ignore broadcast failures
  }

  const rawTitle = payload?.notification?.title || payload?.data?.title || 'Notifikasi Baru';
  const rawBody = payload?.notification?.body || payload?.data?.body || '';
  const actionUrl = toSafeActionUrl(payload?.data?.action_url);

  const options = {
    body: stripHtmlTags(rawBody),
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: payload?.data?.tag || `fcm-notif-${Date.now()}`,
    renotify: true,
    requireInteraction: false,
    data: {
      action_url: actionUrl,
      raw_payload: payload,
    },
  };

  return self.registration.showNotification(stripHtmlTags(rawTitle), options);
}

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let promiseChain = Promise.resolve();
  try {
    const payload = event.data.json();
    promiseChain = handlePushPayload(payload);
  } catch {
    try {
      const text = event.data.text();
      promiseChain = handlePushPayload({ data: { title: 'Notifikasi Baru', body: text } });
    } catch {
      // ignore malformed payload
    }
  }
  event.waitUntil(promiseChain);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const actionUrl = toSafeActionUrl(event.notification.data?.action_url);

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let i = 0; i < windowClients.length; i += 1) {
        const client = windowClients[i];
        if ('focus' in client) {
          client.navigate(actionUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(actionUrl);
      }
      return undefined;
    })
  );
});
