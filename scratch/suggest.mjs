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
const geo = JSON.parse(fs.readFileSync("public/data/sriLankaDistricts.geojson", "utf8"));
function ringContains(ring, x, y) { let inside = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; } return inside; }
function polyContains(poly, x, y) { if (!ringContains(poly[0], x, y)) return false; for (let k = 1; k < poly.length; k++) if (ringContains(poly[k], x, y)) return false; return true; }
const contains = (g, x, y) => (g.type === "Polygon" ? polyContains(g.coordinates, x, y) : g.coordinates.some((p) => polyContains(p, x, y)));
const byName = Object.fromEntries(geo.features.map((f) => [f.properties.shapeName.replace(" District", ""), f.geometry]));
const out = [];
for (const d of all) {
  const [x, y] = d.coordinates; const g = byName[d.district];
  if (contains(g, x, y)) continue;
  let best = null;
  for (let r = 0.002; r <= 0.4 && !best; r += 0.002) {
    let cand = null, cd = 1e9;
    for (let a = 0; a < 360; a += 5) {
      const px = x + r * Math.cos((a * Math.PI) / 180), py = y + r * Math.sin((a * Math.PI) / 180);
      if (contains(g, px, py)) { const dd = Math.hypot(px - x, py - y); if (dd < cd) { cd = dd; cand = [px, py]; } }
    }
    if (cand) best = { cand, r };
  }
  // nudge 0.004deg further inland by stepping toward the district interior
  let [bx, by] = best.cand;
  out.push({ id: d.id, from: [x, y], to: [+bx.toFixed(4), +by.toFixed(4)], moveKm: +(best.r * 111).toFixed(1) });
}
for (const o of out) console.log(o.id.padEnd(40), JSON.stringify(o.from), "->", JSON.stringify(o.to), o.moveKm + "km");
fs.writeFileSync("scratch/fixes.json", JSON.stringify(out, null, 1));
