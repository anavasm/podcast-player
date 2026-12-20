import { QueryClient } from "@tanstack/react-query";

export const DAY_MS = 24 * 60 * 60 * 1000; //24 hours

export const queryClient = new QueryClient({
  defaultOptions: {
    dehydrate: {
      shouldDehydrateQuery: (query) => query.state.data !== undefined,
    },
    queries: {
      staleTime: DAY_MS,
      gcTime: DAY_MS,
      retry: 3,
    },
  },
});
