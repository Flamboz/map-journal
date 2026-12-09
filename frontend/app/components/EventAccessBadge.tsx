import type { MapEvent } from "../../lib/api";

type EventAccessBadgeProps = {
  event: Pick<MapEvent, "accessLevel" | "ownerEmail">;
};

export function EventAccessBadge({ event }: EventAccessBadgeProps) {
  if (event.accessLevel === "shared") {
    return (
      <span
        title={event.ownerEmail ?? undefined}
        className="inline-flex max-w-full items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800"
      >
        {/* One line in narrow lists; the full owner email stays in the title. */}
        <span className="truncate">{event.ownerEmail ? `Shared by ${event.ownerEmail}` : "Shared"}</span>
      </span>
    );
  }

  return null;
}
