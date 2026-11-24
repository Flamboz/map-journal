import { fetchUserEvents } from "../../lib/api";
import RefreshWhenStale from "../components/RefreshWhenStale";
import TimelineClient from "./TimelineClient";
import TimelineList from "./TimelineList";
import { buildTimelineViewModel } from "./timelineViewModel";

type TimelinePageContentProps = {
  authToken: string;
  initialLabel?: string | null;
};

export default async function TimelinePageContent({ authToken, initialLabel = null }: TimelinePageContentProps) {
  const events = await fetchUserEvents(authToken);
  const viewModel = buildTimelineViewModel(events);

  return (
    <TimelineClient labels={viewModel.labels} stats={viewModel.stats} initialLabel={initialLabel}>
      <RefreshWhenStale />
      <TimelineList years={viewModel.years} />
    </TimelineClient>
  );
}
