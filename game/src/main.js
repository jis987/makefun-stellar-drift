// Stellar Drift — the game loop: states, scanning, mining, docking,
// discoveries, and the win/lose conditions. One frame at a time.
import { CONFIG } from "./config.js";
import { generateWorld, planetsCharted, aetheriumMined } from "./world.js";
import { createShip, updateShip, shipCargoTotal } from "./ship.js";
import { createInput, attachInput, consumeEdges } from "./input.js";
import { createAudio, startAudio, setThrust, setMuted, playScanPing, playDiscovery, playDock, playMine, playAlarm } from "./audio.js";
import { render } from "./render.js";
import { clamp, dist, formatClock } from "./random.js";

const ORE_SCORE = { Aetherium: 10, Ferrite: 12, Xenocrystal: 20 };

function params() {
  const q = new URLSearchParams(window.location.search);
  return {
    seed: Number(q.get("seed") || CONFIG.DEFAULT_SEED),
    scene: q.get("scene") || "title",
  };
}

function createGame() {
  const { seed, scene } = params();
  const world = generateWorld(seed);
  const home = world.stations.find((s) => s.kind === "home");
  const ship = createShip(home.x, home.y - 140);
  const G = {
    world, ship,
    state: "title",
    score: 0,
    timeLeft: CONFIG.MISSION_SECONDS,
    time: 0,
    log: [],
    toast: "", toastT: 0,
    camera: { x: 0, y: 0 },
    scanTarget: null,
    defeatReason: "",
    muted: false,
    alarmed: false,
    input: createInput(),
    audio: createAudio(),
  };
  // Demo scenes for screenshots: real renders of the game's own states.
  if (scene === "play" || scene === "discovery" || scene === "victory") {
    startMission(G);
    if (scene === "play") {
      const p = world.planets[0];
      ship.x = p.x - 220; ship.y = p.y + 120;
      ship.fuel = 62;
      addLog(G, "Helios Prime burns ahead — keep clear of the corona.");
      addLog(G, "Virelia on sensors: Aetherium signature, strong.");
    }
    if (scene === "discovery") {
      const p = world.planets[0];
      p.charted = true; p.scanned = true; p.oreLeft = p.oreAmount - 38;
      ship.cargo.Aetherium = 38;
      G.score = 150 + 38 * 10 + 300;
      ship.x = p.x - 130; ship.y = p.y + 60;
      ship.fuel = 74;
      const a = world.anomalies.find((x) => x.kind === "artifact");
      a.found = true;
      addLog(G, "Charted Virelia — Aetherium 62, rich seam.");
      addLog(G, "Mined 38 Aetherium from Virelia.");
      addLog(G, "Precursor artifact — it hums in a language the ship understands. +300");
      showToast(G, "✦ DISCOVERY — PRECURSOR ARTIFACT ✦");
    }
    if (scene === "victory") {
      for (const p of world.planets) { p.charted = true; p.scanned = true; }
      // 120 Aetherium mined across the three Aetherium worlds (40 each).
      for (const p of world.planets) {
        if (p.ore === "Aetherium") p.oreLeft = p.oreAmount - 40;
      }
      G.timeLeft = 187;
      G.score = 6 * CONFIG.SCORE_PER_CHART + 120 * 10 + 300
        + Math.round(G.timeLeft) * CONFIG.SCORE_TIME_BONUS_PER_SECOND;
      G.state = "victory";
      addLog(G, "Charted all six worlds.");
      addLog(G, "120 Aetherium aboard. Home Station, we are coming in.");
      addLog(G, "Docked. Survey complete — the Outer Reach is mapped.");
    }
  }
  // On the title screen, frame the star so the system reads as a place.
  if (scene === "title") {
    G.camera.x = world.star.x - CONFIG.VIEW_W / 2;
    G.camera.y = world.star.y - CONFIG.VIEW_H / 2 - 60;
  }
  return G;
}

export function addLog(G, text) {
  G.log.push(`T-${formatClock(G.timeLeft)}  ${text}`);
  if (G.log.length > 40) G.log.shift();
}

export function showToast(G, text) {
  G.toast = text;
  G.toastT = CONFIG.TOAST_SECONDS;
}

function startMission(G) {
  G.state = "playing";
  startAudio(G.audio);
  addLog(G, "Launched from Home Station.");
  addLog(G, `Mission: chart ${CONFIG.PLANETS_TO_CHART} worlds, mine ${CONFIG.AETHERIUM_GOAL} Aetherium, dock home.`);
}

function nearestPlanet(G) {
  let best = null, bestD = Infinity;
  for (const p of G.world.planets) {
    const d = dist(G.ship.x, G.ship.y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

function nearestStation(G) {
  let best = null, bestD = Infinity;
  for (const s of G.world.stations) {
    const d = dist(G.ship.x, G.ship.y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { station: best, gap: bestD };
}

function dockAt(G, station) {
  const ship = G.ship;
  const sold = shipCargoTotal(ship);
  let gained = 0;
  for (const [ore, units] of Object.entries(ship.cargo)) {
    gained += Math.round(units) * (ORE_SCORE[ore] || 10);
  }
  ship.cargo = {};
  ship.fuel = CONFIG.FUEL_MAX;
  G.score += gained;
  playDock(G.audio);
  if (sold > 0) addLog(G, `Docked at ${station.name} — sold ${Math.round(sold)} ore, +${gained} score. Fuel full.`);
  else addLog(G, `Docked at ${station.name} — fuel full.`);
  showToast(G, `⛽ DOCKED — ${station.name} · FUEL 100`);
  if (station.kind === "home") {
    const charted = planetsCharted(G.world);
    const mined = aetheriumMined(G.world);
    if (charted >= CONFIG.PLANETS_TO_CHART && mined >= CONFIG.AETHERIUM_GOAL) {
      const bonus = Math.round(G.timeLeft) * CONFIG.SCORE_TIME_BONUS_PER_SECOND;
      G.score += bonus;
      G.state = "victory";
      addLog(G, `Survey complete — time bonus +${bonus}.`);
    } else {
      const missing = [];
      if (charted < CONFIG.PLANETS_TO_CHART) missing.push(`${CONFIG.PLANETS_TO_CHART - charted} worlds left to chart`);
      if (mined < CONFIG.AETHERIUM_GOAL) missing.push(`${CONFIG.AETHERIUM_GOAL - mined} Aetherium left to mine`);
      addLog(G, `Home Station: mission open — ${missing.join(", ")}.`);
    }
  }
}

function triggerAnomaly(G, a) {
  a.found = true;
  playDiscovery(G.audio);
  if (a.kind === "derelict") {
    G.ship.fuel = clamp(G.ship.fuel + 25, 0, CONFIG.FUEL_MAX);
    G.score += 50;
  } else if (a.kind === "comet") {
    G.score += 200;
  } else if (a.kind === "nebula") {
    G.score += 200;
  } else if (a.kind === "artifact") {
    G.score += 300;
  }
  addLog(G, `${a.text} (+${a.kind === "derelict" ? 50 : a.kind === "artifact" ? 300 : 200} score)`);
  showToast(G, `✦ DISCOVERY — ${a.label.toUpperCase()} ✦`);
}

function updatePlaying(G, dt, edges) {
  const ship = G.ship;
  G.timeLeft -= dt;
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    G.state = "defeat";
    G.defeatReason = "The clock ran out over the Outer Reach.";
    playAlarm(G.audio);
    return;
  }
  if (G.timeLeft < 60 && !G.alarmed) {
    G.alarmed = true;
    playAlarm(G.audio);
    addLog(G, "Warning: less than a minute on the mission clock.");
  }

  updateShip(ship, G.input, dt);
  setThrust(G.audio, ship.thrusting);

  // Emergency solar trickle: an empty tank is a drift, never a soft-lock.
  if (ship.fuel <= 0) {
    ship.fuel = Math.min(15, ship.fuel + 2 * dt);
    if (!G.trickleLogged) {
      G.trickleLogged = true;
      addLog(G, "Tanks dry — emergency solar trickle engaged. Drift to a station.");
    }
  } else {
    G.trickleLogged = false;
  }

  // Corona heat near the star burns extra fuel.
  const starD = dist(ship.x, ship.y, G.world.star.x, G.world.star.y);
  if (starD < G.world.star.radius + 90) {
    ship.fuel = Math.max(0, ship.fuel - 1.5 * dt);
  }

  // Asteroids push the ship and cost a little fuel.
  for (const a of G.world.asteroids) {
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.radius + CONFIG.SHIP_RADIUS) {
      const push = (a.radius + CONFIG.SHIP_RADIUS - d) || 1;
      const nx = (ship.x - a.x) / (d || 1), ny = (ship.y - a.y) / (d || 1);
      ship.x += nx * push;
      ship.y += ny * push;
      ship.vx = nx * Math.abs(ship.vx) * 0.5 + nx * 60;
      ship.vy = ny * Math.abs(ship.vy) * 0.5 + ny * 60;
      ship.fuel = Math.max(0, ship.fuel - 1);
    }
  }

  // Scanning: E near an uncharted planet starts a 2-second scan.
  const { planet, gap } = nearestPlanet(G);
  if (edges.action) {
    const { station, gap: sgap } = nearestStation(G);
    if (station && sgap < CONFIG.DOCK_RANGE + 40) {
      dockAt(G, station);
    } else if (planet && gap < CONFIG.SCAN_RANGE && !planet.charted) {
      if (G.scanTarget !== planet) {
        G.scanTarget = planet;
        planet.scanProgress = 0;
        playScanPing(G.audio);
        addLog(G, `Scanning ${planet.name}…`);
      }
    }
  }
  if (G.scanTarget) {
    const p = G.scanTarget;
    const d = dist(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < CONFIG.SCAN_RANGE && !p.charted) {
      p.scanProgress += dt / CONFIG.SCAN_SECONDS;
      if (p.scanProgress >= 1) {
        p.scanProgress = 1;
        p.charted = true;
        p.scanned = true;
        G.scanTarget = null;
        G.score += CONFIG.SCORE_PER_CHART;
        playDiscovery(G.audio);
        addLog(G, `Charted ${p.name} — ${p.ore} ${p.oreAmount}, rich seam. +${CONFIG.SCORE_PER_CHART}`);
        showToast(G, `◈ CHARTED ${p.name.toUpperCase()} — ${p.ore.toUpperCase()} ${p.oreAmount} ◈`);
      }
    } else {
      p.scanProgress = Math.max(0, p.scanProgress - dt / CONFIG.SCAN_SECONDS);
      if (p.scanProgress === 0) G.scanTarget = null;
    }
  }

  // Mining: hold Space near a charted planet with ore left.
  if (G.input.mine && planet && planet.charted && gap < CONFIG.MINE_RANGE && planet.oreLeft > 0) {
    const take = Math.min(CONFIG.MINE_RATE * dt, planet.oreLeft);
    planet.oreLeft -= take;
    ship.cargo[planet.ore] = (ship.cargo[planet.ore] || 0) + take;
    if (Math.random() < dt * 4) playMine(G.audio);
    if (planet.oreLeft <= 0) {
      addLog(G, `${planet.name} seam exhausted — ${planet.oreAmount} ${planet.ore} mined in all.`);
    }
  }

  // Anomalies trigger on approach.
  for (const a of G.world.anomalies) {
    if (!a.found && dist(ship.x, ship.y, a.x, a.y) < 95) {
      triggerAnomaly(G, a);
    }
  }

  // Camera follows the ship, clamped to the world.
  const cam = G.camera;
  const tx = clamp(ship.x - CONFIG.VIEW_W / 2, 0, CONFIG.WORLD_W - CONFIG.VIEW_W);
  const ty = clamp(ship.y - CONFIG.VIEW_H / 2, 0, CONFIG.WORLD_H - CONFIG.VIEW_H);
  cam.x += (tx - cam.x) * Math.min(1, CONFIG.CAMERA_SMOOTH * dt);
  cam.y += (ty - cam.y) * Math.min(1, CONFIG.CAMERA_SMOOTH * dt);
}

function frame(G, now) {
  const dt = Math.min(0.05, (now - (G.last || now)) / 1000 || 0.016);
  G.last = now;
  G.time += dt;
  if (G.toastT > 0) G.toastT -= dt;
  const edges = consumeEdges(G.input);

  if (edges.mute) {
    G.muted = !G.muted;
    setMuted(G.audio, G.muted);
  }
  if (edges.pause && G.state === "playing") { G.state = "paused"; setThrust(G.audio, false); }
  else if (edges.pause && G.state === "paused") G.state = "playing";

  if (G.state === "title" && edges.enter) {
    startMission(G);
  } else if ((G.state === "victory" || G.state === "defeat") && edges.enter) {
    const fresh = createGame();
    // Keep the input (its listeners are attached) and audio of this session.
    const input = G.input, audio = G.audio;
    Object.assign(G, fresh, { input, audio });
    startMission(G);
  } else if (G.state === "playing") {
    updatePlaying(G, dt, edges);
  }

  const ctx = G.ctx;
  ctx.clearRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
  render(ctx, G);
  requestAnimationFrame((t) => frame(G, t));
}

export function boot() {
  const canvas = document.getElementById("game");
  canvas.width = CONFIG.VIEW_W;
  canvas.height = CONFIG.VIEW_H;
  const G = createGame();
  G.ctx = canvas.getContext("2d");
  attachInput(G.input, canvas);
  window.__game = G; // exposed for play-testing and screenshots
  requestAnimationFrame((t) => frame(G, t));
}

boot();
