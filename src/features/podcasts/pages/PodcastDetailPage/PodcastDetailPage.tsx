import { useIsRestoring } from "@tanstack/react-query";
import { useParams } from "react-router";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";
import { PodcastSidebar } from "../../components/PodcastSidebar/PodcastSidebar";
import { EpisodeList } from "../../../episodes/components/EpisodeList/EpisodeList";
import { useCachedPodcastDescription } from "../../hooks/useCachedPodcastDescription";
import { usePodcastDetail } from "../../hooks/usePodcastDetail";
import styles from "./PodcastDetailPage.module.css";

export function PodcastDetailPage() {
  const { podcastId } = useParams();
  if (!podcastId || !/^[1-9]\d*$/.test(podcastId)) {
    throw new Error("Missing or invalid podcastId route parameter");
  }
  return <PodcastDetailContent podcastId={podcastId} />;
}

function PodcastDetailContent({ podcastId }: { podcastId: string }) {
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
        />
        <EpisodeList
          podcastId={podcastId}
          episodeCount={query.data.podcast.episodeCount}
          episodes={query.data.episodes}
        />
      </div>
    </>
  );
}
