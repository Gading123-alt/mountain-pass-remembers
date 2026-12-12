// The nine regions of the pass, the gear that gates them, the beasts
// that read your footprints, and the wardens who remember your deeds.

export const REGIONS = [
  { name: "Gate of First Snow", biome: "snowfield", glyph: ".", hazard: null,
    line: "The gate bell counts everyone who enters. It has never counted anyone twice." },
  { name: "Pinefall Hollow", biome: "forest", glyph: "T", hazard: "thorns",
    line: "Pines lean away from the path, as if something tall walked here before you." },
  { name: "The Listening River", biome: "river", glyph: "~", hazard: "river",
    line: "The river repeats your last word back, one syllable late and in your own voice." },
  { name: "Cinder Steps", biome: "ash", glyph: ":", hazard: "wind",
    line: "Ash from a fire no one lit. Your footprints stay black here for a year." },
  { name: "The Ninth Shrine", biome: "shrine", glyph: "+", hazard: "fog",
    line: "Eight shrines face the pass. The ninth faces whoever is reading this." },
  { name: "Glass Ice Fields", biome: "ice", glyph: "=", hazard: "ice",
    line: "Under the ice, older footprints walk the other way. Do not wave at them." },
  { name: "Howling Shelf", biome: "cliff", glyph: "^", hazard: "wind",
    line: "The wind here has a name and a grudge and excellent aim." },
  { name: "The Sunken Chapel", biome: "dark", glyph: "o", hazard: "dark",
    line: "Candles relight themselves for guests. The chapel is always expecting guests." },
  { name: "Summit of the Answer", biome: "summit", glyph: "*", hazard: "fog",
    line: "Whatever the quest asks, the summit already knows. It is deciding whether to tell you." },
];

export const HAZARDS = {
  ice:    { glyph: "=", label: "glass ice", needs: "crampons", cost: "slip: -2 HP and slide" },
  river:  { glyph: "~", label: "listening river", needs: "rope", cost: "swept: -3 HP, lose a ration" },
  dark:   { glyph: "o", label: "chapel dark", needs: "lantern", cost: "lost: beasts move twice" },
  thorns: { glyph: "x", label: "pine thorns", needs: "gloves", cost: "torn: -1 HP per step" },
  wind:   { glyph: "^", label: "howling wind", needs: "cloak", cost: "blown back: lose your turn" },
  fog:    { glyph: "%", label: "curse fog", needs: "bell", cost: "forgotten: map hides a region" },
};

export const GEAR = [
  { id: "crampons", glyph: "c", name: "Iron Crampons", opens: "ice",
    line: "Teeth for your boots. The ice stops being a rumour and becomes a floor." },
  { id: "rope", glyph: "r", name: "River Rope", opens: "river",
    line: "Knotted every metre with a different sailor's promise. All of them hold." },
  { id: "lantern", glyph: "l", name: "Chapel Lantern", opens: "dark",
    line: "It burns blue near lies and gold near doors. Handy, both ways." },
  { id: "gloves", glyph: "g", name: "Thorn Gloves", opens: "thorns",
    line: "Boiled leather, stitched with wire. Thorns apologise and step aside." },
  { id: "cloak", glyph: "k", name: "Wind Cloak", opens: "wind",
    line: "Cut from a sail that survived the shelf. The wind recognises its own." },
  { id: "bell", glyph: "b", name: "Shrine Bell", opens: "fog",
    line: "One clear note. The fog remembers it is only weather and leaves." },
  { id: "axe", glyph: "a", name: "Warden Axe", opens: null,
    line: "Fight choices hit twice as hard. The wardens pretend not to notice you took it." },
  { id: "salt", glyph: "s", name: "Beast Salt", opens: null,
    line: "Feed choices cost no ration and beasts remember the taste kindly." },
  { id: "map", glyph: "m", name: "Pass Chart", opens: null,
    line: "Every region, every gate, drawn by someone who came back. Mostly." },
  { id: "boots", glyph: "d", name: "Deep-Snow Boots", opens: null,
    line: "Your footprints fade twice as fast. The pass forgets you sooner." },
];

export const BEASTS = [
  { glyph: "W", name: "Trail Wolf", hp: 6, bite: 2, sense: "scent",
    line: "It does not hunt you. It hunts the warm line of prints behind you." },
  { glyph: "Y", name: "Yeti Accountant", hp: 9, bite: 3, sense: "counting",
    line: "It tallies your steps in a little book. You are overdrawn." },
  { glyph: "B", name: "Bell Bear", hp: 11, bite: 3, sense: "hearing",
    line: "Bells braided into its fur by wardens, so you hear your mistake coming." },
  { glyph: "L", name: "Lantern Lynx", hp: 5, bite: 2, sense: "light",
    line: "Its eyes borrow your lantern light and spend it better than you do." },
  { glyph: "G", name: "Goat of Debts", hp: 7, bite: 2, sense: "grudge",
    line: "Every climber owes it one step. It collects with interest." },
  { glyph: "S", name: "Snow Serpent", hp: 8, bite: 4, sense: "vibration",
    line: "It swims under the crust and reads your footfalls like Braille." },
];

export const WARDENS = [
  { name: "Warden Ila", post: "Gate of First Snow", remembers: "who rang the bell politely" },
  { name: "Warden Bram", post: "Pinefall Hollow", remembers: "who fed a beast instead of fighting" },
  { name: "Warden Sef", post: "The Listening River", remembers: "the last word you said to the water" },
  { name: "Warden Odo", post: "Cinder Steps", remembers: "whose prints stayed black longest" },
  { name: "Warden Mira", post: "The Ninth Shrine", remembers: "every prayer, including the rude ones" },
  { name: "Warden Kas", post: "Glass Ice Fields", remembers: "who waved at the prints under the ice" },
  { name: "Warden Rue", post: "Howling Shelf", remembers: "who shouted back at the wind" },
  { name: "Warden Ansel", post: "The Sunken Chapel", remembers: "who blew out a candle that relit itself" },
  { name: "Warden Noa", post: "Summit of the Answer", remembers: "the question you actually came with" },
];

export const QUESTS = [
  { id: "relic", verb: "Recover", object: "the Sun Relic", glyph: "R",
    brief: "Recover the Sun Relic from the Summit of the Answer and carry it back through a pass that now knows your footprints.",
    done: "The relic is warm. Every print you left on the way up is glowing faintly, and things are following the light." },
  { id: "curse", verb: "Break", object: "the Bell Curse", glyph: "C",
    brief: "Break the Bell Curse at the Summit of the Answer, then outwalk a mountain that rings wherever you stepped.",
    done: "The curse breaks like ice on a lake: beautifully, and far too loudly. The pass starts answering." },
  { id: "beast", verb: "Drive out", object: "the First Beast", glyph: "F",
    brief: "Drive out the First Beast from the Summit of the Answer, then descend past everything it taught to track you.",
    done: "The First Beast leaves by a path that was not there yesterday. Its students remain. They know your prints." },
];

export const ENCOUNTER_CHOICES = [
  { key: "1", id: "fight", label: "FIGHT", detail: "gear decides: axe doubles your hit" },
  { key: "2", id: "feed", label: "FEED", detail: "spend a ration (salt makes it free)" },
  { key: "3", id: "slip", label: "SLIP PAST", detail: "cloak or deep-snow boots help" },
  { key: "4", id: "shout", label: "SHOUT", detail: "the wind answers; beasts scatter, wardens remember" },
];

export const RETURN_CHANGES = [
  "Your footprints froze into black ice: the trail home is a slide, and beasts wait beside it.",
  "The Listening River rose overnight. The rope still holds. The far bank has moved its opinion.",
  "Snow filled every hollow except your prints, which the storm kept open like a road for hunters.",
  "The chapel candles all lit at once. Something down there is expecting you specifically.",
  "Wind carved your name into the shelf in letters a metre tall. Subtlety is over.",
];

export const CREDITS =
  "Art: original ASCII glyphs drawn in code by the agent (no external packs). " +
  "Sound: WebAudio tones generated live. A make.fun entry.";
