import { selectLatestOwnedEventPosition } from "../db/queries/eventQueries";
import { type MapPosition, selectMapPosition } from "../db/queries/mapPositionQueries";
import { DEFAULT_PIN_ZOOM } from "./eventModel";

export async function getMapPositionForUser(userId: number): Promise<MapPosition | null> {
  const storedPosition = await selectMapPosition(userId);
  if (storedPosition) {
    return storedPosition;
  }

  const latestEvent = await selectLatestOwnedEventPosition(userId);
  return latestEvent ? { ...latestEvent, zoom: DEFAULT_PIN_ZOOM } : null;
}
