// Stellar Drift — the star system: one star, six planets, two stations,
// an asteroid belt, and four anomalies. Generated once per seed.
import { CONFIG } from "./config.js";
import { mulberry32, range, pick } from "./random.js";

// The six chartable worlds. Each carries one ore the survey is after;
// Aetherium is the mission ore, the others pay in score when sold at a station.
const PLANET_DEFS = [
  { name: "Virelia",   color: "#7dd8a0", dark: "#2c6b45", ore: "Aetherium",  oreColor: "#8ef6ff", radius: 64 },
  { name: "Kharos",    color: "#e08a5a", dark: "#7a3c1c", ore: "Ferrite",    oreColor: "#ffb37a", radius: 54 },
  { name: "Thalassa",  color: "#5aa8e0", dark: "#1d4e78", ore: "Aetherium",  oreColor: "#8ef6ff", radius: 70 },
  { name: "Cinder",    color: "#d95f4b", dark: "#6e2418", ore: "Xenocrystal", oreColor: "#ff9df5", radius: 46 },
  { name: "Nivalis",   color: "#cfe6ff", dark: "#5f7fa3", ore: "Aetherium",  oreColor: "#8ef6ff", radius: 58 },
  { name: "Ostro",     color: "#b48ce0", dark: "#54357d", ore: "Ferrite",    oreColor: "#ffb37a", radius: 50 },
];

const ANOMALY_DEFS = [
  { kind: "derelict",   label: "Derelict Freighter",  text: "Derelict freighter — its tanks still hold fuel. +25 fuel." },
  { kind: "comet",      label: "Comet 7-Kestrel",     text: "Comet 7-Kestrel — rare ice cores sampled. +200 score." },
  { kind: "nebula",     label: "Veil Nebula",         text: "Veil Nebula — sensor ghosts, but the charts are richer. +200 score." },
  { kind: "artifact",   label: "Precursor Artifact",  text: "Precursor artifact — it hums in a language the ship understands. +300 score." },
];

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const W = CONFIG.WORLD_W;
  const H = CONFIG.WORLD_H;

  const star = { x: W / 2, y: H / 2, radius: 130 };

  // Planets on scattered orbits around the star, never too close to it.
  const planets = PLANET_DEFS.map((def, i) => {
    const angle = (i / PLANET_DEFS.length) * Math.PI * 2 + range(rng, -0.3, 0.3);
    const orbit = 420 + i * 170 + range(rng, -40, 40);
    const x = star.x + Math.cos(angle) * orbit;
    const y = star.y + Math.sin(angle) * orbit * 0.72;
    const oreAmount = def.ore === "Aetherium"
      ? Math.round(range(rng, 45, 70))
      : Math.round(range(rng, 30, 55));
    return {
      ...def,
      x: Math.max(140, Math.min(W - 140, x)),
      y: Math.max(140, Math.min(H - 140, y)),
      oreAmount, oreLeft: oreAmount,
      charted: false, scanned: false, scanProgress: 0,
      craters: Array.from({ length: 7 }, () => ({
        a: rng() * Math.PI * 2, r: range(rng, 0.15, 0.7), s: range(rng, 4, 10),
      })),
    };
  });

  // Home station near the bottom edge, fuel depot on the far side.
  const stations = [
    { name: "Home Station", kind: "home", x: W * 0.5, y: H - 180, color: "#8ef6ff" },
    { name: "Depot K-2", kind: "depot", x: W * 0.12, y: H * 0.22, color: "#ffd479" },
  ];

  const anomalies = ANOMALY_DEFS.map((def) => {
    let x, y, ok = false, tries = 0;
    do {
      x = range(rng, 200, W - 200);
      y = range(rng, 200, H - 200);
      ok = planets.every((p) => Math.hypot(p.x - x, p.y - y) > 320)
        && Math.hypot(star.x - x, star.y - y) > 420
        && stations.every((s) => Math.hypot(s.x - x, s.y - y) > 300);
      tries++;
    } while (!ok && tries < 40);
    return { ...def, x, y, found: false, pulse: rng() * Math.PI * 2 };
  });

  // Two asteroid belts: rings of rocks the ship weaves through.
  const asteroids = [];
  for (let belt = 0; belt < 2; belt++) {
    const cx = belt === 0 ? W * 0.22 : W * 0.8;
    const cy = belt === 0 ? H * 0.72 : H * 0.3;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + range(rng, -0.1, 0.1);
      const r = range(rng, 180, 300);
      asteroids.push({
        x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8,
        radius: range(rng, 8, 22), rot: rng() * Math.PI * 2, spin: range(rng, -0.2, 0.2),
      });
    }
  }

  // Background stars in three parallax layers, fixed for the seed.
  const starfield = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [90, 60, 35][layer];
    for (let i = 0; i < count; i++) {
      starfield.push({
        x: rng() * W, y: rng() * H,
        layer, size: range(rng, 0.6, 1.6 + layer * 0.7),
        twinkle: rng() * Math.PI * 2,
      });
    }
  }

  return { seed, star, planets, stations, anomalies, asteroids, starfield };
}

export function planetsCharted(world) {
  return world.planets.filter((p) => p.charted).length;
}

export function aetheriumMined(world) {
  return world.planets.reduce((sum, p) => {
    if (p.ore !== "Aetherium") return sum;
    return sum + (p.oreAmount - p.oreLeft);
  }, 0);
}
