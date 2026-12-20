import type { PodcastDetail } from "../../../../shared/models/podcast";
import { NavigationLink } from "../../../../shared/components/NavigationLink/NavigationLink";
import styles from "./PodcastSidebar.module.css";

type Props = {
  podcast: PodcastDetail;
  description: string | null;
  linkToPodcast?: boolean;
};

export function PodcastSidebar({
  podcast,
  description,
  linkToPodcast = false,
}: Props) {
  const podcastUrl = `/podcast/${encodeURIComponent(podcast.id)}`;
  const image = podcast.imageUrl ? (
    <img className={styles.image} src={podcast.imageUrl} alt="" />
  ) : (
    <p className={styles.imagePlaceholder}>Image unavailable</p>
  );

  return (
    <aside className={styles.sidebar} aria-label="Podcast information">
      {podcast.imageUrl && linkToPodcast ? (
        <NavigationLink
          to={podcastUrl}
          className={styles.imageLink}
          aria-label={`View ${podcast.title} podcast`}
        >
          {image}
        </NavigationLink>
      ) : (
        image
      )}
      <div className={styles.info}>
        <h1 className={styles.title}>
          {linkToPodcast ? (
            <NavigationLink className={styles.link} to={podcastUrl}>
              {podcast.title}
            </NavigationLink>
          ) : (
            podcast.title
          )}
        </h1>
        <p className={styles.author}>
          {linkToPodcast ? (
            <NavigationLink className={styles.link} to={podcastUrl}>
              By {podcast.author}
            </NavigationLink>
          ) : (
            <>By {podcast.author}</>
          )}
        </p>
        <h2 className={styles.descriptionTitle}>Description</h2>
        <p className={styles.description}>
          {description?.trim() ? description : "Description unavailable"}
        </p>
      </div>
    </aside>
  );
}
