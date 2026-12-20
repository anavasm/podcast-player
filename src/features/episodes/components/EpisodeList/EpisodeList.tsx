import { NavigationLink } from "../../../../shared/components/NavigationLink/NavigationLink";
import type { PodcastEpisodeSummary } from "../../../../shared/models/podcast";
import {
  formatEpisodeDate,
  formatEpisodeDuration,
} from "../../../../shared/utils/formatEpisode";
import styles from "./EpisodeList.module.css";

type Props = {
  podcastId: string;
  episodeCount: number | null;
  episodes: PodcastEpisodeSummary[];
};

export function EpisodeList({ podcastId, episodeCount, episodes }: Props) {
  const displayed = episodes.slice(0, 20);
  return (
    <section className={styles.section} aria-label="Episodes">
      <div className={styles.counts}>
        <p>Episodes shown: {displayed.length}</p>
        {episodeCount !== null && (
          <p>Total reported by Apple: {episodeCount}</p>
        )}
      </div>
      {displayed.length === 0 ? (
        <p>No episodes available.</p>
      ) : (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Date</th>
                <th scope="col">Duration</th>
              </tr>
            </thead>
            <tbody>
              {displayed.map((episode) => (
                <tr key={episode.id}>
                  <td>
                    <NavigationLink
                      className={styles.episodeLink}
                      to={`/podcast/${encodeURIComponent(podcastId)}/episode/${encodeURIComponent(episode.id)}`}
                    >
                      {episode.title}
                    </NavigationLink>
                  </td>
                  <td>{formatEpisodeDate(episode.releasedAt)}</td>
                  <td>{formatEpisodeDuration(episode.durationMilliseconds)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
