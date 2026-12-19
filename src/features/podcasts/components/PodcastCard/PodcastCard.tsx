import { NavigationLink } from "../../../../shared/components/NavigationLink/NavigationLink";
import type { PodcastSummary } from "../../../../shared/models/podcast";
import styles from "./PodcastCard.module.css";

type PodcastCardProps = {
  podcast: PodcastSummary;
};

export function PodcastCard({ podcast }: PodcastCardProps) {
  return (
    <NavigationLink
      to={`/podcast/${encodeURIComponent(podcast.id)}`}
      className={styles.card}
    >
      {podcast.imageUrl ? (
        <img src={podcast.imageUrl} alt="" className={styles.image} />
      ) : (
        <span className={styles.imagePlaceholder} aria-hidden="true" />
      )}
      <span className={styles.title}>{podcast.title}</span>{" "}
      <span className={styles.author}>Author: {podcast.author}</span>
    </NavigationLink>
  );
}
