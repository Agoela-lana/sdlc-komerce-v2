import { QueryClient } from '@tanstack/react-query';
import { registerUnauthorizedHandler } from '@/services/http';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

registerUnauthorizedHandler(() => {
  queryClient.clear();
});
