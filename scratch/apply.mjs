import fs from "fs";
const fixes = JSON.parse(fs.readFileSync("scratch/fixes.json", "utf8"));
const files = ["western", "central", "southern", "uva", "sabaragamuwa", "northWestern", "northCentral", "eastern", "northern"].map((f) => `src/data/provinces/${f}.js`);
const extra = { "udawalawe-national-park": [80.8300, 6.4500] };
let applied = 0;
for (const f of files) {
  let src = fs.readFileSync(f, "utf8");
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*\["([^"]+)",/);
    if (!m) continue;
    const fix = fixes.find((x) => x.id === m[1]);
    if (!fix) continue;
    let [lng, lat] = fix.to;
    if (extra[m[1]]) [lng, lat] = extra[m[1]];
    const re = /, ([HMBFSP]), (-?[\d.]+), (-?[\d.]+), "/;
    if (!re.test(lines[i])) { console.log("no match", m[1]); continue; }
    lines[i] = lines[i].replace(re, `, $1, ${lng.toFixed(4)}, ${lat.toFixed(4)}, "`);
    applied++;
  }
  fs.writeFileSync(f, lines.join("\n"));
}
console.log("applied", applied);
