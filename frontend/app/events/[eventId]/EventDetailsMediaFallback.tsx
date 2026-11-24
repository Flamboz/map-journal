import type { MapEventPhoto } from "../../../lib/api";

type EventDetailsMediaFallbackProps = {
  photos: MapEventPhoto[];
};

export default function EventDetailsMediaFallback({ photos }: EventDetailsMediaFallbackProps) {
  if (photos.length === 0) {
    return (
      <div className="flex min-h-16 items-center rounded-2xl bg-[color:var(--empty-bg)] px-5 py-3 text-sm text-gray-600 shadow-inner">
        No attachments available
      </div>
    );
  }

  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading attachments">
      <div className="h-72 rounded-2xl bg-slate-100 shadow-sm md:h-96 lg:h-[360px]" />
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-slate-100" />
        <div className="h-4 w-36 rounded bg-slate-100" />
      </div>
    </div>
  );
}
