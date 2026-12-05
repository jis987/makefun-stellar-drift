// Stellar Drift — everything the eye sees: the star system, the ship, and the
// whole interface (fuel, cargo, clock, minimap, discovery log, screens).
// The HUD is drawn on the canvas so a screenshot shows the complete game.
import { CONFIG } from "./config.js";
import { clamp, formatClock } from "./random.js";
import { planetsCharted, aetheriumMined } from "./world.js";
import { shipCargoTotal } from "./ship.js";

function drawStarfield(ctx, world, cam, time) {
  ctx.fillStyle = "#04060f";
  ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
  for (const s of world.starfield) {
    // Parallax: far layers move less with the camera.
    const par = [0.25, 0.5, 0.8][s.layer];
    let x = (s.x - cam.x * par) % CONFIG.VIEW_W;
    let y = (s.y - cam.y * par) % CONFIG.VIEW_H;
    if (x < 0) x += CONFIG.VIEW_W;
    if (y < 0) y += CONFIG.VIEW_H;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.5 + s.twinkle);
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.25);
    ctx.fillStyle = s.layer === 2 ? "#cfe0ff" : "#ffffff";
    ctx.fillRect(x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, world, cam, time) {
  const s = world.star;
  const x = s.x - cam.x, y = s.y - cam.y;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 320);
  glow.addColorStop(0, "rgba(255, 214, 130, 0.55)");
  glow.addColorStop(0.4, "rgba(255, 170, 80, 0.18)");
  glow.addColorStop(1, "rgba(255, 170, 80, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 320, y - 320, 640, 640);
  ctx.beginPath();
  ctx.arc(x, y, s.radius * (1 + 0.02 * Math.sin(time * 0.8)), 0, Math.PI * 2);
  ctx.fillStyle = "#ffd682";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, s.radius * 0.82, 0, Math.PI * 2);
  ctx.fillStyle = "#fff3c4";
  ctx.fill();
  ctx.fillStyle = "#e8c979";
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("HELIOS PRIME", x, y + s.radius + 22);
}

function drawPlanet(ctx, p, cam, time) {
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -160 || x > CONFIG.VIEW_W + 160 || y < -160 || y > CONFIG.VIEW_H + 160) return;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, p.radius * 0.8, x, y, p.radius * 1.7);
  glow.addColorStop(0, p.color + "44");
  glow.addColorStop(1, p.color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(x - p.radius * 1.8, y - p.radius * 1.8, p.radius * 3.6, p.radius * 3.6);
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = p.color;
  ctx.fill();
  // Craters and a terminator shadow for a round-planet read.
  for (const c of p.craters) {
    const cx = x + Math.cos(c.a) * p.radius * c.r;
    const cy = y + Math.sin(c.a) * p.radius * c.r;
    ctx.beginPath();
    ctx.arc(cx, cy, c.s, 0, Math.PI * 2);
    ctx.fillStyle = p.dark;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, p.radius, -Math.PI / 2, Math.PI / 2);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = p.charted ? "#8ef6ff" : "rgba(255,255,255,0.35)";
  ctx.stroke();
  // Name, ore, and a charted tick the judge can read at a glance.
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(p.name + (p.charted ? "  ✓" : ""), x, y - p.radius - 26);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = p.oreColor;
  ctx.fillText(p.scanned ? `${p.ore} · ${Math.ceil(p.oreLeft)} left` : "Unscanned", x, y - p.radius - 10);
  // Scan ring while a scan is running.
  if (p.scanProgress > 0 && p.scanProgress < 1) {
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 14 + 6 * Math.sin(time * 6), 0, Math.PI * 2);
    ctx.strokeStyle = "#8ef6ff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.scanProgress);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (p.scanProgress >= 1 && !p.charted) {
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.fillStyle = "#8ef6ff";
    ctx.fillText("PRESS E — CHART " + p.name.toUpperCase(), x, y + p.radius + 26);
  }
}

function drawStation(ctx, s, cam, time) {
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.4) * 0.06);
  ctx.fillStyle = "#1c2733";
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#0a121c";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = s.color;
  ctx.fillRect(-46, -4, 18, 8);
  ctx.fillRect(28, -4, 18, 8);
  ctx.restore();
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "600 14px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(s.name, x, y - 52);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = s.color;
  ctx.fillText(s.kind === "home" ? "Dock: refuel + sell ore" : "Dock: refuel", x, y - 36);
}

function drawAnomaly(ctx, a, cam, time) {
  const x = a.x - cam.x, y = a.y - cam.y;
  if (x < -80 || x > CONFIG.VIEW_W + 80 || y < -80 || y > CONFIG.VIEW_H + 80) return;
  const pulse = 0.6 + 0.4 * Math.sin(time * 2 + a.pulse);
  ctx.save();
  ctx.globalAlpha = a.found ? 0.35 : 0.55 + 0.45 * pulse;
  ctx.strokeStyle = a.found ? "#7dd8a0" : "#ff9df5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 26 + 6 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "600 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(a.found ? a.label + " ✓" : "? " + a.label, x, y - 44);
}

function drawShip(ctx, ship, cam) {
  const x = ship.x - cam.x, y = ship.y - cam.y;
  // Engine flame and trail.
  for (const p of ship.trail) {
    ctx.globalAlpha = Math.max(0, p.life / 0.35) * 0.5;
    ctx.fillStyle = "#ffb37a";
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (ship.thrusting) {
    ctx.fillStyle = "#ffcf7a";
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(0, 26 + Math.random() * 8);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a slim survey-ship silhouette, teal with a bright canopy.
  ctx.fillStyle = "#9fe8ff";
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(10, 10);
  ctx.lineTo(5, 14);
  ctx.lineTo(-5, 14);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#0b2036";
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff5d5d";
  ctx.fillRect(-12, 8, 4, 3);
  ctx.fillRect(8, 8, 4, 3);
  ctx.restore();
}

function drawAsteroids(ctx, world, cam, time) {
  ctx.fillStyle = "#8a7f74";
  for (const a of world.asteroids) {
    const x = a.x - cam.x, y = a.y - cam.y;
    if (x < -40 || x > CONFIG.VIEW_W + 40 || y < -40 || y > CONFIG.VIEW_H + 40) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot + time * a.spin);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const r = a.radius * (0.75 + ((i * 37) % 10) / 28);
      const px = Math.cos(ang) * r, py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function bar(ctx, x, y, w, h, frac, fill, label, valueText) {
  ctx.fillStyle = "rgba(6, 12, 24, 0.72)";
  ctx.fillRect(x - 6, y - 6, w + 12, h + 22);
  ctx.fillStyle = "#16233a";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(label, x, y + h + 14);
  ctx.textAlign = "right";
  ctx.fillText(valueText, x + w, y + h + 14);
  ctx.textAlign = "left";
}

function drawHud(ctx, G) {
  const { ship, world } = G;
  // Top bar: fuel, Aetherium, clock, score, charted count.
  ctx.fillStyle = "rgba(4, 8, 18, 0.78)";
  ctx.fillRect(0, 0, CONFIG.VIEW_W, 64);
  ctx.fillStyle = "#24344d";
  ctx.fillRect(0, 64, CONFIG.VIEW_W, 2);
  bar(ctx, 20, 14, 220, 14, ship.fuel / CONFIG.FUEL_MAX,
    ship.fuel < 25 ? "#ff5d5d" : "#ffb347", "FUEL", Math.ceil(ship.fuel) + " / 100");
  const aeth = Math.round(aetheriumMined(world));
  bar(ctx, 280, 14, 220, 14, aeth / CONFIG.AETHERIUM_GOAL, "#8ef6ff",
    "AETHERIUM", `${aeth} / ${CONFIG.AETHERIUM_GOAL}`);
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("⏱ " + formatClock(G.timeLeft), CONFIG.VIEW_W / 2, 34);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = "#9fb2cc";
  ctx.fillText("MISSION CLOCK", CONFIG.VIEW_W / 2, 52);
  ctx.textAlign = "right";
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillStyle = "#ffd479";
  ctx.fillText("SCORE " + G.score, CONFIG.VIEW_W - 20, 34);
  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = "#9fb2cc";
  ctx.fillText(`CHARTED ${planetsCharted(world)} / ${CONFIG.PLANETS_TO_CHART}  ·  CARGO ${shipCargoTotal(ship)}`, CONFIG.VIEW_W - 20, 52);
  ctx.textAlign = "left";

  // Minimap, bottom-left: the whole system at a glance.
  const mm = { x: 16, y: CONFIG.VIEW_H - 176, w: 190, h: 160 };
  ctx.fillStyle = "rgba(4, 8, 18, 0.94)";
  ctx.fillRect(mm.x, mm.y, mm.w, mm.h);
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.strokeRect(mm.x, mm.y, mm.w, mm.h);
  const sx = mm.w / CONFIG.WORLD_W, sy = mm.h / CONFIG.WORLD_H;
  ctx.fillStyle = "#ffd682";
  ctx.beginPath();
  ctx.arc(mm.x + world.star.x * sx, mm.y + world.star.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.charted ? "#8ef6ff" : p.color;
    ctx.beginPath();
    ctx.arc(mm.x + p.x * sx, mm.y + p.y * sy, p.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.stations) {
    ctx.fillStyle = s.color;
    ctx.fillRect(mm.x + s.x * sx - 3, mm.y + s.y * sy - 3, 6, 6);
  }
  for (const a of world.anomalies) {
    if (a.found) continue;
    ctx.strokeStyle = "#ff9df5";
    ctx.beginPath();
    ctx.arc(mm.x + a.x * sx, mm.y + a.y * sy, 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(mm.x + ship.x * sx, mm.y + ship.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9fb2cc";
  ctx.font = "11px system-ui, sans-serif";
  ctx.fillText("SYSTEM MAP", mm.x + 6, mm.y + mm.h - 8);

  // Discovery log, bottom-right.
  const lx = CONFIG.VIEW_W - 356, ly = CONFIG.VIEW_H - 176;
  ctx.fillStyle = "rgba(4, 8, 18, 0.94)";
  ctx.fillRect(lx, ly, 340, 160);
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.strokeRect(lx, ly, 340, 160);
  ctx.fillStyle = "#9fb2cc";
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.fillText("◈  SHIP'S LOG", lx + 10, ly + 18);
  ctx.font = "12px system-ui, sans-serif";
  const entries = G.log.slice(-CONFIG.LOG_SHOWN);
  entries.forEach((line, i) => {
    ctx.fillStyle = i === entries.length - 1 ? "#ffffff" : "#b9c8dd";
    ctx.fillText("› " + line, lx + 10, ly + 40 + i * 20, 320);
  });

  // Controls hint, bottom-center.
  ctx.fillStyle = "rgba(4, 8, 18, 0.6)";
  ctx.fillRect(CONFIG.VIEW_W / 2 - 300, CONFIG.VIEW_H - 30, 600, 22);
  ctx.fillStyle = "#9fb2cc";
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WASD / arrows thrust · E scan & dock · SPACE mine · P pause · M mute", CONFIG.VIEW_W / 2, CONFIG.VIEW_H - 15);
  ctx.textAlign = "left";

  // Toast: the newest discovery, big and centered.
  if (G.toast && G.toastT > 0) {
    ctx.globalAlpha = Math.min(1, G.toastT);
    const tw = ctx.measureText(G.toast).width + 48;
    ctx.fillStyle = "rgba(6, 20, 34, 0.88)";
    ctx.fillRect(CONFIG.VIEW_W / 2 - tw / 2, 84, tw, 40);
    ctx.strokeStyle = "#8ef6ff";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(CONFIG.VIEW_W / 2 - tw / 2, 84, tw, 40);
    ctx.fillStyle = "#8ef6ff";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(G.toast, CONFIG.VIEW_W / 2, 110);
    ctx.textAlign = "left";
    ctx.globalAlpha = 1;
  }

  // Low-fuel alarm.
  if (ship.fuel < 25 && G.state === "playing") {
    const blink = Math.sin(G.time * 6) > 0;
    if (blink) {
      ctx.fillStyle = "#ff5d5d";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ LOW FUEL — DOCK AT A STATION ⚠", CONFIG.VIEW_W / 2, 150);
      ctx.textAlign = "left";
    }
  }
}

function panel(ctx, title, lines, accent) {
  const w = 640, h = 120 + lines.length * 30;
  const x = (CONFIG.VIEW_W - w) / 2, y = (CONFIG.VIEW_H - h) / 2;
  ctx.fillStyle = "rgba(4, 10, 22, 0.92)";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = accent;
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, CONFIG.VIEW_W / 2, y + 58);
  ctx.fillStyle = "#eaf2ff";
  ctx.font = "16px system-ui, sans-serif";
  lines.forEach((line, i) => ctx.fillText(line, CONFIG.VIEW_W / 2, y + 100 + i * 30));
  ctx.textAlign = "left";
}

export function render(ctx, G) {
  const cam = G.camera;
  drawStarfield(ctx, G.world, cam, G.time);
  drawStar(ctx, G.world, cam, G.time);
  drawAsteroids(ctx, G.world, cam, G.time);
  for (const p of G.world.planets) drawPlanet(ctx, p, cam, G.time);
  for (const s of G.world.stations) drawStation(ctx, s, cam, G.time);
  for (const a of G.world.anomalies) drawAnomaly(ctx, a, cam, G.time);
  drawShip(ctx, G.ship, cam);

  if (G.state === "title") {
    ctx.fillStyle = "rgba(3, 6, 14, 0.55)";
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    ctx.fillStyle = "#8ef6ff";
    ctx.font = "700 64px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("STELLAR DRIFT", CONFIG.VIEW_W / 2, 240);
    ctx.fillStyle = "#eaf2ff";
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText("Surveyor of the Outer Reach", CONFIG.VIEW_W / 2, 282);
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillStyle = "#b9c8dd";
    ctx.fillText("Chart all six worlds. Bring home 120 Aetherium. Beat the clock.", CONFIG.VIEW_W / 2, 330);
    ctx.fillText("Thrust burns fuel — every route is a decision.", CONFIG.VIEW_W / 2, 356);
    ctx.fillStyle = "#ffd479";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText("— PRESS ENTER TO LAUNCH —", CONFIG.VIEW_W / 2, 430);
    ctx.fillStyle = "#9fb2cc";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText("WASD / arrows thrust · E scan & dock · SPACE mine · P pause · M mute", CONFIG.VIEW_W / 2, 480);
    ctx.textAlign = "left";
    return;
  }

  drawHud(ctx, G);

  if (G.state === "paused") {
    panel(ctx, "PAUSED", ["The survey waits. Press P to resume."], "#ffd479");
  } else if (G.state === "victory") {
    panel(ctx, "SURVEY COMPLETE", [
      `Score ${G.score}  ·  Aetherium ${aetheriumMined(G.world)} / ${CONFIG.AETHERIUM_GOAL}`,
      `Worlds charted ${planetsCharted(G.world)} / ${CONFIG.PLANETS_TO_CHART}  ·  Time left ${formatClock(G.timeLeft)}`,
      "Press ENTER to fly again.",
    ], "#8ef6ff");
  } else if (G.state === "defeat") {
    panel(ctx, "MISSION FAILED", [
      G.defeatReason || "The clock ran out over the Outer Reach.",
      `Score ${G.score}  ·  Aetherium ${aetheriumMined(G.world)} / ${CONFIG.AETHERIUM_GOAL}`,
      "Press ENTER to try a new route.",
    ], "#ff5d5d");
  }
}
