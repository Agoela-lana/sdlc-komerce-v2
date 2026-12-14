import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { notificationApi } from '@/services/api';
import { getAuthToken } from '@/services/authStorage';
import { buildFcmServiceWorkerUrl, getFirebaseEnvConfig, getFirebaseMessaging } from '@/lib/firebase';
import { emitAppNotification } from '@/lib/notificationSound';
import { queryKeys } from '@/lib/queryKeys';

const FCM_TOKEN_STORAGE_KEY = 'kpi_active_fcm_token';

export async function revokeStoredFcmToken(): Promise<void> {
  if (typeof window === 'undefined') return;
  let savedToken: string | null = null;
  try {
    savedToken =
      window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY) ||
      window.sessionStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  if (!savedToken) return;
  try {
    await notificationApi.deleteFcmToken(savedToken);
  } catch {
    // ignore revoke errors during logout
  }
}

interface IncomingFcmPayload {
  notification?: { title?: string; body?: string };
  data?: { title?: string; body?: string; action_url?: string; task_id?: string };
}

function stripHtml(input?: string): string {
  if (!input) return '';
  return input.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function useFcmNotification(enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!enabled || !getAuthToken()) return;
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      return;
    }

    const config = getFirebaseEnvConfig();
    if (!config) return;

    let cancelled = false;
    let unsubscribeForeground: (() => void) | null = null;
    let channel: BroadcastChannel | null = null;

    const handleIncoming = (payload: IncomingFcmPayload) => {
      const title = stripHtml(payload?.notification?.title || payload?.data?.title || 'Notifikasi Baru');
      const body = stripHtml(payload?.notification?.body || payload?.data?.body || '');
      const taskId = payload?.data?.task_id ? Number(payload.data.task_id) : undefined;

      queryClient.invalidateQueries({ queryKey: queryKeys.inbox.all });
      emitAppNotification({
        kind: 'mention',
        title,
        subtitle: 'Push Notification',
        body,
        taskId: Number.isFinite(taskId) ? taskId : undefined,
      });
    };

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel('fcm-push-channel');
        channel.onmessage = (event: MessageEvent<IncomingFcmPayload>) => {
          handleIncoming(event.data);
        };
      }
    } catch {
      // BroadcastChannel unavailable
    }

    const setup = async () => {
      try {
        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          if (permission !== 'granted' || cancelled) return;
        } else if (Notification.permission !== 'granted') {
          return;
        }

        const messaging = await getFirebaseMessaging();
        if (!messaging || cancelled) return;

        const swUrl = buildFcmServiceWorkerUrl(config);
        const registration = await navigator.serviceWorker.register(swUrl, { scope: '/' });
        await registration.update().catch(() => {});

        const { getToken, onMessage } = await import('firebase/messaging');
        if (cancelled) return;

        unsubscribeForeground = onMessage(messaging, (payload) => {
          handleIncoming(payload as IncomingFcmPayload);
        });

        let token: string | null = null;
        try {
          token = await getToken(messaging, {
            serviceWorkerRegistration: registration,
            ...(config.vapidKey ? { vapidKey: config.vapidKey } : {}),
          });
        } catch {
          token = await getToken(messaging, { serviceWorkerRegistration: registration }).catch(() => null);
        }

        if (token && !cancelled && getAuthToken()) {
          try {
            window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
          } catch {
            // ignore storage errors
          }
          await notificationApi.saveFcmToken({ token, device_type: 'web' }).catch(() => {});
        }
      } catch {
        // non-blocking FCM initialization failure
      }
    };

    void setup();

    return () => {
      cancelled = true;
      unsubscribeForeground?.();
      channel?.close();
    };
  }, [enabled, queryClient]);
}
