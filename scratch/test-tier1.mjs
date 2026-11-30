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

function getWikipediaSearchVariants(name, district) {
  const list = [name];
  
  // Clean name: remove parentheses and &
  const clean = name.replace(/[()]/g, '').trim();
  if (clean !== name) list.push(clean);

  // If contains &
  if (name.includes('&')) {
    const parts = name.split('&').map(s => s.trim());
    parts.forEach(p => list.push(p));
  }

  // Remove common suffixes like "Ella", "Viewpoint", "Rock", "Beach" at end
  const suffixRegex = /\s+(Rock|Viewpoint|Ella|Beach|Park|Fort|Temple|Vihara|Viharaya|Sanctuary|Falls|Waterfall)$/i;
  if (suffixRegex.test(name)) {
    list.push(name.replace(suffixRegex, '').trim());
  }

  // Also try primary core token if >= 4 chars
  const core = extractCoreTokens(name);
  if (core.length > 0 && core[0].length >= 4) {
    list.push(core[0].charAt(0).toUpperCase() + core[0].slice(1));
  }

  return Array.from(new Set(list));
}

async function testTier1(name, coords, district) {
  const headers = { 'User-Agent': 'GoCeylonApp/1.0 (https://goceylon.local; contact@goceylon.local)' };
  const titlesToTry = getWikipediaSearchVariants(name, district);

  for (const title of titlesToTry) {
    const url = 'https://en.wikipedia.org/w/api.php?action=query&titles=' + encodeURIComponent(title) + '&redirects=1&prop=pageimages|coordinates|extracts&exintro=1&explaintext=1&pithumbsize=1600&format=json';
    const res = await fetch(url, { headers }).then(r => r.json());
    const page = Object.values(res?.query?.pages || {})[0];
    if (!page || page.missing) continue;

    const pageCoords = page.coordinates?.[0];
    const dist = pageCoords ? distanceKm([pageCoords.lon, pageCoords.lat], coords) : null;
    const intro = (page.extract || '').toLowerCase();
    const mentionsSriLanka = intro.includes('sri lanka');
    const mentionsDistrict = district ? intro.includes(district.toLowerCase()) : false;

    // Strict verification rule
    const passesCoord = dist !== null && dist <= 3.0;
    const passesText = mentionsSriLanka && mentionsDistrict;

    if (passesCoord || passesText) {
      console.log(name, '-> [SUCCESS:', page.title, '] dist:', dist !== null ? dist.toFixed(2) + 'km' : 'no coords', 'mentionsSL:', mentionsSriLanka, 'mentionsDist:', mentionsDistrict, 'thumb:', !!page.thumbnail?.source);
      return page.thumbnail?.source;
    }
  }
  console.log(name, '-> [NO MATCH after checking:', titlesToTry.join(', '), ']');
  return null;
}

async function run() {
  await testTier1('Sigiriya Lion Rock', [80.7603, 7.9570], 'Matale');
  await testTier1('Sri Dalada Maligawa', [80.6413, 7.2936], 'Kandy');
  await testTier1('Galle Dutch Fort', [80.2170, 6.0300], 'Galle');
  await testTier1('Yala National Park', [81.5000, 6.3667], 'Hambantota');
  await testTier1('Bentota Beach', [79.9965, 6.4300], 'Kalutara');
  await testTier1('Nine Arches Bridge Ella', [81.0608, 6.8767], 'Badulla');
}
run();
