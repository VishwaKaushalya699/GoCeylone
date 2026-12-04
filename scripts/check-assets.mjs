import fs from 'node:fs';
import path from 'node:path';

const dir = 'public/images/destinations';
const names = new Set(fs.readdirSync(dir));
const lower = new Map([...names].map((n) => [n.toLowerCase(), n]));
const text = fs.readFileSync('src/data/fetchedDestinationPhotos.json', 'utf8');
const refs = [...text.matchAll(/images\/destinations\/([^"\\]+)/g)].map((m) => m[1]);
let bad = 0;
for (const r of refs) {
  if (!names.has(r)) {
    bad++;
    console.log('MISSING', r, lower.has(r.toLowerCase()) ? 'CASE -> ' + lower.get(r.toLowerCase()) : '');
  }
}
console.log('refs', refs.length, 'bad', bad);
console.log('non-lowercase files:', [...names].filter((n) => n !== n.toLowerCase()));
console.log('public:', fs.readdirSync('public'));
console.log('public/data:', fs.readdirSync('public/data'));
const cats = fs.readdirSync('public/images/categories');
console.log('categories:', cats);
for (const f of ['public/data/sriLankaProvinces.geojson', 'public/data/sriLankaDistricts.geojson']) {
  console.log(f, JSON.parse(fs.readFileSync(f, 'utf8')).features.length, 'features');
}
console.log(path.resolve('.'));
