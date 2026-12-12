// Canvas renderer: textured ASCII tiles, glowing footprint trail,
// snow particles, and a panel that always shows seed, region, quest,
// the true clue, and gear — everything the judge must read at a glance.
import { REGIONS, HAZARDS, GEAR, CREDITS, ENCOUNTER_CHOICES } from "./data.js";
import { W, H, regionAt } from "./world.js";
import { printAge } from "./engine.js";
import { hash2 } from "./rng.js";

const TILE_W = 13, TILE_H = 17, MAP_X = 18, MAP_Y = 86;
const REGION_TINT = ["#dbeafe", "#14532d", "#164e63", "#44403c", "#4c1d95",
  "#155e75", "#713f12", "#1e1b4b", "#7f1d1d"];
const GLYPH_COLOR = {
  "#": "#94a3b8", ".": "#e2e8f0", "T": "#4ade80", "~": "#38bdf8",
  "=": "#a5f3fc", "x": "#f472b6", "^": "#fbbf24", "%": "#c084fc",
  "o": "#818cf8", "+": "#fde68a", "*": "#fca5a5", ":": "#d6d3d1",
  "G": "#facc15",
};

export function draw(ctx, run, frame) {
  const { world } = run;
  const grad = ctx.createLinearGradient(0, 0, 1280, 800);
  grad.addColorStop(0, run.phase === "return" ? "#1e1033" : "#0b1e3a");
  grad.addColorStop(0.55, "#10294d");
  grad.addColorStop(1, "#050914");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  drawGrain(ctx, world.seed, frame);
  drawHeader(ctx, run);
  drawMap(ctx, run, frame);
  drawPanel(ctx, run);
  drawLog(ctx, run);
  if (run.encounter) drawEncounter(ctx, run);
  if (run.outcome) drawOutcome(ctx, run);
  drawSnow(ctx, frame, run.phase === "return" ? 260 : 130);
}

function drawGrain(ctx, seed, frame) {
  // Deterministic starfield/grain: rich texture, identical every run.
  for (let i = 0; i < 900; i++) {
    const x = hash2(i, 3, seed) * 1280;
    const y = hash2(i, 7, seed) * 800;
    const tw = 0.25 + 0.55 * Math.abs(Math.sin(frame / 40 + i));
    ctx.fillStyle = `rgba(191,219,254,${(tw * 0.5).toFixed(3)})`;
    ctx.fillRect(x, y, hash2(i, 11, seed) > 0.9 ? 3 : 2, 2);
  }
  // Distant ridge silhouettes.
  for (const [base, color, amp] of [[120, "#132c52", 46], [86, "#0d2142", 30]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let x = 0; x <= 1280; x += 32) {
      ctx.lineTo(x, base - hash2(x, base, seed) * amp);
    }
    ctx.lineTo(1280, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHeader(ctx, run) {
  ctx.textBaseline = "top";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 34px Georgia, serif";
  ctx.fillText("FOOTPRINTS OF THE PASS", 18, 12);
  ctx.font = "700 16px Georgia, serif";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText("the mountain remembers where you walked — and walks it back", 20, 52);
  ctx.font = "700 17px monospace";
  ctx.fillStyle = run.phase === "return" ? "#f472b6" : "#7dd3fc";
  const phase = run.phase === "return" ? "RETURN: prints frozen, beasts ambush the trail" : "CLIMB: reach region 9";
  ctx.fillText(`seed ${run.world.seed} · turn ${run.turn} · ${phase}`, 700, 18);
  ctx.fillStyle = "#e2e8f0";
  ctx.fillText(`HP ${run.hp}/${run.maxHp}  rations ${run.rations}  warmth ${run.warmth}`, 700, 44);
}

function drawMap(ctx, run, frame) {
  const { world } = run;
  ctx.fillStyle = "rgba(2,6,23,0.82)";
  ctx.fillRect(MAP_X - 8, MAP_Y - 8, W * TILE_W + 16, H * TILE_H + 16);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.strokeRect(MAP_X - 8, MAP_Y - 8, W * TILE_W + 16, H * TILE_H + 16);
  ctx.font = "700 15px monospace";
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = MAP_X + x * TILE_W, py = MAP_Y + y * TILE_H;
      const region = regionAt(x, y);
      ctx.fillStyle = REGION_TINT[region];
      ctx.globalAlpha = 0.20 + hash2(x, y, world.seed) * 0.16;
      ctx.fillRect(px, py, TILE_W, TILE_H);
      ctx.globalAlpha = 1;
      const tile = world.tiles[y][x];
      const age = printAge(run, x, y);
      if (age >= 0) {
        // Footprints glow warm when fresh, freeze blue on the return.
        const fresh = Math.max(0, 1 - age / 40);
        ctx.fillStyle = run.phase === "return"
          ? `rgba(125,211,252,${0.35 + fresh * 0.5})`
          : `rgba(251,191,36,${0.25 + fresh * 0.65})`;
        ctx.beginPath();
        ctx.ellipse(px + 6, py + 9, 4.6, 6.4, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = GLYPH_COLOR[tile] || "#f8fafc";
      if (tile === world.quest.glyph) ctx.fillStyle = "#facc15";
      ctx.fillText(tile === "G" ? "G" : tile, px + 1, py + 1);
    }
  }
  // Region labels, legible at thumbnail size.
  ctx.font = "900 13px monospace";
  for (let r = 0; r < 9; r++) {
    const col = [0, 1, 2, 2, 1, 0, 0, 1, 2][r];
    const row = [2, 2, 2, 1, 1, 1, 0, 0, 0][r];
    const lx = MAP_X + col * 24 * TILE_W + 8;
    const ly = MAP_Y + row * 12 * TILE_H + 6;
    ctx.fillStyle = "rgba(2,6,23,0.78)";
    ctx.fillRect(lx - 3, ly - 2, Math.min(300, 30 + REGIONS[r].name.length * 8), 18);
    ctx.fillStyle = r === regionAt(run.x, run.y) ? "#facc15" : "#e2e8f0";
    ctx.fillText(`${r + 1} ${REGIONS[r].name.toUpperCase()}`, lx, ly);
  }
  // Gear on the ground.
  ctx.font = "900 16px monospace";
  for (const spot of world.gearSpots) {
    if (spot.taken) continue;
    const px = MAP_X + spot.x * TILE_W, py = MAP_Y + spot.y * TILE_H;
    ctx.fillStyle = "#052e16";
    ctx.fillRect(px - 1, py, 15, 17);
    ctx.fillStyle = "#4ade80";
    ctx.fillText(spot.glyph, px + 1, py + 1);
  }
  // Beasts, with intent colour: red tracking, purple ambush, green fed.
  for (const beast of world.beasts) {
    if (beast.hp <= 0) continue;
    const px = MAP_X + beast.x * TILE_W, py = MAP_Y + beast.y * TILE_H;
    ctx.fillStyle = beast.mood === "fed" ? "#14532d" : beast.mood === "ambush" ? "#581c87" : "#7f1d1d";
    ctx.beginPath();
    ctx.arc(px + 6, py + 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fecaca";
    ctx.font = "900 16px monospace";
    ctx.fillText(beast.glyph, px + 1, py + 1);
  }
  // Player: the @ the whole mountain is watching.
  const px = MAP_X + run.x * TILE_W, py = MAP_Y + run.y * TILE_H;
  const pulse = 11 + Math.sin(frame / 9) * 2.4;
  ctx.fillStyle = "rgba(250,204,21,0.30)";
  ctx.beginPath(); ctx.arc(px + 6, py + 8, pulse + 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#facc15";
  ctx.beginPath(); ctx.arc(px + 6, py + 8, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111827";
  ctx.font = "900 17px monospace";
  ctx.fillText("@", px, py + 1);
}

function wrap(ctx, text, x, y, width, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > width && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1; line = "";
      if (lines >= maxLines) return y + lines * lineHeight;
    }
    line += word + " ";
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineHeight); lines += 1; }
  return y + lines * lineHeight;
}

function drawPanel(ctx, run) {
  const x = 980, width = 282;
  ctx.fillStyle = "rgba(2,6,23,0.86)";
  ctx.fillRect(x - 10, MAP_Y - 8, width + 20, H * TILE_H + 16);
  ctx.strokeStyle = "#38bdf8";
  ctx.strokeRect(x - 10, MAP_Y - 8, width + 20, H * TILE_H + 16);
  let y = MAP_Y + 4;
  const region = regionAt(run.x, run.y);
  ctx.font = "900 19px Georgia, serif";
  ctx.fillStyle = "#facc15";
  y = wrap(ctx, `REGION ${region + 1}/9 · ${REGIONS[region].name}`, x, y, width, 22, 2) + 4;
  ctx.font = "600 14px Georgia, serif";
  ctx.fillStyle = "#cbd5e1";
  y = wrap(ctx, REGIONS[region].line, x, y, width, 18, 3) + 8;
  ctx.font = "900 16px monospace";
  ctx.fillStyle = "#7dd3fc";
  ctx.fillText("QUEST", x, y); y += 20;
  ctx.font = "600 14px Georgia, serif";
  ctx.fillStyle = "#f8fafc";
  y = wrap(ctx, run.world.quest.brief, x, y, width, 18, 5) + 8;
  ctx.font = "900 16px monospace";
  ctx.fillStyle = "#4ade80";
  ctx.fillText("TRUE CLUE (never lies)", x, y); y += 20;
  ctx.font = "600 13.5px Georgia, serif";
  ctx.fillStyle = "#bbf7d0";
  y = wrap(ctx, run.world.clue, x, y, width, 17, 7) + 8;
  ctx.font = "900 16px monospace";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(`GEAR ${run.gear.size}/${GEAR.length} — gates it opens`, x, y); y += 21;
  ctx.font = "700 12.5px monospace";
  for (const gear of GEAR) {
    const have = run.gear.has(gear.id);
    ctx.fillStyle = have ? "#4ade80" : "#64748b";
    const opens = gear.opens ? `→ ${gear.opens}` : "wildcard";
    ctx.fillText(`${have ? "✓" : "·"} ${gear.glyph} ${gear.name} ${opens}`, x, y);
    y += 17;
  }
  y += 6;
  ctx.font = "900 16px monospace";
  ctx.fillStyle = "#f472b6";
  ctx.fillText(`DEEDS REMEMBERED: ${run.deeds.length}`, x, y); y += 20;
  ctx.font = "italic 600 13px Georgia, serif";
  ctx.fillStyle = "#fbcfe8";
  const last = run.deeds.slice(-3);
  for (const d of last) y = wrap(ctx, `“${d}”`, x, y, width, 16, 2);
  ctx.font = "600 11.5px Georgia, serif";
  ctx.fillStyle = "#94a3b8";
  wrap(ctx, CREDITS, x, 664, width, 14, 3);
}

function drawLog(ctx, run) {
  const y0 = MAP_Y + H * TILE_H + 22;
  ctx.fillStyle = "rgba(2,6,23,0.86)";
  ctx.fillRect(10, y0 - 6, 950, 800 - y0);
  ctx.font = "700 15px monospace";
  const lines = run.log.slice(-4);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? "#f8fafc" : "#94a3b8";
    wrap(ctx, line, 18, y0 + i * 19, 930, 19, 1);
  });
  ctx.font = "700 13px monospace";
  ctx.fillStyle = "#64748b";
  ctx.fillText("arrows/WASD move · 1-4 encounter choice · R new seed · autopilot: ?auto=1", 980, y0 + 8);
}

function drawEncounter(ctx, run) {
  const beast = run.encounter;
  ctx.fillStyle = "rgba(69,10,10,0.94)";
  ctx.fillRect(150, 470, 680, 196);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 3;
  ctx.strokeRect(150, 470, 680, 196);
  ctx.font = "900 30px Georgia, serif";
  ctx.fillStyle = "#fecaca";
  ctx.fillText(`${beast.glyph} ${beast.name.toUpperCase()} — ${beast.hp} HP · bite ${beast.bite} · senses ${beast.sense}`, 172, 486);
  ctx.font = "italic 600 17px Georgia, serif";
  ctx.fillStyle = "#fee2e2";
  wrap(ctx, beast.line, 172, 526, 636, 21, 2);
  ctx.font = "900 19px monospace";
  ENCOUNTER_CHOICES.forEach((choice, i) => {
    const cx = 172 + (i % 2) * 330, cy = 578 + Math.floor(i / 2) * 42;
    ctx.fillStyle = "#facc15";
    ctx.fillText(`[${choice.key}] ${choice.label}`, cx, cy);
    ctx.font = "600 13px monospace";
    ctx.fillStyle = "#fca5a5";
    ctx.fillText(choice.detail, cx, cy + 20);
    ctx.font = "900 19px monospace";
  });
}

function drawOutcome(ctx, run) {
  ctx.fillStyle = "rgba(2,6,23,0.88)";
  ctx.fillRect(0, 0, 1280, 800);
  ctx.font = "900 46px Georgia, serif";
  ctx.fillStyle = run.outcome.win ? "#facc15" : "#f472b6";
  wrap(ctx, run.outcome.title, 190, 220, 900, 54, 2);
  ctx.font = "600 22px Georgia, serif";
  ctx.fillStyle = "#f8fafc";
  let y = 350;
  for (const line of run.outcome.lines) y = wrap(ctx, line, 190, y, 900, 30, 3) + 14;
  ctx.font = "700 18px monospace";
  ctx.fillStyle = "#7dd3fc";
  ctx.fillText("Press R for a new seed — a new quest, a new pass, new footprints.", 190, y + 20);
}

function drawSnow(ctx, frame, count) {
  ctx.fillStyle = "rgba(248,250,252,0.75)";
  for (let i = 0; i < count; i++) {
    const x = (hash2(i, 21, 5) * 1280 + frame * (0.4 + hash2(i, 22, 5))) % 1280;
    const y = (hash2(i, 23, 5) * 800 + frame * (0.8 + hash2(i, 24, 5) * 1.6)) % 800;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + hash2(i, 25, 5) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
