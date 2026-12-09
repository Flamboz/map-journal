import type { MapEventPhoto } from "../../../lib/api";

type EventDetailsMediaFallbackProps = {
  photos: MapEventPhoto[];
};

export default function EventDetailsMediaFallback({ photos }: EventDetailsMediaFallbackProps) {
  // The page shows no photo area for an event without photos, so there is nothing to hold a place for.
  if (photos.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading attachments">
      <div className="h-72 rounded-[var(--radius-lg)] bg-[color:var(--paper-muted)] shadow-sm md:h-96 lg:h-[360px]" />
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-[color:var(--paper-muted)]" />
        <div className="h-4 w-36 rounded bg-[color:var(--paper-muted)]" />
      </div>
    </div>
  );
}
