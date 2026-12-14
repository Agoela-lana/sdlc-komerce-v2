import { request } from '@/services/http';

export interface SaveFcmTokenPayload {
  token: string;
  device_type?: string;
  user_agent?: string;
}

export const notificationApi = {
  saveFcmToken: async (payload: SaveFcmTokenPayload): Promise<null> =>
    request<null>('/notifications/fcm-token', {
      method: 'POST',
      body: JSON.stringify({
        token: payload.token,
        device_type: payload.device_type ?? 'web',
        user_agent:
          payload.user_agent ??
          (typeof navigator !== 'undefined' ? navigator.userAgent : 'web'),
      }),
    }),

  deleteFcmToken: async (token: string): Promise<null> => {
    if (!token) return null;
    return request<null>('/notifications/fcm-token', {
      method: 'DELETE',
      body: JSON.stringify({ token }),
    });
  },

  testSend: async (): Promise<null> =>
    request<null>('/notifications/test-send', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
};
