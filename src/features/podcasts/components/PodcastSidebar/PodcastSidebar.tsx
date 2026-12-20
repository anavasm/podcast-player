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
        <h1>{podcast.title}</h1>
        <p>By {podcast.author}</p>
        <h2>Description</h2>
        <p>{description?.trim() ? description : "Description unavailable"}</p>
      </div>
    </aside>
  );
}
