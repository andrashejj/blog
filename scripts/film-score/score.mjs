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

const tracks = {};
/** `level` is the loudness to reach, except for `effects`, where it's a gain in
 *  dB. `hall`, `plate` and `echo` are how much goes there, and `duck` is how many
 *  dB it gets out of the way of a kick. */
function track(name, instrument, level, options = {}) {
  const { pan = 0, hall = 0, plate = 0, echo = 0, duck = 0 } = options;
  const head = [name, instrument, level, pan, hall, plate, echo, duck];
  tracks[name] = { head, lines: [], curves: {} };
}
const put = (name, kind, ...fields) =>
  tracks[name].lines.push([kind, ...fields].join("|"));
const time = (t) => Math.max(0, t + INTRO).toFixed(4);
/** Points on a curve, as [time, value]. They can come in any order. */
const curve = (kind) => (name, points) => {
  const { curves } = tracks[name];
  curves[kind] ??= [];
  curves[kind].push(...points);
};
/** Opens or closes a filter, in octaves. */
const filter = curve("filter");
/** Bends the pitch, in semitones. */
const bend = curve("bend");
/** A track's fader, in dB. */
const fade = curve("level");

// Under everything, and it only ever plays the root.
track("sub", "sub", -22.5, { duck: 14 });
// The one that moves.
track("bass", "bass", -19.5, { duck: 7, plate: 0.02 });
// The large one, for the dinosaur.
track("deep", "deep", -21, { duck: 9, hall: 0.12 });
track("warm", "warm", -23, { duck: 7, hall: 0.22 });
track("chords", "chords", -22.5, { duck: 11, hall: 0.2 });
track("stabs", "stabs", -22, { duck: 5, plate: 0.16, echo: 0.3 });
track("pluck", "pluck", -23, { duck: 3, plate: 0.14, echo: 0.42, pan: -0.12 });
track("glass", "glass", -25, { duck: 3, hall: 0.25, echo: 0.3, pan: 0.18 });
track("lead", "lead", -20.5, { duck: 4, hall: 0.2, echo: 0.34 });
track("bell", "bell", -25, { hall: 0.4, echo: 0.3 });
track("kick", "drums", -18);
track("claps", "drums", -22, { plate: 0.22 });
track("ghosts", "drums", -29, { plate: 0.1, pan: 0.25 });
track("hats", "drums", -26, { pan: -0.15, plate: 0.03 });
track("opens", "drums", -24.5, { pan: 0.12, plate: 0.05 });
track("crashes", "drums", -28, { hall: 0.3 });
track("hits", "effects", -11, { hall: 0.1 });
track("air", "effects", -14, { hall: 0.25 });
const master = [];

const boom = (t, key = 31, vel = 1, decay = 900) =>
  put("hits", "boom", time(t), key, vel, decay);
const riser = (from, to, db = -4) =>
  put("air", "riser", time(from), time(to), db);

// --------------------------------------------------------------- harmony

// Every chord carries a note from the one before, and the E and the G hardly
// ever leave. That's what makes it ache instead of march.
const CHORD = {
  Am: { root: 33, notes: [57, 60, 64, 67, 71] },
  Dm: { root: 26, notes: [57, 60, 62, 65, 69] },
  F: { root: 29, notes: [57, 60, 64, 67, 69] },
  C: { root: 36, notes: [55, 60, 62, 64, 67] },
  G: { root: 31, notes: [55, 59, 62, 64, 69] },
};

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

// ------------------------------------------------------------- the players

/** One note, on the grid. `long` in seconds. */
const key = (name, t, long, midi, vel = 100) =>
  put(name, "note", time(t), long.toFixed(3), midi, Math.min(127, vel));

/** A line of sixteenths as text, over and over. Calls back for each that isn't
 *  a dot, with its mark, its number and the chord of the moment. */
function bars(from, to, bar, visit) {
  const steps = [...bar.replaceAll(" ", "")];
  for (let i = 0; from + i * STEP < to - 0.01; i++) {
    const t = from + i * STEP;
    const mark = steps[i % steps.length];
    if (mark === ".") continue;
    const { name } = harmony.findLast((c) => c.from <= t + 0.01);
    visit(t, mark, i, CHORD[name]);
  }
}
/** How hard a sixteenth is played: the beat, the half, and the ones between. */
const lean = (i) => [0, -26, -10, -20][i % 4];

/** Holds the chords, and lets go a moment before the next. */
function lush(name, from, to, { vel = 100, up = 0, skip = 0 } = {}) {
  for (const c of during(from, to))
    for (const midi of CHORD[c.name].notes.slice(skip))
      key(name, c.from, c.to - c.from - 0.02, midi + up, vel);
}
/** The root, held under everything. */
function floor(from, to, vel = 104) {
  for (const c of during(from, to))
    key("sub", c.from, c.to - c.from - 0.03, CHORD[c.name].root, vel);
}
/** The bass. `x` the root, `o` an octave up, `5` the fifth, `7` the seventh. */
function bassline(from, to, line, vel = 104) {
  const over = { x: 0, o: 12, 5: 7, 7: 10 };
  bars(from, to, line, (t, mark, i, { root }) => {
    const low = root < 29 ? root + 12 : root;
    const accent = mark === "x" ? lean(i) : 6;
    key("bass", t, STEP * 0.8, low + over[mark], vel + accent);
  });
}
/** Runs over the chord. Digits pick its notes from the bottom, 5 to 9 an
 *  octave up. */
function runs(name, from, to, line, { vel = 104, up = 0 } = {}) {
  bars(from, to, line, (t, mark, i, { notes }) => {
    const n = Number(mark);
    const midi = notes[n % 5] + (n > 4 ? 12 : 0) + up;
    key(name, t, STEP * 0.9, midi, vel + lean(i) / 2);
  });
}
/** Short chords, off the beat. */
function stabs(from, to, line, vel = 104) {
  bars(from, to, line, (t, mark, i, { notes }) => {
    const hard = mark === "x" ? vel : vel - 24;
    for (const midi of notes.slice(1)) key("stabs", t, 0.16, midi, hard);
  });
}
/** A tune as [sixteenths, key], or [sixteenths] for a rest. */
function tune(name, from, notes, { vel = 104, up = 0, tie = 1.04 } = {}) {
  let t = from;
  for (const [long, midi] of notes) {
    if (midi) key(name, t, long * STEP * tie, midi + up, vel);
    t += long * STEP;
  }
}

const kicks = [];
const drum = (name, t, sound, vel) =>
  put(name, "drum", time(t), sound, vel.toFixed(2));
function kick(from, to, line = "x...", vel = 0.95) {
  bars(from, to, line, (t, mark) => {
    kicks.push(t);
    drum("kick", t, "kick", mark === "x" ? vel : vel * 0.7);
  });
}
function clap(from, to, vel = 0.9) {
  bars(from, to, "....x...", (t) => {
    drum("claps", t, "clap", vel);
    drum("claps", t, "snare", vel * 0.55);
  });
}
/** Closed hats. Digits are how hard, out of nine. */
const hats = (from, to, line, vel = 1) =>
  bars(from, to, line, (t, mark) =>
    drum("hats", t, "hat", (Number(mark) / 9) * vel),
  );
const opens = (from, to, vel = 0.8) =>
  bars(from, to, "..x.", (t) => drum("opens", t, "open", vel));
/** What a drummer's other hand does. */
const ghosts = (from, to, line = "...x..x....x.x..") =>
  bars(from, to, line, (t, _, i) =>
    drum("ghosts", t, "rim", i % 16 > 8 ? 0.5 : 0.7),
  );
const crash = (t, vel = 0.8) => drum("crashes", t, "crash", vel);
/** The big moments. */
function hit(t, { root = 31, big = 1 } = {}) {
  boom(t, root, big, 600 + big * 700);
  crash(t, Math.min(1, big * 0.8));
}

// ================================================================ the music

// A bass, a synth and a lot of room. Everything leans on the same uneven count,
// three, three and two, and so does the theme, which is why it's easy to hum.
// It comes in pieces until the surf, where it's played whole for once.
const THEME = {
  Am: [
    [6, 76],
    [6, 74],
    [4, 71],
  ],
  F: [
    [6, 72],
    [6, 76],
    [4, 74],
  ],
  C: [
    [6, 79],
    [6, 76],
    [4, 74],
  ],
  G: [
    [12, 74],
    [4, 71],
  ],
};
/** One chord's worth of it, two seconds. */
const theme = (t, name, options) => tune("lead", t, THEME[name], options);

// Before there are drums: steady, and a little harder every fourth.
const WALK = "x.x.x.x.x.x.x.xo";
// Between the kicks.
const LIFT = "..x...x...x..xo.";
const ROLL = "..xx..xx..xo..x5";
// The same three, three, two.
const DRIFT = "0..2..4.1..3..5.";
const RIPPLE = "0.24.2541.35.364";
const STAB = "...x..x....x..o.";
const TICK = "5.3.5.3.5.3.5.32";
const SHUFFLE = "7254725472547256";

filter("bass", [
  [-16, -2],
  [-8, -2],
  [-4.1, 0.3],
  [-3.9, -1.4],
  [0, -1.4],
  [8, -0.3],
  [13, 0],
  [16.5, -0.6],
  [26, -0.9],
  [31, 0.3],
  [33, -1.8],
  [34, -1.6],
  [36.9, 0.4],
  [42, 0.2],
  [48, -0.4],
  [55, -0.3],
  [59, 1],
  [59.1, 0],
  [62, -0.3],
  [66, -1.2],
  [68.9, 0.8],
  [76, 1.3],
]);
filter("warm", [
  [-16, -2.8],
  [-12, -1.6],
  [-4, -0.5],
  [-3, 0.6],
  [0, -1],
  [8, -0.2],
  [16.5, 0],
  [19, -1],
  [26, -0.8],
  [31, 0],
  [33.8, -2.2],
  [36.9, 0.6],
  [48, 0.1],
  [62, -0.7],
  [68.9, 1.2],
  [76, 1],
  [79, -1],
]);
filter("pluck", [
  [-6, -1.6],
  [-4.1, 0.6],
  [0, -1.2],
  [8, -0.1],
  [13, 0.2],
  [16.5, -0.8],
  [26, -1],
  [31, 0.3],
  [33, -1.8],
  [36.9, 0.5],
  [42, 0.3],
  [48, 0],
  [55, -0.5],
  [59, 1],
  [62, 0],
  [65, -1.6],
  [68.9, 0.8],
  [76, 1.1],
]);
filter("chords", [
  [-3, 0.2],
  [-0.3, -2],
  [35, -2.6],
  [36.9, 0],
  [37, -0.8],
  [42, -0.4],
  [57, -0.5],
  [59, 0.5],
  [62, -3],
  [67, -3],
  [68.8, 0],
  [69, 0],
  [75.7, 0.9],
  [76, 0.6],
  [78.4, -2.4],
]);
filter("stabs", [
  [37, -0.8],
  [41.9, 0.2],
  [57, -0.4],
  [59, 0.6],
  [69, 0],
  [75.7, 0.9],
]);

// ------------------------------------------------------------- the opening

// A heartbeat and one low chord. Nothing else has to happen.
for (const [t, vel] of [
  [-16, 0.45],
  [-15, 0.5],
  [-14, 0.55],
  [-13, 0.6],
]) {
  boom(t + 0.02, 33, vel, 260);
  boom(t + 0.3, 31, vel * 0.7, 220);
}
lush("warm", -15.9, -4, { vel: 96 });
// Three cards, three notes, each lower than you expect, and time to hear them.
for (const [t, root, high] of [
  [-12, 33, 76],
  [-10, 29, 72],
  [-8, 26, 69],
]) {
  boom(t, root, 0.8, 1400);
  key("deep", t, 1.5, root + 12, 112);
  key("deep", t, 1.5, root + 24, 96);
  key("sub", t, 1.7, root, 108);
  key("bell", t, 1.4, high, 84);
  filter("deep", [
    [t, 0.8],
    [t + 1.4, -1.4],
    [t + 1.95, -1.4],
  ]);
}
bassline(-8, -4, WALK, 100);
floor(-6, -4);
runs("pluck", -6, -4, DRIFT, { vel: 104 });
hats(-6, -4, TICK, 0.7);
riser(-7, -4, -7);
// Nothing. One heartbeat.
boom(-3.6, 33, 0.5, 240);
boom(-3.32, 31, 0.35, 200);
// "This is who I am."
hit(-3, { root: 33, big: 1.1 });
lush("chords", -3, -0.3, { vel: 112 });
lush("warm", -3, 0, { vel: 110 });
key("sub", -3, 2.7, 33, 112);
key("deep", -3, 2.5, 45, 108);
filter("deep", [
  [-3, 0.8],
  [-0.4, -1.6],
]);
const WHO = [
  [6, 69],
  [6, 72],
  [12, 76],
];
tune("lead", -3, WHO, { vel: 112 });
tune("bell", -3, WHO, { vel: 90, up: 12 });

// ------------------------------------------------- 0:00 a boy, three countries

// Only the pulse, far off, and the light coming up behind it.
bassline(0, 8, WALK, 106);
floor(0, 8, 92);
lush("warm", 0, 8, { vel: 92 });
runs("pluck", 2, 8, DRIFT, { vel: 98 });
runs("glass", 5, 8, "..4...7...5.....", { vel: 84, up: 12 });
hats(4, 8, TICK, 0.55);
riser(6, 7.95, -12);

// ------------------------------------------------------------- 0:08 friends

// The beat arrives when they do.
hit(8, { root: 31, big: 0.6 });
kick(8, 12.75, "x...", 0.85);
bassline(8, 13, LIFT, 108);
floor(8, 13);
lush("warm", 8, 13);
runs("pluck", 8, 13, DRIFT);
runs("glass", 8, 13, "..4...7...5.....", { vel: 84, up: 12 });
hats(8, 12.75, TICK, 0.7);
ghosts(10, 12.75);
opens(10, 12.75, 0.5);
theme(8, "C", { vel: 100 });
theme(10, "G", { vel: 100 });

// ------------------------------------------------------ 0:13 work, then Dori

bassline(13, 16, WALK, 104);
floor(13, 16.4, 96);
lush("warm", 13, 19);
runs("pluck", 13, 16.5, DRIFT);
hats(13, 15, TICK, 0.5);
// The pulse stops. For the first time there's a tune with nothing under it.
boom(16.5, 33, 0.35, 1600);
key("sub", 16.5, 1.4, 29, 80);
const DORI = [
  [6, 72],
  [6, 76],
  [8, 79],
];
tune("lead", 16.5, DORI, { vel: 82 });
tune("bell", 16.5, DORI, { vel: 84, up: 12 });

// ------------------------------------------------------------- 0:19 the bank

// Something very large, asleep. One note, breathing.
for (const [t, long] of [
  [19, 1.9],
  [21, 1.9],
  [23, 0.95],
]) {
  key("deep", t, long, 38, 112);
  key("deep", t, long, 50, 90);
  key("sub", t, long, 26, 104);
  filter("deep", [
    [t, -1.8],
    [t + 0.8, 0.8],
    [t + 1.5 * (long / 1.9), -1.2],
    [t + long, -1.8],
  ]);
  boom(t, 31, 0.5, 1000);
}
riser(22, 24, -9);
// Extinct. One blow, and then you hear the room.
hit(24, { root: 29, big: 1.3 });
key("deep", 24, 1.2, 38, 122);
key("deep", 24, 1.2, 50, 104);
filter("deep", [
  [24, 1.4],
  [25.2, -2.2],
]);
bend("deep", [
  [24.2, 0],
  [25.4, -12],
  [25.8, -12],
  [25.9, 0],
]);

// ---------------------------------------------------------- 0:26 night drive

boom(26, 33, 0.45, 900);
kick(26, 30.75, "x...", 0.9);
bassline(26, 31, ROLL, 110);
floor(26, 31);
lush("warm", 26, 31, { vel: 92 });
runs("pluck", 27, 31, DRIFT);
hats(26, 28, TICK, 0.7);
hats(28, 30.75, SHUFFLE, 0.6);
opens(28, 30.75, 0.55);
ghosts(28, 30.75);

// ------------------------------------------------- 0:31 it sinks, it turns

// Down with the ship. The beat goes first, then the light, then the pulse.
bassline(31, 33, WALK, 104);
lush("warm", 31, 36.9, { vel: 100 });
boom(31, 31, 0.7, 1800);
key("sub", 31, 2.8, 26, 104);
key("deep", 33, 0.95, 38, 90);
filter("deep", [
  [33, -1],
  [33.9, -2.4],
]);
// And up again, on the same bass note it went down on.
bassline(34, 36.9, WALK, 110);
floor(34, 36.9, 96);
runs("pluck", 34, 36.9, DRIFT);
lush("chords", 35, 36.9, { vel: 96 });
hats(35, 36.9, SHUFFLE, 0.6);
riser(34.5, 36.95, -7);

// ------------------------------------------------------------- 0:37 the fight

hit(37, { root: 31, big: 1 });
kick(37, 41.75);
clap(37, 41.75, 0.85);
bassline(37, 42, ROLL, 114);
floor(37, 42);
lush("warm", 37, 42);
stabs(37, 42, STAB);
runs("pluck", 37, 42, RIPPLE);
hats(37, 41.75, SHUFFLE, 0.75);
opens(37, 41.75, 0.7);
ghosts(37, 41.75);
theme(37, "Am");
theme(39, "F");

// ------------------------------------------------- 0:42 good company

kick(42, 47.75, "x...", 0.88);
bassline(42, 48, LIFT, 110);
floor(42, 48);
lush("warm", 42, 48, { vel: 104 });
runs("pluck", 42, 48, DRIFT);
runs("glass", 42, 48, "..4...7...5.....", { vel: 88, up: 12 });
hats(42, 47.75, TICK, 0.75);
opens(42, 47.75, 0.55);
ghosts(42, 47.75);
crash(42, 0.4);
theme(44, "G", { vel: 98 });
theme(46, "F", { vel: 98 });

// --------------------------------------------------------------- 0:48 signed

// Everyone holds their breath over a contract.
lush("warm", 48, 49.6);
bassline(48, 49.5, WALK, 104);
riser(48, 49.62, -7);
hit(49.66, { root: 31, big: 0.9 });
lush("warm", 49.66, 55);
floor(49.66, 55);
kick(50.5, 54.75, "x...", 0.9);
bassline(50, 55, LIFT, 110);
runs("pluck", 50, 55, DRIFT);
runs("glass", 50, 55, "..4...7...5.....", { vel: 88, up: 12 });
hats(50.5, 54.75, TICK, 0.75);
ghosts(51.5, 54.75);

// --------------------------------------------------- 0:55 all at the same time

// The one place it piles up, because that's what it's about: one more part
// every half second.
bassline(55, 59, ROLL, 112);
floor(55, 59);
kick(55.5, 58.75, "x...", 0.95);
runs("pluck", 56, 59, RIPPLE);
hats(56.5, 58.75, SHUFFLE, 0.75);
ghosts(56.5, 58.75);
lush("warm", 55, 59);
hit(57, { root: 29, big: 0.8 });
clap(57, 58.75, 0.85);
opens(57, 58.75, 0.7);
stabs(57, 59, STAB);
lush("chords", 57, 59, { vel: 96 });

// ------------------------------------------------------------ 0:59 horses

kick(59, 61.5, "x...", 0.85);
bassline(59, 61.9, LIFT, 108);
floor(59, 61.9);
lush("warm", 59, 62, { vel: 104 });
runs("pluck", 59, 62, DRIFT);
runs("glass", 59, 62, "..4...7...5.....", { vel: 88, up: 12 });
hats(59, 61.5, TICK, 0.7);
theme(59, "C", { vel: 94 });

// ------------------------------------------------------------- 1:02 the beach

// It all goes quiet. One long chord after another, like the tide.
boom(62, 29, 0.45, 2000);
lush("warm", 62, 68.9, { vel: 108 });
key("sub", 62, 1.9, 29, 84);
key("sub", 64, 1.9, 36, 84);
const TIDE = [
  [12, 72],
  [4, 74],
  [16, 76],
];
tune("lead", 62.5, TIDE, { vel: 90 });
tune("bell", 62.5, TIDE, { vel: 84, up: 12 });
bassline(66, 68.75, WALK, 104);
floor(66, 68.75, 92);
runs("pluck", 65, 68.9, DRIFT);
lush("chords", 67, 68.8, { vel: 96 });
hats(67, 68.75, SHUFFLE, 0.6);
riser(65.5, 68.85, -5);

// --------------------------------------------------------------- 1:09 surf

hit(69, { root: 31, big: 1.4 });
kick(69, 75.5);
clap(69, 75.5);
bassline(69, 75.7, ROLL, 118);
floor(69, 75.7, 110);
lush("warm", 69, 75.7, { vel: 110 });
lush("chords", 69, 75.7, { vel: 112 });
stabs(69, 75.7, STAB, 112);
runs("pluck", 69, 75.7, RIPPLE, { vel: 110 });
runs("glass", 69, 75.7, "..4...7...5..4..", { vel: 96, up: 12 });
hats(69, 75.5, SHUFFLE, 0.9);
opens(69, 75.5, 0.85);
ghosts(69, 75.5);
for (const [t, name] of [
  [69, "Am"],
  [71, "F"],
  [73, "C"],
]) {
  theme(t, name, { vel: 116 });
  tune("bell", t, THEME[name], { vel: 92, up: 12 });
}
crash(73, 0.6);
tune("lead", 75, [[6, 74]], { vel: 116 });
riser(73, 75.75, -6);

// ---------------------------------------------------------------- 1:16 home

hit(76, { root: 31, big: 1.1 });
lush("chords", 76, 78.4, { vel: 112 });
lush("warm", 76, 78.8, { vel: 110 });
key("sub", 76, 2.3, 36, 108);
key("deep", 76, 2.2, 48, 104);
filter("deep", [
  [76, 0.6],
  [78.2, -1.6],
]);
key("lead", 76, 2.2, 79, 104);
key("bell", 76, 2.2, 91, 92);

// ----------------------------------------------------------- the big faders

// The glass only shines through when there's room for it.
fade("glass", [
  [41, 0],
  [69, 1],
]);
// The plug: everything stops at -4, tails too, and comes back with the title.
master.push(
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
  [62, -1.5],
  [68.9, -1],
  [69, 1.8],
  [75.74, 1.8],
  [75.79, -40],
  [75.95, -40],
  [75.98, 1],
  [77.6, 0],
  [78.4, -6],
  [78.95, -60],
);

const points = (kind, all) =>
  [...all]
    .sort((a, b) => a[0] - b[0])
    .map(([t, value]) => [kind, time(t), value].join("|"));
const lines = [
  `length|${END + INTRO}`,
  "loudness|-15|-2",
  ...kicks.sort((a, b) => a - b).map((t) => `kick|${time(t)}`),
];
for (const { head, lines: events, curves } of Object.values(tracks)) {
  if (!events.length) continue;
  lines.push(["track", ...head].join("|"), ...events);
  for (const [kind, all] of Object.entries(curves))
    lines.push(...points(kind, all));
}
lines.push(...points("master", master));
writeFileSync(`${out}/score.txt`, `${lines.join("\n")}\n`);
