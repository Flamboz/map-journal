import { get, run } from "../sqlite";

export type MapPosition = {
  lat: number;
  lng: number;
  zoom: number;
};

export async function selectMapPosition(userId: number): Promise<MapPosition | null> {
  return get<MapPosition>("SELECT lat, lng, zoom FROM map_positions WHERE user_id = ?", [userId]);
}

export async function upsertMapPosition(userId: number, position: MapPosition): Promise<void> {
  await run(
    `INSERT OR REPLACE INTO map_positions (user_id, lat, lng, zoom, updated_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
    [userId, position.lat, position.lng, position.zoom],
  );
}
