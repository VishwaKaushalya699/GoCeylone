import fs from "fs";
const d = JSON.parse(fs.readFileSync("public/data/sriLankaDistricts.geojson","utf8"));
console.log(d.features.length, d.features.map(f=>f.properties.shapeName).sort().join(" | "));
const src = fs.readFileSync("src/data/destinationsData.js","utf8");
const urls = [...new Set([...src.matchAll(/https:\/\/images\.unsplash\.com\/(photo-[\w-]+)/g)].map(m=>m[1]))];
console.log(urls.length); console.log(urls.join("\n"));
