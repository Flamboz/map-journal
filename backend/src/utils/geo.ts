const EARTH_RADIUS_METERS = 6_371_000;
const METERS_PER_DEGREE_LATITUDE = 111_320;

type Point = { lat: number; lng: number };

function toRadians(value: number): number {
  return (value * Math.PI) / 180;
}

export function getDistanceMeters(pointA: Point, pointB: Point): number {
  const latitudeDelta = toRadians(pointB.lat - pointA.lat);
  const longitudeDelta = toRadians(pointB.lng - pointA.lng);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(pointA.lat)) * Math.cos(toRadians(pointB.lat)) * Math.sin(longitudeDelta / 2) ** 2;

  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getBoundingBox(center: Point, radiusMeters: number) {
  const latitudeDelta = radiusMeters / METERS_PER_DEGREE_LATITUDE;
  const cosineLatitude = Math.max(Math.abs(Math.cos(toRadians(center.lat))), 1e-6);
  const longitudeDelta = radiusMeters / (METERS_PER_DEGREE_LATITUDE * cosineLatitude);

  return {
    minLat: center.lat - latitudeDelta,
    maxLat: center.lat + latitudeDelta,
    minLng: center.lng - longitudeDelta,
    maxLng: center.lng + longitudeDelta,
  };
}
