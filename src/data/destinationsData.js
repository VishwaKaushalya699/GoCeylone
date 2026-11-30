// GoCeylon — Sri Lanka destinations master dataset.
// 220 places across all 9 Provinces and 25 Districts, assembled from the
// per-province modules in ./provinces/. Edit the province files, not this one.

import western from "./provinces/western.js";
import central from "./provinces/central.js";
import southern from "./provinces/southern.js";
import uva from "./provinces/uva.js";
import sabaragamuwa from "./provinces/sabaragamuwa.js";
import northWestern from "./provinces/northWestern.js";
import northCentral from "./provinces/northCentral.js";
import eastern from "./provinces/eastern.js";
import northern from "./provinces/northern.js";
import fetchedPhotos from "./fetchedDestinationPhotos.json" with { type: "json" };
import enrichedAbout from "./enrichedAboutDescriptions.json" with { type: "json" };

// ─── Local image overrides from /public/images/destinations/ ───────────
const localOverrides = (() => {
  const map = {};
  if (typeof import.meta !== "undefined" && typeof import.meta.glob === "function") {
    try {
      const files = import.meta.glob(
        [
          "/public/images/destinations/**/*.{jpg,jpeg,png,webp,avif}",
          "/public/images/destinations/*.{jpg,jpeg,png,webp,avif}",
        ],
        { eager: true, query: "?url", import: "default" }
      );
      for (const [filepath, url] of Object.entries(files)) {
        const matchSubdir = filepath.match(/\/destinations\/([^/]+)\//);
        const matchFile = filepath.match(/\/destinations\/([a-z0-9-]+?)(?:-\d+)?\.[a-z0-9]+$/i);
        const id = matchSubdir ? matchSubdir[1] : (matchFile ? matchFile[1] : null);
        if (id) {
          if (!map[id]) map[id] = [];
          const publicUrl = typeof url === "string" ? url.replace(/^\/public/, "") : filepath.replace(/^\/public/, "");
          map[id].push(publicUrl);
        }
      }
    } catch {
      // safe fallback
    }
  }
  return map;
})();

// ─── Verified Sri Lankan Category Fallback Covers ─────────────────────────────
export const CATEGORY_FALLBACK_COVERS = {
  'Heritage': '/images/categories/heritage.jpg',
  'Mountains & Mist': '/images/categories/mountains-mist.jpg',
  'Beaches & Surf': '/images/categories/beaches-surf.jpg',
  'Waterfalls': '/images/categories/waterfalls.jpg',
  'Wildlife & Safari': '/images/categories/wildlife-safari.jpg',
  'Culture & Parks': '/images/categories/culture-parks.jpg',
  'Hidden Gems': '/images/categories/hidden-gems.jpg',
  'Adventure': '/images/categories/beaches-surf.jpg',
};
export const DEFAULT_FALLBACK_COVER = '/images/categories/heritage.jpg';

function resolveImages(dest) {
  const local = localOverrides[dest.id] || [];
  const fetched = fetchedPhotos[dest.id] || [];

  // Priority: 1. Local overrides (/public/images/destinations/) -> 2. Verified authentic fetched photos
  const combined = [...local, ...fetched].filter(Boolean);
  const unique = Array.from(new Set(combined));
  if (unique.length > 0) {
    return unique.slice(0, 3);
  }

  // Fallback to verified category cover image so "Image preview unavailable" never appears
  const fallback = CATEGORY_FALLBACK_COVERS[dest.category] || DEFAULT_FALLBACK_COVER;
  return [fallback];
}

const rawDestinations = [
  ...western,
  ...central,
  ...southern,
  ...uva,
  ...sabaragamuwa,
  ...northWestern,
  ...northCentral,
  ...eastern,
  ...northern,
];

export const destinations = rawDestinations.map((d) => {
  const enriched = enrichedAbout[d.id];
  return {
    ...d,
    images: resolveImages(d),
    overview: enriched?.overview || d.description,
    whyVisit: enriched?.whyVisit || "",
    highlights: enriched?.highlights && enriched.highlights.length > 0 ? enriched.highlights : (d.highlights || []),
    description: enriched?.overview || d.description,
  };
});

// ─── Lookup tables ────────────────────────────────────────────────────────────

export const geoNameToProvince = {
  "Western Province": "Western",
  "Central Province": "Central",
  "Southern Province": "Southern",
  "Northern Province": "Northern",
  "Eastern Province": "Eastern",
  "North Western Province": "North Western",
  "North Central Province": "North Central",
  "Uva Province": "Uva",
  "Sabaragamuwa Province": "Sabaragamuwa",
};

export const provinceToGeoName = Object.fromEntries(
  Object.entries(geoNameToProvince).map(([k, v]) => [v, k])
);

export function normalizeDistrict(shapeName) {
  return shapeName?.replace(/ District$/, "") ?? shapeName;
}

export const provinces = [
  "Western", "Central", "Southern", "Northern", "Eastern",
  "North Western", "North Central", "Uva", "Sabaragamuwa",
];

export const categories = [
  "Heritage",
  "Mountains & Mist",
  "Beaches & Surf",
  "Waterfalls",
  "Wildlife & Safari",
  "Culture & Parks",
  "Adventure",
];

const count = (p) => destinations.filter((d) => d.province === p).length;

export const provinceData = {
  Western: {
    color: "#4F7EF7", destinationCount: count("Western"), capital: "Colombo",
    description: "Sri Lanka's most populated province, home to the capital Colombo, colonial heritage, resort beaches from Negombo to Kalutara, and the vibrant urban energy of the west coast.",
  },
  Central: {
    color: "#22C55E", destinationCount: count("Central"), capital: "Kandy",
    description: "The cool misty heart of Sri Lanka, with tea estates, cloud forests, Sigiriya's rock fortress, Horton Plains and the sacred city of Kandy.",
  },
  Southern: {
    color: "#F97316", destinationCount: count("Southern"), capital: "Galle",
    description: "UNESCO heritage at Galle Fort, world-class beaches from Hikkaduwa to Tangalle, leopard safaris at Yala and whale watching at Mirissa.",
  },
  Northern: {
    color: "#A855F7", destinationCount: count("Northern"), capital: "Jaffna",
    description: "A culturally distinct province of Hindu temples, colonial forts, sacred islands, untouched beaches and an extraordinary cuisine.",
  },
  Eastern: {
    color: "#06B6D4", destinationCount: count("Eastern"), capital: "Trincomalee",
    description: "Sri Lanka's adventure coast: pristine beaches, world-class surfing at Arugam Bay, Kumana's birdlife and the deep natural harbour of Trincomalee.",
  },
  "North Western": {
    color: "#EAB308", destinationCount: count("North Western"), capital: "Kurunegala",
    description: "Wilpattu's leopards, Kalpitiya's kitesurfing lagoon, dolphin watching, ancient rock fortresses and forest monasteries.",
  },
  "North Central": {
    color: "#EC4899", destinationCount: count("North Central"), capital: "Anuradhapura",
    description: "The ancient heartland: the UNESCO cities of Anuradhapura and Polonnaruwa, 2,500 years of archaeology and Minneriya's elephant gathering.",
  },
  Uva: {
    color: "#14B8A6", destinationCount: count("Uva"), capital: "Badulla",
    description: "Dramatic highlands of gorges, thundering waterfalls, the Nine Arches Bridge at Ella, Lipton's Seat and sacred Kataragama.",
  },
  Sabaragamuwa: {
    color: "#F43F5E", destinationCount: count("Sabaragamuwa"), capital: "Ratnapura",
    description: "Adam's Peak pilgrimage, Sinharaja rainforest, Udawalawe elephants, Bambarakanda Falls and the gem city of Ratnapura.",
  },
};
