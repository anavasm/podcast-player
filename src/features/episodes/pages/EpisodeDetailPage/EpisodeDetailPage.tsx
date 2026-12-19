import { useParams } from "react-router";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";

export function EpisodeDetailPage() {
  const { podcastId, episodeId } = useParams();
  // TODO: Derive readiness from the current route's loading and error states.
  useFinishNavigationWhenReady(true);

  if (!podcastId) {
    throw new Error("Missing podcastId route parameter");
  }
  if (!episodeId) {
    throw new Error("Missing episodeId route parameter");
  }
  return (
    <div>
      <h1>Episode Detail: {episodeId}</h1>
      <p>Podcast ID: {podcastId}</p>
    </div>
  );
}
