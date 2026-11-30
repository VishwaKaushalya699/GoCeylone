import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { destinations } from '../src/data/destinationsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DEST_DIR = path.resolve(ROOT_DIR, 'public/images/destinations');
const CATEGORY_DIR = path.resolve(ROOT_DIR, 'public/images/categories');
const OUTPUT_FILE = path.resolve(ROOT_DIR, 'src/data/fetchedDestinationPhotos.json');

const BATCH_SIZE = 5;
const BATCH_DELAY_MS = 350;
const REQUEST_TIMEOUT_MS = 10000;

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// Blacklist of watermarked stock photo domains
const BLACKLISTED_DOMAINS = [
  'shutterstock.com',
  'alamy.com',
  'gettyimages.',
  'istockphoto.com',
  'dreamstime.com',
  '123rf.com',
  'depositphotos.com',
  'vecteezy.com',
  'pinterest.com',
  'pinimg.com',
  'freepik.com',
  'stockphoto',
];

// Blacklist keywords in URL or title (foreign locations, graphics, symbols)
const BLACKLIST_KEYWORDS = [
  'india',
  'indian',
  'tamil nadu',
  'tamil_nadu',
  'kerala',
  'chennai',
  'madurai',
  'map',
  'locator',
  'logo',
  'flag',
  'diagram',
  'clipart',
  'icon',
  'drawing',
  'passport',
  'badge',
  'banner',
  'symbol',
  'emblem',
];

// Verified category cover image sources to download locally as clean fallbacks
const CATEGORY_COVERS = {
  'Heritage': 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4c/Sigiriya_Air.jpg/1280px-Sigiriya_Air.jpg',
  'Mountains & Mist': 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Adam%27s_Peak_Sri_Pada.jpg/1280px-Adam%27s_Peak_Sri_Pada.jpg',
  'Beaches & Surf': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/53/Mirissa_Beach_Sri_Lanka.jpg/1280px-Mirissa_Beach_Sri_Lanka.jpg',
  'Waterfalls': 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/Diyaluma_Falls.jpg/1280px-Diyaluma_Falls.jpg',
  'Wildlife & Safari': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a2/Sri_Lankan_Leopard_Yala.jpg/1280px-Sri_Lankan_Leopard_Yala.jpg',
  'Culture & Parks': 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Peradeniya_Botanical_Gardens.jpg/1280px-Peradeniya_Botanical_Gardens.jpg',
  'Hidden Gems': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Ambuluwawa_Tower.jpg/1280px-Ambuluwawa_Tower.jpg',
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function isUrlFiltered(url, title = '') {
  const combined = `${url} ${title}`.toLowerCase();
  for (const domain of BLACKLISTED_DOMAINS) {
    if (combined.includes(domain)) return true;
  }
  for (const kw of BLACKLIST_KEYWORDS) {
    // word boundary check or substring
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    if (regex.test(combined)) return true;
  }
  return false;
}

// ── 1. DuckDuckGo Image Search ──────────────────────────────────────────────
async function searchDuckDuckGo(query) {
  try {
    const pageUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(pageUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const html = await res.text();
    const vqdMatch = html.match(/vqd=(?:["']?)([\d-]+)(?:["']?)/);
    const vqd = vqdMatch ? vqdMatch[1] : null;
    if (!vqd) return [];

    const iUrl = `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${vqd}&f=,,,&p=1`;
    const iController = new AbortController();
    const iTimeout = setTimeout(() => iController.abort(), REQUEST_TIMEOUT_MS);
    const iRes = await fetch(iUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Referer: 'https://duckduckgo.com/',
        Accept: 'application/json',
      },
      signal: iController.signal,
    });
    clearTimeout(iTimeout);
    if (!iRes.ok) return [];

    const data = await iRes.json();
    const results = data.results || [];
    const valid = [];

    for (const item of results) {
      if (!item.image) continue;
      if (isUrlFiltered(item.image, item.title)) continue;
      valid.push({
        url: item.image,
        width: item.width || 0,
        height: item.height || 0,
        title: item.title || '',
      });
    }

    // Sort: landscape photos with width >= 700 first
    valid.sort((a, b) => {
      const aLandscape = a.width >= 700 && a.width > a.height ? 1 : 0;
      const bLandscape = b.width >= 700 && b.width > b.height ? 1 : 0;
      return bLandscape - aLandscape;
    });

    return valid;
  } catch {
    return [];
  }
}

// ── 2. Bing Image Search Fallback ────────────────────────────────────────────
async function searchBing(query) {
  try {
    const url = `https://www.bing.com/images/search?q=${encodeURIComponent(query)}&first=1`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const html = await res.text();
    const matches = [...html.matchAll(/murl&quot;:&quot;(https?:[^&]+)&quot;/g)].map((m) =>
      decodeURIComponent(m[1])
    );

    const valid = [];
    for (const mUrl of matches) {
      if (isUrlFiltered(mUrl)) continue;
      valid.push({ url: mUrl, width: 800, height: 600, title: '' });
    }
    return valid;
  } catch {
    return [];
  }
}

// ── 3. Wikimedia Commons Fallback ───────────────────────────────────────────
async function searchWikimedia(destName) {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(destName + ' Sri Lanka')}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1280&format=json`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'GoCeylon/1.0 (contact@goceylon.local)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];

    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    const valid = [];

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const imgUrl = info.thumburl || info.url;
      if (!imgUrl) continue;
      if (isUrlFiltered(imgUrl, page.title)) continue;
      valid.push({
        url: imgUrl,
        width: info.thumbwidth || info.width || 800,
        height: info.thumbheight || info.height || 600,
        title: page.title || '',
      });
    }
    return valid;
  } catch {
    return [];
  }
}

// ── Download Image and Validate Size / MIME ─────────────────────────────────
async function downloadImage(url, targetPathBase) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        Referer: 'https://duckduckgo.com/',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) return null;

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/') || contentType.includes('svg')) {
      return null;
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Minimum size check: 15,000 bytes (> 15 KB)
    if (buffer.length < 15000) {
      return null;
    }

    // Determine extension
    let ext = '.jpg';
    if (contentType.includes('png')) ext = '.png';
    else if (contentType.includes('webp')) ext = '.webp';
    else if (contentType.includes('avif')) ext = '.avif';

    const fullPath = `${targetPathBase}${ext}`;
    await fs.writeFile(fullPath, buffer);

    const publicPath = `/images/destinations/${path.basename(fullPath)}`;
    return publicPath;
  } catch {
    return null;
  }
}

// Check existing downloaded local images for destination
async function getExistingLocalImages(destId) {
  const existing = [];
  try {
    const files = await fs.readdir(DEST_DIR);
    for (let i = 1; i <= 3; i++) {
      const prefix = `${destId}-${i}.`;
      const found = files.find((f) => f.startsWith(prefix));
      if (found) {
        const fullPath = path.join(DEST_DIR, found);
        const st = await fs.stat(fullPath);
        if (st.size >= 15000) {
          existing.push(`/images/destinations/${found}`);
        }
      }
    }
  } catch {
    // directory may not exist yet
  }
  return existing;
}

// ── Ensure Local Category Cover Images Exist ────────────────────────────────
async function ensureCategoryCovers() {
  await fs.mkdir(CATEGORY_DIR, { recursive: true });
  for (const [category, url] of Object.entries(CATEGORY_COVERS)) {
    const filename = `${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg`;
    const filePath = path.join(CATEGORY_DIR, filename);
    try {
      const st = await fs.stat(filePath);
      if (st.size >= 15000) continue; // already downloaded
    } catch {
      // download
    }
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length >= 15000) {
          await fs.writeFile(filePath, buf);
          console.log(`[Category Cover] Downloaded local fallback for "${category}"`);
        }
      }
    } catch (err) {
      console.warn(`[Category Cover] Failed to download fallback for ${category}:`, err.message);
    }
  }
}

// ── Main Pipeline ───────────────────────────────────────────────────────────
async function main() {
  console.log(`=== GoCeylon Local Image Downloader ===`);
  console.log(`Total destinations: ${destinations.length}`);

  await fs.mkdir(DEST_DIR, { recursive: true });
  await ensureCategoryCovers();

  // Load existing fetchedDestinationPhotos.json
  let existingManifest = {};
  try {
    const content = await fs.readFile(OUTPUT_FILE, 'utf8');
    existingManifest = JSON.parse(content);
  } catch {
    existingManifest = {};
  }

  const manifest = {};
  let totalDownloaded = 0;
  let alreadyComplete = 0;

  // Process destinations in batches of BATCH_SIZE
  for (let i = 0; i < destinations.length; i += BATCH_SIZE) {
    const batch = destinations.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (dest, batchIdx) => {
        const overallIdx = i + batchIdx + 1;

        // Check if destination already has valid local images
        const localImages = await getExistingLocalImages(dest.id);
        if (localImages.length >= 3) {
          manifest[dest.id] = localImages;
          alreadyComplete++;
          console.log(`[${overallIdx}/${destinations.length}] Kept ${localImages.length} existing local photos for "${dest.name}"`);
          return;
        }

        const query = `"${dest.name}" ${dest.district || ''} Sri Lanka`.trim();
        console.log(`[${overallIdx}/${destinations.length}] Searching web for: ${query}`);

        // 1. DuckDuckGo search
        let candidates = await searchDuckDuckGo(query);

        // 2. Fallbacks if DDG returned fewer than 2
        if (candidates.length < 2) {
          const bingResults = await searchBing(query);
          candidates = [...candidates, ...bingResults];
        }
        if (candidates.length < 2) {
          const wikiResults = await searchWikimedia(dest.name);
          candidates = [...candidates, ...wikiResults];
        }
        // Also check if existing manifest had prior Wikimedia URLs
        if (candidates.length < 3 && existingManifest[dest.id]?.length > 0) {
          for (const priorUrl of existingManifest[dest.id]) {
            if (typeof priorUrl === 'string' && priorUrl.startsWith('http') && !isUrlFiltered(priorUrl)) {
              candidates.push({ url: priorUrl, width: 1000, height: 700, title: '' });
            }
          }
        }

        // Deduplicate candidates by URL
        const seenUrls = new Set();
        const uniqueCandidates = [];
        for (const c of candidates) {
          if (!seenUrls.has(c.url)) {
            seenUrls.add(c.url);
            uniqueCandidates.push(c);
          }
        }

        // Download up to 3 images
        const currentSaved = [...localImages];
        let nextSlot = currentSaved.length + 1;

        for (const candidate of uniqueCandidates) {
          if (currentSaved.length >= 3) break;
          const targetPathBase = path.join(DEST_DIR, `${dest.id}-${nextSlot}`);
          const publicUrl = await downloadImage(candidate.url, targetPathBase);
          if (publicUrl) {
            currentSaved.push(publicUrl);
            totalDownloaded++;
            nextSlot++;
          }
        }

        manifest[dest.id] = currentSaved;
        console.log(`[${overallIdx}/${destinations.length}] ${currentSaved.length} local photos ready for "${dest.name}"`);
      })
    );

    // Save progress to manifest
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(manifest, null, 2), 'utf8');

    if (i + BATCH_SIZE < destinations.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }

  // Final write
  await fs.writeFile(OUTPUT_FILE, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`\n=== Download Complete ===`);
  console.log(`Total new images downloaded: ${totalDownloaded}`);
  console.log(`Destinations with local images: ${Object.values(manifest).filter((v) => v.length > 0).length}/${destinations.length}`);
  console.log(`Manifest saved to ${OUTPUT_FILE}`);
}

main().catch((err) => {
  console.error('Fatal error in fetch-destination-photos:', err);
  process.exit(1);
});
