import { useState } from "react";
import { useIsRestoring } from "@tanstack/react-query";
import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";
import { usePodcasts } from "../../hooks/usePodcasts";
import { PodcastCard } from "../../components/PodcastCard/PodcastCard";
import styles from "./PodcastListPage.module.css";
import { PodcastFilter } from "../../components/PodcastFilter/PodcastFilter";

export function PodcastListPage() {
  const [filter, setFilter] = useState("");
  const query = usePodcasts();
  const isRestoring = useIsRestoring();

  const isReady =
    !isRestoring &&
    (query.data !== undefined || query.isError || query.isPaused);

  useFinishNavigationWhenReady(isReady);

  function renderContent() {
    if (isRestoring) {
      return <p role="status">Loading podcasts...</p>;
    }

    if (query.data !== undefined) {
      const updateWarning = query.isError ? (
        <p role="alert">Could not update podcasts; showing saved data.</p>
      ) : null;
      if (query.data.length === 0) {
        return (
          <>
            {updateWarning}
            <p>No podcasts found.</p>
          </>
        );
      }

      const normalizedFilter = filter.trim().toLowerCase();
      const podcasts = query.data.filter((podcast) =>
        [podcast.title, podcast.author].some((value) =>
          value.toLowerCase().includes(normalizedFilter),
        ),
      );

      return (
        <>
          {updateWarning}
          <PodcastFilter
            onChange={setFilter}
            value={filter}
            resultCount={podcasts.length}
          />
          {podcasts.length === 0 ? (
            <p>No podcasts match your filter.</p>
          ) : (
            <ul className={styles.grid}>
              {podcasts.map((podcast) => (
                <li key={podcast.id} className={styles.item}>
                  <PodcastCard podcast={podcast} />
                </li>
              ))}
            </ul>
          )}
        </>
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
