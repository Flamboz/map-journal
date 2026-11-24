import { redirect } from "next/navigation";
import { fetchUserEvents, type MapEvent } from "../../lib/api";
import { isUnauthorizedError } from "../../lib/api/errors";
import RefreshWhenStale from "../components/RefreshWhenStale";
import TimelineClient from "./TimelineClient";
import TimelineList from "./TimelineList";
import { buildTimelineViewModel } from "./timelineViewModel";

type TimelinePageContentProps = {
  authToken: string;
  initialLabel?: string | null;
};

export default async function TimelinePageContent({ authToken, initialLabel = null }: TimelinePageContentProps) {
  let events: MapEvent[];
  try {
    events = await fetchUserEvents(authToken);
  } catch (error) {
    if (isUnauthorizedError(error)) {
      redirect("/auth/signin?callbackUrl=%2Ftimeline");
    }

    throw error;
  }

  const viewModel = buildTimelineViewModel(events);

  return (
    <TimelineClient labels={viewModel.labels} stats={viewModel.stats} initialLabel={initialLabel}>
      <RefreshWhenStale />
      <TimelineList years={viewModel.years} />
    </TimelineClient>
  );
}
