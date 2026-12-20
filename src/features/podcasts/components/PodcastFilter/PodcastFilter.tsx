import styles from "./PodcastFilter.module.css";

type PodcastFilterProps = {
  value: string;
  onChange: (value: string) => void;
  resultCount: number;
};

export function PodcastFilter({
  value,
  onChange,
  resultCount,
}: PodcastFilterProps) {
  return (
    <div className={styles.controls}>
      <span className={styles.count}>
        <span className={styles.visuallyHidden}>Podcasts found: </span>
        {resultCount}
      </span>
      <label className={styles.searchLabel}>
        <span className={styles.visuallyHidden}>Filter podcasts</span>
        <input
          className={styles.search}
          type="search"
          name="podcastFilter"
          placeholder="Filter podcasts..."
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
    </div>
  );
}
