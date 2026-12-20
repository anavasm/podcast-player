import { useQuery } from "@tanstack/react-query";
import { fetchPodcasts } from "../../../shared/services/podcastApi";
import { podcastQueryKeys } from "../../../shared/services/podcastQueryKeys";

export function usePodcasts() {
  return useQuery({
    queryKey: podcastQueryKeys.list,
    queryFn: ({ signal }) => fetchPodcasts(signal),
  });
}
