import { selectLatestOwnedEventPosition } from "../db/queries/eventQueries";
import { type MapPosition, selectMapPosition, upsertMapPosition } from "../db/queries/mapPositionQueries";
import { isValidLatitude, isValidLongitude, isValidZoom } from "../utils/validators";
import { DEFAULT_PIN_ZOOM } from "./eventModel";
import { failure, type ServiceResult, success } from "./serviceResult";


export async function getMapPositionForUser(userId: number): Promise<MapPosition | null> {
  const storedPosition = await selectMapPosition(userId);
  if (storedPosition) {
    return storedPosition;
  }

  const latestEvent = await selectLatestOwnedEventPosition(userId);
  return latestEvent ? { ...latestEvent, zoom: DEFAULT_PIN_ZOOM } : null;
}

export async function saveMapPositionForUser(userId: number, position: MapPosition): Promise<ServiceResult<MapPosition>> {
  if (!isValidLatitude(position.lat) || !isValidLongitude(position.lng) || !isValidZoom(position.zoom)) {
    return failure(400, "INVALID_MAP_POSITION", "A valid latitude, longitude and zoom level are required.");
  }

  await upsertMapPosition(userId, position);
  return success(position);
}
