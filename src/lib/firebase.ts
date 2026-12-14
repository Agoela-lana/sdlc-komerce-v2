import type { FirebaseApp } from 'firebase/app';
import type { Messaging } from 'firebase/messaging';

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  vapidKey?: string;
}

export function getFirebaseEnvConfig(): FirebaseEnvConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined;
  const appId = import.meta.env.VITE_FIREBASE_APP_ID as string | undefined;

  if (!apiKey || !projectId || !messagingSenderId || !appId) {
    return null;
  }

  return {
    apiKey,
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string) || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket:
      (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string) || `${projectId}.firebasestorage.app`,
    messagingSenderId,
    appId,
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined,
  };
}

let cachedApp: FirebaseApp | null = null;

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  const config = getFirebaseEnvConfig();
  if (!config) return null;

  try {
    const [{ initializeApp, getApps }, { getMessaging, isSupported }] = await Promise.all([
      import('firebase/app'),
      import('firebase/messaging'),
    ]);
    const supported = await isSupported();
    if (!supported) return null;

    if (!cachedApp) {
      cachedApp = getApps()[0] ?? initializeApp(config);
    }
    return getMessaging(cachedApp);
  } catch {
    return null;
  }
}

export function buildFcmServiceWorkerUrl(config: FirebaseEnvConfig): string {
  const sp = new URLSearchParams({
    apiKey: config.apiKey,
    authDomain: config.authDomain,
    projectId: config.projectId,
    storageBucket: config.storageBucket,
    messagingSenderId: config.messagingSenderId,
    appId: config.appId,
  });
  return `/firebase-messaging-sw.js?${sp.toString()}`;
}
