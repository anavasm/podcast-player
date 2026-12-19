import { useParams } from "react-router";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";

export function PodcastDetailPage() {
  const { podcastId } = useParams();
  // TODO: Derive readiness from the current route's loading and error states.
  useFinishNavigationWhenReady(true);

  if (!podcastId) {
    throw new Error("Missing podcastId route parameter");
  }

  return (
    <div>
      <h1>Podcast Detail: {podcastId}</h1>
    </div>
  );
}
