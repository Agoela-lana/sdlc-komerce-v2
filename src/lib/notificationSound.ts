// Apple-inspired Web Audio API notification chime (zero external audio asset dependencies)

const SOUND_PREF_KEY = 'sdlc_notification_sound_enabled_v1';
export const APP_NOTIFICATION_EVENT = 'sdlc-app-notification';

export interface AppNotificationItem {
  id: string;
  kind: 'chat' | 'task' | 'system';
  title: string;
  subtitle?: string;
  body: string;
  timestamp: string;
  unread: boolean;
  roomId?: string;
  taskId?: number;
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function isNotificationSoundEnabled(): boolean {
  try {
    const val = window.localStorage.getItem(SOUND_PREF_KEY);
    return val === null ? true : val === '1';
  } catch {
    return true;
  }
}

export function setNotificationSoundEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

/**
 * Plays a bright, festive 1.2-second Apple-inspired bell/marimba arpeggio chime
 * for incoming messages and notifications.
 */
export function playAppleNotificationSound(force = false): void {
  if (!force && !isNotificationSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (
    freq: number,
    startOffset: number,
    duration: number,
    peakGain: number,
    shimmer = true
  ) => {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + startOffset);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now + startOffset);

    gain.gain.setValueAtTime(0.0001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

    harmonicGain.gain.setValueAtTime(0.0001, now + startOffset);
    harmonicGain.gain.exponentialRampToValueAtTime(
      shimmer ? peakGain * 0.28 : peakGain * 0.12,
      now + startOffset + 0.01
    );
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration * 0.72);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + startOffset);
    harmonic.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
    harmonic.stop(now + startOffset + duration + 0.02);
  };

  // Lively festive C-major-9 ascending chime + shimmering chord tail (~1.2s total)
  playNote(523.25, 0.0, 0.28, 0.12);   // C5
  playNote(659.25, 0.09, 0.28, 0.13);  // E5
  playNote(783.99, 0.18, 0.32, 0.14);  // G5
  playNote(1046.5, 0.28, 0.45, 0.15);  // C6
  playNote(1318.5, 0.39, 0.65, 0.14);  // E6
  playNote(1567.98, 0.50, 0.70, 0.13); // G6 (ends cleanly at ~1.20s)
}

export function getSystemNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

export async function requestSystemNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function showSystemNotification(
  title: string,
  body: string,
  onClick?: () => void
): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    const notif = new window.Notification(title, {
      body,
      silent: true, // We already play our custom 1.2s festive chime
    });
    notif.onclick = () => {
      window.focus();
      onClick?.();
      notif.close();
    };
  } catch {
    // ignore OS notification errors
  }
}

export function emitAppNotification(
  payload: Omit<AppNotificationItem, 'id' | 'timestamp' | 'unread'>,
  options?: { playSound?: boolean; showSystem?: boolean }
): void {
  const item: AppNotificationItem = {
    ...payload,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: 'Baru saja',
    unread: true,
  };
  if (options?.playSound !== false) {
    playAppleNotificationSound();
  }
  if (options?.showSystem !== false) {
    showSystemNotification(item.title, item.body);
  }
  window.dispatchEvent(new CustomEvent<AppNotificationItem>(APP_NOTIFICATION_EVENT, { detail: item }));
}
