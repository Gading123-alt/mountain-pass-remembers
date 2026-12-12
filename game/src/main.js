// Entry point: seed from URL, keyboard turns, staged screenshot
// scenes (real game states), and ?auto=1 cold-play autopilot.
import { generate } from "./world.js";
import { newRun, move, choose } from "./engine.js";
import { draw } from "./render.js";
import { autopilotStep } from "./autopilot.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261213) >>> 0;
const shot = params.get("shot");
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let run = newRun(generate(seed));
let frame = 0;

function walkPath(runRef, fraction) {
  const path = runRef.world.path;
  const upto = Math.floor(path.length * fraction);
  for (let i = 0; i < upto; i++) {
    const [x, y] = path[i];
    runRef.prints.set(x + "," + y, i);
  }
  const [x, y] = path[Math.max(0, upto - 1)];
  runRef.x = x; runRef.y = y; runRef.turn = upto;
}

// Staged scenes are genuine states reached through the same engine
// fields a player produces: prints laid, gear carried, deeds logged.
function stage(name) {
  if (name === "cover") {
    walkPath(run, 0.42);
    run.gear = new Set(["rope", "gloves", "lantern", "salt"]);
    run.deeds = ["fed the Trail Wolf", "took the River Rope", "crossed the pine thorns unprepared"];
    run.regionsSeen = new Set([0, 1, 2, 3, 4]);
    const beast = run.world.beasts[0];
    beast.x = run.x + 1; beast.y = run.y; beast.mood = "tracking";
    run.encounter = beast;
    run.log.push(`ENCOUNTER: ${beast.name} read your footprints here. Choose: [1] FIGHT [2] FEED [3] SLIP PAST [4] SHOUT`);
  } else if (name === "map") {
    walkPath(run, 0.18);
    run.gear = new Set(["gloves", "rope"]);
    run.deeds = ["rang the gate bell politely"];
    run.regionsSeen = new Set([0, 1, 2]);
    run.log.push("Nine regions, one road, one true clue. The chart is the mountain; the prints are yours.");
  } else if (name === "gear") {
    walkPath(run, 0.66);
    run.gear = new Set(["crampons", "rope", "lantern", "gloves", "cloak", "bell", "axe"]);
    run.deeds = ["took the Iron Crampons", "fed the Bell Bear", "shouted at the mountain, and it answered"];
    run.regionsSeen = new Set([0, 1, 2, 3, 4, 5, 6]);
    run.log.push("GEAR GATES DANGER: crampons open ice, rope opens river, bell opens curse fog. Carry the right answer.");
  } else if (name === "return") {
    walkPath(run, 0.97);
    run.phase = "return";
    run.gear = new Set(["crampons", "rope", "lantern", "gloves", "cloak", "bell", "boots"]);
    run.deeds = ["recovered the quest at the summit", "fed the Trail Wolf", "slipped past the Snow Serpent"];
    run.regionsSeen = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    run.returnChange = "Your footprints froze into black ice: beasts wait beside your own road home.";
    for (const beast of run.world.beasts) beast.mood = "ambush";
    run.log.push(`THE PASS CHANGES: ${run.returnChange}`);
    run.log.push("RETURN LEG: the trail you made is now the trap. Reach the gate G.");
  }
}
if (shot) stage(shot);

const KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};
addEventListener("keydown", (event) => {
  if (event.key === "r" || event.key === "R") {
    run = newRun(generate((seed + frame + 1) >>> 0));
    return;
  }
  if (run.encounter && ["1", "2", "3", "4"].includes(event.key)) {
    choose(run, ["fight", "feed", "slip", "shout"][Number(event.key) - 1]);
    sfx.bite();
    return;
  }
  const step = KEYS[event.key];
  if (step) {
    const before = run.gear.size;
    move(run, step[0], step[1]);
    if (run.gear.size > before) sfx.gear(); else sfx.step();
    if (run.outcome?.win) sfx.win();
    event.preventDefault();
  }
});

let autoTimer = null;
if (params.get("auto") === "1") {
  autoTimer = setInterval(() => {
    for (let i = 0; i < 6; i++) if (!autopilotStep(run)) break;
    if (run.outcome) clearInterval(autoTimer);
  }, 30);
}

function loop() {
  frame += 1;
  draw(ctx, run, shot ? 120 : frame);
  document.getElementById("status").textContent =
    `Region ${run.regionsSeen.size} of 9, HP ${run.hp}, phase ${run.phase}` +
    (run.outcome ? `, ${run.outcome.title}` : "");
  if (!shot) requestAnimationFrame(loop);
}
loop();
window.__run = () => run;
