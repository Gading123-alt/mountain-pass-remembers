// Cold-play autopilot: BFS to the quest, then BFS home, answering
// encounters with the gear it carries. Proves the whole loop — climb,
// quest, changed return, gate — with no human click anywhere.
import { move, choose, tileAt } from "./engine.js";
import { W, H } from "./world.js";

function pathTo(run, tx, ty) {
  const prev = new Map();
  const queue = [[run.x, run.y]];
  prev.set(run.x + "," + run.y, null);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === tx && y === ty) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || prev.has(k)) continue;
      if (tileAt(run, nx, ny) === "#") continue;
      prev.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(tx + "," + ty)) return [];
  const steps = [];
  let cur = [tx, ty];
  while (cur && !(cur[0] === run.x && cur[1] === run.y)) {
    const before = prev.get(cur[0] + "," + cur[1]);
    if (!before) break;
    steps.unshift([cur[0] - before[0], cur[1] - before[1]]);
    cur = before;
  }
  return steps;
}

export function autopilotStep(run) {
  if (run.outcome) return false;
  if (run.encounter) {
    // Feed when rich, fight when armed, slip otherwise: gear decides.
    if (run.gear.has("salt") || run.rations > 2) choose(run, "feed");
    else if (run.gear.has("axe")) choose(run, "fight");
    else choose(run, "slip");
    return true;
  }
  const target = run.phase === "climb" ? run.world.summit : run.world.start;
  // Detour for the gear the summit hazard demands, if not carried.
  let goal = target;
  if (run.phase === "climb" && !run.gear.has(run.world.needed.id)) {
    const spot = run.world.gearSpots.find((g) => g.id === run.world.needed.id && !g.taken);
    if (spot) goal = spot;
  }
  const steps = pathTo(run, goal.x, goal.y);
  if (!steps.length) return false;
  move(run, steps[0][0], steps[0][1]);
  return true;
}

export function autopilotRun(run, maxSteps = 4000) {
  let steps = 0;
  while (!run.outcome && steps < maxSteps && autopilotStep(run)) steps += 1;
  return { steps, outcome: run.outcome, phase: run.phase, hp: run.hp };
}
