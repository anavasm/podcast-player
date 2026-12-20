import { useQuery } from "@tanstack/react-query";
import { fetchPodcastDetail } from "../../../shared/services/podcastApi";
import { podcastQueryKeys } from "../../../shared/services/podcastQueryKeys";

export function usePodcastDetail(podcastId: string) {
  return useQuery({
    queryKey: podcastQueryKeys.detail(podcastId),
    queryFn: ({ signal }) => fetchPodcastDetail(podcastId, signal),
  });
}
