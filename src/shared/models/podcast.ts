export type PodcastSummary = {
  id: string;
  title: string;
  author: string;
  imageUrl: string | null;
  description: string | null;
};

export type PodcastDetail = {
  id: string;
  title: string;
  author: string;
  imageUrl: string | null;
  episodeCount: number | null;
};

export type PodcastEpisodeSummary = {
  id: string;
  title: string;
  releasedAt: string | null;
  durationMilliseconds: number | null;
  description: string | null;
  audioUrl: string | null;
};

export type PodcastLookup = {
  podcast: PodcastDetail;
  episodes: PodcastEpisodeSummary[];
};
