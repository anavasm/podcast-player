import { useState } from "react";
import styles from "./EpisodePlayer.module.css";

type Props = {
  audioUrl: string | null;
  title: string;
};

export function EpisodePlayer({ audioUrl, title }: Props) {
  if (!audioUrl) {
    return <p>Audio unavailable</p>;
  }

  return <AudioControl key={audioUrl} audioUrl={audioUrl} title={title} />;
}

function AudioControl({ audioUrl, title }: Props & { audioUrl: string }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={styles.playerSection}>
      <audio
        controls
        className={styles.player}
        src={audioUrl}
        preload="none"
        aria-label={`Audio for ${title}`}
        onError={(event) => {
          console.error(
            "Failed to load episode audio",
            event.currentTarget.error,
          );
          setFailed(true);
        }}
      >
        Your browser does not support the audio element.
      </audio>
      {failed && <p role="alert">Failed to load audio.</p>}
    </div>
  );
}
