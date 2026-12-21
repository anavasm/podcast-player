import { useIsRestoring } from "@tanstack/react-query";
import { useParams } from "react-router";
import DOMPurify from "dompurify";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";
import type {
  PodcastDetail,
  PodcastEpisodeSummary,
} from "../../../../shared/models/podcast";
import { PodcastSidebar } from "../../../podcasts/components/PodcastSidebar/PodcastSidebar";
import { useCachedPodcastDescription } from "../../../podcasts/hooks/useCachedPodcastDescription";
import { usePodcastDetail } from "../../../podcasts/hooks/usePodcastDetail";
import { EpisodePlayer } from "../../components/EpisodePlayer/EpisodePlayer";
import styles from "./EpisodeDetailPage.module.css";

const ALLOWED_TAGS = [
  "p",
  "br",
  "strong",
  "em",
  "b",
  "i",
  "ul",
  "ol",
  "li",
  "a",
];
const ALLOWED_ATTR = ["href", "title"];

function sanitizeDescription(description: string | null): string {
  if (!description) return "";
  return DOMPurify.sanitize(description, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}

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

  const episode = query.data.episodes.find(
    (episode) => episode.id === episodeId,
  );

  return (
    <EpisodeDetailView
      podcast={query.data.podcast}
      podcastDescription={description}
      episode={episode}
      hasUpdateError={query.isError}
    />
  );
}

function EpisodeDetailView({
  podcast,
  podcastDescription,
  episode,
  hasUpdateError,
}: {
  podcast: PodcastDetail;
  podcastDescription: string | null;
  episode: PodcastEpisodeSummary | undefined;
  hasUpdateError: boolean;
}) {
  let episodeContent;
  if (!episode) {
    episodeContent = <p role="alert">Episode not found.</p>;
  } else {
    const cleanDescription = sanitizeDescription(episode.description);
    episodeContent = (
      <div className={styles.episodeDetail}>
        <h1>{episode.title}</h1>
        {cleanDescription.trim() ? (
          <div
            className={styles.description}
            dangerouslySetInnerHTML={{ __html: cleanDescription }}
          />
        ) : (
          <p>No description available.</p>
        )}
        <EpisodePlayer audioUrl={episode.audioUrl} title={episode.title} />
      </div>
    );
  }

  return (
    <>
      {hasUpdateError && (
        <p role="alert">Could not update podcast; showing saved data.</p>
      )}
      <div className={styles.layout}>
        <PodcastSidebar
          podcast={podcast}
          description={podcastDescription}
          linkToPodcast
        />
        {episodeContent}
      </div>
    </>
  );
}
