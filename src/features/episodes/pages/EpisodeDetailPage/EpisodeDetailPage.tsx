import { useParams } from "react-router";

export function EpisodeDetailPage() {
  const { podcastId, episodeId } = useParams();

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
