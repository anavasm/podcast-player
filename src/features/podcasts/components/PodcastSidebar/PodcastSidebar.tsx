import type { PodcastDetail } from "../../../../shared/models/podcast";
import styles from "./PodcastSidebar.module.css";

type Props = {
  podcast: PodcastDetail;
  description: string | null;
};

export function PodcastSidebar({ podcast, description }: Props) {
  return (
    <aside className={styles.sidebar} aria-label="Podcast information">
      {podcast.imageUrl ? (
        <img className={styles.image} src={podcast.imageUrl} alt="" />
      ) : (
        <p>Image unavailable</p>
      )}
      <div className={styles.info}>
        <h1 className={styles.title}>{podcast.title}</h1>
        <p className={styles.author}>By {podcast.author}</p>
        <h2 className={styles.descriptionTitle}>Description</h2>
        <p className={styles.description}>
          {description?.trim() ? description : "Description unavailable"}
        </p>
      </div>
    </aside>
  );
}
