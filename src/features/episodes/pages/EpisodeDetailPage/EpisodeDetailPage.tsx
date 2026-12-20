import { useIsRestoring } from "@tanstack/react-query";
import { useParams } from "react-router";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";
import { PodcastSidebar } from "../../../podcasts/components/PodcastSidebar/PodcastSidebar";
import { useCachedPodcastDescription } from "../../../podcasts/hooks/useCachedPodcastDescription";
import { usePodcastDetail } from "../../../podcasts/hooks/usePodcastDetail";
import styles from "./EpisodeDetailPage.module.css";

export function EpisodeDetailPage() {
  const { podcastId, episodeId } = useParams();
  if (!podcastId) {
    throw new Error("Missing podcastId route parameter");
  }
  if (!episodeId) {
    throw new Error("Missing episodeId route parameter");
  }

  return <EpisodeDetailContent podcastId={podcastId} episodeId={episodeId} />;
}

function EpisodeDetailContent({
  podcastId,
  episodeId,
}: {
  podcastId: string;
  episodeId: string;
}) {
  const query = usePodcastDetail(podcastId);
  const description = useCachedPodcastDescription(podcastId);
  const isRestoring = useIsRestoring();

  const isReady =
    !isRestoring &&
    (query.data !== undefined || query.isError || query.isPaused);
  useFinishNavigationWhenReady(isReady);

  if (isRestoring) return <p role="status">Loading podcast...</p>;
  if (query.data === undefined && query.isError) {
    return <p role="alert">Could not load podcast.</p>;
  }
  if (query.data === undefined && query.isPaused) {
    return <p role="status">Waiting for connection to load podcast...</p>;
  }
  if (query.data === undefined) return <p role="status">Loading podcast...</p>;

  return (
    <>
      {query.isError && (
        <p role="alert">Could not update podcast; showing saved data.</p>
      )}
      <div className={styles.layout}>
        <PodcastSidebar
          podcast={query.data.podcast}
          description={description}
          linkToPodcast
        />
        <div>
          <h1>Episode Detail: {episodeId}</h1>
          <p>Podcast ID: {podcastId}</p>
        </div>
      </div>
    </>
  );
}
