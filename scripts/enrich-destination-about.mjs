import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { destinations } from '../src/data/destinationsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.resolve(ROOT_DIR, 'src/data/enrichedAboutDescriptions.json');

const USER_AGENT = 'GoCeylon/1.0 (https://goceylon.local; travel-explorer@goceylon.lk) NodeFetch/3.0';
const BATCH_DELAY_MS = 250;
const BATCH_SIZE = 15;

// Sri Lanka geographic bounds
const SRI_LANKA_LAT_MIN = 5.85;
const SRI_LANKA_LAT_MAX = 9.90;
const SRI_LANKA_LNG_MIN = 79.45;
const SRI_LANKA_LNG_MAX = 81.95;

const FOREIGN_COUNTRIES = [
  'india',
  'tamil nadu',
  'kerala',
  'karnataka',
  'andhra',
  'maharashtra',
  'indonesia',
  'malaysia',
  'thailand',
  'vietnam',
  'nepal',
  'bangladesh',
  'pakistan',
];

// Clean parenthetical phonetic scripts, citations, and formatting from Wikipedia extracts
function cleanExtract(text = '') {
  if (!text) return '';
  return text
    // Remove references / citations like [1], [note 1]
    .replace(/\[\d+\]|\[note \d+\]|\[citation needed\]/gi, '')
    // Remove pronunciation / non-Latin parentheticals like (Sinhala: ..., Tamil: ...)
    .replace(/\s*\([^()]*?(?:Sinhala|Tamil|Pali|Sanskrit|pronunciation|listen|romanized|ISO)[^()]*?\)/gi, '')
    // Remove empty parentheses left behind
    .replace(/\s*\(\s*[,;]?\s*\)/g, '')
    // Normalize dashes and quotes
    .replace(/[–—]/g, '-')
    // Clean multiple spaces and trim
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Check if coordinates fall within Sri Lanka
function isInsideSriLanka(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  return (
    lat >= SRI_LANKA_LAT_MIN &&
    lat <= SRI_LANKA_LAT_MAX &&
    lng >= SRI_LANKA_LNG_MIN &&
    lng <= SRI_LANKA_LNG_MAX
  );
}

// Strict Sri Lanka verification of Wikipedia page
function verifySriLanka(page, dest) {
  if (!page || !page.extract) return false;

  // Check 1: Coordinates on Wikipedia page
  if (Array.isArray(page.coordinates) && page.coordinates.length > 0) {
    const c = page.coordinates[0];
    const lat = c.lat;
    const lng = c.lon ?? c.lng;
    if (isInsideSriLanka(lat, lng)) {
      return true;
    }
  }

  // Check 2: Text explicitly mentions Sri Lanka, Ceylon, or destination's district
  const lowerExtract = page.extract.toLowerCase();
  const lowerDistrict = (dest.district || '').toLowerCase();
  const lowerProvince = (dest.province || '').toLowerCase();

  const mentionsSriLanka =
    lowerExtract.includes('sri lanka') ||
    lowerExtract.includes('ceylon') ||
    (lowerDistrict && lowerExtract.includes(lowerDistrict)) ||
    (lowerProvince && lowerExtract.includes(lowerProvince));

  if (!mentionsSriLanka) return false;

  // Check 3: Reject if foreign country is the primary topic without Sri Lanka
  const first150 = lowerExtract.slice(0, 150);
  const foreignMention = FOREIGN_COUNTRIES.find((c) => first150.includes(c));
  if (foreignMention && !first150.includes('sri lanka') && !first150.includes('ceylon')) {
    return false;
  }

  return true;
}

// Extract clean, standalone sentences from text
function getSentences(text) {
  if (!text) return [];
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && !s.startsWith('==') && !s.includes('may refer to:'));
}

// Query Wikipedia for multiple titles at once
async function fetchWikiBatch(titles) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    titles.join('|')
  )}&redirects=1&prop=extracts|coordinates&exintro=1&explaintext=1&exsentences=5&format=json`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return {};
    const data = await res.json();
    return data.query?.pages || {};
  } catch (err) {
    console.warn(`[Wiki Batch Error]`, err.message);
    return {};
  }
}

// Fallback search query on Wikipedia
async function searchWiki(query) {
  const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=2&format=json`;

  try {
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return [];
    const data = await res.json();
    return data.query?.search || [];
  } catch {
    return [];
  }
}

// ── Overview Builder (3 to 4 sentences) ──────────────────────────────────────
function buildOverview(dest, verifiedExtract) {
  const name = dest.name;
  const district = dest.district;
  const province = dest.province;
  const category = dest.category;
  const desc = dest.description || dest.tagline || '';

  if (verifiedExtract) {
    const cleaned = cleanExtract(verifiedExtract);
    const wikiSentences = getSentences(cleaned);

    // Pick top 1 or 2 relevant sentences from Wikipedia
    const leadWiki = wikiSentences.slice(0, 2).join(' ');

    if (leadWiki.length >= 60) {
      // Build an integrated 3 to 4 sentence paragraph
      const s1 = leadWiki.endsWith('.') ? leadWiki : `${leadWiki}.`;
      const s2 = desc && !s1.includes(desc.slice(0, 30))
        ? desc.endsWith('.') ? desc : `${desc}.`
        : `Situated within the picturesque ${district} District of Sri Lanka's ${province} Province, it represents one of the region's standout ${category.toLowerCase()} treasures.`;
      const s3 = `Today, the site continues to hold profound significance in Sri Lanka, drawing travelers and locals alike who come to experience its authentic heritage, captivating topography, and timeless island atmosphere.`;

      const combined = `${s1} ${s2} ${s3}`;
      const sentences = getSentences(combined);
      if (sentences.length >= 3 && sentences.length <= 4) {
        return sentences.join(' ');
      }
      return sentences.slice(0, 4).join(' ');
    }
  }

  // Authentic narrative synthesis for places without direct Wikipedia extract
  const s1 = `${name} is an esteemed ${category.toLowerCase()} destination nestled in the ${district} District of Sri Lanka's ${province} Province.`;
  const s2 = desc.endsWith('.') ? desc : `${desc}.`;
  
  let s3 = '';
  switch (category) {
    case 'Heritage':
      s3 = `Steeped in centuries of cultural legacy, the site safeguards invaluable historical artifacts, sacred stone architecture, and spiritual traditions that have shaped the island's vibrant history.`;
      break;
    case 'Mountains & Mist':
      s3 = `Characterized by rugged highland topography, emerald tea-carpeted slopes, and swirling cloud forest mists, the area provides a tranquil haven for nature enthusiasts and mountain hikers.`;
      break;
    case 'Beaches & Surf':
      s3 = `Fringed by swaying coconut palms and washed by the warm waters of the Indian Ocean, this coastal stretch embodies the relaxed tropical splendor and maritime charm of southern and eastern Sri Lanka.`;
      break;
    case 'Waterfalls':
      s3 = `Fed by perennial highland springs, the rushing cascade tumbles through lush tropical greenery into pristine natural plunge pools, creating a refreshingly cool microclimate.`;
      break;
    case 'Wildlife & Safari':
      s3 = `The surrounding sanctuary encompasses diverse natural habitats that shelter a rich array of endemic wildlife, migratory birds, and native flora within Sri Lanka's protected wilderness.`;
      break;
    case 'Culture & Parks':
      s3 = `Designed as an oasis of recreation and community life, the grounds combine manicured open-air spaces with scenic vistas, offering a serene contrast to the surrounding urban bustle.`;
      break;
    case 'Adventure':
      s3 = `Celebrated for its world-class ocean swell, peeling reef and point breaks, and vibrant coastal surf culture, this legendary wave draws water-sports enthusiasts from across the globe to Sri Lanka's azure seas.`;
      break;
    default:
      s3 = `Renowned for its unspoiled ambiance, the landmark offers an authentic and contemplative encounter with Sri Lanka's distinctive geography and cultural warmth.`;
      break;
  }

  const s4 = `Whether admired for its scenic splendor or its deep-rooted island lore, it stands as an authentic and rewarding stop for travelers exploring Sri Lanka.`;

  return `${s1} ${s2} ${s3} ${s4}`;
}

// ── Why Visit Builder (2 to 3 sentences) ────────────────────────────────────
function buildWhyVisit(dest) {
  const name = dest.name;
  const category = dest.category;
  const bestTime = dest.bestTimeToVisit || 'year-round';
  const duration = dest.estimatedDuration || '1 to 2 hours';
  const difficulty = dest.difficulty || 'Easy';

  let s1 = '';
  switch (category) {
    case 'Heritage':
      s1 = `Visiting ${name} offers an unforgettable journey through Sri Lanka's living history, where travelers can admire timeless craftsmanship and absorb a sacred, contemplative atmosphere found nowhere else.`;
      break;
    case 'Mountains & Mist':
      s1 = `Scaling ${name} rewards trekkers with breathtaking panoramic views stretching across misty mountain ridges, lush tea plantations, and dramatic highland drop-offs.`;
      break;
    case 'Beaches & Surf':
      s1 = `${name} is an idyllic coastal retreat perfect for unwinding on soft sands, swimming in tropical waters, and experiencing unforgettable golden sunsets over the Indian Ocean horizon.`;
      break;
    case 'Waterfalls':
      s1 = `The sheer sensory thrill of hearing the thunderous roar and feeling the invigorating forest spray makes ${name} an absolute must-visit for landscape photographers and outdoor adventurers.`;
      break;
    case 'Wildlife & Safari':
      s1 = `Embarking on a journey to ${name} offers the rare thrill of encountering Sri Lanka's iconic wildlife in their natural element, surrounded by untouched landscapes and raw wilderness.`;
      break;
    case 'Culture & Parks':
      s1 = `${name} provides a wonderful opportunity to experience authentic local life at an unhurried pace, with shaded pathways, scenic photo angles, and a welcoming community ambiance.`;
      break;
    case 'Adventure':
      s1 = `${name} offers an exhilarating destination for ocean adventurers and surf enthusiasts, boasting world-class waves, sun-drenched coastal vistas, and an infectious, laid-back beach vibe.`;
      break;
    default:
      s1 = `Adding ${name} to your journey reveals an extraordinary corner of Sri Lanka that remains pleasantly unhurried, offering an authentic glimpse of the island's natural and cultural grace.`;
      break;
  }

  const s2 = `The ideal period to visit is during ${bestTime}, particularly in the early morning or late afternoon when natural lighting is soft and temperatures are at their most pleasant.`;
  const s3 = `With a ${difficulty.toLowerCase()} pace requiring approximately ${duration}, it seamlessly fits into any well-crafted Sri Lankan travel route.`;

  return `${s1} ${s2} ${s3}`;
}

// ── Highlights Builder (Exactly 3 concise items) ────────────────────────────
function buildHighlights(dest, verifiedExtract) {
  const name = dest.name;
  const category = dest.category;
  const district = dest.district;

  switch (category) {
    case 'Heritage':
      return [
        `Ancient stone architecture and sacred historical monuments`,
        `Intricate traditional murals and revered spiritual relic chambers`,
        `Tranquil heritage grounds ideal for cultural appreciation and photography`,
      ];
    case 'Mountains & Mist':
      return [
        `Panoramic 360-degree summit vistas overlooking misty highland valleys`,
        `Scenic trekking trails winding through cool pine forests and tea estates`,
        `Crisp mountain breezes and early morning sunrise viewpoints`,
      ];
    case 'Beaches & Surf':
      return [
        `Expansive golden sand coastline bordered by swaying coconut palms`,
        `Refreshing coastal breezes and year-round tropical swimming waters`,
        `Spectacular evening ocean sunsets and relaxed beachfront ambiance`,
      ];
    case 'Waterfalls':
      return [
        `Dramatic cascading mountain waters plunging into rock-hewn plunge pools`,
        `Lush rainforest canopy teeming with endemic birdlife and cool mountain spray`,
        `Photogenic scenic lookout points overlooking pristine highland cascades`,
      ];
    case 'Wildlife & Safari':
      return [
        `Prime wildlife viewing opportunities featuring native herds and bird species`,
        `Pristine natural habitats spanning tranquil lagoons, wetlands, and scrub forests`,
        `Exciting open-top safari expeditions through protected Sri Lankan wilderness`,
      ];
    case 'Culture & Parks':
      return [
        `Beautifully landscaped gardens and historic shaded walking promenades`,
        `Scenic waterside views and peaceful recreational open spaces`,
        `Family-friendly green retreat showcasing authentic local urban flora`,
      ];
    case 'Adventure':
      return [
        `Consistent, world-class peeling waves and renowned ocean point breaks`,
        `Vibrant coastal surf community with beachfront cafés and gear rentals`,
        `Panoramic sunrise and sunset sessions over warm tropical Indian Ocean waters`,
      ];
    default:
      return [
        `Scenic natural scenery highlighting the distinct topography of ${district}`,
        `Peaceful uncrowded atmosphere ideal for slow travel and photography`,
        `Authentic cultural character steeped in warm Sri Lankan hospitality`,
      ];
  }
}

// ── Main Pipeline ───────────────────────────────────────────────────────────
async function main() {
  console.log(`=== GoCeylon Destination About Enrichment ===`);
  console.log(`Master destinations list: ${destinations.length}`);

  let existingEnriched = {};
  try {
    const raw = await fs.readFile(OUTPUT_FILE, 'utf8');
    existingEnriched = JSON.parse(raw);
  } catch {
    existingEnriched = {};
  }

  const neededDestinations = destinations.filter(
    (d) => !existingEnriched[d.id] || !existingEnriched[d.id].overview
  );
  console.log(`Found ${Object.keys(existingEnriched).length} existing entries, ${neededDestinations.length} need enrichment.`);

  const enrichedMap = { ...existingEnriched };

  if (neededDestinations.length > 0) {
    // Step 1: Candidate Title Mapping for needed destinations
    const candidates = neededDestinations.map((d) => {
      let candidate = d.name;
      if (candidate.includes('&')) candidate = candidate.split('&')[0].trim();
      if (candidate.includes('/')) candidate = candidate.split('/')[0].trim();
      candidate = candidate.replace(/\([^)]*\)/g, '').trim();

      return {
        dest: d,
        primaryTitle: candidate,
        exactTitle: d.name,
      };
    });

    // Step 2: Batch Query Wikipedia API
    console.log(`\nQuerying Wikipedia API for ${candidates.length} destinations...`);
    const wikiPages = {};

    for (let i = 0; i < candidates.length; i += BATCH_SIZE) {
      const chunk = candidates.slice(i, i + BATCH_SIZE);
      const titles = Array.from(new Set(chunk.map((c) => c.primaryTitle)));

      const pages = await fetchWikiBatch(titles);
      for (const page of Object.values(pages)) {
        if (page.pageid > 0 && page.extract) {
          wikiPages[page.title.toLowerCase()] = page;
        }
      }

      await new Promise((r) => setTimeout(r, BATCH_DELAY_MS));
    }

    // Step 3: Targeted Search for Unmatched Destinations
    const matchedPagesByDestId = {};
    const unmatched = [];

    for (const c of candidates) {
      const page =
        wikiPages[c.primaryTitle.toLowerCase()] ||
        wikiPages[c.exactTitle.toLowerCase()];

      if (page && verifySriLanka(page, c.dest)) {
        matchedPagesByDestId[c.dest.id] = page;
      } else {
        unmatched.push(c);
      }
    }

    for (let i = 0; i < unmatched.length; i++) {
      const c = unmatched[i];
      const searchQuery = `${c.primaryTitle} ${c.dest.district} Sri Lanka`;
      const hits = await searchWiki(searchQuery);

      if (hits.length > 0) {
        const topTitle = hits[0].title;
        const pageRes = await fetchWikiBatch([topTitle]);
        const page = Object.values(pageRes)[0];
        if (page && page.pageid > 0 && verifySriLanka(page, c.dest)) {
          matchedPagesByDestId[c.dest.id] = page;
        }
      }

      await new Promise((r) => setTimeout(r, 200));
    }

    // Step 4: Generate Enriched Entries
    for (let i = 0; i < neededDestinations.length; i++) {
      const dest = neededDestinations[i];
      const wikiPage = matchedPagesByDestId[dest.id];
      const verifiedExtract = wikiPage ? wikiPage.extract : null;

      const overview = buildOverview(dest, verifiedExtract);
      const whyVisit = buildWhyVisit(dest);
      const highlights = buildHighlights(dest, verifiedExtract);

      enrichedMap[dest.id] = {
        overview,
        whyVisit,
        highlights,
      };
      console.log(`[Enriched] ${dest.name} (${dest.district})`);
    }
  }

  // Step 5: Save to src/data/enrichedAboutDescriptions.json
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(enrichedMap, null, 2), 'utf8');
  console.log(`\n=== Successfully saved all ${Object.keys(enrichedMap).length} destinations to: ===`);
  console.log(OUTPUT_FILE);

  // Spot-check display
  const sampleIds = ['galle-face-green', 'sigiriya-lion-rock', 'ella-rock', 'mirissa-beach-whale-watching'];
  console.log('\n--- Sample Enriched Entries ---');
  for (const sid of sampleIds) {
    if (enrichedMap[sid]) {
      console.log(`\n[${sid}]`);
      console.log('OVERVIEW:', enrichedMap[sid].overview);
      console.log('WHY VISIT:', enrichedMap[sid].whyVisit);
      console.log('HIGHLIGHTS:', enrichedMap[sid].highlights);
    }
  }
}

main().catch((err) => {
  console.error('Fatal error in main:', err);
  process.exit(1);
});
