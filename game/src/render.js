// Rendering The Folding Atlas: faceted paper terrain, folded grey regions that open into
// colour, origami landmarks, the cartographer and her paper crane, minimap and quest HUD.
// Everything is drawn with canvas paths — no images, no network, readable at thumbnail size.

import { WORLD, REGIONS, ROUTE, STARS, PEOPLE, HOUSES, seeded } from "./world.js";

const INK = "#26324a";

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function label(ctx, text, x, y, size, color = INK, align = "center", weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = "rgba(255,250,238,0.92)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawWorld(ctx, state, cam, view) {
  ctx.fillStyle = "#f3e9d2";
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  for (const region of REGIONS) drawRegion(ctx, region, state.unfolded.has(region.id), state.time);
  drawRiver(ctx);
  drawRoute(ctx, state);
  drawLandmarks(ctx, state);
  drawStars(ctx, state);
  drawPeople(ctx, state);
  drawPlayer(ctx, state);
  ctx.restore();
  drawHud(ctx, state, view);
  if (state.mapOpen) drawFullMap(ctx, state, view);
  if (state.won) drawWinBanner(ctx, view);
}

function drawRegion(ctx, r, open, time) {
  if (!open) {
    // A folded sheet: grey facets, bold creases, a wax seal. Unmistakably "not yet open".
    poly(ctx, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], "#c9c4bb");
    const rand = seeded(r.x + r.y);
    for (let i = 0; i < 26; i++) {
      const x = r.x + rand() * r.w, y = r.y + rand() * r.h, s = 90 + rand() * 190;
      poly(ctx, [[x, y], [x + s, y + s * 0.4], [x + s * 0.3, y + s]], i % 2 ? "#bdb7ab" : "#d6d0c4");
    }
    ctx.strokeStyle = "rgba(70,64,54,0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y + r.h);
    ctx.moveTo(r.x + r.w, r.y); ctx.lineTo(r.x, r.y + r.h);
    ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h);
    ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.strokeRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16);
    const [sx, sy] = r.shrine;
    ctx.beginPath(); ctx.arc(sx, sy, 58, 0, Math.PI * 2);
    ctx.fillStyle = "#b3401e"; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = "#fff6e6"; ctx.stroke();
    label(ctx, "FOLDED", sx, sy + 12, 34, "#fff6e6");
    label(ctx, r.name, r.x + r.w / 2, r.y + 72, 46, "#4a4438");
    label(ctx, "reach the seal · press E to unfold", r.x + r.w / 2, r.y + 116, 27, "#4a4438", "center", 400);
    return;
  }
  poly(ctx, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]], r.ground);
  const rand = seeded(r.x * 3 + r.y);
  for (let i = 0; i < 34; i++) {
    const x = r.x + rand() * r.w, y = r.y + rand() * r.h, s = 70 + rand() * 170;
    poly(ctx, [[x, y], [x + s, y + s * 0.35], [x + s * 0.35, y + s]], i % 2 ? r.ground2 : "rgba(255,255,255,0.20)");
  }
  // Crease lines stay visible after unfolding — the paper remembers.
  ctx.strokeStyle = "rgba(38,50,74,0.16)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(r.x, r.y + r.h); ctx.lineTo(r.x + r.w, r.y);
  ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h);
  ctx.stroke();
  ctx.strokeStyle = r.accent; ctx.lineWidth = 6;
  ctx.strokeRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16);
  label(ctx, r.name, r.x + r.w / 2, r.y + 66, 44, r.accent);
  drawShrine(ctx, r, time);
  scatterLife(ctx, r, time);
}

function drawShrine(ctx, r, time) {
  const [x, y] = r.shrine;
  const bob = Math.sin(time / 500) * 6;
  poly(ctx, [[x - 74, y + 58], [x, y - 96 + bob], [x + 74, y + 58]], "#fffaf0");
  poly(ctx, [[x, y - 96 + bob], [x + 74, y + 58], [x, y + 58]], "#e8dcc4");
  ctx.beginPath(); ctx.arc(x, y - 6 + bob, 27, 0, Math.PI * 2);
  ctx.fillStyle = r.accent; ctx.fill();
  label(ctx, "✦", x, y + 6 + bob, 34, "#fffaf0");
  label(ctx, r.landmark, x, y + 104, 28, INK);
}

function scatterLife(ctx, r, time) {
  const rand = seeded(r.x + 77);
  for (let i = 0; i < 42; i++) {
    const x = r.x + 50 + rand() * (r.w - 100);
    const y = r.y + 130 + rand() * (r.h - 190);
    if (r.id === "crane") drawPeak(ctx, x, y, 46 + rand() * 66);
    else if (r.id === "sun") drawDune(ctx, x, y, 60 + rand() * 80);
    else if (r.id === "moon") drawGlowTree(ctx, x, y, time, i);
    else if (r.id === "ember") drawEmberRock(ctx, x, y, 30 + rand() * 44);
    else drawPaperTree(ctx, x, y, 34 + rand() * 42, r.accent);
  }
  for (const [hx, hy] of HOUSES) {
    if (hx >= r.x && hx <= r.x + r.w && hy >= r.y && hy <= r.y + r.h) drawHouse(ctx, hx, hy, r.accent);
  }
  if (r.id === "ember") drawVolcano(ctx, 3080, 430);
  if (r.id === "sun") drawPyramid(ctx, 2820, 1460);
  if (r.id === "ink") drawBoatDock(ctx, 1580, 2050);
  if (r.id === "crane") drawSummitCrane(ctx, 760, 430, time);
}

function drawPaperTree(ctx, x, y, s, accent) {
  poly(ctx, [[x, y - s * 1.7], [x - s * 0.62, y], [x + s * 0.62, y]], "#3e7d4e");
  poly(ctx, [[x, y - s * 1.7], [x + s * 0.62, y], [x, y]], "#2f613d");
  ctx.fillStyle = "#7a4a2b"; ctx.fillRect(x - 5, y, 10, 18);
  ctx.beginPath(); ctx.arc(x, y - s * 1.15, 7, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
}

function drawGlowTree(ctx, x, y, time, i) {
  poly(ctx, [[x, y - 120], [x - 44, y], [x + 44, y]], "#4a2f7d");
  poly(ctx, [[x, y - 120], [x + 44, y], [x, y]], "#3a2466");
  const glow = 0.55 + 0.45 * Math.sin(time / 420 + i);
  ctx.beginPath(); ctx.arc(x, y - 86, 13, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,214,120,${glow})`; ctx.fill();
}

function drawPeak(ctx, x, y, s) {
  poly(ctx, [[x, y - s * 1.8], [x - s, y], [x + s, y]], "#eef6f8");
  poly(ctx, [[x, y - s * 1.8], [x + s, y], [x, y]], "#b9d4de");
  poly(ctx, [[x, y - s * 1.8], [x - s * 0.34, y - s * 1.18], [x + s * 0.34, y - s * 1.18]], "#ffffff");
}

function drawDune(ctx, x, y, s) {
  poly(ctx, [[x - s, y], [x, y - s * 0.55], [x + s, y]], "#f2c66d");
  poly(ctx, [[x, y - s * 0.55], [x + s, y], [x, y]], "#e0aa45");
}

function drawEmberRock(ctx, x, y, s) {
  poly(ctx, [[x, y - s * 1.5], [x - s, y], [x + s, y]], "#8a4a34");
  poly(ctx, [[x, y - s * 1.5], [x + s, y], [x, y]], "#6e3826");
  ctx.beginPath(); ctx.arc(x, y - s * 0.7, 6, 0, Math.PI * 2); ctx.fillStyle = "#ffb03a"; ctx.fill();
}

function drawHouse(ctx, x, y, accent) {
  ctx.fillStyle = "#fff6e6"; ctx.fillRect(x - 52, y - 58, 104, 78);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x - 52, y - 58, 104, 78);
  poly(ctx, [[x - 68, y - 54], [x, y - 128], [x + 68, y - 54]], accent);
  poly(ctx, [[x, y - 128], [x + 68, y - 54], [x, y - 54]], "rgba(0,0,0,0.18)");
  ctx.fillStyle = "#7a4a2b"; ctx.fillRect(x - 15, y - 34, 30, 54);
  ctx.fillStyle = "#ffd97a"; ctx.fillRect(x - 42, y - 42, 20, 20); ctx.fillRect(x + 24, y - 42, 20, 20);
}

function drawVolcano(ctx, x, y) {
  poly(ctx, [[x, y - 300], [x - 260, y + 90], [x + 260, y + 90]], "#7a4030");
  poly(ctx, [[x, y - 300], [x + 260, y + 90], [x, y + 90]], "#5f2f22");
  poly(ctx, [[x - 62, y - 238], [x + 62, y - 238], [x + 26, y - 120], [x - 26, y - 120]], "#ff7a2e");
  ctx.beginPath(); ctx.arc(x, y - 306, 46, 0, Math.PI * 2); ctx.fillStyle = "#ffb03a"; ctx.fill();
  label(ctx, "Volcano lighthouse", x, y + 142, 30, "#7a2e16");
}

function drawPyramid(ctx, x, y) {
  poly(ctx, [[x, y - 240], [x - 230, y + 70], [x + 230, y + 70]], "#f0bd5a");
  poly(ctx, [[x, y - 240], [x + 230, y + 70], [x, y + 70]], "#d99a35");
  label(ctx, "Pyramid of the first fold", x, y + 122, 30, "#8a5a10");
}

function drawBoatDock(ctx, x, y) {
  ctx.fillStyle = "#8a5a34"; ctx.fillRect(x - 150, y, 300, 22);
  for (const dx of [-110, 0, 110]) drawPaperBoat(ctx, x + dx, y + 78, 1);
  label(ctx, "Paper-boat dock", x, y + 168, 30, "#146c94");
}

export function drawPaperBoat(ctx, x, y, s) {
  poly(ctx, [[x - 58 * s, y], [x + 58 * s, y], [x + 30 * s, y + 34 * s], [x - 30 * s, y + 34 * s]], "#fffaf0");
  poly(ctx, [[x, y - 66 * s], [x, y], [x + 44 * s, y]], "#dceef2");
  poly(ctx, [[x, y - 66 * s], [x - 44 * s, y], [x, y]], "#ffffff");
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 58 * s, y); ctx.lineTo(x + 58 * s, y); ctx.stroke();
}

function drawSummitCrane(ctx, x, y, time) {
  const flap = Math.sin(time / 360) * 16;
  drawCrane(ctx, x, y - 40, 1.7, flap, 1);
  label(ctx, "Thousand-crane summit", x, y + 92, 30, "#2a7f9e");
}

function drawRiver(ctx) {
  ctx.beginPath();
  for (let x = 980; x <= 2520; x += 60) {
    const y = 1860 + Math.sin((x - 1000) / 420) * 130;
    if (x === 980) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = "#2e86ab"; ctx.lineWidth = 178; ctx.lineCap = "round"; ctx.stroke();
  ctx.strokeStyle = "#57b6d9"; ctx.lineWidth = 118; ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 7; ctx.setLineDash([46, 38]); ctx.stroke();
  ctx.setLineDash([]);
  label(ctx, "INK RIVER", 1740, 1746, 34, "#0d4d6b");
  // A folded bridge where the crease route crosses.
  ctx.fillStyle = "#a9743f"; ctx.fillRect(1512, 1760, 136, 210);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(1512, 1760, 136, 210);
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(1512, 1792 + i * 32); ctx.lineTo(1648, 1792 + i * 32); ctx.stroke(); }
}

function drawRoute(ctx, state) {
  ctx.beginPath();
  ROUTE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = "rgba(255,250,238,0.95)"; ctx.lineWidth = 17; ctx.setLineDash([4, 30]); ctx.lineCap = "round"; ctx.stroke();
  ctx.strokeStyle = "#b3401e"; ctx.lineWidth = 9; ctx.setLineDash([4, 30]); ctx.stroke();
  ctx.setLineDash([]);
  if (state.waypoint) {
    const [x, y] = state.waypoint;
    ctx.beginPath(); ctx.arc(x, y, 30 + Math.sin(state.time / 240) * 7, 0, Math.PI * 2);
    ctx.strokeStyle = "#b3401e"; ctx.lineWidth = 7; ctx.stroke();
    label(ctx, "◆", x, y + 12, 38, "#b3401e");
  }
}

function drawLandmarks(ctx, state) {
  // Extra sky life so screenshots feel alive: drifting paper clouds with soft shadows.
  const rand = seeded(4242);
  for (let i = 0; i < 18; i++) {
    const x = ((rand() * WORLD.w + state.time / 90) % (WORLD.w + 400)) - 200;
    const y = 120 + rand() * 2100;
    ctx.beginPath(); ctx.ellipse(x + 36, y + 92, 120, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(38,50,74,0.13)"; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x, y, 84, 30, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 54, y + 9, 60, 24, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,252,244,0.62)"; ctx.fill();
  }
}

function drawStars(ctx, state) {
  STARS.forEach(([x, y], i) => {
    if (state.starsTaken.has(i)) return;
    const bob = Math.sin(state.time / 380 + i) * 8;
    label(ctx, "★", x, y + bob, 54, "#e8a10c");
  });
}

function drawPeople(ctx, state) {
  for (const p of PEOPLE) {
    const region = REGIONS.find((r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (region && !state.unfolded.has(region.id)) continue;
    drawPerson(ctx, p.x, p.y, p.color, 1);
    label(ctx, p.name, p.x, p.y - 86, 24, INK);
  }
}

function drawPerson(ctx, x, y, color, s) {
  ctx.beginPath(); ctx.ellipse(x, y + 34 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(38,50,74,0.22)"; ctx.fill();
  poly(ctx, [[x, y - 44 * s], [x - 27 * s, y + 34 * s], [x + 27 * s, y + 34 * s]], color);
  poly(ctx, [[x, y - 44 * s], [x + 27 * s, y + 34 * s], [x, y + 34 * s]], "rgba(0,0,0,0.16)");
  ctx.beginPath(); ctx.arc(x, y - 58 * s, 19 * s, 0, Math.PI * 2);
  ctx.fillStyle = "#f2c49b"; ctx.fill();
  poly(ctx, [[x - 30 * s, y - 66 * s], [x + 30 * s, y - 66 * s], [x, y - 104 * s]], "#fffaf0");
}

export function drawCrane(ctx, x, y, s, flap, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  poly(ctx, [[-118, 6], [-16, -26 - flap], [34, 10]], "#ffffff");       // far wing
  poly(ctx, [[-16, -26 - flap], [34, 10], [-6, 22]], "#dce8ee");
  poly(ctx, [[-96, 22], [58, -8], [118, 18], [30, 40]], "#fffaf0");    // body
  poly(ctx, [[58, -8], [150, -64], [118, 18]], "#ffffff");             // neck + head fold
  poly(ctx, [[150, -64], [196, -50], [146, -38]], "#e8a10c");          // beak
  poly(ctx, [[-96, 22], [-168, -30 - flap], [-58, 36]], "#f2e7d3");    // tail
  poly(ctx, [[-30, 34], [66, 6], [22, 58]], "#e4572e");                // saddle blanket
  ctx.beginPath(); ctx.arc(140, -56, 6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state) {
  const { x, y } = state.player;
  if (state.mounted) {
    ctx.beginPath(); ctx.ellipse(x + 44, y + 118, 150, 34, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(38,50,74,0.25)"; ctx.fill();
    const flap = Math.sin(state.time / 210) * 26;
    drawCrane(ctx, x, y, 1.28, flap, state.facing);
    drawPerson(ctx, x - 6, y - 44, "#b3401e", 1.12);
    // Red scarf streaming behind the rider.
    poly(ctx, [[x - 16, y - 96], [x - 112, y - 78 + Math.sin(state.time / 180) * 12], [x - 18, y - 66]], "#e4572e");
    label(ctx, "You · paper crane (F to land)", x, y - 168, 27, INK);
  } else if (state.sailing) {
    drawPaperBoat(ctx, x, y + 26, 1.5);
    drawPerson(ctx, x, y - 34, "#b3401e", 1.12);
    label(ctx, "You · paper boat", x, y - 128, 27, INK);
  } else {
    drawPerson(ctx, x, y, "#b3401e", 1.28);
    poly(ctx, [[x - 8, y - 76], [x - 66, y - 58 + Math.sin(state.time / 200) * 7], [x - 6, y - 50]], "#e4572e");
    label(ctx, "You · the cartographer", x, y - 146, 27, INK);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = "rgba(255,250,238,0.94)"; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
}

function drawHud(ctx, state, view) {
  panel(ctx, 22, 20, 640, 168);
  label(ctx, "THE FOLDING ATLAS", 48, 70, 42, "#b3401e", "left");
  const open = state.unfolded.size - 1;
  label(ctx, `Quest: unfold the paper world  ·  ${open} / 5 regions open`, 48, 114, 26, INK, "left", 400);
  label(ctx, `★ Crease stars ${state.starsTaken.size} / ${STARS.length}   ·   ${state.mounted ? "Riding paper crane" : state.sailing ? "Sailing paper boat" : "On foot"}`, 48, 152, 26, INK, "left", 400);
  // Progress pips for the five folded regions.
  REGIONS.slice(1).forEach((r, i) => {
    ctx.beginPath(); ctx.arc(512 + i * 32, 56, 12, 0, Math.PI * 2);
    ctx.fillStyle = state.unfolded.has(r.id) ? r.accent : "#c9c4bb"; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  });
  drawMinimap(ctx, state, view.w - 372, 20, 350, 234);
  panel(ctx, 22, view.h - 76, view.w - 44, 56);
  label(ctx, "WASD / arrows move · Shift sprint · F ride paper crane · E unfold / talk / collect · M full map · Click set waypoint", view.w / 2, view.h - 38, 26, INK, "center", 400);
  if (state.toast && state.time < state.toastUntil) {
    panel(ctx, view.w / 2 - 460, view.h - 164, 920, 66);
    label(ctx, state.toast, view.w / 2, view.h - 120, 29, "#7a2e16");
  }
  const near = state.nearShrine;
  if (near && !state.unfolded.has(near.id)) {
    panel(ctx, view.w / 2 - 330, view.h - 252, 660, 70);
    label(ctx, `Press E to UNFOLD ${near.name}`, view.w / 2, view.h - 206, 34, "#b3401e");
  }
}

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x - 10, y - 10, w + 20, h + 52);
  label(ctx, "ATLAS MAP", x + w / 2, y + 26, 26, INK);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  for (const r of REGIONS) {
    ctx.fillStyle = state.unfolded.has(r.id) ? r.ground2 : "#bdb7ab";
    ctx.fillRect(x + r.x * sx, y + 38 + r.y * sy, r.w * sx, r.h * sy);
    ctx.strokeStyle = state.unfolded.has(r.id) ? r.accent : "#6b6558";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + r.x * sx, y + 38 + r.y * sy, r.w * sx, r.h * sy);
    if (!state.unfolded.has(r.id)) label(ctx, "✕", x + (r.x + r.w / 2) * sx, y + 46 + (r.y + r.h / 2) * sy, 24, "#6b6558");
  }
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(x + rx * sx, y + 38 + ry * sy) : ctx.moveTo(x + rx * sx, y + 38 + ry * sy)));
  ctx.strokeStyle = "#b3401e"; ctx.lineWidth = 3; ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + 38 + state.player.y * sy, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#e4572e"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
}

function drawFullMap(ctx, state, view) {
  ctx.fillStyle = "rgba(38,50,74,0.55)";
  ctx.fillRect(0, 0, view.w, view.h);
  const w = view.w - 180, h = view.h - 190, x = 90, y = 70;
  panel(ctx, x - 16, y - 16, w + 32, h + 92);
  label(ctx, "THE FOLDING ATLAS — full map (M to close)", view.w / 2, y + 38, 36, "#b3401e");
  const sx = w / WORLD.w, sy = (h - 40) / WORLD.h;
  for (const r of REGIONS) {
    const rx = x + r.x * sx, ry = y + 58 + r.y * sy;
    ctx.fillStyle = state.unfolded.has(r.id) ? r.ground : "#c9c4bb";
    ctx.fillRect(rx, ry, r.w * sx, r.h * sy);
    ctx.strokeStyle = state.unfolded.has(r.id) ? r.accent : "#6b6558"; ctx.lineWidth = 4;
    ctx.strokeRect(rx, ry, r.w * sx, r.h * sy);
    label(ctx, r.name, rx + (r.w * sx) / 2, ry + 42, 30, state.unfolded.has(r.id) ? r.accent : "#4a4438");
    label(ctx, state.unfolded.has(r.id) ? r.landmark : "FOLDED — press E at its seal", rx + (r.w * sx) / 2, ry + 78, 23, INK, "center", 400);
  }
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(x + rx * sx, y + 58 + ry * sy) : ctx.moveTo(x + rx * sx, y + 58 + ry * sy)));
  ctx.strokeStyle = "#b3401e"; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + 58 + state.player.y * sy, 13, 0, Math.PI * 2);
  ctx.fillStyle = "#e4572e"; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.stroke();
  label(ctx, "You", x + state.player.x * sx, y + 30 + state.player.y * sy, 26, "#b3401e");
}

function drawWinBanner(ctx, view) {
  panel(ctx, view.w / 2 - 520, 120, 1040, 150);
  label(ctx, "✦ THE ATLAS IS WHOLE AGAIN ✦", view.w / 2, 188, 48, "#b3401e");
  label(ctx, "Every region unfolded. The paper world remembers your hands.", view.w / 2, 238, 29, INK, "center", 400);
}
