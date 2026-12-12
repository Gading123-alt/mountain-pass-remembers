// Turn engine: footprints are the resource. Every step writes a print
// beasts can read; on the return leg the prints freeze, slide, and
// ambush. Wardens log every deed and quote it back at the gate.
import { HAZARDS, REGIONS, RETURN_CHANGES, WARDENS } from "./data.js";
import { W, H, regionAt } from "./world.js";
import { makeRng } from "./rng.js";

export function newRun(world) {
  return {
    world,
    x: world.start.x, y: world.start.y,
    hp: 20, maxHp: 20, rations: 5, warmth: 10,
    gear: new Set(), prints: new Map(), deeds: [],
    phase: "climb", turn: 0, encounter: null, outcome: null, grace: 0,
    log: [
      "The gate bell counts you in: one.",
      world.clue,
      "Arrows/WASD move. Your footprints stay behind you. Beasts read them.",
    ],
    rng: makeRng(world.seed * 31 + 7),
    returnChange: null, regionsSeen: new Set([0]),
  };
}

const key = (x, y) => x + "," + y;
export const printAge = (run, x, y) => {
  const born = run.prints.get(key(x, y));
  return born === undefined ? -1 : run.turn - born;
};

function say(run, line) {
  run.log.push(line);
  if (run.log.length > 40) run.log.shift();
}

function deed(run, text) {
  run.deeds.push(text);
  const warden = WARDENS[regionAt(run.x, run.y)];
  say(run, `${warden.name} notes it down: "${text}"`);
}

export function tileAt(run, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return "#";
  return run.world.tiles[y][x];
}

function hazardCost(run, hazardId) {
  const hazard = HAZARDS[hazardId];
  if (!hazard) return;
  if (run.gear.has(hazard.needs)) {
    say(run, `The ${hazard.label} yields to your gear. No cost.`);
    return;
  }
  say(run, `${hazard.label.toUpperCase()} without the right gear: ${hazard.cost}.`);
  if (hazardId === "ice") run.hp -= 2;
  if (hazardId === "river") { run.hp -= 3; run.rations = Math.max(0, run.rations - 1); }
  if (hazardId === "thorns") run.hp -= 1;
  if (hazardId === "dark") moveBeasts(run, true);
  if (hazardId === "fog") run.warmth -= 2;
  deed(run, `crossed the ${hazard.label} unprepared`);
}

export function move(run, dx, dy) {
  if (run.outcome || run.encounter) return;
  const nx = run.x + dx, ny = run.y + dy;
  const tile = tileAt(run, nx, ny);
  if (tile === "#") { say(run, "Mountain. The mountain declines."); return; }
  run.prints.set(key(run.x, run.y), run.turn);
  run.x = nx; run.y = ny; run.turn += 1;
  const region = regionAt(nx, ny);
  if (!run.regionsSeen.has(region)) {
    run.regionsSeen.add(region);
    say(run, `Region ${region + 1}/9: ${REGIONS[region].name}. ${REGIONS[region].line}`);
  }
  if (HAZARDS[tile]) hazardCost(run, tile);
  // Frozen prints on the return leg: your own trail slides you.
  if (run.phase === "return" && printAge(run, nx, ny) > 3 && run.rng.chance(0.35)) {
    const sx = nx + dx, sy = ny + dy;
    if (tileAt(run, sx, sy) !== "#") {
      run.x = sx; run.y = sy;
      say(run, "Your frozen footprint slides you one tile further. The pass is using your road now.");
    }
  }
  for (const spot of run.world.gearSpots) {
    if (!spot.taken && spot.x === run.x && spot.y === run.y) {
      spot.taken = true;
      run.gear.add(spot.id);
      say(run, `GEAR: ${spot.name}. ${spot.line}`);
      deed(run, `took the ${spot.name}`);
    }
  }
  if (run.phase === "climb" && nx === run.world.summit.x && ny === run.world.summit.y) {
    run.phase = "return";
    run.returnChange = run.rng.pick(RETURN_CHANGES);
    say(run, `QUEST DONE: ${run.world.quest.done}`);
    say(run, `THE PASS CHANGES: ${run.returnChange}`);
    say(run, "Now get back to the gate (G). Your prints are frozen. Beasts are waiting beside them.");
    deed(run, `${run.world.quest.verb.toLowerCase()} ${run.world.quest.object}`);
    for (const beast of run.world.beasts) beast.mood = "ambush";
  }
  if (run.phase === "return" && nx === run.world.start.x && ny === run.world.start.y) {
    run.outcome = {
      win: true,
      title: "THE GATE COUNTS YOU OUT: ONE.",
      lines: [
        `${run.world.quest.verb} ${run.world.quest.object}: done.`,
        `Turns ${run.turn} · HP ${run.hp}/${run.maxHp} · regions ${run.regionsSeen.size}/9 · gear ${run.gear.size}`,
        `Wardens remember ${run.deeds.length} deeds, including: ${run.deeds[run.deeds.length - 1] || "nothing"}.`,
      ],
    };
    return;
  }
  if (run.turn % 2 === 0) moveBeasts(run, false);
  if (run.grace > 0) run.grace -= 1;
  else checkEncounter(run);
  if (run.hp <= 0) die(run, "The pass keeps your footprints and lets the rest go.");
}

function moveBeasts(run, extra) {
  const steps = extra ? 2 : 1;
  for (let s = 0; s < steps; s++) {
    for (const beast of run.world.beasts) {
      if (beast.hp <= 0) continue;
      // Beasts follow the freshest print they can smell, else drift
      // toward the player. Deep-snow boots make prints fade sooner.
      const fade = run.gear.has("boots") ? 14 : 30;
      let tx = run.x, ty = run.y, best = -1;
      for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
        const age = printAge(run, beast.x + ox, beast.y + oy);
        if (age >= 0 && age < fade && fade - age > best) {
          best = fade - age; tx = beast.x + ox; ty = beast.y + oy;
        }
      }
      const dx = Math.sign(tx - beast.x), dy = Math.sign(ty - beast.y);
      const nx = beast.x + (Math.abs(tx - beast.x) >= Math.abs(ty - beast.y) ? dx : 0);
      const ny = beast.y + (Math.abs(tx - beast.x) >= Math.abs(ty - beast.y) ? 0 : dy);
      if (tileAt(run, nx, ny) !== "#" && !(nx === run.x && ny === run.y)) {
        beast.x = nx; beast.y = ny;
      }
    }
  }
}

function checkEncounter(run) {
  const beast = run.world.beasts.find(
    (b) => b.hp > 0 && b.mood !== "fed" &&
      Math.abs(b.x - run.x) + Math.abs(b.y - run.y) <= 1);
  if (beast) {
    run.encounter = beast;
    say(run, `ENCOUNTER: ${beast.name} (${beast.hp} HP, bite ${beast.bite}). ${beast.line}`);
    say(run, "Choose: [1] FIGHT  [2] FEED  [3] SLIP PAST  [4] SHOUT");
  }
}

export function choose(run, choiceId) {
  const beast = run.encounter;
  if (!beast || run.outcome) return;
  run.turn += 1;
  if (choiceId === "fight") {
    const hit = run.gear.has("axe") ? 6 : 3;
    beast.hp -= hit;
    say(run, `You hit the ${beast.name} for ${hit}${run.gear.has("axe") ? " (warden axe!)" : ""}.`);
    deed(run, `fought the ${beast.name}`);
    if (beast.hp > 0) { run.hp -= beast.bite; say(run, `It bites back for ${beast.bite}. HP ${run.hp}.`); }
    else say(run, `The ${beast.name} retreats, memorising your footprints for later.`);
  } else if (choiceId === "feed") {
    if (run.gear.has("salt")) say(run, "Beast salt: free, and it will remember the taste kindly.");
    else if (run.rations > 0) { run.rations -= 1; say(run, `One ration gone (${run.rations} left). The ${beast.name} eats and lets you pass.`); }
    else { run.hp -= beast.bite; say(run, `No rations. The ${beast.name} takes payment in HP: -${beast.bite}.`); }
    beast.mood = "fed";
    deed(run, `fed the ${beast.name}`);
    beast.x += beast.x < run.x ? -3 : 3;
  } else if (choiceId === "slip") {
    const odds = run.gear.has("cloak") || run.gear.has("boots") ? 0.9 : 0.55;
    if (run.rng.chance(odds)) { say(run, `You slip past the ${beast.name}, leaving one false print.`); run.prints.set(key(run.x + 2, run.y), run.turn); }
    else { run.hp -= beast.bite; say(run, `Caught mid-slip: -${beast.bite} HP.`); }
    deed(run, `slipped past the ${beast.name}`);
  } else if (choiceId === "shout") {
    say(run, "You shout. The wind shouts back, louder, in your voice. Every beast in earshot scatters.");
    for (const b of run.world.beasts) { b.x += b.x < run.x ? -4 : 4; }
    run.warmth -= 1;
    deed(run, "shouted at the mountain, and it answered");
  }
  run.encounter = null;
  run.grace = 4;
  if (run.hp <= 0) die(run, `The ${beast.name} finishes what your footprints started.`);
}

function die(run, line) {
  run.outcome = {
    win: false,
    title: "THE PASS KEEPS YOUR FOOTPRINTS.",
    lines: [
      line,
      `Turns ${run.turn} · regions ${run.regionsSeen.size}/9 · gear ${run.gear.size} · deeds remembered ${run.deeds.length}`,
      "Death ends the run. The wardens add your name to the gate bell's list.",
    ],
  };
}
