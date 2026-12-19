import { Route, Routes } from "react-router";
import { PodcastDetailPage } from "../features/podcasts/pages/PodcastDetailPage/PodcastDetailPage";
import { EpisodeDetailPage } from "../features/episodes/pages/EpisodeDetailPage/EpisodeDetailPage";
import { PodcastListPage } from "../features/podcasts/pages/PodcastListPage/PodcastListPage";
import { AppLayout } from "../shared/components/AppLayout/AppLayout";

export function AppRouter() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index path="/" element={<PodcastListPage />} />
        <Route path="/podcast/:podcastId" element={<PodcastDetailPage />} />
        <Route
          path="/podcast/:podcastId/episode/:episodeId"
          element={<EpisodeDetailPage />}
        />
      </Route>
    </Routes>
  );
}
