import { destinations } from '../src/data/destinationsData.js';
import fs from 'node:fs';

const existingPhotos = JSON.parse(fs.readFileSync('src/data/fetchedDestinationPhotos.json', 'utf8'));

const emptyIds = [
  'attanagalla-raja-maha-viharaya',
  'pilikuttuwa-raja-maha-viharaya',
  'fa-hien-lena-pahiyangala',
  'kande-viharaya-aluthgama',
  'buduruwagala-rock-carvings',
  'maligawila-buddha-statue',
  'kitulgala-white-water-rafting',
  'belilena-cave',
  'munneswaram-temple',
  'ritigala-forest-monastery',
  'thirukoneswaram-temple',
  'hummanaya-blowhole',
  'liptons-seat-haputale',
  'demodara-loop',
  'somawathiya-chaithya',
  'delft-island-neduntheevu',
  'adams-bridge-talaimannar',
];

const USER_AGENT = 'GoCeylonApp/1.0 (https://goceylon.local; contact@goceylon.local)';
const HEADERS = { 'User-Agent': USER_AGENT, Accept: 'application/json' };

function normalizeName(name) {
  let s = name.replace(/\s*\([^)]*\)/g, '').trim();
  s = s.replace(/\bSri\s+/gi, '');
  s = s.replace(/\bAncient\s+/gi, '');
  s = s.replace(/\bDutch\s+/gi, '');
  s = s.replace(/\bRaja\s*Maha\s*Viharaya\b/gi, 'Raja Maha Vihara');
  s = s.replace(/\bRajamaha\s*Viharaya\b/gi, 'Rajamaha Vihara');
  s = s.replace(/\bViharaya\b/gi, 'Vihara');
  s = s.replace(/\bDevalaya\b/gi, 'Devale');
  s = s.replace(/\bKovil\b/gi, 'Temple');
  s = s.replace(/\bWewa\b/gi, 'Tank');
  s = s.replace(/\bFalls\b/gi, 'Waterfall');
  s = s.replace(/\bAranya\s*Senasanaya\b/gi, 'Forest Hermitage');
  return s.trim();
}

async function searchWikiSmart(dest) {
  const norm = normalizeName(dest.name);
  const query = `${norm} Sri Lanka`;
  const sUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`;
  const res = await fetch(sUrl, { headers: HEADERS });
  const data = await res.json();
  const hits = data?.query?.search || [];
  return hits.map((h) => h.title);
}

async function run() {
  console.log('Testing Smart Search on empty destinations:\n');
  for (const id of emptyIds) {
    const dest = destinations.find((d) => d.id === id);
    if (!dest) continue;
    const titles = await searchWikiSmart(dest);
    console.log(`[${dest.id}] "${dest.name}" -> Hits:`, titles);
  }
}

run();
