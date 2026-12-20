export const podcastQueryKeys = {
  list: ["podcasts", "list"] as const,
  detail: (podcastId: string) => ["podcasts", "detail", podcastId] as const,
};
