// The Folding Atlas — game state, movement, unfolding and screenshot presets.
// You are the cartographer of a paper world that folded itself shut. Cross it on foot,
// by paper boat on the ink river, or riding a paper crane; press E at each region's wax
// seal to unfold it permanently, gather crease stars, and make the atlas whole again.

import { WORLD, REGIONS, STARS, PEOPLE, onRiver, onPeaks } from "./world.js";
import { drawWorld } from "./render.js";
import { paperRustle, starChime } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);

const state = {
  time: 0,
  player: { x: 560, y: 1740 },
  facing: 1,
  mounted: false,
  sailing: false,
  unfolded: new Set(REGIONS.filter((r) => r.startsOpen).map((r) => r.id)),
  starsTaken: new Set(),
  waypoint: null,
  mapOpen: false,
  nearShrine: null,
  toast: "",
  toastUntil: 0,
  won: false,
};

function toast(text, ms = 4200) {
  state.toast = text;
  state.toastUntil = state.time + ms;
  status.textContent = text;
}

// Screenshot presets: deterministic scenes that show map, character, route, landmarks,
// the unfold task and both vehicles — exactly what a first-time player can reach.
function applyShotPreset(name) {
  if (!name) return;
  const open = (...ids) => ids.forEach((id) => state.unfolded.add(id));
  if (name === "cover") {
    open("ink", "crane");
    state.player = { x: 1180, y: 1330 };
    state.mounted = true;
    state.starsTaken = new Set([0, 1, 2, 4]);
    toast("Two regions unfolded — three seals still wait. Follow the crease route!", 999999);
  } else if (name === "river") {
    open("ink");
    state.player = { x: 1740, y: 1985 };
    state.sailing = true;
    state.starsTaken = new Set([0, 2, 3]);
    toast("Sailing the ink river in a paper boat, toward the Sunfold seal.", 999999);
  } else if (name === "map") {
    open("ink", "crane", "moon");
    state.player = { x: 1960, y: 900 };
    state.mounted = true;
    state.mapOpen = true;
    state.starsTaken = new Set([0, 1, 2, 4, 5, 8]);
  } else if (name === "final") {
    open("ink", "crane", "sun", "moon", "ember");
    state.player = { x: 2620, y: 860 };
    state.mounted = true;
    state.starsTaken = new Set(STARS.map((_, i) => i));
    state.won = true;
  }
}
applyShotPreset(params.get("shot"));

const keys = new Set();
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === "f") toggleCrane();
  if (k === "m") state.mapOpen = !state.mapOpen;
  if (k === "e") interact();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
});
addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const cam = camera();
  state.waypoint = [
    cam.x + (e.clientX - rect.left) * (canvas.width / rect.width),
    cam.y + (e.clientY - rect.top) * (canvas.height / rect.height),
  ];
  toast("Waypoint creased into the atlas. Follow the red diamond.");
});

function toggleCrane() {
  state.mounted = !state.mounted;
  state.sailing = false;
  paperRustle();
  toast(state.mounted ? "You fold yourself a paper crane. F to land." : "You land and fold the crane away.");
}

function nearestShrine() {
  let best = null, bestD = 260;
  for (const r of REGIONS) {
    const d = Math.hypot(state.player.x - r.shrine[0], state.player.y - r.shrine[1]);
    if (d < bestD) { best = r; bestD = d; }
  }
  return best;
}

function interact() {
  const shrine = nearestShrine();
  if (shrine && !state.unfolded.has(shrine.id)) {
    state.unfolded.add(shrine.id);
    paperRustle();
    const left = REGIONS.length - state.unfolded.size;
    toast(left ? `✦ ${shrine.name} unfolds! ${left} region${left > 1 ? "s" : ""} still folded.` : "✦ The last region unfolds — the atlas is whole!");
    if (!left) state.won = true;
    return;
  }
  for (const p of PEOPLE) {
    if (Math.hypot(state.player.x - p.x, state.player.y - p.y) < 190) { toast(p.line, 5600); return; }
  }
  toast("Nothing to unfold here — follow the dashed crease route to a wax seal.");
}

function collectStars() {
  STARS.forEach(([x, y], i) => {
    if (!state.starsTaken.has(i) && Math.hypot(state.player.x - x, state.player.y - y) < 86) {
      state.starsTaken.add(i);
      starChime();
      toast(`★ Crease star gathered (${state.starsTaken.size}/${STARS.length}).`);
    }
  });
}

function step(dt) {
  let dx = 0, dy = 0;
  if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
  if (keys.has("d") || keys.has("arrowright")) dx += 1;
  if (keys.has("w") || keys.has("arrowup")) dy -= 1;
  if (keys.has("s") || keys.has("arrowdown")) dy += 1;
  if (dx) state.facing = dx > 0 ? 1 : -1;
  const river = onRiver(state.player.x, state.player.y);
  state.sailing = !state.mounted && river;
  let speed = state.mounted ? 560 : state.sailing ? 380 : 300;
  if (keys.has("shift")) speed *= 1.55;
  if (!state.mounted && onPeaks(state.player.x, state.player.y)) speed *= 0.45;
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    state.player.x = Math.min(WORLD.w - 60, Math.max(60, state.player.x + (dx / len) * speed * dt));
    state.player.y = Math.min(WORLD.h - 60, Math.max(60, state.player.y + (dy / len) * speed * dt));
  }
  state.nearShrine = nearestShrine();
  collectStars();
}

function camera() {
  return {
    x: Math.min(WORLD.w - canvas.width, Math.max(0, state.player.x - canvas.width / 2)),
    y: Math.min(WORLD.h - canvas.height, Math.max(0, state.player.y - canvas.height / 2)),
  };
}

function resize() {
  canvas.width = Math.min(1280, innerWidth);
  canvas.height = Math.min(800, innerHeight);
  if (params.get("shot")) { canvas.width = 1280; canvas.height = 800; }
}
addEventListener("resize", resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time = now;
  if (!state.mapOpen) step(dt);
  drawWorld(ctx, state, camera(), { w: canvas.width, h: canvas.height });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
