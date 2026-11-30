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

  if (width && width < 1000) return false;
  if (height && height < 600) return false;
  if (width && height && (width / height) < 1.15) return false;

  const combined = [title || '', cleanUrl, ...categories].join(' ').toLowerCase();
  for (const r of REJECT_WORDS) {
    if (combined.includes(r)) return false;
  }
  return true;
}

async function testTier3(name, district) {
  const headers = { 'User-Agent': 'GoCeylonApp/1.0 (https://goceylon.local; contact@goceylon.local)' };
  const coreTokens = extractCoreTokens(name);
  const searchQueries = [];
  searchQueries.push(`intitle:"${name}" "Sri Lanka"`);
  
  const simplified = name.replace(/\s+(Ancient Kingdom|Ancient City|National Park|Rock Fortress|Forest Monastery|Bird Sanctuary)$/i, '').trim();
  if (simplified !== name) {
    searchQueries.push(`intitle:"${simplified}" "Sri Lanka"`);
  }
  if (coreTokens.length > 0 && coreTokens[0].length >= 4) {
    searchQueries.push(`intitle:"${coreTokens[0]}" "Sri Lanka"`);
  }

  const matched = [];
  for (const q of Array.from(new Set(searchQueries))) {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=12&prop=imageinfo|categories&iiprop=url|size&iiurlwidth=1600&format=json`;
    const res = await fetch(url, { headers }).then(r => r.json());
    const pages = Object.values(res?.query?.pages || {});

    for (const p of pages) {
      const info = p.imageinfo?.[0];
      if (!info) continue;
      const item = {
        title: p.title,
        url: info.thumburl || info.url,
        width: info.width,
        height: info.height,
        categories: (p.categories || []).map(c => c.title),
      };

      if (!passesQuality(item)) continue;

      const textToCheck = `${item.title} ${item.categories.join(' ')}`.toLowerCase();
      const hasCoreToken = coreTokens.some(t => textToCheck.includes(t));
      const hasSriLankaProof = textToCheck.includes('sri lanka') || textToCheck.includes('ceylon') || (district && textToCheck.includes(district.toLowerCase()));

      if (hasCoreToken && hasSriLankaProof) {
        matched.push({ title: item.title, size: `${info.width}x${info.height}` });
        if (matched.length >= 3) break;
      }
    }
    if (matched.length >= 2) break;
  }

  console.log(`\n🔍 Tier 3 Search: ${name} -> ${matched.length} matched:`);
  matched.forEach(m => console.log('   ✓', m.title, '|', m.size));
}

async function run() {
  await testTier3('Yapahuwa Rock Fortress', 'Kurunegala');
  await testTier3('Dambadeniya Ancient Kingdom', 'Kurunegala');
}
run();
