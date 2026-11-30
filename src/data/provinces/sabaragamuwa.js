import { build, H, M, B, F, S, P } from "./_build.js";

const ratnapura = build("Sabaragamuwa", "Ratnapura", [
  ["sri-pada-adams-peak", "Sri Pada Adam's Peak", 4.9, M, 80.4990, 6.8097, "Sacred mountain with a sunrise pilgrimage", "A 2,243-metre peak sacred to Buddhists, Hindus, Muslims and Christians, climbed by thousands of steps at night to watch sunrise from the summit.", "December – May", { difficulty: "Challenging", estimatedDuration: "6–8 hours" }],
  ["sinharaja-forest-reserve", "Sinharaja Forest Reserve", 4.8, S, 80.4200, 6.4000, "UNESCO rainforest of endemic species", "Sri Lanka's last large tract of primary rainforest, home to endemic birds, purple-faced langurs and leeches, with guided walks.", "January – April", { difficulty: "Moderate", estimatedDuration: "Full day" }],
  ["udawalawe-national-park", "Udawalawe National Park", 4.7, S, 80.8300, 6.4500, "Reliable elephant sightings", "A park where jeep safaris almost guarantee elephant herds beside a large reservoir, plus buffalo, crocodiles and birds.", "May – September", { estimatedDuration: "Half day" }],
  ["elephant-transit-home-udawalawe", "Elephant Transit Home Udawalawe", 4.7, S, 80.8420, 6.4350, "Orphaned calves fed and released", "A rehabilitation centre where orphaned baby elephants are cared for until they are old enough to be released into the park.", "Year-round; feeding times", { estimatedDuration: "1–2 hours" }],
  ["bopath-ella", "Bopath Ella", 4.5, F, 80.4000, 6.7040, "Leaf-shaped waterfall near Ratnapura", "A waterfall shaped like a bo leaf, close to the road and ideal for a short stop with a swim in the pool.", "December – April", { estimatedDuration: "1–2 hours" }],
  ["bakers-bend-belihuloya", "Baker's Bend Belihuloya", 4.7, P, 80.7800, 6.7100, "River bend with natural pools", "A scenic bend of the Belihul Oya with clear natural pools, popular for picnics and cool swims.", "December – April", { estimatedDuration: "2 hours" }],
  ["bambarakanda-falls", "Bambarakanda Falls", 4.8, F, 80.7770, 6.6880, "Sri Lanka's tallest waterfall at 263 metres", "A tall ribbon of water falling over a cliff, framed by pine forest and reached by a short walk.", "December – April", { estimatedDuration: "2 hours" }],
  ["hawagala-mountain", "Hawagala Mountain", 4.7, M, 80.4100, 6.6900, "Rocky peak with sweeping hill views", "A lesser-known rocky peak with panoramic views of the Ratnapura countryside and surrounding hills.", "January – April", { difficulty: "Moderate", estimatedDuration: "3 hours" }],
  ["maha-saman-devalaya", "Maha Saman Devalaya", 4.8, H, 80.3930, 6.6740, "Shrine of the guardian god of Adam's Peak", "A historic shrine in Ratnapura dedicated to the deity Saman, with ornate carvings and an ancient atmosphere.", "Year-round", { estimatedDuration: "1 hour" }],
]);

const kegalle = build("Sabaragamuwa", "Kegalle", [
  ["pinnawala-elephant-orphanage", "Pinnawala Elephant Orphanage", 4.4, S, 80.3880, 7.3000, "Elephants bathing in the river", "A famous orphanage where herds of elephants bathe in the Maha Oya daily. Best visited at feeding and bathing times.", "Year-round", { estimatedDuration: "2 hours" }],
  ["kitulgala-white-water-rafting", "Kitulgala White-Water Rafting", 4.6, P, 80.4150, 6.9880, "Rapids on the Kelani River", "Sri Lanka's adventure capital, with rafting through gentle to wild rapids amid rainforest, plus canyoning and forest walks.", "December – April", { difficulty: "Moderate", estimatedDuration: "Half day" }],
  ["belilena-cave", "Belilena Cave", 4.5, H, 80.4428, 6.9978, "Prehistoric cave dwelling in Kitulgala", "A cave once inhabited by prehistoric people, where some of Sri Lanka's oldest human remains have been found.", "Year-round", { difficulty: "Moderate", estimatedDuration: "1–2 hours" }],
  ["bible-rock-bathalegala", "Bible Rock Bathalegala", 4.7, M, 80.3500, 7.1600, "Open-book shaped rock with views", "A distinctive rock shaped like an open bible, with a hike to the summit offering views across Kegalle's green hills.", "December – April", { difficulty: "Moderate", estimatedDuration: "2–3 hours" }],
  ["saradiel-village-uthuwankanda", "Saradiel Village Uthuwankanda", 4.4, H, 80.4500, 7.2300, "Legend of Sri Lanka's Robin Hood", "A hilltop area linked to the folk hero Saradiel, with pleasant views and a small museum of local lore.", "Year-round", { estimatedDuration: "1–2 hours" }],
  ["alagalla-mountain-range", "Alagalla Mountain Range", 4.7, M, 80.4200, 7.1800, "Ridge walk with jungle views", "A scenic ridge with hiking trails through forest, with views of surrounding hills and valleys.", "December – April", { difficulty: "Moderate", estimatedDuration: "Half day" }],
  ["devanagala-rock-temple", "Devanagala Rock Temple", 4.6, H, 80.3300, 7.2500, "Temple perched on a massive rock", "A temple built on a huge rock, with a stairway climb to a shrine and views of the valleys below.", "Year-round", { difficulty: "Moderate", estimatedDuration: "1–2 hours" }],
]);

export default [...ratnapura, ...kegalle];
