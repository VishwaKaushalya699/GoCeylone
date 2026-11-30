const GENERIC_WORDS = new Set([
  'temple', 'vihara', 'viharaya', 'devalaya', 'kovil', 'church', 'mosque',
  'beach', 'bay', 'lagoon', 'falls', 'waterfall', 'rock', 'mountain',
  'peak', 'hill', 'viewpoint', 'park', 'national', 'forest', 'reserve',
  'garden', 'botanical', 'lake', 'tank', 'wewa', 'reservoir', 'river',
  'bridge', 'fort', 'museum', 'island', 'point', 'cave', 'caves', 'ruins',
  'ancient', 'city', 'sri', 'lanka', 'the', 'of', 'and', 'at', 'in'
]);

function extractCoreTokens(destName) {
  const words = destName
    .replace(/['’"&,./()\-–—]/g, ' ')
    .split(/\s+/)
    .map(w => w.toLowerCase().trim())
    .filter(Boolean);
  const tokens = words.filter(w => !GENERIC_WORDS.has(w) && w.length >= 3);
  return tokens.length > 0 ? tokens : words.filter(w => w.length >= 3);
}

function distanceKm(coord1, coord2) {
  const [lng1, lat1] = coord1;
  const [lng2, lat2] = coord2;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const REJECT_WORDS = [
  'map', 'locator', 'flag', 'coat_of_arms', 'coat of arms', 'logo', 'icon',
  'diagram', 'chart', 'blank', 'grave', 'tombstone', 'portrait', 'newspaper',
  'plaque', 'ticket', 'notice', 'stamp', 'postcard', 'signboard', 'billboard',
  'satellite', 'drawing', 'sketch', 'illustration', 'floorplan', 'plan',
  'india', 'tamil nadu', 'kerala', 'karnataka', 'andhra pradesh', 'telangana',
  'maharashtra', 'gujarat', 'rajasthan', 'madhya pradesh', 'uttar pradesh',
  'bihar', 'odisha', 'orissa', 'west bengal', 'kolkata', 'mumbai', 'delhi',
  'nepal', 'pakistan', 'bangladesh', 'myanmar', 'thailand', 'cambodia',
  'indonesia', 'vietnam', 'united kingdom', 'england', 'london', 'united states'
];

function passesQuality(item) {
  const { url, title, width, height, categories = [] } = item;
  if (!url) return false;
  const cleanUrl = url.split('?')[0].toLowerCase();
  const validExts = ['.jpg', '.jpeg', '.png', '.webp'];
  if (!validExts.some((ext) => cleanUrl.endsWith(ext))) return false;

  // Strict landscape HD: width >= 1000, height >= 600, width / height >= 1.15
  if (width && width < 1000) return false;
  if (height && height < 600) return false;
  if (width && height && (width / height) < 1.15) return false;

  const combined = [title || '', cleanUrl, ...categories].join(' ').toLowerCase();
  for (const r of REJECT_WORDS) {
    if (combined.includes(r)) return false;
  }
  return true;
}

async function testTier2(name, coords) {
  const [lng, lat] = coords;
  const coreTokens = extractCoreTokens(name);
  const headers = { 'User-Agent': 'GoCeylonApp/1.0 (https://goceylon.local; contact@goceylon.local)' };
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}|${lng}&ggsradius=350&ggsnamespace=6&ggslimit=15&prop=imageinfo|categories|coordinates&iiprop=url|size|extmetadata&iiurlwidth=1600&format=json`;
  const res = await fetch(url, { headers }).then(r => r.json());
  const pages = Object.values(res?.query?.pages || {});

  const matched = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    const item = {
      title: p.title,
      url: info.thumburl || info.url,
      width: info.width,
      height: info.height,
      categories: (p.categories || []).map(c => c.title),
      coords: p.coordinates?.[0] ? { lat: p.coordinates[0].lat, lon: p.coordinates[0].lon } : null,
    };

    if (!passesQuality(item)) continue;

    // Check 350m distance or core tokens in title/categories
    let dist = null;
    if (item.coords) {
      dist = distanceKm([item.coords.lon, item.coords.lat], coords);
    }
    const within350m = dist !== null ? dist <= 0.35 : true; // generator=geosearch already queried radius=350m

    const textToCheck = `${item.title} ${item.categories.join(' ')}`.toLowerCase();
    const hasCoreToken = coreTokens.some(t => textToCheck.includes(t));

    if (within350m || hasCoreToken) {
      matched.push({ title: item.title, dist: dist ? dist.toFixed(3) + 'km' : '<350m', hasCoreToken, size: `${info.width}x${info.height}` });
    }
  }

  console.log(`\n📍 ${name} [tokens: ${coreTokens.join(', ')}] -> ${matched.length} verified photos from 350m geosearch:`);
  matched.slice(0, 3).forEach(m => console.log('   ✓', m.title, '| dist:', m.dist, '| hasCoreToken:', m.hasCoreToken, '|', m.size));
}

async function run() {
  await testTier2('Nine Arches Bridge Ella', [81.0608, 6.8767]);
  await testTier2('Sigiriya Lion Rock', [80.7603, 7.9570]);
  await testTier2('Galle Dutch Fort', [80.2170, 6.0300]);
  await testTier2('Diyaluma Falls & Upper Pools', [81.0319, 6.7333]);
}
run();
