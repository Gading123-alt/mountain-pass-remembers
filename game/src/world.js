// Seeded pass generation: nine regions in a 3x3 climb, one quest,
// one true clue, gear placed before the hazard it opens.
import { REGIONS, GEAR, BEASTS, QUESTS } from "./data.js";
import { makeRng, hash2 } from "./rng.js";

export const W = 72;
export const H = 36;

export function regionAt(x, y) {
  const col = Math.min(2, Math.floor(x / (W / 3)));
  const row = Math.min(2, Math.floor(y / (H / 3)));
  // Serpentine climb: gate bottom-left, summit top-right.
  const order = [
    [6, 7, 8],
    [5, 4, 3],
    [0, 1, 2],
  ];
  return order[row][col];
}

export function generate(seed) {
  const rng = makeRng(seed);
  const quest = QUESTS[seed % QUESTS.length];
  const tiles = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      const region = REGIONS[regionAt(x, y)];
      const n = hash2(x, y, seed);
      let tile = ".";
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) tile = "#";
      else if (n < 0.10) tile = "#";
      else if (region.hazard && n > 0.86) tile = region.hazard;
      else if (n > 0.72) tile = region.glyph;
      row.push(tile);
    }
    tiles.push(row);
  }
  // Carve a guaranteed serpentine path gate -> summit so every seed is
  // winnable; hazards and beasts tax the shortcut, never block the road.
  const path = [];
  let px = 3, py = H - 4;
  const waypoints = [
    [3, H - 4], [12, H - 6], [24, H - 5], [36, H - 7], [48, H - 5], [60, H - 6],
    [62, 24], [50, 22], [38, 24], [26, 22], [14, 24], [10, 16],
    [22, 13], [36, 15], [50, 12], [62, 10], [66, 5], [68, 3],
  ];
  for (const [tx, ty] of waypoints) {
    while (px !== tx || py !== ty) {
      if (px !== tx) px += Math.sign(tx - px);
      else py += Math.sign(ty - py);
      path.push([px, py]);
      if (tiles[py][px] === "#") tiles[py][px] = ".";
    }
  }
  const start = { x: 3, y: H - 4 };
  const summit = { x: 68, y: 3 };
  tiles[start.y][start.x] = "G";
  tiles[summit.y][summit.x] = quest.glyph;

  // Gear: the opener for each hazard sits one region before that hazard
  // bites hardest, plus three wildcards scattered on the road.
  const gearSpots = [];
  const openers = GEAR.filter((g) => g.opens);
  openers.forEach((gear, i) => {
    const spot = path[Math.floor((i + 0.6) * path.length / (openers.length + 2))];
    gearSpots.push({ ...gear, x: spot[0], y: spot[1], taken: false });
  });
  for (const gear of GEAR.filter((g) => !g.opens)) {
    const spot = rng.pick(path.slice(10, -10));
    gearSpots.push({ ...gear, x: spot[0], y: spot[1], taken: false });
  }

  const beasts = [];
  for (let i = 0; i < 14; i++) {
    const kind = BEASTS[i % BEASTS.length];
    let x = rng.int(6, W - 4), y = rng.int(3, H - 6);
    if (tiles[y][x] === "#") { x = 20 + i * 3; y = 8 + (i % 20); }
    beasts.push({ ...kind, x, y, maxHp: kind.hp, mood: "tracking", id: i });
  }

  // The clue is always true: it names the quest region and the gear
  // the summit hazard demands. Wardens repeat it verbatim.
  const summitHazard = REGIONS[8].hazard;
  const needed = GEAR.find((g) => g.opens === summitHazard);
  const clue =
    `TRUE CLUE: ${quest.object} waits in region 9, ${REGIONS[8].name}. ` +
    `The ${summitHazard} there yields only to the ${needed.name}. ` +
    `And whatever you do on the way up, the pass will do back on the way down.`;

  return { seed, quest, tiles, path, start, summit, gearSpots, beasts, clue, needed };
}
