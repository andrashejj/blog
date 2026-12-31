// The film's score, written out note by note. Prints the event list that
// `render/render.blood` plays.
//
//   node scripts/film-score/score.mjs <out folder>
//
// The film runs at 120 beats a minute, so a beat is half a second and nearly
// every cut is on one. Times below are seconds into the film, with the opening
// before zero: it starts at -16.
import { mkdirSync, writeFileSync } from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("Usage: score.mjs <out folder>");
mkdirSync(out, { recursive: true });

const INTRO = 16;
const END = 79;
const STEP = 0.125;

// ---------------------------------------------------------------- the desk

/** Same score every time, but never quite on the grid, like people. */
let seed = 7;
const chance = () => {
  seed = (seed * 1103515245 + 12345) % 2 ** 31;
  return seed / 2 ** 31;
};
const around = (amount) => (chance() + chance() - 1) * amount;

const tracks = {};
/** `level` is the loudness to reach when `by` is empty, and otherwise a plain gain
 *  in dB, which the effects and the choir have.
 *  `loose` is how far off the beat its players drift. Bows take a
 *  moment to speak, so they start that much before the beat. */
function track(name, instrument, level, pan, send, options = {}) {
  const { how = "speak", loose = 0.006, cents = 0, by = "by" } = options;
  const early = how === "speak" ? 0.055 : 0;
  tracks[name] = {
    instrument,
    level,
    pan,
    send,
    how,
    loose,
    early,
    cents,
    by,
    lines: [],
  };
}
const asRecorded = { how: "", loose: 0 };
const machine = { ...asRecorded, by: "" };
track("hits", "synth", -10.52, 0, 0.12);
track("air", "synth", -14.34, 0, 0.25);

tracks["master-bus"] = { lines: [] };

const put = (name, kind, ...fields) =>
  tracks[name].lines.push([kind, ...fields].join("|"));
const time = (t) => Math.max(0, t + INTRO).toFixed(4);

// --------------------------------------------------------------- effects

const boom = (t, key = 31, vel = 1, decay = 900) =>
  put("hits", "boom", time(t), key, vel, decay);
const riser = (from, to, db = -4) =>
  put("air", "riser", time(from), time(to), db);

// --------------------------------------------------------------- harmony

const CHORD = {
  Am: [9, 0, 4],
  Dm: [2, 5, 9],
  // With a G on top, so it aches a little.
  F: [9, 0, 7],
  C: [0, 4, 7],
  G: [7, 11, 2],
};
const BASS = { Am: 33, Dm: 26, F: 29, C: 36, G: 31 };
/** The chord's notes from `low` upwards, as many as asked for. */
function tones(name, low, count) {
  const found = [];
  for (let key = low; found.length < count; key++)
    if (CHORD[name].includes(key % 12)) found.push(key);
  return found;
}

/** [from, chord], to the end of the last one. */
const harmony = [
  [-16, "Am"],
  [-10, "F"],
  [-8, "Dm"],
  [-6, "G"],
  [-3, "Am"],
  [0, "Am"],
  [4, "F"],
  [8, "C"],
  [10, "G"],
  [12, "F"],
  [15, "Am"],
  [16.5, "F"],
  [18, "C"],
  [19, "Dm"],
  [26, "Am"],
  [28, "F"],
  [30, "G"],
  [31, "Dm"],
  [34, "Dm"],
  [35, "F"],
  [36, "G"],
  [37, "Am"],
  [39, "F"],
  [41, "G"],
  [42, "C"],
  [44, "G"],
  [46, "F"],
  [48, "G"],
  [49.66, "F"],
  [52, "G"],
  [53.5, "Am"],
  [55, "Am"],
  [57, "F"],
  [58, "G"],
  [59, "C"],
  [61, "G"],
  [62, "F"],
  [64, "C"],
  [66, "Dm"],
  [67, "F"],
  [68, "G"],
  [69, "Am"],
  [71, "F"],
  [73, "C"],
  [75, "G"],
  [76, "C"],
].map(([from, name], i, all) => ({ from, to: all[i + 1]?.[0] ?? END, name }));
const during = (from, to) =>
  harmony
    .filter((c) => c.to > from && c.from < to)
    .map((c) => ({
      ...c,
      from: Math.max(from, c.from),
      to: Math.min(to, c.to),
    }));

// ================================================================ the band

// Synthesizers and a drum machine. Nothing drifts: every hit is exactly where it
// says.

/** `voices, detune, spread, square, sub, cutoff, sweep, fall, res, attack, decay,
 *  sustain, release, drive`, explained in `render/electro.blood`. */
function patch(name, sound, lufs, { pan = 0, send = 0, duck = 0, echo = 0 }) {
  track(name, "patch", lufs, pan, send, machine);
  put(name, "patch", ...sound);
  put(name, "duck", duck);
  put(name, "echo", echo);
}
/** Fills the gaps between the kicks. */
patch(
  "bass",
  [3, 10, 0.25, 0.3, 0.45, 850, 1.8, 0.12, 1.6, 0.003, 0.22, 0.45, 0.06, 2.2],
  -20,
  {
    duck: 9,
  },
);
/** The low one, for the dinosaur. */
patch(
  "deep",
  [5, 14, 0.5, 0.2, 0.45, 700, 0.8, 0.5, 1.2, 0.01, 0.6, 0.85, 0.3, 2.2],
  -22,
  {
    duck: 9,
    send: 0.12,
  },
);
/** The wall of saws, wide and bright. */
patch(
  "chords",
  [7, 18, 1, 0, 0, 3400, 1, 0.9, 0.7, 0.03, 1, 0.85, 0.6, 1],
  -22,
  {
    duck: 12,
    send: 0.4,
    echo: 0.12,
  },
);
patch(
  "warm",
  [7, 13, 1, 0.15, 0.05, 1900, 0.4, 1.2, 0.7, 0.4, 1, 0.95, 1.1, 1],
  -21.5,
  {
    duck: 7,
    send: 0.6,
  },
);
/** Short and glassy, and the echo does the rest. */
patch(
  "pluck",
  [3, 8, 0.7, 0.3, 0.1, 1700, 2.4, 0.08, 1.4, 0.002, 0.2, 0, 0.2, 1.1],
  -22.5,
  {
    duck: 4,
    send: 0.4,
    echo: 0.6,
    pan: -0.1,
  },
);
/** The tune. */
patch(
  "lead",
  [5, 11, 0.6, 0.15, 0.1, 4200, 0.8, 0.6, 0.9, 0.04, 0.6, 0.85, 0.5, 1.2],
  -19.5,
  {
    duck: 5,
    send: 0.45,
    echo: 0.5,
  },
);
track("thump", "drums", -18.5, 0, 0, machine);
track("claps", "drums", -23, 0, 0.5, machine);
track("tops", "drums", -25, 0, 0.06, machine);
track("crashes", "drums", -28, 0, 0.45, machine);

const kicks = [];
/** A bar of sixteenths as text, over and over. Calls back for each that isn't
 *  a dot, with its mark, its number and the chord of the moment. */
function bars(from, to, bar, visit) {
  const steps = [...bar.replaceAll(" ", "")];
  for (let i = 0; from + i * STEP < to - 0.01; i++) {
    const t = from + i * STEP;
    const mark = steps[i % steps.length];
    if (mark === ".") continue;
    const { name } = harmony.findLast((c) => c.from <= t + 0.01);
    visit(t, mark, i, name);
  }
}
const FOUR = "x...x...x...x...";
function thump(from, to, bar = FOUR, vel = 1) {
  bars(from, to, bar, (t, mark) => {
    kicks.push(t);
    put("thump", "drum", time(t), "kick", mark === "x" ? vel : vel * 0.7, 0);
  });
}
/** `x` a clap, `o` a snare under it, `s` a quiet snare. */
function clap(from, to, bar = "....x.......x...", vel = 1) {
  bars(from, to, bar, (t, mark) => {
    if (mark !== "s") put("claps", "drum", time(t), "clap", vel, 0);
    if (mark !== "x")
      put("claps", "drum", time(t), "snare", mark === "s" ? vel * 0.4 : vel, 0);
  });
}
/** `x` closed, `o` closed and quiet, `O` open. */
function tops(from, to, bar, vel = 0.8) {
  bars(from, to, bar, (t, mark, i) => {
    const loud = { x: vel, o: vel * 0.5, O: vel };
    const side = mark === "O" ? 0.1 : i % 2 ? 0.3 : -0.2;
    const sound = mark === "O" ? "open" : "hat";
    put("tops", "drum", time(t), sound, loud[mark].toFixed(2), side);
  });
}
const crash = (t, vel = 1) =>
  put("crashes", "drum", time(t), "crash", vel, 0.05);
/** One note, on the grid. `long` in seconds. */
const key = (name, t, long, midi, vel = 100, gain = 0) =>
  put(name, "note", time(t), long.toFixed(3), midi, vel, gain);
const keys = (name, t, long, all, vel, gain) => {
  for (const midi of all) key(name, t, long, midi, vel, gain);
};
/** The bass. `x` the root, `o` an octave up, `5` the fifth, `7` the seventh, and
 *  capitals for the same, held for two steps. */
function bassline(from, to, bar, { name = "bass", vel = 100, up = 0 } = {}) {
  const over = { x: 0, o: 12, 5: 7, 7: 10, X: 0, O: 12 };
  bars(from, to, bar, (t, mark, i, chordName) => {
    const held = mark === mark.toLowerCase() ? 0.85 : 1.8;
    const accent = i % 4 === 2 ? 12 : 0;
    const root = BASS[chordName] + up;
    key(name, t, STEP * held, root + over[mark], vel + accent);
  });
}
/** Runs up and down the chord. Digits pick its notes from `low` upwards. */
function runs(name, from, to, low, bar, vel = 96, held = 0.8) {
  bars(from, to, bar, (t, mark, i, chordName) => {
    const midi = tones(chordName, low, 9)[Number(mark)];
    key(name, t, STEP * held, midi, vel - (i % 4 ? 12 : 0));
  });
}
/** A tune as [sixteenths, key], or [sixteenths] for a rest. */
function tune(name, from, notes, { vel = 104, up = 0, tie = 0.88 } = {}) {
  let t = from;
  for (const [long, midi] of notes) {
    if (midi) key(name, t, long * STEP * tie, midi + up, vel);
    t += long * STEP;
  }
}
/** Opens or closes a filter, as [time, octaves] points. */
const filter = (name, points) => {
  for (const [t, octaves] of points) put(name, "filter", time(t), octaves);
};
const bend = (name, points) => {
  for (const [t, by] of points) put(name, "bend", time(t), by);
};
/** The big moments. */
function hit(t, { root = 26, big = 1 } = {}) {
  boom(t, root + 5, big, 600 + big * 700);
  crash(t, big);
}

const OFF = "..O...O...O...O.";

/** Chords the way hands would play them, close together and with the notes in
 *  between that make them ache a little. */
const VOICED = {
  Am: [45, 57, 60, 64, 67, 72],
  Dm: [50, 57, 62, 65, 69, 72],
  F: [41, 57, 60, 64, 67, 72],
  C: [48, 55, 60, 64, 67, 72],
  G: [43, 55, 59, 62, 67, 74],
};
function lush(name, from, to, { vel = 100, skip = 1, count = 5 } = {}) {
  for (const c of during(from, to)) {
    const all = VOICED[c.name].slice(skip, skip + count);
    keys(name, c.from, c.to - c.from - 0.02, all, vel);
  }
}
// ================================================================ the music

// A bass, a synth and a lot of room. The bass is one steady pulse that starts
// almost shut and opens as his life does. The theme is slow enough to hum, and
// it's only played whole twice: at the title and at the surf.
const THEME = {
  Am: [
    [12, 76],
    [4, 74],
  ],
  F: [
    [12, 72],
    [4, 76],
  ],
  C: [
    [12, 79],
    [4, 76],
  ],
  G: [[16, 74]],
};
/** One chord's worth of it, two seconds. */
const theme = (t, name, { vel = 100, up = 0 } = {}) =>
  tune("lead", t, THEME[name], { vel, up, tie: 1.02 });
const WALK = "x.x.x.x.x.x.x.x.";
const RUN = "x.xxx.xxx.xxx.xo";
const ARP = "0.2.4.2.5.4.2.1.";
/** Two and four, big and far away. */
const BACK = "....o.......o...";

filter("bass", [
  [-10, -2],
  [-4.1, 0],
  [0, -1.8],
  [8, -0.8],
  [13, -0.4],
  [26, -1.2],
  [31, -0.2],
  [34, -1.8],
  [37, 0],
  [42, 0.2],
  [48, -0.6],
  [55, -0.8],
  [59, 0.8],
  [62, -0.4],
  [69, 0.6],
  [76, 1],
]);
filter("warm", [
  [-16, -2.6],
  [-12, -1.6],
  [-3.1, -0.6],
  [-3, 0.8],
  [0, -0.8],
  [8, -0.4],
  [16.5, 0],
  [19, -1],
  [31, -0.2],
  [33.8, -2.2],
  [36.9, 0.6],
  [48, 0],
  [62, -0.8],
  [68.9, 1.4],
  [76, 1],
  [79, -1],
]);
filter("pluck", [
  [-8, -2],
  [-4.1, 0.6],
  [0, -1.8],
  [13, -0.4],
  [26, -1.4],
  [31, -0.2],
  [36, -0.6],
  [42, 0.2],
  [55, -1],
  [59, 0.8],
  [65, -2],
  [69, 0.4],
  [76, 0.8],
]);

// ------------------------------------------------------------- the opening

// A heartbeat and one low chord. Nothing else has to happen.
for (const [t, vel] of [
  [-16, 0.45],
  [-15, 0.5],
  [-14, 0.55],
  [-13, 0.6],
]) {
  boom(t + 0.02, 28, vel, 260);
  boom(t + 0.3, 26, vel * 0.7, 220);
}
lush("warm", -15.9, -4, { vel: 96 });
// Three cards, three notes, each lower than you expect, and time to hear them.
for (const [t, root] of [
  [-12, 33],
  [-10, 29],
  [-8, 26],
]) {
  boom(t, root, 0.9, 1500);
  keys("deep", t, 1.5, [root, root + 12], 112);
  filter("deep", [
    [t, 0.8],
    [t + 1.4, -1.6],
    [t + 1.95, -1.6],
  ]);
}
bassline(-8, -4, WALK, { vel: 88 });
runs("pluck", -6, -4, 57, ARP, 92);
riser(-7, -4, -7);
// Nothing. One heartbeat.
boom(-3.6, 28, 0.5, 240);
boom(-3.32, 26, 0.35, 200);
// "This is who I am."
hit(-3, { root: 24, big: 1.2 });
boom(-3, 33, 0.8, 2400);
lush("chords", -3, -0.3, { vel: 108 });
lush("warm", -3, 0, { vel: 110 });
key("deep", -3, 2.6, 33, 108);
filter("deep", [
  [-3, 0.8],
  [-0.4, -1.6],
]);
tune(
  "lead",
  -3,
  [
    [4, 69],
    [4, 72],
    [12, 76],
  ],
  { vel: 108, tie: 1.02 },
);

// ------------------------------------------------- 0:00 a boy, three countries

// Only the pulse, far off, and the light coming up behind it.
boom(0, 33, 0.5, 1200);
bassline(0, 8, WALK, { vel: 96 });
lush("warm", 0, 8, { vel: 92 });
runs("pluck", 4, 8, 57, ARP, 84);

// ------------------------------------------------------------- 0:08 friends

// The beat arrives when they do.
hit(8, { root: 24, big: 0.6 });
thump(8, 12.75, FOUR, 0.85);
bassline(8, 13, WALK, { vel: 104 });
lush("warm", 8, 13);
runs("pluck", 8, 13, 57, ARP, 92);
theme(8, "C", { vel: 98 });
theme(10, "G", { vel: 98 });
tops(10, 12.75, OFF, 0.4);

// ------------------------------------------------------ 0:13 work, then Dori

bassline(13, 16, WALK, { vel: 92 });
lush("warm", 13, 19);
runs("pluck", 13, 16.5, 57, ARP, 92);
thump(13, 15, "x.......x.......", 0.7);
// The pulse stops. For the first time there's a tune with nothing under it.
boom(16.5, 29, 0.4, 1600);
tune(
  "lead",
  16.5,
  [
    [6, 72],
    [6, 76],
    [8, 79],
  ],
  { vel: 82, tie: 1.02 },
);

// ------------------------------------------------------------- 0:19 the bank

// Something very large, asleep. One note, breathing.
for (const [t, long] of [
  [19, 1.9],
  [21, 1.9],
  [23, 0.95],
]) {
  keys("deep", t, long, [26, 38], 108);
  filter("deep", [
    [t, -2],
    [t + 0.8, 0.6],
    [t + 1.5 * (long / 1.9), -1.4],
    [t + long, -2],
  ]);
  boom(t, 26, 0.6, 1000);
}
riser(22, 24, -9);
// Extinct. One blow, and then you hear the room.
hit(24, { root: 24, big: 1.3 });
keys("deep", 24, 1.2, [26, 38], 118);
filter("deep", [
  [24, 1.2],
  [25.2, -2.4],
]);
bend("deep", [
  [24.2, 0],
  [25.4, -12],
  [25.8, -12],
  [25.9, 0],
]);

// ---------------------------------------------------------- 0:26 night drive

boom(26, 33, 0.5, 900);
thump(26, 30.75, FOUR, 0.9);
bassline(26, 31, RUN, { vel: 104 });
lush("warm", 26, 31, { vel: 88 });
runs("pluck", 27, 31, 57, ARP, 92);
tops(28, 30.75, OFF, 0.45);

// ------------------------------------------------- 0:31 it sinks, it turns

// Down with the ship. The beat goes first, then the light, then the pulse.
bassline(31, 33, WALK, { vel: 96 });
lush("warm", 31, 36.9, { vel: 100 });
boom(31, 26, 0.8, 1800);
keys("deep", 33, 0.95, [26, 38], 84);
filter("deep", [
  [33, -1.4],
  [33.9, -2.4],
]);
// And up again, on the same bass note it went down on.
bassline(34, 36.9, WALK, { vel: 104 });
runs("pluck", 34, 36.9, 57, ARP, 92);
lush("chords", 35, 36.9, { vel: 88 });
filter("chords", [
  [-3, 0.4],
  [-0.3, -1.4],
  [35, -2.2],
  [36.9, 0.2],
  [37, -0.6],
]);
riser(34.5, 36.95, -7);

// ------------------------------------------------------------- 0:37 the fight

hit(37, { root: 24, big: 1 });
thump(37, 41.75);
clap(37, 41.75, BACK, 0.8);
bassline(37, 42, RUN, { vel: 112 });
lush("warm", 37, 42);
lush("chords", 37, 42, { vel: 84 });
runs("pluck", 37, 42, 57, ARP, 96);
tops(37, 41.75, OFF, 0.55);
theme(37, "Am");
theme(39, "F");

// ------------------------------------------------- 0:42 good company

thump(42, 47.75, FOUR, 0.85);
bassline(42, 48, WALK, { vel: 104 });
lush("warm", 42, 48, { vel: 104 });
runs("pluck", 42, 48, 57, ARP, 96);
tops(42, 47.75, OFF, 0.45);
crash(42, 0.4);
theme(44, "G", { vel: 94 });
theme(46, "F", { vel: 94 });

// --------------------------------------------------------------- 0:48 signed

// Everyone holds their breath over a contract.
lush("warm", 48, 49.6);
bassline(48, 49.5, WALK, { vel: 92 });
riser(48, 49.62, -7);
hit(49.66, { root: 24, big: 0.9 });
lush("warm", 49.66, 55);
thump(50.5, 54.75, FOUR, 0.9);
bassline(50, 55, WALK, { vel: 104 });
runs("pluck", 50, 55, 57, ARP, 92);

// --------------------------------------------------- 0:55 all at the same time

// The one place it piles up, because that's what it's about.
bassline(55, 59, RUN, { vel: 108 });
lush("warm", 55, 59);
thump(55.5, 58.75, FOUR, 0.95);
runs("pluck", 56, 59, 57, ARP, 98);
tops(56.5, 58.75, OFF, 0.5);
hit(57, { root: 24, big: 0.8 });
clap(57, 58.75, BACK, 0.8);
lush("chords", 57, 59, { vel: 96 });
filter("chords", [
  [42, 0],
  [57, 0],
  [59, 0.6],
]);

// ------------------------------------------------------------ 0:59 horses

thump(59, 61.5, FOUR, 0.85);
bassline(59, 61.9, WALK, { vel: 104 });
lush("warm", 59, 62, { vel: 104 });
runs("pluck", 59, 62, 57, ARP, 92);
theme(59, "C", { vel: 88 });

// ------------------------------------------------------------- 1:02 the beach

// It all goes quiet. One long chord after another, like the tide.
boom(62, 29, 0.6, 2000);
lush("warm", 62, 68.9, { vel: 108 });
tune(
  "lead",
  62.5,
  [
    [12, 72],
    [4, 74],
    [16, 76],
  ],
  { vel: 92, tie: 1.02 },
);
bassline(66, 68.75, WALK, { vel: 92 });
runs("pluck", 65, 68.9, 57, ARP, 92);
lush("chords", 67, 68.8, { vel: 92 });
filter("chords", [
  [62, -2.6],
  [67, -2.6],
  [68.8, 0.4],
]);
riser(65.5, 68.85, -5);

// --------------------------------------------------------------- 1:09 surf

hit(69, { root: 24, big: 1.4 });
thump(69, 75.5);
clap(69, 75.5, BACK);
bassline(69, 75.7, RUN, { vel: 116 });
lush("warm", 69, 75.7, { vel: 110 });
lush("chords", 69, 75.7, { vel: 112 });
filter("chords", [
  [69, 0.4],
  [75.7, 1.2],
]);
runs("pluck", 69, 75.7, 57, ARP, 100);
tops(69, 75.5, OFF, 0.7);
[
  [69, "Am"],
  [71, "F"],
  [73, "C"],
].forEach(([t, name], i) => {
  theme(t, name, { vel: 112 });
  theme(t, name, { vel: 88, up: 12 });
  if (i) crash(t, 0.5);
});
tune("lead", 75, [[6, 74]], { vel: 112 });
tune("lead", 75, [[6, 74]], { vel: 88, up: 12 });
riser(73, 75.75, -6);

// ---------------------------------------------------------------- 1:16 home

hit(76, { root: 24, big: 1.1 });
boom(76, 36, 0.7, 2600);
keys("chords", 76, 2.4, VOICED.C, 112);
filter("chords", [
  [76, 1],
  [78.4, -2],
]);
lush("warm", 76, 78.8, { vel: 110 });
keys("deep", 76, 2.2, [24, 36], 104);
filter("deep", [
  [76, 0.6],
  [78.2, -1.6],
]);
key("lead", 76, 2.2, 79, 104);
key("lead", 76, 2.2, 84, 88);

// ----------------------------------------------------------- the big faders

// The plug: everything stops at -4, tails too, and comes back with the title.
for (const [t, db] of [
  [-16, 0],
  [-4.03, 0],
  [-3.97, -60],
  [-3.62, -60],
  [-3.6, 0],
  [-3, 1],
  [0, 0],
  [36.9, 0],
  [37, -1],
  [58.9, -1],
  [62, 0],
  [68.9, 0],
  [69, 1.2],
  [75.74, 1.2],
  [75.79, -40],
  [75.95, -40],
  [75.98, 1],
  [77.6, 0],
  [78.4, -6],
  [78.95, -60],
])
  put("master-bus", "master", time(t), db);

function write() {
  const lines = [
    `length|${END + INTRO}`,
    "loudness|-15|-1.5",
    ...kicks.sort((a, b) => a - b).map((t) => `kick|${time(t)}`),
  ];
  for (const [name, t] of Object.entries(tracks)) {
    if (!t.lines.length || name === "master-bus") continue;
    const ours = /\.wav$/.test(t.instrument);
    const map = ours ? `${out}/${t.instrument}` : t.instrument;
    lines.push(
      ["track", name, map, t.level, t.pan, t.send, t.how, t.cents, t.by].join(
        "|",
      ),
      ...t.lines,
    );
  }
  lines.push(...tracks["master-bus"].lines);
  writeFileSync(`${out}/score.txt`, `${lines.join("\n")}\n`);
}
write();
