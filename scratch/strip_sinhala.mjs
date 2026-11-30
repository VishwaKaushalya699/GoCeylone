import fs from "fs";
const dir = "src/data/provinces/";
const files = ["western", "central", "southern", "uva", "sabaragamuwa", "northWestern", "northCentral", "eastern", "northern"];
let total = 0;
for (const f of files) {
  const p = `${dir}${f}.js`;
  let src = fs.readFileSync(p, "utf8");
  let n = 0;
  // Row shape: ["id", "Name", "<sinhala>", 4.6, ...]  ->  ["id", "Name", 4.6, ...]
  src = src.replace(/^(\s*\["[^"]+", "[^"]+"), "[^"]*", (\d\.\d),/gm, (_, head, rating) => {
    n++;
    return `${head}, ${rating},`;
  });
  fs.writeFileSync(p, src);
  console.log(f, n);
  total += n;
}
console.log("rows updated", total);

// destinationsData.js: drop sinhalaName from provinceData entries
const dp = "src/data/destinationsData.js";
let d = fs.readFileSync(dp, "utf8");
d = d.replace(/sinhalaName: "[^"]*", /g, "");
fs.writeFileSync(dp, d);

// Any Sinhala characters left anywhere in src?
const walk = (p) => fs.statSync(p).isDirectory() ? fs.readdirSync(p).flatMap((c) => walk(`${p}/${c}`)) : [p];
const left = walk("src").filter((p) => /\.(jsx?|css)$/.test(p) && /[\u0D80-\u0DFF]/.test(fs.readFileSync(p, "utf8")));
console.log("files still containing Sinhala script:", left);
