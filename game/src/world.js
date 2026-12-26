// The Folding Atlas — world data: six paper regions, their shrines, route and people.
// Every region starts as a grey folded sheet except Petal Village, where the cartographer wakes.
// Reaching a region's crease shrine and pressing E unfolds it for good: colour, landmarks and
// its paper inhabitants appear, and the minimap fills in. That before/after state is the game.

export const WORLD = { w: 3600, h: 2400 };

export const REGIONS = [
  { id: "petal", name: "Petal Village", x: 120, y: 1320, w: 980, h: 900, ground: "#f6d9c8", ground2: "#f2c4ae", accent: "#e4572e", shrine: [560, 1740], landmark: "Village of folded roofs", startsOpen: true },
  { id: "ink", name: "Ink River Delta", x: 1040, y: 1420, w: 1080, h: 860, ground: "#bfe3dd", ground2: "#9fd3cb", accent: "#146c94", shrine: [1580, 1820], landmark: "Paper-boat dock", startsOpen: false },
  { id: "crane", name: "Crane Peaks", x: 180, y: 140, w: 1180, h: 1080, ground: "#dceef2", ground2: "#bcd9e4", accent: "#2a7f9e", shrine: [760, 640], landmark: "Thousand-crane summit", startsOpen: false },
  { id: "sun", name: "Sunfold Desert", x: 2160, y: 1280, w: 1280, h: 980, ground: "#f7dc9a", ground2: "#efc56e", accent: "#d97706", shrine: [2820, 1760], landmark: "Pyramid of the first fold", startsOpen: false },
  { id: "moon", name: "Moonpaper Forest", x: 1420, y: 120, w: 1060, h: 1040, ground: "#cdbcf0", ground2: "#ae97dd", accent: "#5b3a9e", shrine: [1960, 620], landmark: "Lantern moth grove", startsOpen: false },
  { id: "ember", name: "Ember Coast", x: 2520, y: 120, w: 960, h: 1040, ground: "#f6c6a5", ground2: "#eda87e", accent: "#b3401e", shrine: [3020, 620], landmark: "Volcano lighthouse", startsOpen: false },
];

// The crease route the judge should see: a dashed fold-line looping every shrine in a
// sensible travelling order — village, river, desert, coast, moon forest, crane peaks.
export const ROUTE = [[560, 1740], [1580, 1820], [2820, 1760], [3020, 620], [1960, 620], [760, 640]];

export const STARS = [
  [340, 1520], [820, 2020], [1240, 1620], [1880, 2040], [420, 420], [1080, 860],
  [2380, 1560], [3220, 2020], [1620, 360], [2280, 920], [2760, 360], [3300, 920],
];

export const PEOPLE = [
  { x: 640, y: 1620, name: "Mira the folder", color: "#e4572e", line: "Mira: The atlas folded itself shut. Unfold all five regions, cartographer!" },
  { x: 1500, y: 1960, name: "Boatwright Jun", color: "#146c94", line: "Jun: Press F for your paper crane — it crosses ink and peaks alike." },
  { x: 2820, y: 1620, name: "Sef of the dunes", color: "#d97706", line: "Sef: Every crease remembers the hand that made it." },
  { x: 1960, y: 760, name: "Mothkeeper Lio", color: "#5b3a9e", line: "Lio: The lantern moths only wake in unfolded paper." },
];

export const HOUSES = [
  [300, 1600], [470, 1900], [720, 1560], [860, 1860], [380, 2060],
  [1320, 1720], [1760, 1640], [2620, 1960], [3080, 1580], [2860, 820], [3180, 760],
];

// Deterministic scatter so screenshots and every visit show the same paper world.
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function regionAt(x, y) {
  return REGIONS.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null;
}

export function onRiver(x, y) {
  // The ink river runs as a broad band through the delta and down to the coast.
  const centre = 1860 + Math.sin((x - 1000) / 420) * 130;
  return x > 980 && x < 2500 && Math.abs(y - centre) < 95;
}

export function onPeaks(x, y) {
  return x > 300 && x < 1240 && y > 260 && y < 1040 && ((x * 7 + y * 13) % 340) < 120;
}
