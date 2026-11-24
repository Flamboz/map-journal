import type { MapEvent } from "../../lib/api";

type EventAccessBadgeProps = {
  event: Pick<MapEvent, "accessLevel" | "ownerEmail">;
};

export function EventAccessBadge({ event }: EventAccessBadgeProps) {
  if (event.accessLevel === "shared") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
        {event.ownerEmail ? `Shared by ${event.ownerEmail}` : "Shared"}
      </span>
    );
  }

  return null;
}
