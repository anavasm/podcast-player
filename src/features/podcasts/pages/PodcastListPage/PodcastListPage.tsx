import { useIsRestoring } from "@tanstack/react-query";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";
import { usePodcasts } from "../../hooks/usePodcasts";
import { PodcastCard } from "../../components/PodcastCard/PodcastCard";
import styles from "./PodcastListPage.module.css";

export function PodcastListPage() {
  const query = usePodcasts();
  const isRestoring = useIsRestoring();

  const isReady = !isRestoring && (query.data !== undefined || query.isError);

  useFinishNavigationWhenReady(isReady);

  function renderContent() {
    if (isRestoring) {
      return <p role="status">Loading podcasts...</p>;
    }

    if (query.data !== undefined) {
      if (query.data.length === 0) return <p>No podcasts found.</p>;

      return (
        <ul className={styles.grid}>
          {query.data.map((podcast) => (
            <li key={podcast.id} className={styles.item}>
              <PodcastCard podcast={podcast} />
            </li>
          ))}
        </ul>
      );
    }

    if (query.isError) return <p role="alert">Could not load podcasts.</p>;
    if (query.isPaused) {
      return <p role="status">Waiting for connection to load podcasts...</p>;
    }

    return <p role="status">Loading podcasts...</p>;
  }

  return <section aria-label="Popular podcasts">{renderContent()}</section>;
}
