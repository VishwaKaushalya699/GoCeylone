import { build, H, M, B, F, S, P } from "./_build.js";

const kurunegala = build("North Western", "Kurunegala", [
  ["yapahuwa-rock-fortress", "Yapahuwa Rock Fortress", 4.7, H, 80.3733, 7.8167, "13th-century capital with a grand stairway", "A medieval rock fortress that briefly served as Sri Lanka's capital, with an ornate stone staircase leading to a ruined palace and sweeping views.", "Year-round", { difficulty: "Moderate", estimatedDuration: "2 hours" }],
  ["ethagala-elephant-rock", "Ethagala Elephant Rock", 4.5, M, 80.3640, 7.4850, "Elephant-shaped rock above Kurunegala", "A giant rock shaped like a crouching elephant, with a climb to its summit and a Buddha statue overlooking Kurunegala.", "Year-round", { difficulty: "Moderate", estimatedDuration: "1–2 hours" }],
  ["panduwasnuwara-ancient-city", "Panduwasnuwara Ancient City", 4.6, H, 80.1500, 7.7000, "Ruins of an early Sinhalese capital", "The remains of a 12th-century capital of the Sinhalese kings, with the ruins of a palace, a monastery and ancient tanks.", "Year-round", { estimatedDuration: "2 hours" }],
  ["ridi-viharaya", "Ridi Viharaya", 4.7, H, 80.4370, 7.5480, "Silver Temple built from a silver ore find", "A 2nd-century BCE temple famed for its silver ore donation by King Dutugemunu, with a Kandyan-era painted cave and wide views.", "Year-round", { estimatedDuration: "1–2 hours" }],
  ["arankele-forest-monastery", "Arankele Forest Monastery", 4.7, H, 80.2900, 7.7000, "Meditation ruins hidden in dense forest", "A forest monastery of meditation platforms, stone bridges and ruined buildings, linked by shaded paths in a tranquil forest.", "Year-round", { estimatedDuration: "2 hours" }],
  ["bathalagoda-tank", "Bathalagoda Tank", 4.5, P, 80.4000, 7.6200, "Ancient irrigation tank with birdlife", "A large ancient irrigation reservoir with calm water, reeds and birdlife, ideal for quiet sunset views.", "Year-round", { estimatedDuration: "1–2 hours" }],
  ["padeniya-raja-maha-viharaya", "Padeniya Raja Maha Viharaya", 4.7, H, 80.0800, 7.7100, "Wooden pillared shrine of ancient carving", "A historic temple known for its carved wooden pillars, ancient murals and tranquil grounds.", "Year-round", { estimatedDuration: "1 hour" }],
  ["dambadeniya-ancient-kingdom", "Dambadeniya Ancient Kingdom", 4.6, H, 80.1500, 7.3670, "13th-century royal capital", "The ruins of a 13th-century capital, with an ancient rock temple, palace remains and a small museum.", "Year-round", { estimatedDuration: "1–2 hours" }],
]);

const puttalam = build("North Western", "Puttalam", [
  ["wilpattu-national-park", "Wilpattu National Park", 4.8, S, 80.0200, 8.4600, "Leopards among natural lakes", "Sri Lanka's largest national park, known for villus (natural lakes), sloth bears and leopards, in a quieter setting than Yala.", "February – October", { estimatedDuration: "Full day" }],
  ["kalpitiya-peninsula-kitesurfing", "Kalpitiya Peninsula & Kitesurfing Lagoon", 4.6, B, 79.7408, 8.1540, "World-class kitesurfing in a shallow lagoon", "A long sandy peninsula with steady winds, flat shallow lagoon water and kitesurfing schools along its length.", "May – October", { difficulty: "Moderate", estimatedDuration: "Half day" }],
  ["kalpitiya-dolphin-watching", "Kalpitiya Dolphin Watching", 4.6, S, 79.7453, 8.1897, "Spinner dolphin pods by boat", "Early morning boat trips take you out to see large pods of spinner dolphins leaping, with occasional whales.", "November – April", { estimatedDuration: "3 hours" }],
  ["kalpitiya-dutch-fort", "Kalpitiya Dutch Fort", 4.4, H, 79.7671, 8.2335, "17th-century fort beside the lagoon", "A small Dutch fort beside the sea, with thick stone walls, a chapel and a quiet courtyard.", "Year-round", { estimatedDuration: "1 hour" }],
  ["munneswaram-temple", "Munneswaram Temple", 4.7, H, 79.8200, 7.5400, "Ancient Hindu temple complex near Chilaw", "A temple complex of five shrines dedicated to Shiva and other deities, with a lively annual festival.", "Year-round; August festival", { estimatedDuration: "1–2 hours" }],
  ["anawilundawa-bird-sanctuary", "Anawilundawa Bird Sanctuary", 4.5, S, 79.8300, 7.7600, "Ramsar wetland of migratory birds", "A Ramsar wetland of tanks, mangroves and ponds, home to thousands of resident and migratory waterbirds.", "November – March", { estimatedDuration: "2–3 hours" }],
  ["st-annes-shrine-thalawila", "St. Anne's National Shrine Thalawila", 4.8, H, 79.7972, 7.9772, "Famous pilgrimage church on the coast", "A major Catholic pilgrimage site on the sea, visited by thousands during the annual July feast of St. Anne.", "Year-round; July feast", { estimatedDuration: "1–2 hours" }],
]);

export default [...kurunegala, ...puttalam];
