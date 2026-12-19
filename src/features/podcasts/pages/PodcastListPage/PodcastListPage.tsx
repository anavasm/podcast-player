import { useFinishNavigationWhenReady } from "../../../../contexts/navigation";

export function PodcastListPage() {
  // TODO: Derive readiness from the current route's loading and error states.
  useFinishNavigationWhenReady(true);

  return (
    <div>
      <h1>Podcast List</h1>
    </div>
  );
}
