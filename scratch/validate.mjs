import fs from "fs";
import western from "../src/data/provinces/western.js";
import central from "../src/data/provinces/central.js";
import southern from "../src/data/provinces/southern.js";
import uva from "../src/data/provinces/uva.js";
import sabaragamuwa from "../src/data/provinces/sabaragamuwa.js";
import northWestern from "../src/data/provinces/northWestern.js";
import northCentral from "../src/data/provinces/northCentral.js";
import eastern from "../src/data/provinces/eastern.js";
import northern from "../src/data/provinces/northern.js";

const all = [...western, ...central, ...southern, ...uva, ...sabaragamuwa, ...northWestern, ...northCentral, ...eastern, ...northern];
console.log("total", all.length);
const ids = new Map();
all.forEach((d) => ids.set(d.id, (ids.get(d.id) || 0) + 1));
console.log("dup ids", [...ids].filter(([, c]) => c > 1));

const geo = JSON.parse(fs.readFileSync("public/data/sriLankaDistricts.geojson", "utf8"));
function ringContains(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function polyContains(poly, x, y) {
  if (!ringContains(poly[0], x, y)) return false;
  for (let k = 1; k < poly.length; k++) if (ringContains(poly[k], x, y)) return false;
  return true;
}
function geomContains(g, x, y) {
  if (g.type === "Polygon") return polyContains(g.coordinates, x, y);
  return g.coordinates.some((p) => polyContains(p, x, y));
}
function ringDist(ring, x, y) { // min distance (deg) to vertices/edges, approx via vertices
  let m = 1e9; for (const [a, b] of ring) m = Math.min(m, Math.hypot(a - x, b - y)); return m;
}
const byName = Object.fromEntries(geo.features.map((f) => [f.properties.shapeName.replace(" District", ""), f.geometry]));
let bad = 0;
for (const d of all) {
  const [x, y] = d.coordinates;
  const range = x >= 79.6 && x <= 81.9 && y >= 5.9 && y <= 9.8;
  const g = byName[d.district];
  const inside = g && geomContains(g, x, y);
  if (!range || !inside) {
    bad++;
    let actual = geo.features.find((f) => geomContains(f.geometry, x, y));
    console.log(`BAD ${d.id} [${x},${y}] want ${d.district} got ${actual ? actual.properties.shapeName : "OUTSIDE ALL"} range=${range}`);
  }
}
console.log("bad", bad);
const perDistrict = {};
all.forEach((d) => (perDistrict[d.district] = (perDistrict[d.district] || 0) + 1));
console.log(Object.keys(perDistrict).length, "districts", JSON.stringify(perDistrict));
