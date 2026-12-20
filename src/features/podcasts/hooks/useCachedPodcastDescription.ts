import { useQuery } from "@tanstack/react-query";
import { fetchPodcasts } from "../../../shared/services/podcastApi";
import { podcastQueryKeys } from "../../../shared/services/podcastQueryKeys";

export function useCachedPodcastDescription(podcastId: string) {
  const { data } = useQuery({
    queryKey: podcastQueryKeys.list,
    queryFn: ({ signal }) => fetchPodcasts(signal),
    enabled: false,
    select: (podcasts) =>
      podcasts.find((podcast) => podcast.id === podcastId)?.description ?? null,
  });

  return data ?? null;
}
