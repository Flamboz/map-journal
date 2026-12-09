import { DivIcon, Icon, type LatLngExpression, Point } from "leaflet";
import { withBasePath } from "../../lib/basePath";

export const WORLD_CENTER: LatLngExpression = [20, 0];
export const WORLD_ZOOM = 2;
export const PIN_GROUP_DISTANCE_METERS = 20;
/** Highest zoom level the map allows; also used when jumping to the user's current location. */
export const MAP_MAX_ZOOM = 18;
export const FOCUSED_EVENT_ZOOM = 16;
/**
 * Below this width the three-column desktop layout (sidebar + map + draft panel)
 * cannot fit without overflowing, so the drawer-based mobile layout is used instead.
 */
export const MOBILE_LAYOUT_MAX_WIDTH = 1024;

export const MARKER_ICON = new Icon({
  iconUrl: withBasePath("/leaflet/pin.svg"),
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -28],
});

export const DRAFT_MARKER_ICON = new Icon({
  iconUrl: withBasePath("/leaflet/draft-pin.svg"),
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -28],
});

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function createClusterIcon(cluster: { getChildCount: () => number }): DivIcon {
  const pinCount = cluster.getChildCount();
  const size = pinCount < 10 ? "small" : pinCount < 100 ? "medium" : "large";

  return new DivIcon({
    className: `marker-cluster marker-cluster-${size}`,
    iconSize: new Point(40, 40),
    html: `<div><span aria-hidden="true">${pinCount}</span><span class="sr-only">${pinCount} pins here, zoom in to see them</span></div>`,
  });
}

/**
 * The pin of the event "Show on map" opened: larger, with a pulsing ring under
 * its tip so it stands out among the other pins.
 */
export function createHighlightedMarkerIcon(eventCount: number, label: string): DivIcon {
  const countBadge =
    eventCount > 1
      ? `<span style="position:absolute;top:-2px;right:-4px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--cluster-badge-bg);color:var(--cluster-badge-text);font-size:11px;line-height:18px;font-weight:700;text-align:center;box-sizing:border-box;">${Math.floor(eventCount)}</span>`
      : "";

  return new DivIcon({
    className: "",
    iconSize: [44, 44],
    iconAnchor: [22, 44],
    popupAnchor: [0, -40],
    html: `
      <span class="sr-only">${escapeHtml(label)}, highlighted</span>
      <div aria-hidden="true" style="position:relative;width:44px;height:44px;">
        <span class="pin-highlight-ring"></span>
        <img src="${withBasePath("/leaflet/pin.svg")}" alt="" style="position:relative;width:44px;height:44px;display:block;" />
        ${countBadge}
      </div>
    `,
  });
}

export function createMarkerIconWithCount(eventCount: number, label: string): DivIcon {
  const safeCount = Math.max(1, Math.floor(eventCount));

  return new DivIcon({
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -28],
    html: `
      <span class="sr-only">${escapeHtml(label)}</span>
      <div aria-hidden="true" style="position:relative;width:32px;height:32px;">
        <img src="${withBasePath("/leaflet/pin.svg")}" alt="" style="width:32px;height:32px;display:block;" />
        <span style="position:absolute;top:-4px;right:-6px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--cluster-badge-bg);color:var(--cluster-badge-text);font-size:10px;line-height:16px;font-weight:700;text-align:center;box-sizing:border-box;">
          ${safeCount}
        </span>
      </div>
    `,
  });
}
