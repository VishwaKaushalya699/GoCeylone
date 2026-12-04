import { useState, useEffect, useRef, useCallback } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { LocateFixed, Loader2, Plus, Minus } from 'lucide-react';
import MapLayerSwitcher from './MapLayerSwitcher';
import { destinations as allDestinations } from '../../data/destinationsData';
import provincesBundledUrl from '../../data/sriLankaProvinces.geojson?url';
import districtsBundledUrl from '../../data/sriLankaDistricts.geojson?url';

// Explicitly register MapLibre GL v6+ ESM worker URL so Vite bundles it into dist/assets in production.
try {
  if (maplibreWorkerUrl && typeof maplibregl.setWorkerUrl === 'function') {
    maplibregl.setWorkerUrl(maplibreWorkerUrl);
  }
} catch (err) {
  console.warn('[GoCeylon] MapLibre worker initialization warning:', err);
}

// Offline-safe fallback style (no external tiles) used if the remote basemap fails to load.
const FALLBACK_STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'fallback-bg', type: 'background', paint: { 'background-color': '#0a1628' } }],
};

// ─── Basemap styles ───────────────────────────────────────────────────────────
const BASEMAP_STYLES = {
  dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  voyager: 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
  satellite: {
    version: 8,
    sources: {
      esri: {
        type: 'raster',
        tiles: [
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        ],
        tileSize: 256,
      },
    },
    layers: [{ id: 'esri-satellite', type: 'raster', source: 'esri' }],
  },
};

// ─── Province → Districts mapping (using GeoJSON shapeName values) ────────────
const provinceToDistricts = {
  'Western Province':       ['Colombo District', 'Gampaha District', 'Kalutara District'],
  'Central Province':       ['Kandy District', 'Matale District', 'Nuwara Eliya District'],
  'Southern Province':      ['Galle District', 'Matara District', 'Hambantota District'],
  'Northern Province':      ['Jaffna District', 'Kilinochchi District', 'Mannar District', 'Mullaitivu District', 'Vavuniya District'],
  'Eastern Province':       ['Ampara District', 'Batticaloa District', 'Trincomalee District'],
  'North Western Province': ['Kurunegala District', 'Puttalam District'],
  'North Central Province': ['Anuradhapura District', 'Polonnaruwa District'],
  'Uva Province':           ['Badulla District', 'Monaragala District'],
  'Sabaragamuwa Province':  ['Ratnapura District', 'Kegalle District'],
};

// ─── Guaranteed 100% Zero-Fail Bounds for all 9 Provinces ──────────────────────
const PROVINCE_BOUNDS = {
  western: [[79.80, 6.45], [80.32, 7.36]],
  central: [[80.32, 6.75], [81.02, 7.62]],
  southern: [[79.98, 5.90], [81.68, 6.52]],
  northern: [[79.52, 8.55], [80.85, 9.85]],
  eastern: [[80.85, 6.45], [81.90, 8.95]],
  'north western': [[79.72, 7.22], [80.58, 8.55]],
  'northwestern': [[79.72, 7.22], [80.58, 8.55]],
  'north-western': [[79.72, 7.22], [80.58, 8.55]],
  'north central': [[79.95, 7.68], [81.35, 8.95]],
  'northcentral': [[79.95, 7.68], [81.35, 8.95]],
  'north-central': [[79.95, 7.68], [81.35, 8.95]],
  uva: [[80.72, 6.22], [81.68, 7.55]],
  sabaragamuwa: [[80.12, 6.28], [80.92, 7.42]],
};

// ─── Guaranteed 100% Zero-Fail Bounds for all 25 Districts ─────────────────────
const DISTRICT_BOUNDS = {
  jaffna: [[79.65, 9.46], [80.62, 9.84]],
  kilinochchi: [[79.97, 9.21], [80.62, 9.69]],
  mannar: [[79.68, 8.52], [80.40, 9.24]],
  mullaitivu: [[80.18, 8.94], [80.96, 9.46]],
  vavuniya: [[80.17, 8.55], [80.79, 9.13]],
  galle: [[79.99, 5.96], [80.50, 6.44]],
  hambantota: [[80.61, 5.97], [81.71, 6.58]],
  matara: [[80.38, 5.92], [80.72, 6.40]],
  ampara: [[80.98, 6.51], [81.88, 7.74]],
  anuradhapura: [[79.95, 7.82], [80.99, 8.92]],
  badulla: [[80.78, 6.54], [81.27, 7.62]],
  batticaloa: [[81.22, 7.40], [81.81, 8.27]],
  monaragala: [[80.83, 6.30], [81.64, 7.46]],
  polonnaruwa: [[80.75, 7.65], [81.34, 8.35]],
  colombo: [[79.82, 6.72], [80.22, 6.98]],
  gampaha: [[79.82, 6.91], [80.21, 7.33]],
  kalutara: [[79.89, 6.32], [80.38, 6.82]],
  kegalle: [[80.15, 6.83], [80.55, 7.40]],
  kurunegala: [[79.90, 7.26], [80.58, 8.20]],
  puttalam: [[79.69, 7.27], [80.15, 8.57]],
  ratnapura: [[80.18, 6.23], [80.95, 6.93]],
  kandy: [[80.42, 6.94], [81.02, 7.49]],
  matale: [[80.50, 7.38], [80.99, 8.01]],
  'nuwara eliya': [[80.43, 6.75], [80.97, 7.27]],
  'nuwaraeliya': [[80.43, 6.75], [80.97, 7.27]],
  trincomalee: [[80.75, 8.15], [81.41, 8.99]],
};

// ─── Province & District normalization helpers ──────────────────────────────
export const normalizeProvince = (name) =>
  (name || '').replace(/province/gi, '').trim().toLowerCase();

export const normalizeDistrict = (name) =>
  (name || '').replace(/district/gi, '').trim().toLowerCase();

// ─── Normalization & Filter helpers for boundaries ───────────────────────────
function normalizeProvinceName(name) {
  if (!name) return '';
  const clean = String(name).replace(/province/gi, '').trim();
  return clean ? `${clean} Province` : '';
}

function normalizeDistrictName(name) {
  if (!name) return '';
  const clean = String(name).replace(/district/gi, '').trim();
  return clean ? `${clean} District` : '';
}

function getProvinceHoverOpacity(hoveredProvince) {
  const norm = normalizeProvinceName(hoveredProvince);
  if (!norm) return 0.002;
  return ['case', ['==', ['get', 'shapeName'], norm], 0.06, 0.002];
}

function getDistrictHoverOpacity(hoveredDistrict) {
  const norm = normalizeDistrictName(hoveredDistrict);
  if (!norm) return 0.002;
  return ['case', ['==', ['get', 'shapeName'], norm], 0.06, 0.002];
}

function getProvinceHighlightFilter(selectedProvince, hoveredProvince) {
  const normSel = normalizeProvinceName(selectedProvince);
  const normHov = normalizeProvinceName(hoveredProvince);
  const active = [normSel, normHov].filter(Boolean);
  return active.length > 0
    ? ['in', ['get', 'shapeName'], ['literal', active]]
    : ['==', '1', '0'];
}

function getDistrictHighlightFilter(selectedDistrict, hoveredDistrict) {
  const normSel = normalizeDistrictName(selectedDistrict);
  const normHov = normalizeDistrictName(hoveredDistrict);
  const active = [normSel, normHov].filter(Boolean);
  return active.length > 0
    ? ['in', ['get', 'shapeName'], ['literal', active]]
    : ['==', '1', '0'];
}

// ─── Category colours for destination markers ─────────────────────────────────
const CATEGORY_COLORS = {
  'Heritage':          '#f59e0b',
  'Mountains & Mist':  '#8b5cf6',
  'Beaches & Surf':    '#06b6d4',
  'Waterfalls':        '#3b82f6',
  'Wildlife & Safari': '#10b981',
  'Hidden Gems':       '#ec4899',
  'Culture & Parks':   '#22c55e',
  'Adventure':         '#06b6d4',
};

const SURFING_PIN_SVG = `<svg class="w-5 h-5 text-cyan-300 drop-shadow-[0_0_8px_rgba(6,182,212,0.9)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19c2.5-2 5-3 7.5-3 3 0 4.5 1.5 7 1.5 2 0 3.5-1 5.5-2.5"/><path d="M2 15c2-2 4.5-3 7-3 2.5 0 4 1.5 6.5 1.5 2.5 0 4.5-1.5 6.5-3.5"/><path d="M15 7.5c-1.2-1.8-3.5-2.5-5.5-1.8-2 0.7-3.2 2.5-3 4.5"/><path d="M8.5 15.5l7-9c1-1.3 2.6-1.6 3.5-.7.9.9.6 2.5-.7 3.5l-7 9c-.8 1-2 1.2-2.7.5s-.7-1.8-.1-2.6z" fill="currentColor" fill-opacity="0.35"/><line x1="8.5" y1="16" x2="18.5" y2="6" stroke-width="1.3" opacity="0.85"/></svg>`;

const CATEGORY_ICONS = {
  'Heritage':          '🏛️',
  'Mountains & Mist':  '🏔️',
  'Beaches & Surf':    '🌊',
  'Waterfalls':        '💧',
  'Wildlife & Safari': '🦁',
  'Hidden Gems':       '💎',
  'Culture & Parks':   '🌿',
  'Adventure':         SURFING_PIN_SVG,
};

// ─── Inject pulse CSS once ────────────────────────────────────────────────────
let pulseCssInjected = false;
function ensurePulseCSS() {
  if (pulseCssInjected) return;
  pulseCssInjected = true;
  const style = document.createElement('style');
  style.textContent = `
    @keyframes markerPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(6,182,212,0.8), 0 4px 20px rgba(0,0,0,0.5); }
      50%      { box-shadow: 0 0 0 14px rgba(6,182,212,0), 0 4px 20px rgba(0,0,0,0.5); }
    }
    .dest-marker-inner {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background: rgba(10, 10, 20, 0.75);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      border: 3px solid var(--marker-color, #06b6d4);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      transform-origin: center center;
      position: relative;
      user-select: none;
    }
    .dest-marker-inner.compact {
      width: 38px;
      height: 38px;
      font-size: 15px;
      border-width: 2px;
    }
    .dest-marker-inner.pulsing {
      animation: markerPulse 1.6s ease-in-out infinite;
    }

    .trip-stop-badge {
      position: absolute;
      top: -7px;
      right: -7px;
      min-width: 22px;
      height: 22px;
      padding: 0 4px;
      border-radius: 9999px;
      background: linear-gradient(135deg, #fbbf24, #f59e0b);
      border: 2px solid #ffffff;
      color: #0b0f19;
      font-size: 11px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.5), 0 0 10px rgba(251,191,36,0.6);
      z-index: 10;
      pointer-events: none;
    }
    .dest-marker.compact .trip-stop-badge {
      top: -5px;
      right: -5px;
      min-width: 18px;
      height: 18px;
      font-size: 10px;
    }

    .dest-tooltip {
      pointer-events: none;
    }
    .area-tooltip,
    .pin-popup {
      pointer-events: none !important;
    }
    .area-tooltip {
      z-index: 25 !important;
    }
    .pin-popup {
      z-index: 50 !important;
    }
    .area-tooltip .maplibregl-popup-content,
    .pin-popup .maplibregl-popup-content,
    .dest-tooltip .maplibregl-popup-content {
      background: transparent !important;
      padding: 0 !important;
      border: none !important;
      box-shadow: none !important;
      pointer-events: none !important;
      user-select: none !important;
    }
    .area-tooltip .maplibregl-popup-tip,
    .pin-popup .maplibregl-popup-tip,
    .dest-tooltip .maplibregl-popup-tip {
      display: none !important;
    }

    .futuristic-blue-glass {
      background: linear-gradient(
        135deg,
        rgba(29, 98, 196, 0.42) 0%,
        rgba(10, 32, 74, 0.50) 50%,
        rgba(14, 116, 194, 0.38) 100%
      );
      backdrop-filter: blur(28px) saturate(195%) brightness(1.06);
      -webkit-backdrop-filter: blur(28px) saturate(195%) brightness(1.06);
      border: 1px solid rgba(125, 211, 252, 0.52);
      box-shadow:
        0 20px 50px rgba(2, 8, 24, 0.65),
        0 0 28px rgba(56, 189, 248, 0.24),
        inset 0 1px 1px 0 rgba(224, 242, 254, 0.55),
        inset 0 -1px 1px 0 rgba(56, 189, 248, 0.22);
    }
    .pin-popup-card {
      display: flex;
      flex-direction: column;
    }
    .pin-eyebrow {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #34d399;
      margin-bottom: 4px;
    }
    .pin-header-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .pin-title {
      font-size: 14px;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.35;
    }
    .pin-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .pin-rating {
      font-size: 11px;
      font-weight: 700;
      color: #fbbf24;
      background: rgba(245, 158, 11, 0.15);
      border: 1px solid rgba(245, 158, 11, 0.3);
      padding: 2px 6px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .pin-category {
      font-size: 10px;
      font-weight: 500;
      color: #cbd5e1;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.1);
      padding: 2px 6px;
      border-radius: 6px;
      white-space: nowrap;
    }
    .pin-desc {
      font-size: 12px;
      color: #cbd5e1;
      line-height: 1.625;
      margin-top: 6px;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .pin-footer-hint {
      font-size: 10px;
      color: #94a3b8;
      margin-top: 8px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      padding-top: 6px;
    }
  `;
  document.head.appendChild(style);
}

const MAX_SEARCH_PINS = 120;

// ─── Verified Sri Lankan category fallback covers ─────────────────────────────
const CATEGORY_COVERS = {
  'Heritage': '/images/categories/heritage.jpg',
  'Mountains & Mist': '/images/categories/mountains-mist.jpg',
  'Beaches & Surf': '/images/categories/beaches-surf.jpg',
  'Waterfalls': '/images/categories/waterfalls.jpg',
  'Wildlife & Safari': '/images/categories/wildlife-safari.jpg',
  'Culture & Parks': '/images/categories/culture-parks.jpg',
  'Hidden Gems': '/images/categories/hidden-gems.jpg',
  'Adventure': '/images/categories/beaches-surf.jpg',
};
const DEFAULT_FALLBACK_COVER = '/images/categories/heritage.jpg';

function getCategoryFallback(category) {
  return CATEGORY_COVERS[category] || DEFAULT_FALLBACK_COVER;
}

function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Compute live preview data per province / district: total count, avg rating, and top 3 highest-rated spots
function summarise(list) {
  const totalDestinations = list.length;
  const avg = totalDestinations ? list.reduce((s, d) => s + (d.rating || 0), 0) / totalDestinations : 0;
  const avgRating = avg ? avg.toFixed(1) : '0.0';
  const topThree = [...list].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3);
  return { totalDestinations, avgRating, topThree };
}

const AREA_STATS = (() => {
  const byProvince = {};
  const byDistrict = {};
  allDestinations.forEach((d) => {
    (byProvince[d.province] ||= []).push(d);
    (byDistrict[d.district] ||= []).push(d);
  });
  const out = {};
  Object.entries(byProvince).forEach(([k, v]) => (out[`${k} Province`] = summarise(v)));
  Object.entries(byDistrict).forEach(([k, v]) => (out[`${k} District`] = summarise(v)));
  return out;
})();

function getAreaStats(shapeName) {
  if (AREA_STATS[shapeName]) return AREA_STATS[shapeName];
  const normName = shapeName.replace(/ (Province|District)$/, '');
  const matches = allDestinations.filter(
    (d) => d.province === normName || d.district === normName ||
           `${d.province} Province` === shapeName || `${d.district} District` === shapeName
  );
  return summarise(matches);
}

function areaTooltipHtml(shapeName) {
  const s = getAreaStats(shapeName);
  const totalDestinations = s?.totalDestinations ?? 0;
  const avgRating = s?.avgRating ?? '0.0';
  const topThree = s?.topThree ?? [];
  const isDistrict = shapeName.endsWith(' District');
  const areaType = isDistrict ? 'district' : 'province';

  const topRowsHtml = topThree.map((dest) => {
    const fallbackUrl = getCategoryFallback(dest.category);
    const imgUrl = dest.images?.[0] || dest.image || fallbackUrl;
    const ratingText = dest.rating != null ? `★ ${Number(dest.rating).toFixed(1)}` : '';
    const briefText = dest.district
      ? `${dest.district} • ${dest.category || 'Must-see'}`
      : (dest.category || dest.tagline || 'Must-see');

    return (
      `<div class="flex items-center gap-2.5 p-1.5 rounded-xl bg-sky-950/30 backdrop-blur-sm border border-sky-400/20">` +
        `<img ` +
          `src="${escapeHtml(imgUrl)}" ` +
          `alt="${escapeHtml(dest.name)}" ` +
          `class="w-11 h-11 rounded-lg object-cover shrink-0 border border-sky-400/30 bg-slate-900 shadow-sm" ` +
          `onerror="this.onerror=null;this.src='${fallbackUrl}';" ` +
          `loading="lazy" ` +
        `/>` +
        `<div class="flex-1 min-w-0">` +
          `<div class="text-xs font-semibold text-white truncate drop-shadow-sm">${escapeHtml(dest.name)}</div>` +
          `<div class="text-[11px] text-sky-200/70 truncate mt-0.5">${escapeHtml(briefText)}</div>` +
        `</div>` +
        (ratingText ? `<div class="text-[11px] font-bold text-amber-300 shrink-0 ml-1 drop-shadow-sm">${ratingText}</div>` : '') +
      `</div>`
    );
  }).join('');

  return (
    `<div class="futuristic-blue-glass w-[310px] p-3.5 rounded-2xl pointer-events-none select-none text-white flex flex-col">` +
      `<div class="text-[15px] font-bold text-white tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">${escapeHtml(shapeName)}</div>` +
      `<div class="flex items-center gap-2 mt-1.5 mb-3">` +
        `<div class="px-2.5 py-1 rounded-lg bg-sky-400/20 border border-sky-400/50 text-sky-200 text-xs font-bold flex items-center gap-1.5 shadow-[0_0_12px_rgba(56,189,248,0.25)]">` +
          `<svg class="w-3.5 h-3.5 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">` +
            `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>` +
            `<circle cx="12" cy="10" r="3"/>` +
          `</svg>` +
          `<span>${totalDestinations} Destinations</span>` +
        `</div>` +
        `<div class="px-2.5 py-1 rounded-lg bg-amber-400/20 border border-amber-400/45 text-amber-200 text-xs font-semibold shadow-[0_0_10px_rgba(251,191,36,0.2)]">` +
          `★ ${avgRating} avg` +
        `</div>` +
      `</div>` +
      (topThree.length > 0 ? (
        `<div class="text-[10px] font-semibold uppercase tracking-wider text-sky-300/80 mb-1.5">TOP RATED HIGHLIGHTS</div>` +
        `<div class="space-y-1.5 flex flex-col gap-1.5">${topRowsHtml}</div>`
      ) : '') +
      `<div class="mt-2.5 pt-2 border-t border-sky-400/25 text-[10px] text-sky-200/75 flex items-center justify-between">` +
        `<span>Click ${areaType} to explore all ${totalDestinations} spots</span>` +
        `<span class="text-sky-300">→</span>` +
      `</div>` +
    `</div>`
  );
}

// ─── Cached GeoJSON ───────────────────────────────────────────────────────────
let provincesCache = null;
let districtsCache = null;

// Fetch GeoJSON from /public first, then fall back to the copy bundled by Vite.
// Guards against Vercel returning index.html (SPA rewrite) instead of JSON.
async function fetchGeoJson(primaryUrl, bundledUrl) {
  for (const url of [primaryUrl, bundledUrl]) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      if (data && Array.isArray(data.features)) return data;
    } catch {
      // try next source
    }
  }
  return { type: 'FeatureCollection', features: [] };
}

async function loadProvinces() {
  if (provincesCache) return provincesCache;
  const data = await fetchGeoJson('/data/sriLankaProvinces.geojson', provincesBundledUrl);
  if (data.features.length > 0) provincesCache = data;
  return data;
}

async function loadDistricts() {
  if (districtsCache) return districtsCache;
  const data = await fetchGeoJson('/data/sriLankaDistricts.geojson', districtsBundledUrl);
  if (data.features.length > 0) districtsCache = data;
  return data;
}

function getFeatureBounds(feature) {
  if (!feature?.geometry) return null;
  const bounds = new maplibregl.LngLatBounds();
  const coords = feature.geometry.coordinates;
  function extendAll(item) {
    if (!item) return;
    if (typeof item[0] === 'number' && typeof item[1] === 'number') {
      bounds.extend(item);
    } else if (Array.isArray(item)) {
      for (let i = 0; i < item.length; i++) extendAll(item[i]);
    }
  }
  extendAll(coords);
  return bounds.isEmpty() ? null : bounds;
}

// Zoom-responsive scaling for destination markers
function getMarkerScale(zoom, isTrip) {
  if (zoom < 8.2) {
    return isTrip ? 0.75 : 0.55;
  }
  if (zoom < 10.5) {
    return 0.8;
  }
  return 1;
}

// ─── 3D Globe Projection & Space Atmosphere Setup ────────────────────────────
function applyGlobeAndSky(map) {
  if (!map) return;
  try {
    if (typeof map.setProjection === 'function') {
      map.setProjection({ type: 'globe' });
    }
  } catch (err) {
    console.warn('MapLibre setProjection warning:', err);
  }
  try {
    if (typeof map.setSky === 'function') {
      map.setSky({
        'sky-color': '#03060c',
        'horizon-color': '#1e3a8a',
        'fog-color': '#03060c',
        'sky-horizon-blend': 0.8,
        'horizon-fog-blend': 0.8,
        'fog-ground-blend': 0.5,
        'atmosphere-blend': 0.9,
      });
    }
  } catch (err) {
    console.warn('MapLibre setSky warning:', err);
  }
}

export default function SriLankaMap({
  cameraFocus,
  selectedProvince,
  selectedDistrict,
  selectedDestination,
  hoveredProvince,
  hoveredDistrict,
  onProvinceClick,
  onDistrictClick,
  onDestinationClick,
  onProvinceHover,
  onDistrictHover,
  tripRoute,
  tripStops = [],
  userLocation,
  onUserLocationChange,
  fitRouteTrigger = 0,
  resetTrigger = 0,
  isRouteVisible = true,
  _onToggleRouteVisibility,
  basemapStyle = 'dark',
  onBasemapStyleChange,
  filteredDestinations = [],
  searchActive = false,
}) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const tooltipRef = useRef(null);
  const areaTooltipRef = useRef(null);
  const isHoveringPinRef = useRef(false);

  // English-only hover tooltip for provinces/districts (name, count, ratings, top 3 highlights)
  function showAreaTooltip(map, lngLat, shapeName) {
    if (isHoveringPinRef.current || isHoveringMarkerRef.current || (map?.getZoom?.() ?? 7) < 5.5) {
      hideAreaTooltip();
      return;
    }
    ensurePulseCSS();
    if (!areaTooltipRef.current) {
      areaTooltipRef.current = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 18,
        className: 'dest-tooltip area-tooltip',
        maxWidth: '340px',
      });
    }
    const tip = areaTooltipRef.current;
    if (tip._shapeName !== shapeName) {
      tip.setHTML(areaTooltipHtml(shapeName));
      tip._shapeName = shapeName;
    }
    tip.setLngLat(lngLat);
    if (!tip.isOpen()) tip.addTo(map);
  }
  function hideAreaTooltip() {
    areaTooltipRef.current?.remove();
  }

  // ─── Dynamic zoom scaling & globe decluttering for destination pins ──────────
  const [showLocationGuide, setShowLocationGuide] = useState(true);
  const [isGlobeZoom, setIsGlobeZoom] = useState(true);
  const [hoveredProvinceState, setHoveredProvinceState] = useState(hoveredProvince || null);
  const isHoveringMarkerRef = useRef(false);
  const leaveProvinceTimeoutRef = useRef(null);
  const lastMousePointRef = useRef(null);

  useEffect(() => {
    setHoveredProvinceState(hoveredProvince || null);
    hoveredProvinceRef.current = hoveredProvince || null;
  }, [hoveredProvince]);

  const updateMarkerScales = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const zoom = map.getZoom();
    const isGlobeView = zoom < 5.5;
    setIsGlobeZoom(isGlobeView);

    markersRef.current.forEach((marker) => {
      const el = marker.getElement();
      if (!el) return;

      if (isGlobeView) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
      }
      el.style.transition = 'opacity 200ms ease-out';

      const inner = el.querySelector('.dest-marker-inner');
      if (!inner) return;
      const isTrip = el.dataset.isTripStop === 'true' && isRouteVisibleRef.current;
      const scale = getMarkerScale(zoom, isTrip);
      inner.dataset.baseScale = scale;
      if (!el.matches(':hover')) {
        inner.style.transform = `scale(${scale})`;
      }
    });

    if (userLocationMarkerRef.current) {
      const uEl = userLocationMarkerRef.current.getElement();
      if (uEl) {
        uEl.style.opacity = isGlobeView ? '0' : '1';
        uEl.style.pointerEvents = isGlobeView ? 'none' : 'auto';
        uEl.style.transition = 'opacity 200ms ease-out';
      }
    }

    if (isGlobeView) {
      tooltipRef.current?.remove();
      userLocationPopupRef.current?.remove();
      areaTooltipRef.current?.remove();
    }
  }, []);

  // ─── User location & toast state ──────────────────────────────────────────
  const [isLocating, setIsLocating] = useState(false);
  const [toast, setToast] = useState(null); // { message, type: 'error' | 'info' }
  const toastTimeoutRef = useRef(null);
  const userLocationMarkerRef = useRef(null);
  const userLocationPopupRef = useRef(null);
  const watchIdRef = useRef(null);

  const showToast = useCallback((message, duration = 4000, type = 'error') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ message, type });
    toastTimeoutRef.current = setTimeout(() => {
      setToast(null);
      toastTimeoutRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  // Update or create dedicated pulsing blue user location marker
  const updateOrCreateUserMarker = useCallback((map, coords, labelText) => {
    if (!map || !coords || coords.length !== 2) return;
    const isGlobeView = (map?.getZoom?.() ?? 7) < 5.5;

    if (userLocationMarkerRef.current) {
      // Re-attach marker to map if detached (e.g. after setStyle)
      if (!userLocationMarkerRef.current.getElement()?.parentElement) {
        userLocationMarkerRef.current.addTo(map);
      }
      userLocationMarkerRef.current.setLngLat(coords);
      const uEl = userLocationMarkerRef.current.getElement();
      if (uEl) {
        uEl.style.opacity = isGlobeView ? '0' : '1';
        uEl.style.pointerEvents = isGlobeView ? 'none' : 'auto';
        uEl.style.transition = 'opacity 200ms ease-out';
      }
      const dotEl = userLocationMarkerRef.current.getElement()?.querySelector('[role="button"]');
      if (dotEl) dotEl._coords = coords;
      if (userLocationPopupRef.current) {
        userLocationPopupRef.current
          .setLngLat(coords)
          .setHTML(
            `<div class="futuristic-blue-glass px-3 py-1.5 text-xs font-semibold text-sky-200 rounded-xl whitespace-nowrap shadow-lg flex items-center gap-1.5"><span>📍</span><span>${labelText}</span></div>`
          );
      }
    } else {
      // 96px x 96px wrapper centered on coords; pointer-events-none allows map dragging underneath
      const el = document.createElement('div');
      el.className = 'user-location-marker relative flex items-center justify-center w-24 h-24 pointer-events-none';
      el.style.opacity = isGlobeView ? '0' : '1';
      el.style.pointerEvents = isGlobeView ? 'none' : 'auto';
      el.style.transition = 'opacity 200ms ease-out';

      // 3 Staggered Infinite Radar Rings (Triple-Wave Sonar Effect)
      const delays = ['0s', '0.8s', '1.6s'];
      delays.forEach((delay) => {
        const ring = document.createElement('span');
        ring.className = 'absolute inset-0 rounded-full border-2 border-sky-400/80 bg-sky-400/15 animate-gps-ring pointer-events-none';
        ring.style.animationDelay = delay;
        el.appendChild(ring);
      });

      // Crisp enlarged solid cyan/blue GPS core dot (16px) with glowing aura
      const dot = document.createElement('div');
      dot.className = 'relative z-10 inline-flex rounded-full w-4 h-4 bg-sky-400 border-[2.5px] border-white shadow-[0_0_18px_rgba(56,189,248,0.95)] pointer-events-auto cursor-pointer';
      dot.setAttribute('role', 'button');
      dot.setAttribute('aria-label', labelText);
      dot.setAttribute('tabindex', '0');
      dot._coords = coords;
      el.appendChild(dot);

      const popup = new maplibregl.Popup({
        offset: 14,
        closeButton: false,
        closeOnClick: false,
        className: 'dest-tooltip pin-popup',
      }).setHTML(
        `<div class="futuristic-blue-glass px-3 py-1.5 text-xs font-semibold text-sky-200 rounded-xl whitespace-nowrap shadow-lg flex items-center gap-1.5"><span>📍</span><span>${labelText}</span></div>`
      );

      dot.addEventListener('mouseenter', (e) => {
        e.stopPropagation();
        popup.setLngLat(dot._coords || coords).addTo(map);
      });
      dot.addEventListener('mouseleave', (e) => {
        e.stopPropagation();
        popup.remove();
      });
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        if (popup.isOpen()) {
          popup.remove();
        } else {
          popup.setLngLat(dot._coords || coords).addTo(map);
        }
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(coords)
        .addTo(map);

      userLocationMarkerRef.current = marker;
      userLocationPopupRef.current = popup;
    }
  }, []);

  // Frame the entire island of Sri Lanka across the full viewport
  const flyToFullSriLanka = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [79.45, 5.85], // South-West Sri Lanka
        [81.95, 9.90], // North-East Sri Lanka
      ],
      {
        padding: { top: 80, bottom: 80, left: 60, right: 60 },
        pitch: 25,
        bearing: 0,
        duration: 1800,
      }
    );
  }, []);

  // Dual Network Fallback for sandboxed previews / denied permissions
  const fetchIpFallbackLocation = useCallback(async () => {
    const map = mapRef.current;

    // 1. Primary Fallback: ipwho.is
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://ipwho.is/', { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        if (
          data &&
          data.success &&
          typeof data.longitude === 'number' &&
          typeof data.latitude === 'number'
        ) {
          const coords = [data.longitude, data.latitude];
          onUserLocationChange?.(coords);
          if (map) {
            updateOrCreateUserMarker(map, coords, 'You are here (Network Location)');
            flyToFullSriLanka();
          }
          showToast('Using network location — open in Chrome for exact GPS', 3000, 'info');
          setIsLocating(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Primary IP fallback failed, trying secondary fallback:', err);
    }

    // 2. Secondary Fallback: geojs.io
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: controller.signal });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const lng = parseFloat(data.longitude);
        const lat = parseFloat(data.latitude);
        if (!isNaN(lng) && !isNaN(lat)) {
          const coords = [lng, lat];
          onUserLocationChange?.(coords);
          if (map) {
            updateOrCreateUserMarker(map, coords, 'You are here (Network Location)');
            flyToFullSriLanka();
          }
          showToast('Using network location — open in Chrome for exact GPS', 3000, 'info');
          setIsLocating(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Secondary IP fallback failed:', err);
    }

    showToast('Location access denied. Framing Sri Lanka overview.', 4000, 'error');
    setIsLocating(false);
    flyToFullSriLanka();
  }, [flyToFullSriLanka, onUserLocationChange, showToast, updateOrCreateUserMarker]);

  const handleLocateUser = useCallback(() => {
    // Immediate visual feedback state & dismiss onboarding card
    setIsLocating(true);
    setShowLocationGuide(false);

    if (!navigator?.geolocation?.getCurrentPosition) {
      fetchIpFallbackLocation();
      return;
    }

    const geoOptions = { enableHighAccuracy: true, timeout: 5000, maximumAge: 5000 };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const { longitude, latitude } = pos.coords;
        const coords = [longitude, latitude];
        onUserLocationChange?.(coords);
        const map = mapRef.current;
        if (map) {
          updateOrCreateUserMarker(map, coords, 'You are here');
          flyToFullSriLanka();
        }

        // Start / update continuous tracking watchPosition
        if (navigator.geolocation.watchPosition) {
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
          }
          watchIdRef.current = navigator.geolocation.watchPosition(
            (watchPos) => {
              const liveCoords = [watchPos.coords.longitude, watchPos.coords.latitude];
              onUserLocationChange?.(liveCoords);
              const m = mapRef.current;
              if (m) {
                updateOrCreateUserMarker(m, liveCoords, 'You are here');
              }
            },
            (watchErr) => {
              console.warn('Live watchPosition error:', watchErr);
            },
            geoOptions
          );
        }
      },
      (err) => {
        console.warn('getCurrentPosition error/timeout, falling back to IP:', err);
        fetchIpFallbackLocation();
      },
      geoOptions
    );
  }, [fetchIpFallbackLocation, flyToFullSriLanka, onUserLocationChange, updateOrCreateUserMarker]);
  const isStyleLoadedRef = useRef(false);

  // Track latest prop values in refs so event handlers always see current values
  const searchActiveRef = useRef(searchActive);
  searchActiveRef.current = searchActive;
  const selectedProvinceRef = useRef(selectedProvince);
  const selectedDistrictRef = useRef(selectedDistrict);
  const selectedDestinationRef = useRef(selectedDestination);
  const hoveredProvinceRef = useRef(hoveredProvince);
  const hoveredDistrictRef = useRef(hoveredDistrict);
  const tripRouteRef = useRef(tripRoute);
  const tripStopsRef = useRef(tripStops);
  const userLocationRef = useRef(userLocation);
  const isRouteVisibleRef = useRef(isRouteVisible);
  const filteredDestinationsRef = useRef(filteredDestinations);

  selectedProvinceRef.current = selectedProvince;
  selectedDistrictRef.current = selectedDistrict;
  selectedDestinationRef.current = selectedDestination;
  if (hoveredProvince !== undefined) {
    hoveredProvinceRef.current = hoveredProvince;
  }
  if (hoveredDistrict !== undefined) {
    hoveredDistrictRef.current = hoveredDistrict;
  }
  tripRouteRef.current = tripRoute;
  tripStopsRef.current = tripStops;
  userLocationRef.current = userLocation;
  isRouteVisibleRef.current = isRouteVisible;
  filteredDestinationsRef.current = filteredDestinations;

  const onProvinceClickRef = useRef(onProvinceClick);
  onProvinceClickRef.current = onProvinceClick;
  const onDistrictClickRef = useRef(onDistrictClick);
  onDistrictClickRef.current = onDistrictClick;

  // ─── Bulletproof zero-fail zoom to any of Sri Lanka's 9 provinces ──────────
  const zoomToProvince = useCallback((provinceName, options = {}) => {
    const map = mapRef.current;
    if (!map) return false;

    const key = String(provinceName || '')
      .replace(/province/i, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

    const bounds = PROVINCE_BOUNDS[key];
    if (!bounds) {
      console.warn(`[zoomToProvince] Unknown province: "${provinceName}" (key: "${key}")`);
      return false;
    }

    if (!map.isStyleLoaded()) {
      map.once('load', () => zoomToProvince(provinceName, options));
      return true;
    }

    map.fitBounds(bounds, {
      padding: { top: 90, bottom: 90, left: 380, right: 80 },
      pitch: 28,
      duration: 1100,
      maxZoom: 9.2,
      ...options,
    });
    return true;
  }, []);

  // ─── Bulletproof zero-fail zoom to any of Sri Lanka's 25 districts ─────────
  const zoomToDistrict = useCallback((districtName, options = {}) => {
    const map = mapRef.current;
    if (!map) return false;

    const key = String(districtName || '')
      .replace(/district/i, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');

    const bounds = DISTRICT_BOUNDS[key];
    if (!bounds) {
      console.warn(`[zoomToDistrict] Unknown district: "${districtName}" (key: "${key}")`);
      return false;
    }

    if (!map.isStyleLoaded()) {
      map.once('load', () => zoomToDistrict(districtName, options));
      return true;
    }

    map.fitBounds(bounds, {
      padding: { top: 90, bottom: 90, left: 380, right: 80 },
      pitch: 32,
      duration: 1100,
      maxZoom: 10.5,
      ...options,
    });
    return true;
  }, []);

  // ─── Add all GeoJSON layers ──────────────────────────────────────────────
  const addLayers = useCallback(async (map) => {
    if (!map || mapRef.current !== map || !map.isStyleLoaded()) return;

    // ── Province layers ─────────────────────────────────────────────────
    if (!map.getSource('provinces')) {
      try {
        const geojson = await loadProvinces();
        if (mapRef.current !== map || !map.isStyleLoaded()) return;
        if (!map.getSource('provinces')) {
          map.addSource('provinces', { type: 'geojson', data: geojson });
        }
        // 1. Transparent hit-area fill (0 opacity, subtle 0.04 on hover only)
        if (!map.getLayer('provinces-fill')) {
          map.addLayer({
            id: 'provinces-fill',
            type: 'fill',
            source: 'provinces',
            paint: {
              'fill-color': '#fbbf24',
              'fill-opacity': getProvinceHoverOpacity(hoveredProvinceRef.current),
            },
          });
        }
        // 2. Subtle default province borders
        if (!map.getLayer('provinces-line')) {
          map.addLayer({
            id: 'provinces-line',
            type: 'line',
            source: 'provinces',
            paint: {
              'line-color': 'rgba(255, 255, 255, 0.35)',
              'line-width': 1,
            },
          });
        }
        // 3. Dedicated selected/hovered province glow border
        if (!map.getLayer('selected-province-border-glow')) {
          map.addLayer({
            id: 'selected-province-border-glow',
            type: 'line',
            source: 'provinces',
            filter: getProvinceHighlightFilter(selectedProvinceRef.current, hoveredProvinceRef.current),
            paint: {
              'line-color': '#fbbf24',
              'line-width': 8,
              'line-blur': 4,
              'line-opacity': 0.35,
            },
          });
        }
        // 4. Dedicated selected/hovered province crisp border
        if (!map.getLayer('selected-province-border')) {
          map.addLayer({
            id: 'selected-province-border',
            type: 'line',
            source: 'provinces',
            filter: getProvinceHighlightFilter(selectedProvinceRef.current, hoveredProvinceRef.current),
            paint: {
              'line-color': '#fbbf24',
              'line-width': 3,
              'line-opacity': 1,
            },
          });
        }
        const handleProvinceClick = (e) => {
          if (leaveProvinceTimeoutRef.current) {
            clearTimeout(leaveProvinceTimeoutRef.current);
            leaveProvinceTimeoutRef.current = null;
          }
          const name = e.features?.[0]?.properties?.shapeName;
          if (name) {
            zoomToProvince(name);
            onProvinceClickRef.current?.(name);
          }
        };

        map.on('click', 'provinces-fill', handleProvinceClick);
        map.on('click', 'provinces-line', handleProvinceClick);
        map.on('click', 'selected-province-border', handleProvinceClick);
        map.on('click', 'selected-province-border-glow', handleProvinceClick);
        map.on('mousemove', 'provinces-fill', (e) => {
          if (map.getZoom() < 5.5) return;
          if (leaveProvinceTimeoutRef.current) {
            clearTimeout(leaveProvinceTimeoutRef.current);
            leaveProvinceTimeoutRef.current = null;
          }
          if (isHoveringPinRef.current || isHoveringMarkerRef.current) return;
          const name = e.features?.[0]?.properties?.shapeName;
          map.getCanvas().style.cursor = 'pointer';
          if (name && normalizeProvince(name) !== normalizeProvince(hoveredProvinceRef.current)) {
            hoveredProvinceRef.current = name;
            setHoveredProvinceState(name);
            onProvinceHover?.(name);
            const provHighlightFilter = getProvinceHighlightFilter(
              selectedProvinceRef.current,
              name
            );
            if (map.getLayer('selected-province-border-glow')) {
              map.setFilter('selected-province-border-glow', provHighlightFilter);
            }
            if (map.getLayer('selected-province-border')) {
              map.setFilter('selected-province-border', provHighlightFilter);
            }
          }
          // District tooltip takes priority once districts are revealed
          const overDistrict = !!selectedProvinceRef.current && map.getLayer('districts-fill') &&
            map.queryRenderedFeatures(e.point, { layers: ['districts-fill'] }).length > 0;
          if (name && !overDistrict) showAreaTooltip(map, e.lngLat, name);
        });
        map.on('mouseleave', 'provinces-fill', () => {
          map.getCanvas().style.cursor = '';
          if (leaveProvinceTimeoutRef.current) {
            clearTimeout(leaveProvinceTimeoutRef.current);
          }
          if (isHoveringMarkerRef.current) return;
          leaveProvinceTimeoutRef.current = setTimeout(() => {
            if (isHoveringMarkerRef.current) return;
            if (lastMousePointRef.current && map.getLayer('provinces-fill')) {
              const features = map.queryRenderedFeatures(lastMousePointRef.current, { layers: ['provinces-fill'] });
              if (features.length > 0) {
                const name = features[0]?.properties?.shapeName;
                if (name) {
                  if (normalizeProvince(name) !== normalizeProvince(hoveredProvinceRef.current)) {
                    hoveredProvinceRef.current = name;
                    setHoveredProvinceState(name);
                    onProvinceHover?.(name);
                    const provHighlightFilter = getProvinceHighlightFilter(
                      selectedProvinceRef.current,
                      name
                    );
                    if (map.getLayer('selected-province-border-glow')) {
                      map.setFilter('selected-province-border-glow', provHighlightFilter);
                    }
                    if (map.getLayer('selected-province-border')) {
                      map.setFilter('selected-province-border', provHighlightFilter);
                    }
                  }
                  return;
                }
              }
            }
            hoveredProvinceRef.current = null;
            setHoveredProvinceState(null);
            onProvinceHover?.(null);
            hideAreaTooltip();
            const provHighlightFilter = getProvinceHighlightFilter(
              selectedProvinceRef.current,
              null
            );
            if (map.getLayer('selected-province-border-glow')) {
              map.setFilter('selected-province-border-glow', provHighlightFilter);
            }
            if (map.getLayer('selected-province-border')) {
              map.setFilter('selected-province-border', provHighlightFilter);
            }
          }, 80);
        });
      } catch (err) {
        console.error('Failed to load provinces GeoJSON:', err);
      }
    }

    // ── District layers ─────────────────────────────────────────────────
    if (mapRef.current !== map || !map.isStyleLoaded()) return;
    if (!map.getSource('districts')) {
      try {
        const geojson = await loadDistricts();
        if (mapRef.current !== map || !map.isStyleLoaded()) return;
        if (!map.getSource('districts')) {
          map.addSource('districts', { type: 'geojson', data: geojson });
        }
        const hasSelectedProvince = !!selectedProvinceRef.current;
        const normProvince = normalizeProvinceName(selectedProvinceRef.current);
        const districtFilter = hasSelectedProvince && normProvince && provinceToDistricts[normProvince]
          ? ['in', ['get', 'shapeName'], ['literal', provinceToDistricts[normProvince]]]
          : ['==', '1', '0'];
        const districtVisibility = hasSelectedProvince ? 'visible' : 'none';

        // 1. Transparent hit-area fill (0 opacity, subtle 0.04 on hover only)
        if (!map.getLayer('districts-fill')) {
          map.addLayer({
            id: 'districts-fill',
            type: 'fill',
            source: 'districts',
            filter: districtFilter,
            layout: {
              visibility: districtVisibility,
            },
            paint: {
              'fill-color': '#fbbf24',
              'fill-opacity': getDistrictHoverOpacity(hoveredDistrictRef.current),
            },
          });
        }
        // 2. Clean district boundary outlines inside province
        if (!map.getLayer('districts-line')) {
          map.addLayer({
            id: 'districts-line',
            type: 'line',
            source: 'districts',
            filter: districtFilter,
            layout: {
              visibility: districtVisibility,
            },
            paint: {
              'line-color': 'rgba(255, 255, 255, 0.35)',
              'line-width': 1.2,
              'line-opacity': 0.6,
            },
          });
        }
        // 3. Dedicated selected/hovered district glow border
        if (!map.getLayer('selected-district-border-glow')) {
          map.addLayer({
            id: 'selected-district-border-glow',
            type: 'line',
            source: 'districts',
            filter: hasSelectedProvince ? getDistrictHighlightFilter(selectedDistrictRef.current, hoveredDistrictRef.current) : ['==', '1', '0'],
            layout: {
              visibility: districtVisibility,
            },
            paint: {
              'line-color': '#fbbf24',
              'line-width': 8,
              'line-blur': 4,
              'line-opacity': 0.35,
            },
          });
        }
        // 4. Dedicated selected/hovered district crisp border
        if (!map.getLayer('selected-district-border')) {
          map.addLayer({
            id: 'selected-district-border',
            type: 'line',
            source: 'districts',
            filter: hasSelectedProvince ? getDistrictHighlightFilter(selectedDistrictRef.current, hoveredDistrictRef.current) : ['==', '1', '0'],
            layout: {
              visibility: districtVisibility,
            },
            paint: {
              'line-color': '#fbbf24',
              'line-width': 3,
              'line-opacity': 1,
            },
          });
        }
        const handleDistrictClick = (e) => {
          if (!selectedProvinceRef.current) return;
          if (leaveProvinceTimeoutRef.current) {
            clearTimeout(leaveProvinceTimeoutRef.current);
            leaveProvinceTimeoutRef.current = null;
          }
          const name = e.features?.[0]?.properties?.shapeName;
          if (name) {
            zoomToDistrict(name);
            onDistrictClickRef.current?.(name);
          }
        };

        map.on('click', 'districts-fill', handleDistrictClick);
        map.on('click', 'districts-line', handleDistrictClick);
        map.on('click', 'selected-district-border', handleDistrictClick);
        map.on('click', 'selected-district-border-glow', handleDistrictClick);
        map.on('mousemove', 'districts-fill', (e) => {
          if (!selectedProvinceRef.current) return;
          if (map.getZoom() < 5.5) {
            hideAreaTooltip();
            return;
          }
          if (isHoveringPinRef.current || isHoveringMarkerRef.current) {
            hideAreaTooltip();
            return;
          }
          const name = e.features?.[0]?.properties?.shapeName;
          map.getCanvas().style.cursor = 'pointer';
          if (name !== hoveredDistrictRef.current) {
            hoveredDistrictRef.current = name;
            onDistrictHover?.(name);
            const distHighlightFilter = getDistrictHighlightFilter(selectedDistrictRef.current, name);
            if (map.getLayer('selected-district-border-glow')) {
              map.setFilter('selected-district-border-glow', distHighlightFilter);
            }
            if (map.getLayer('selected-district-border')) {
              map.setFilter('selected-district-border', distHighlightFilter);
            }
          }
          if (name) showAreaTooltip(map, e.lngLat, name);
        });
        map.on('mouseleave', 'districts-fill', () => {
          if (!selectedProvinceRef.current) return;
          map.getCanvas().style.cursor = '';
          hoveredDistrictRef.current = null;
          onDistrictHover?.(null);
          hideAreaTooltip();
          const distHighlightFilter = getDistrictHighlightFilter(selectedDistrictRef.current, null);
          if (map.getLayer('selected-district-border-glow')) {
            map.setFilter('selected-district-border-glow', distHighlightFilter);
          }
          if (map.getLayer('selected-district-border')) {
            map.setFilter('selected-district-border', distHighlightFilter);
          }
        });
      } catch (err) {
        console.error('Failed to load districts GeoJSON:', err);
      }
    }

    // Ensure multi-stop road route line is always positioned above all polygon border layers
    try {
      if (map.getLayer('trip-route-glow')) map.moveLayer('trip-route-glow');
      if (map.getLayer('trip-route-casing')) map.moveLayer('trip-route-casing');
      if (map.getLayer('trip-route-line')) map.moveLayer('trip-route-line');
    } catch {
      // safe fallback
    }
  }, [onProvinceClick, onProvinceHover, onDistrictClick, onDistrictHover]);

  // ─── Clear markers ───────────────────────────────────────────────────────
  const clearMarkers = useCallback(() => {
    isHoveringPinRef.current = false;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (tooltipRef.current) {
      tooltipRef.current.remove();
      tooltipRef.current = null;
    }
  }, []);

  // ─── Which destinations get pins right now ───────────────────────────────
  // Hovered province → preview that hovered province's pins (clearing previous pins).
  // Otherwise selected district → that district's pins.
  // Otherwise selected province → that province's pins.
  // Otherwise active search/filter → matching results.
  // Island overview stays clean (0 pins).
  // Trip stops are always included so route waypoints stay marked on the map.
  const getVisibleDestinations = useCallback((currentStops = tripStops) => {
    const stops = currentStops || [];
    const hoveredProv = hoveredProvinceState || hoveredProvince || hoveredProvinceRef.current;
    const normHovered = normalizeProvince(hoveredProv);
    const normDistrict = normalizeDistrict(selectedDistrictRef.current || selectedDistrict);
    const normProvince = normalizeProvince(selectedProvinceRef.current || selectedProvince);

    let result = [];
    if (normHovered) {
      result = allDestinations.filter((d) => normalizeProvince(d.province) === normHovered);
    } else if (normDistrict) {
      result = allDestinations.filter((d) => normalizeDistrict(d.district) === normDistrict);
    } else if (normProvince) {
      result = allDestinations.filter((d) => normalizeProvince(d.province) === normProvince);
    } else if (searchActiveRef.current) {
      const pool = (filteredDestinationsRef.current && filteredDestinationsRef.current.length > 0)
        ? filteredDestinationsRef.current
        : allDestinations;
      result = pool.slice(0, MAX_SEARCH_PINS);
    }

    if (stops.length > 0) {
      const existingIds = new Set(result.map((d) => d.id));
      for (const stop of stops) {
        if (!existingIds.has(stop.id)) {
          result.push(stop);
        }
      }
    }

    return result;
  }, [tripStops, hoveredProvinceState, hoveredProvince, selectedProvince, selectedDistrict]);

  // ─── Render destination markers ──────────────────────────────────────────
  const renderMarkers = useCallback((map, currentStops = tripStops) => {
    clearMarkers();
    if (!map || mapRef.current !== map) return;
    const dests = getVisibleDestinations(currentStops);
    if (dests.length === 0) return;
    ensurePulseCSS();

    let tooltip = null;
    try {
      const compact = dests.length > 14;
      tooltip = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: compact ? 22 : 34,
        className: 'dest-tooltip pin-popup',
        maxWidth: '320px',
      });
      tooltipRef.current = tooltip;
    } catch (err) {
      console.warn('[GoCeylon] Tooltip init warning:', err);
      return;
    }

    const compact = dests.length > 14;
    const stops = currentStops || [];

    dests.forEach((dest) => {
      if (!dest || !Array.isArray(dest.coordinates) || dest.coordinates.length < 2) return;
      const isSurfing =
        dest.subcategory === 'Surfing' ||
        dest.tags?.includes('surfing') ||
        /surf/i.test(dest.name);

      const color = isSurfing ? '#06b6d4' : (CATEGORY_COLORS[dest.category] ?? '#06b6d4');
      const icon = isSurfing ? SURFING_PIN_SVG : (CATEGORY_ICONS[dest.category] ?? '📍');
      const stopIndex = stops.findIndex((s) => s.id === dest.id);
      const isTripStop = stopIndex !== -1;
      const showTripBadge = isTripStop && isRouteVisibleRef.current;

      // Clean outer container with cursor-pointer only (never overwrite MapLibre projection transform)
      const rootEl = document.createElement('div');
      rootEl.className = 'cursor-pointer';
      rootEl.dataset.destId = dest.id;
      rootEl.dataset.isTripStop = isTripStop ? 'true' : 'false';
      rootEl.setAttribute('role', 'button');
      rootEl.setAttribute('aria-label', `${dest.name}, rated ${dest.rating ?? 'n/a'}`);

      // Inner element for visual styling, zoom scaling, and pulsing animation
      const innerEl = document.createElement('div');
      innerEl.className =
        'dest-marker-inner' +
        (compact ? ' compact' : '') +
        (isSurfing ? ' surfing-marker' : '') +
        (selectedDestinationRef.current?.id === dest.id ? ' pulsing' : '');
      innerEl.style.setProperty('--marker-color', color);
      innerEl.style.transition = 'transform 150ms ease-out';
      if (isSurfing) {
        innerEl.style.boxShadow = '0 0 16px rgba(6, 182, 212, 0.7), 0 4px 20px rgba(0, 0, 0, 0.5)';
      }

      const badgeHtml = showTripBadge
        ? `<span class="trip-stop-badge">${stopIndex + 1}</span>`
        : '';
      innerEl.innerHTML = `<span class="flex items-center justify-center">${icon}</span>${badgeHtml}`;
      rootEl.appendChild(innerEl);

      rootEl.addEventListener('mouseenter', (e) => {
        e.stopPropagation();
        if (leaveProvinceTimeoutRef.current) {
          clearTimeout(leaveProvinceTimeoutRef.current);
          leaveProvinceTimeoutRef.current = null;
        }
        isHoveringMarkerRef.current = true;
        isHoveringPinRef.current = true;
        hideAreaTooltip();

        const inner = rootEl.querySelector('.dest-marker-inner');
        if (inner) {
          const baseScale = Number(inner.dataset.baseScale || 1);
          inner.style.transform = `scale(${baseScale * 1.18})`;
        }

        const districtLabel = dest.district ? `${escapeHtml(dest.district.toUpperCase())} DISTRICT` : '';
        const ratingVal = dest.rating != null ? Number(dest.rating).toFixed(1) : null;
        const descText = dest.tagline || dest.description || '';
        const currentStopIdx = tripStopsRef.current?.findIndex((s) => s.id === dest.id) ?? -1;
        const showPopupBadge = currentStopIdx !== -1 && isRouteVisibleRef.current;

        tooltip
          .setLngLat(dest.coordinates)
          .setHTML(
            `<div class="futuristic-blue-glass pin-popup-card w-[290px] p-3.5 rounded-2xl pointer-events-none select-none text-white">` +
              (districtLabel ? `<div class="pin-eyebrow text-[10px] font-semibold uppercase tracking-wider text-sky-300 mb-1">${districtLabel}</div>` : '') +
              `<div class="pin-header-row flex items-start justify-between gap-2">` +
                `<div class="pin-title text-sm font-bold text-white leading-snug drop-shadow-sm">${escapeHtml(dest.name)}</div>` +
                `<div class="pin-badges flex items-center gap-1.5 shrink-0">` +
                  (showPopupBadge ? `<span class="pin-stop-badge text-[10px] font-bold text-amber-300 bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 rounded-md shadow-[0_0_8px_rgba(251,191,36,0.25)]">Stop #${currentStopIdx + 1}</span>` : '') +
                  (ratingVal ? `<span class="pin-rating text-[11px] font-bold text-amber-300 bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 rounded-md">★ ${ratingVal}</span>` : '') +
                  (isSurfing ? `<span class="pin-category text-[10px] font-bold text-cyan-200 bg-cyan-400/25 border border-cyan-400/50 px-1.5 py-0.5 rounded-md flex items-center gap-1">🏄 Surfing</span>` : (dest.category ? `<span class="pin-category text-[10px] font-medium text-sky-200 bg-sky-400/20 border border-sky-400/35 px-1.5 py-0.5 rounded-md">${escapeHtml(dest.category)}</span>` : '')) +
                `</div>` +
              `</div>` +
              (descText ? `<p class="pin-desc text-xs text-sky-100/80 leading-relaxed mt-1.5 line-clamp-2">${escapeHtml(descText)}</p>` : '') +
              `<div class="pin-footer-hint text-[10px] text-sky-200/70 mt-2.5 pt-2 border-t border-sky-400/20 flex items-center justify-between">` +
                `<span>Click pin for photos &amp; details</span>` +
                `<span class="text-sky-300">→</span>` +
              `</div>` +
            `</div>`
          )
          .addTo(map);
      });

      rootEl.addEventListener('mousemove', (e) => {
        e.stopPropagation();
        if (leaveProvinceTimeoutRef.current) {
          clearTimeout(leaveProvinceTimeoutRef.current);
          leaveProvinceTimeoutRef.current = null;
        }
        isHoveringMarkerRef.current = true;
        isHoveringPinRef.current = true;
        hideAreaTooltip();
      });

      rootEl.addEventListener('mouseleave', (e) => {
        e.stopPropagation();
        isHoveringPinRef.current = false;
        isHoveringMarkerRef.current = false;
        tooltip.remove();

        const inner = rootEl.querySelector('.dest-marker-inner');
        if (inner) {
          const baseScale = Number(inner.dataset.baseScale || 1);
          inner.style.transform = `scale(${baseScale})`;
        }

        if (!selectedProvinceRef.current && !selectedDistrictRef.current) {
          if (leaveProvinceTimeoutRef.current) {
            clearTimeout(leaveProvinceTimeoutRef.current);
          }
          leaveProvinceTimeoutRef.current = setTimeout(() => {
            if (isHoveringMarkerRef.current) return;
            const m = mapRef.current;
            if (m && lastMousePointRef.current && m.getLayer('provinces-fill')) {
              const features = m.queryRenderedFeatures(lastMousePointRef.current, { layers: ['provinces-fill'] });
              if (features.length > 0) {
                const name = features[0]?.properties?.shapeName;
                if (name) {
                  hoveredProvinceRef.current = name;
                  setHoveredProvinceState(name);
                  onProvinceHover?.(name);
                  return;
                }
              }
            }
            hoveredProvinceRef.current = null;
            setHoveredProvinceState(null);
            onProvinceHover?.(null);
            hideAreaTooltip();
          }, 80);
        }
      });

      rootEl.addEventListener('click', (e) => {
        e.stopPropagation();
        if (leaveProvinceTimeoutRef.current) {
          clearTimeout(leaveProvinceTimeoutRef.current);
          leaveProvinceTimeoutRef.current = null;
        }
        isHoveringMarkerRef.current = false;
        isHoveringPinRef.current = false;
        tooltip.remove();
        hideAreaTooltip();
        onDestinationClick?.(dest);
      });

      try {
        const marker = new maplibregl.Marker({ element: rootEl, anchor: 'center' })
          .setLngLat(dest.coordinates)
          .addTo(map);
        markersRef.current.push(marker);
      } catch (err) {
        console.warn('[GoCeylon] Marker attach warning:', err);
      }
    });

    // Apply zoom-responsive scaling to newly added markers
    updateMarkerScales();
  }, [clearMarkers, getVisibleDestinations, onDestinationClick, updateMarkerScales, tripStops]);

  // ─── Ensure route GeoJSON source and layers exist ────────────────────────
  const ensureRouteLayers = useCallback((map) => {
    if (!map || !map.isStyleLoaded()) return;
    try {
      if (!map.getSource('trip-route')) {
        map.addSource('trip-route', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        });
      }

      // 1. Subtle Ambient Blue Glow: ensures crisp contrast on the dark obsidian map
      if (!map.getLayer('trip-route-glow')) {
        map.addLayer({
          id: 'trip-route-glow',
          type: 'line',
          source: 'trip-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            'visibility': isRouteVisibleRef.current ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#4f46e5',
            'line-width': 11,
            'line-opacity': 0.28,
            'line-blur': 3,
          },
        });
      }

      // 2. Sharp Dark-Navy Border Casing
      if (!map.getLayer('trip-route-casing')) {
        map.addLayer({
          id: 'trip-route-casing',
          type: 'line',
          source: 'trip-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            'visibility': isRouteVisibleRef.current ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#090624',
            'line-width': 7.5,
            'line-opacity': 0.95,
          },
        });
      }

      // 3. Vibrant Electric Royal-Blue Core Line
      if (!map.getLayer('trip-route-line')) {
        map.addLayer({
          id: 'trip-route-line',
          type: 'line',
          source: 'trip-route',
          layout: {
            'line-cap': 'round',
            'line-join': 'round',
            'visibility': isRouteVisibleRef.current ? 'visible' : 'none',
          },
          paint: {
            'line-color': '#3b1ef6',
            'line-width': 4.5,
            'line-opacity': 1,
          },
        });
      }

      // Move layers in bottom-to-top order so they are placed cleanly ABOVE all province/district borders
      if (map.getLayer('trip-route-glow')) map.moveLayer('trip-route-glow');
      if (map.getLayer('trip-route-casing')) map.moveLayer('trip-route-casing');
      if (map.getLayer('trip-route-line')) map.moveLayer('trip-route-line');
    } catch (err) {
      console.warn('[GoCeylon] Route layer setup warning:', err);
    }
  }, []);

  // ─── Update trip route layer via source.setData ──────────────────────────
  const updateRoute = useCallback((map) => {
    if (!map || !map.isStyleLoaded()) return;

    try {
      // Clean legacy layer IDs if any
      if (map.getLayer('route-line-glow')) map.removeLayer('route-line-glow');
      if (map.getLayer('route-line')) map.removeLayer('route-line');
      if (map.getSource('route')) map.removeSource('route');

      ensureRouteLayers(map);

      const route = tripRouteRef.current;
      const isVisible = isRouteVisibleRef.current;
      const hasRoute = isVisible && Array.isArray(route) && route.length >= 2;

      const routeGeoJson = hasRoute
        ? {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: route },
            properties: {},
          }
        : { type: 'FeatureCollection', features: [] };

      const src = map.getSource('trip-route');
      if (src) {
        src.setData(routeGeoJson);
      }

      const visibilityValue = hasRoute ? 'visible' : 'none';
      if (map.getLayer('trip-route-glow')) {
        map.setLayoutProperty('trip-route-glow', 'visibility', visibilityValue);
      }
      if (map.getLayer('trip-route-casing')) {
        map.setLayoutProperty('trip-route-casing', 'visibility', visibilityValue);
      }
      if (map.getLayer('trip-route-line')) {
        map.setLayoutProperty('trip-route-line', 'visibility', visibilityValue);
      }
    } catch (err) {
      console.warn('[GoCeylon] Route update warning:', err);
    }
  }, [ensureRouteLayers]);

  // ─── Refresh dynamic paint/filter on existing layers ─────────────────────
  const refreshLayers = useCallback((map) => {
    if (!map || !map.isStyleLoaded()) return;

    try {
      const hasSelectedProvince = !!selectedProvinceRef.current;
      const normProv = normalizeProvinceName(selectedProvinceRef.current);
      const provHighlightFilter = getProvinceHighlightFilter(
        selectedProvinceRef.current,
        hoveredProvinceRef.current
      );
      const distHighlightFilter = hasSelectedProvince
        ? getDistrictHighlightFilter(selectedDistrictRef.current, hoveredDistrictRef.current)
        : ['==', '1', '0'];
      const districtFilter = hasSelectedProvince && normProv && provinceToDistricts[normProv]
        ? ['in', ['get', 'shapeName'], ['literal', provinceToDistricts[normProv]]]
        : ['==', '1', '0'];
      const districtVisibility = hasSelectedProvince ? 'visible' : 'none';

      if (map.getLayer('provinces-fill')) {
        map.setPaintProperty(
          'provinces-fill',
          'fill-opacity',
          getProvinceHoverOpacity(hoveredProvinceRef.current)
        );
      }
      if (map.getLayer('selected-province-border-glow')) {
        map.setFilter('selected-province-border-glow', provHighlightFilter);
      }
      if (map.getLayer('selected-province-border')) {
        map.setFilter('selected-province-border', provHighlightFilter);
      }

      if (map.getLayer('districts-fill')) {
        map.setLayoutProperty('districts-fill', 'visibility', districtVisibility);
        map.setFilter('districts-fill', districtFilter);
        map.setPaintProperty(
          'districts-fill',
          'fill-opacity',
          hasSelectedProvince ? getDistrictHoverOpacity(hoveredDistrictRef.current) : 0
        );
      }
      if (map.getLayer('districts-line')) {
        map.setLayoutProperty('districts-line', 'visibility', districtVisibility);
        map.setFilter('districts-line', districtFilter);
      }
      if (map.getLayer('selected-district-border-glow')) {
        map.setLayoutProperty('selected-district-border-glow', 'visibility', districtVisibility);
        map.setFilter('selected-district-border-glow', distHighlightFilter);
      }
      if (map.getLayer('selected-district-border')) {
        map.setLayoutProperty('selected-district-border', 'visibility', districtVisibility);
        map.setFilter('selected-district-border', distHighlightFilter);
      }
    } catch (err) {
      console.warn('[GoCeylon] Layer refresh warning:', err);
    }
  }, []);

  const appliedBasemapRef = useRef(basemapStyle);

  // ─── Map initialisation ───────────────────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current) return;

    let map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: BASEMAP_STYLES[basemapStyle] ?? BASEMAP_STYLES.dark,
        center: [80.0, 13.5],
        zoom: 2.35,
        minZoom: 1.5,
        pitch: 18,
        bearing: 0,
        dragRotate: true,
        touchPitch: true,
        projection: { type: 'globe' },
        attributionControl: false,
      });

      map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left');
    } catch (err) {
      console.error('[GoCeylon] Failed to initialize MapLibre map:', err);
      return;
    }

    mapRef.current = map;
    appliedBasemapRef.current = basemapStyle;

    // If the remote basemap style/tiles are blocked or unreachable, fall back to a local
    // style so provinces, districts and destination pins still render (instead of a black globe).
    let usedFallbackStyle = false;
    map.on('error', (e) => {
      const status = e?.error?.status;
      const url = String(e?.error?.url || e?.sourceId || '');
      const isStyleFailure = !map.isStyleLoaded() && (!status || status >= 400) && /style|basemaps|arcgis/i.test(url + (e?.error?.message || ''));
      if (isStyleFailure && !usedFallbackStyle && !map.getSource('provinces')) {
        usedFallbackStyle = true;
        console.warn('[GoCeylon] Basemap failed to load, using local fallback style.', e?.error?.message);
        try {
          map.setStyle(FALLBACK_STYLE);
          map.once('style.load', () => {
            if (mapRef.current !== map) return;
            isStyleLoadedRef.current = true;
            addLayers(map);
            ensureRouteLayers(map);
            renderMarkers(map);
          });
        } catch (fallbackErr) {
          console.warn('[GoCeylon] Fallback style warning:', fallbackErr);
        }
      }
    });

    const handleStyleLoad = () => {
      if (mapRef.current !== map) return;
      applyGlobeAndSky(map);
    };

    map.on('load', () => {
      if (mapRef.current !== map) return;
      isStyleLoadedRef.current = true;
      applyGlobeAndSky(map);
      addLayers(map);
      ensureRouteLayers(map);
      updateRoute(map);
      renderMarkers(map);
      if (userLocationRef.current) {
        updateOrCreateUserMarker(map, userLocationRef.current, 'You are here');
      }
    });

    const handleMouseMove = (e) => {
      lastMousePointRef.current = e.point;
    };

    map.on('style.load', handleStyleLoad);
    map.on('zoom', updateMarkerScales);
    map.on('mousemove', handleMouseMove);

    const handleGeneralMapClick = (e) => {
      if (isHoveringMarkerRef.current || isHoveringPinRef.current) return;
      try {
        if (selectedProvinceRef.current && map.getLayer('districts-fill')) {
          const distFeatures = map.queryRenderedFeatures(e.point, { layers: ['districts-fill'] });
          if (distFeatures.length > 0) {
            const name = distFeatures[0]?.properties?.shapeName;
            if (name) {
              zoomToDistrict(name);
              onDistrictClickRef.current?.(name);
              return;
            }
          }
        }
        if (map.getLayer('provinces-fill')) {
          const provFeatures = map.queryRenderedFeatures(e.point, { layers: ['provinces-fill'] });
          if (provFeatures.length > 0) {
            const name = provFeatures[0]?.properties?.shapeName;
            if (name) {
              zoomToProvince(name);
              onProvinceClickRef.current?.(name);
            }
          }
        }
      } catch (err) {
        console.warn('[GoCeylon] Map click query warning:', err);
      }
    };

    map.on('click', handleGeneralMapClick);

    return () => {
      try {
        map.off('style.load', handleStyleLoad);
        map.off('zoom', updateMarkerScales);
        map.off('mousemove', handleMouseMove);
        map.off('click', handleGeneralMapClick);
      } catch {
        // safe cleanup
      }
      if (leaveProvinceTimeoutRef.current) {
        clearTimeout(leaveProvinceTimeoutRef.current);
        leaveProvinceTimeoutRef.current = null;
      }
      clearMarkers();
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.remove();
        userLocationMarkerRef.current = null;
      }
      if (userLocationPopupRef.current) {
        userLocationPopupRef.current.remove();
        userLocationPopupRef.current = null;
      }
      if (watchIdRef.current !== null && navigator?.geolocation?.clearWatch) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      mapRef.current = null;
      isStyleLoadedRef.current = false;
      try {
        map.remove();
      } catch {
        // safe cleanup
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Basemap style change (runs ONLY when user switches basemap style) ────
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (appliedBasemapRef.current === basemapStyle) return;
    appliedBasemapRef.current = basemapStyle;

    const newStyle = BASEMAP_STYLES[basemapStyle] ?? BASEMAP_STYLES.dark;
    isStyleLoadedRef.current = false;
    try {
      map.setStyle(newStyle);
      map.once('style.load', () => {
        if (mapRef.current !== map) return;
        isStyleLoadedRef.current = true;
        applyGlobeAndSky(map);
        addLayers(map);
        refreshLayers(map);
        ensureRouteLayers(map);
        updateRoute(map);
        renderMarkers(map);
        if (userLocationRef.current) {
          updateOrCreateUserMarker(map, userLocationRef.current, 'You are here');
        }
      });
    } catch (err) {
      console.warn('[GoCeylon] Basemap switch warning:', err);
    }
  }, [basemapStyle]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Reset to default Sri Lanka overview fallback ───
  useEffect(() => {
    // Globe reset framing is handled exclusively by cameraFocus ({ type: 'globe' })
  }, [resetTrigger]);

  // ─── Visual update: Selection changes (update layer styling & marker pins only, NO camera) ───
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    refreshLayers(map);
    renderMarkers(map);
  }, [selectedProvince, selectedDistrict, refreshLayers, renderMarkers]);

  // ─── Camera movement: Driven strictly by explicit user click triggers ───
  useEffect(() => {
    if (!cameraFocus?.triggerId) return;
    const map = mapRef.current;
    if (!map) return;

    if (cameraFocus.type === 'province') {
      zoomToProvince(cameraFocus.name);
    } else if (cameraFocus.type === 'district') {
      zoomToDistrict(cameraFocus.name);
    } else if (cameraFocus.type === 'globe') {
      map.flyTo({
        center: [80.0, 13.5],
        zoom: 2.35,
        pitch: 18,
        bearing: 0,
        duration: 1500,
      });
    }
  }, [cameraFocus?.triggerId, zoomToProvince, zoomToDistrict]);

  // ─── Destination selection → flyTo + pulse ───────────────────────────────
  const lastCameraDestIdRef = useRef(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    markersRef.current.forEach((marker) => {
      const rootEl = marker.getElement();
      if (!rootEl) return;
      const innerEl = rootEl.querySelector('.dest-marker-inner');
      if (innerEl) {
        innerEl.classList.toggle('pulsing', !!selectedDestination && rootEl.dataset.destId === selectedDestination.id);
      }
    });

    if (selectedDestination?.id && selectedDestination.id !== lastCameraDestIdRef.current) {
      lastCameraDestIdRef.current = selectedDestination.id;
      if (selectedDestination.coordinates) {
        map.flyTo({ center: selectedDestination.coordinates, zoom: 13.5, pitch: 50, duration: 1200 });
      }
    } else if (!selectedDestination) {
      lastCameraDestIdRef.current = null;
    }
  }, [selectedDestination]);

  // ─── Hover changes (purely visual highlights & preview pins, NO camera movement) ───
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    refreshLayers(map);
    renderMarkers(map);
  }, [hoveredProvinceState, hoveredProvince, hoveredDistrict, refreshLayers, renderMarkers]);

  // ─── Trip route or visibility changes ────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    updateRoute(map);
  }, [tripRoute, isRouteVisible, updateRoute]);

  // ─── Filtered destinations / search change (visual markers update) ─────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    renderMarkers(map);
  }, [filteredDestinations, searchActive, renderMarkers]);

  // Frame matching search pins only when actively searching from overview
  const prevSearchPinsKeyRef = useRef('');
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (searchActive && !selectedDistrictRef.current && !selectedProvinceRef.current) {
      const pins = (filteredDestinations || []).slice(0, MAX_SEARCH_PINS);
      const pinsKey = pins.map((p) => p.id).join(',');
      if (pins.length > 0 && pinsKey !== prevSearchPinsKeyRef.current) {
        prevSearchPinsKeyRef.current = pinsKey;
        const bounds = new maplibregl.LngLatBounds();
        pins.forEach((d) => bounds.extend(d.coordinates));
        map.fitBounds(bounds, { padding: 120, maxZoom: 11, duration: 900 });
      }
    } else {
      prevSearchPinsKeyRef.current = '';
    }
  }, [searchActive, filteredDestinations]);

  const tripStopsKey = JSON.stringify((tripStops || []).map((s) => s.id));

  // ─── Trip stops or visibility change → update badges, pins and route ─────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    // Immediately update markers and re-index stop badges
    renderMarkers(map, tripStops);

    // When tripStops is cleared:
    if (!tripStops || tripStops.length === 0) {
      // Clear MapLibre trip-route GeoJSON source immediately so no blue route line lingers
      const src = map.getSource('trip-route');
      if (src) {
        src.setData({ type: 'FeatureCollection', features: [] });
      }
      if (map.getLayer('trip-route-glow')) {
        map.setLayoutProperty('trip-route-glow', 'visibility', 'none');
      }
      if (map.getLayer('trip-route-casing')) {
        map.setLayoutProperty('trip-route-casing', 'visibility', 'none');
      }
      if (map.getLayer('trip-route-line')) {
        map.setLayoutProperty('trip-route-line', 'visibility', 'none');
      }
    }
  }, [tripStopsKey, isRouteVisible, renderMarkers]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Fit route bounds helper & trigger ────────────────────────────────────
  const fitRouteBounds = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const route = tripRouteRef.current;
    if (!route || route.length === 0) return;
    const bounds = new maplibregl.LngLatBounds();
    route.forEach((coord) => bounds.extend(coord));
    map.fitBounds(bounds, { padding: 90, maxZoom: 14, duration: 1200 });
  }, []);

  useEffect(() => {
    if (fitRouteTrigger > 0 && mapRef.current) {
      fitRouteBounds();
    }
  }, [fitRouteTrigger, fitRouteBounds]);

  // ─── External user location updates ──────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded() || !userLocation) return;
    updateOrCreateUserMarker(map, userLocation, 'You are here');
  }, [userLocation, updateOrCreateUserMarker]);

  const isGuideVisible = showLocationGuide && isGlobeZoom;

  return (
    <div className="relative w-full h-full bg-[#03060c] overflow-hidden">
      <div
        ref={mapContainerRef}
        style={{ width: '100%', height: '100%', position: 'relative', backgroundColor: '#03060c' }}
      />

      {/* ── Sleek Smoked-Glass Location Onboarding Guide ── */}
      {isGuideVisible && (
        <div
          role="region"
          aria-label="Location onboarding guide"
          className="fixed bottom-24 right-5 sm:right-20 z-50 max-w-[calc(100vw-2.5rem)] sm:max-w-xs p-4 rounded-2xl futuristic-blue-glass shadow-2xl flex flex-col gap-3 pointer-events-auto select-none transition-all duration-300"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(56,189,248,0.35)]">
              <LocateFixed size={17} className="text-sky-300" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-white tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                Locate Your Starting Point
              </h3>
              <p className="text-xs text-sky-100 mt-1 leading-relaxed">
                Click the Location button on the right to detect your position and zoom into Sri Lanka.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={handleLocateUser}
              disabled={isLocating}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-semibold tracking-wide flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(14,165,233,0.35)] transition-all cursor-pointer active:scale-[0.98] disabled:opacity-75 disabled:cursor-wait"
            >
              {isLocating ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Locating Device...</span>
                </>
              ) : (
                <>
                  <LocateFixed size={14} />
                  <span>Click the Location Button</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowLocationGuide(false);
                flyToFullSriLanka();
              }}
              className="w-full py-1.5 px-3 rounded-lg text-[11px] font-medium text-sky-200/80 hover:text-white transition-colors text-center cursor-pointer hover:bg-sky-400/15"
            >
              Explore without location →
            </button>
          </div>
        </div>
      )}

      {/* ── Bottom-Right Unified Controls Stack ── */}
      <div className="fixed bottom-6 right-5 z-50 flex flex-col items-end gap-2.5 pointer-events-none">
        {/* 1. Top of stack: Custom Zoom In & Zoom Out Buttons (smoked glass w-10 h-10 rounded-full) */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 300 })}
            title="Zoom in"
            aria-label="Zoom in"
            className="w-10 h-10 rounded-full futuristic-blue-glass border border-sky-300/40 hover:border-sky-300 text-sky-100 hover:text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-pointer transition active:scale-95"
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 300 })}
            title="Zoom out"
            aria-label="Zoom out"
            className="w-10 h-10 rounded-full futuristic-blue-glass border border-sky-300/40 hover:border-sky-300 text-sky-100 hover:text-white shadow-[0_8px_24px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-pointer transition active:scale-95"
          >
            <Minus size={18} />
          </button>
        </div>

        {/* 2. Middle of stack: "Show My Location" GPS button */}
        <button
          type="button"
          onClick={handleLocateUser}
          disabled={isLocating}
          title="Show My Location"
          aria-label="Show My Location"
          className={`pointer-events-auto w-10 h-10 rounded-full futuristic-blue-glass border flex items-center justify-center cursor-pointer transition disabled:opacity-70 disabled:cursor-wait active:scale-95 ${
            isGuideVisible
              ? 'border-sky-400 ring-2 ring-sky-400/80 shadow-[0_0_24px_rgba(56,189,248,0.65)] animate-pulse text-sky-300'
              : 'border-sky-300/40 hover:border-sky-300 text-sky-100 hover:text-sky-300 shadow-[0_8px_24px_rgba(0,0,0,0.45)]'
          }`}
        >
          {isLocating ? (
            <Loader2 size={18} className="animate-spin text-sky-400" />
          ) : (
            <LocateFixed size={18} />
          )}
        </button>

        {/* 3. Bottom of stack: Dark / Street map style switcher pill */}
        {onBasemapStyleChange && (
          <div className="pointer-events-auto">
            <MapLayerSwitcher
              currentStyle={basemapStyle}
              onStyleChange={onBasemapStyleChange}
            />
          </div>
        )}
      </div>

      {/* Smoked-Glass Toast Notification */}
      {toast && (
        <div
          role="alert"
          className={`fixed bottom-40 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl futuristic-blue-glass ${
            toast.type === 'info' ? 'border-sky-300/50 text-sky-100' : 'border-red-400/50 text-red-100'
          } text-xs sm:text-sm font-medium shadow-[0_12px_36px_rgba(0,0,0,0.6)] flex items-center gap-2.5 transition-all duration-300 pointer-events-none select-none`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toast.type === 'info' ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]' : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.8)]'
            }`}
          />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
