import { useParams } from "react-router";

export function PodcastDetailPage() {
  const { podcastId } = useParams();

  if (!podcastId) {
    throw new Error("Missing podcastId route parameter");
  }

  return (
    <div>
      <h1>Podcast Detail: {podcastId}</h1>
    </div>
  );
}
