// Google Maps URL helpers shared by cards, the detail modal, map tooltips and the trip planner.

/** Official place-card search by name + district (opens reviews, photos, directions). */
export function placeUrl(dest) {
  return (
    dest.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${dest.name}, ${dest.district}, Sri Lanka`)}`
  );
}

/** Exact lat/lng pin. */
export function coordUrl(dest) {
  if (dest.googleMapsCoordUrl) return dest.googleMapsCoordUrl;
  const [lng, lat] = dest.coordinates;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

const MAX_WAYPOINTS = 9; // Google Maps URLs accept up to 9 intermediate waypoints

/**
 * Multi-stop directions URL:
 * https://www.google.com/maps/dir/?api=1&origin=...&destination=...&waypoints=a|b|c
 * Returns null when there are fewer than 2 stops.
 */
export function buildMultiStopUrl(stops) {
  if (!stops || stops.length < 2) return null;
  const pt = (s) => `${s.coordinates[1]},${s.coordinates[0]}`;
  const origin = stops[0];
  const destination = stops[stops.length - 1];
  const middle = stops.slice(1, -1).slice(0, MAX_WAYPOINTS);
  const params = [
    "api=1",
    `origin=${encodeURIComponent(pt(origin))}`,
    `destination=${encodeURIComponent(pt(destination))}`,
  ];
  if (middle.length) params.push(`waypoints=${middle.map((s) => encodeURIComponent(pt(s))).join("%7C")}`);
  params.push("travelmode=driving");
  return `https://www.google.com/maps/dir/?${params.join("&")}`;
}
