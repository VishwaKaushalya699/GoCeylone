// Shared builder for the per-province destination files.
// Each province file lists compact rows; this module expands them into the full
// destination schema (links, images, defaults) so every entry is consistent.

export const H = "Heritage";
export const M = "Mountains & Mist";
export const B = "Beaches & Surf";
export const F = "Waterfalls";
export const S = "Wildlife & Safari";
export const P = "Culture & Parks";
export const A = "Adventure";

// Verified (HTTP 200, content-checked) Unsplash photo IDs, grouped by scenery.
const IMAGE_POOLS = {
  [H]: ["photo-1564760055775-d63b17a55c44", "photo-1562602833-0f4ab2fc46e3", "photo-1528181304800-259b08848526", "photo-1548013146-72479768bada", "photo-1544735716-392fe2489ffa"],
  [M]: ["photo-1500534314209-a25ddb2bd429", "photo-1470071459604-3b5ec3a7fe05", "photo-1469474968028-56623f02e42e", "photo-1506905925346-21bda4d32df4", "photo-1464822759023-fed622ff2c3b"],
  [B]: ["photo-1559494007-9f5847c49d94", "photo-1507525428034-b723cf961d3e", "photo-1519046904884-53103b34b206", "photo-1473116763249-2faaef81ccda", "photo-1518837695005-2083093ee35b"],
  [F]: ["photo-1433086966358-54859d0ed716", "photo-1432405972618-c60b0225b8f9", "photo-1441974231531-c6227db76b6e", "photo-1470071459604-3b5ec3a7fe05"],
  [S]: ["photo-1547721064-da6cfb341d50", "photo-1549366021-9f761d450615", "photo-1516426122078-c23e76319801", "photo-1503656142023-618e7d1f435a", "photo-1535083783855-76ae62b2914e"],
  [P]: ["photo-1593693397690-362cb9666fc2", "photo-1441974231531-c6227db76b6e", "photo-1439066615861-d1af74d74000", "photo-1501785888041-af3ef285b470", "photo-1601439678777-b2b3c56fa627"],
  [A]: ["photo-1502680390469-be75c86b636f", "photo-1507525428034-b723cf961d3e", "photo-1559494007-9f5847c49d94", "photo-1519046904884-53103b34b206"],
};

const DEFAULTS = {
  [H]: { difficulty: "Easy", estimatedDuration: "1–2 hours" },
  [M]: { difficulty: "Moderate", estimatedDuration: "Half day" },
  [B]: { difficulty: "Easy", estimatedDuration: "2–3 hours" },
  [F]: { difficulty: "Easy", estimatedDuration: "1–2 hours" },
  [S]: { difficulty: "Easy", estimatedDuration: "Half day" },
  [P]: { difficulty: "Easy", estimatedDuration: "1–2 hours" },
  [A]: { difficulty: "Moderate", estimatedDuration: "2–4 hours" },
};

const unsplash = (id) => `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function pickImages(category, id) {
  const pool = IMAGE_POOLS[category];
  const start = hash(id) % pool.length;
  return [0, 1, 2].map((i) => unsplash(pool[(start + i) % pool.length]));
}

export const mapsPlaceUrl = (name, district) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, ${district}, Sri Lanka`)}`;

export const mapsCoordUrl = (lat, lng) =>
  `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

/**
 * rows: [id, name, rating, category, lng, lat, tagline, description, bestTimeToVisit, extra?]
 * extra (optional): { difficulty, estimatedDuration, highlights }
 */
export function build(province, district, rows) {
  return rows.map(([id, name, rating, category, lng, lat, tagline, description, bestTimeToVisit, extra = {}]) => {
    const def = DEFAULTS[category];
    return {
      id,
      name,
      province,
      district,
      rating,
      coordinates: [lng, lat],
      category,
      tagline,
      description,
      bestTimeToVisit,
      difficulty: extra.difficulty ?? def?.difficulty ?? "Moderate",
      estimatedDuration: extra.estimatedDuration ?? def?.estimatedDuration ?? "2–3 hours",
      ...(extra.subcategory ? { subcategory: extra.subcategory } : {}),
      ...(extra.tags ? { tags: extra.tags } : {}),
      ...(extra.highlights ? { highlights: extra.highlights } : {}),
      images: pickImages(category, id),
      googleMapsUrl: mapsPlaceUrl(name, district),
      googleMapsCoordUrl: mapsCoordUrl(lat, lng),
    };
  });
}
