/**
 * GoCeylon — Multi-Stop & Round-Trip Route Planner Utility
 * Calculates real driving road routes, distance (km), duration, and travel days
 * connecting device GPS location through ordered destination stops.
 */

/** Haversine formula for straight-line distance in km between two [lng, lat] points */
export function haversineDistance([lng1, lat1], [lng2, lat2]) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Format driving duration in seconds into realistic Sri Lankan road time "Xh Ym",
 * applying a 1.25x multiplier for hill-country and coastal traffic.
 */
export function formatDriveTime(seconds) {
  const adjustedHours = (seconds / 3600) * 1.25;
  const hrs = Math.floor(adjustedHours);
  const mins = Math.round((adjustedHours - hrs) * 60);
  if (hrs === 0) return `${Math.max(1, mins)}m`;
  return `${hrs}h ${mins}m`;
}

/**
 * Calculate recommended trip days assuming ~2.5 hrs sightseeing per stop
 * and an 8-hour active travel day.
 */
export function calculateRecommendedDays(seconds, stopCount) {
  const adjustedDriveHours = (seconds / 3600) * 1.25;
  const totalActiveHours = adjustedDriveHours + stopCount * 2.5;
  return Math.max(1, Math.ceil(totalActiveHours / 8));
}

/**
 * Generate official Google Maps export URL:
 * - If includeReturn: origin=userLocation & destination=userLocation & waypoints=all_stops
 * - If !includeReturn: origin=userLocation & destination=last_stop & waypoints=intermediate_stops
 */
export function buildGoogleMapsUrl(userCoords, stops, includeReturn = false) {
  const [userLng, userLat] = userCoords;
  if (!stops || stops.length === 0) return '';

  if (includeReturn) {
    const waypoints = stops
      .map((s) => `${s.coordinates[1].toFixed(5)},${s.coordinates[0].toFixed(5)}`)
      .join('|');
    return `https://www.google.com/maps/dir/?api=1&origin=${userLat.toFixed(5)},${userLng.toFixed(5)}&destination=${userLat.toFixed(5)},${userLng.toFixed(5)}&waypoints=${encodeURIComponent(waypoints)}&travelmode=driving`;
  }

  // One-way multi-stop: Start -> Stop 1 -> ... -> Final Stop
  const lastStop = stops[stops.length - 1];
  const [lastLng, lastLat] = lastStop.coordinates;
  const intermediateStops = stops.slice(0, -1);
  const waypoints = intermediateStops
    .map((s) => `${s.coordinates[1].toFixed(5)},${s.coordinates[0].toFixed(5)}`)
    .join('|');

  const waypointsParam = waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : '';
  return `https://www.google.com/maps/dir/?api=1&origin=${userLat.toFixed(5)},${userLng.toFixed(5)}&destination=${lastLat.toFixed(5)},${lastLng.toFixed(5)}${waypointsParam}&travelmode=driving`;
}

export function buildGoogleMapsRoundTripUrl(userCoords, stops) {
  return buildGoogleMapsUrl(userCoords, stops, true);
}

/**
 * Fetch driving road geometry & metrics from OSRM with Haversine x 1.35 fallback.
 */
export async function fetchTripRoute(userCoords, tripStops, includeReturn = false) {
  if (!tripStops || tripStops.length === 0) return null;

  const startCoords =
    Array.isArray(userCoords) && userCoords.length === 2 && !isNaN(userCoords[0])
      ? [Number(userCoords[0]), Number(userCoords[1])]
      : [79.8612, 6.9271];

  const validStops = tripStops.filter(
    (s) => Array.isArray(s?.coordinates) && s.coordinates.length === 2
  );
  if (validStops.length === 0) return null;

  // Waypoints: if includeReturn, closed loop; else Start -> Stop 1 -> ... -> Final Stop
  const waypoints = includeReturn
    ? [startCoords, ...validStops.map((s) => s.coordinates), startCoords]
    : [startCoords, ...validStops.map((s) => s.coordinates)];

  const coordsString = waypoints.map((c) => `${c[0].toFixed(5)},${c[1].toFixed(5)}`).join(';');
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordsString}?overview=full&geometries=geojson`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6500);

    const res = await fetch(osrmUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const distanceKm = route.distance / 1000;
        const durationSec = route.duration;
        const recommendedDays = calculateRecommendedDays(durationSec, validStops.length);

        return {
          roadGeometry: route.geometry.coordinates,
          distanceKm,
          driveTimeFormatted: formatDriveTime(durationSec),
          recommendedDays,
          googleMapsUrl: buildGoogleMapsUrl(startCoords, validStops, includeReturn),
          isFallback: false,
        };
      }
    }
  } catch (err) {
    console.warn('OSRM routing request failed, falling back to Haversine calculation:', err);
  }

  // Automatic straight-line GeoJSON LineString fallback connecting all waypoints
  let straightKm = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    straightKm += haversineDistance(waypoints[i], waypoints[i + 1]);
  }
  const distanceKm = straightKm * 1.35;
  // Sri Lanka average road speed ~35 km/h
  const durationSec = (distanceKm / 35) * 3600;
  const recommendedDays = calculateRecommendedDays(durationSec, validStops.length);

  return {
    roadGeometry: waypoints,
    distanceKm,
    driveTimeFormatted: formatDriveTime(durationSec),
    recommendedDays,
    googleMapsUrl: buildGoogleMapsUrl(startCoords, validStops, includeReturn),
    isFallback: true,
  };
}

export const fetchRoundTripRoute = fetchTripRoute;
