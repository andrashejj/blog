// The film's score, written out note by note. Prints the event list that
// `render/render.blood` plays.
//
//   node scripts/film-score/score.mjs <out folder>
//
// It runs at 120 beats a minute, so a bar is two seconds and nearly every cut is
// on the first beat of one. Times below are seconds into the film.
import { mkdirSync, writeFileSync } from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("Usage: score.mjs <out folder>");
mkdirSync(out, { recursive: true });

const END = 69;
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
const time = (t) => Math.max(0, t).toFixed(4);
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
// The large one, for the big moments.
track("deep", "deep", -21, { duck: 9, hall: 0.12 });
track("warm", "warm", -23, { duck: 7, hall: 0.22 });
track("chords", "chords", -22.5, { duck: 11, hall: 0.2 });
track("stabs", "stabs", -22, { duck: 5, plate: 0.16, echo: 0.3 });
track("pluck", "pluck", -23, { duck: 3, plate: 0.14, echo: 0.42, pan: -0.12 });
track("glass", "glass", -25, { duck: 3, hall: 0.25, echo: 0.3, pan: 0.18 });
track("lead", "lead", -20.5, { duck: 4, hall: 0.2, echo: 0.34 });
track("bell", "bell", -25, { hall: 0.4, echo: 0.3 });
// The two at the table. One asks on the right, the other answers on the left.
track("asks", "bell", -21.5, { hall: 0.3, echo: 0.22, pan: 0.38 });
track("answers", "pluck", -20.5, { hall: 0.24, echo: 0.3, pan: -0.38 });
track("pen", "drums", -33, { plate: 0.1, pan: 0.1 });
track("tools", "drums", -24.5, { plate: 0.2, pan: -0.28 });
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
  [0, "F"],
  [4, "C"],
  [6, "G"],
  [8, "F"],
  [10, "C"],
  [12, "G"],
  [14, "Am"],
  [15.75, "F"],
  [18.5, "C"],
  [20, "G"],
  [22, "F"],
  [24, "C"],
  [26, "G"],
  [28, "Am"],
  [30, "F"],
  [32, "C"],
  [34, "Am"],
  [36, "G"],
  [38, "F"],
  [40, "F"],
  [42, "C"],
  [44, "G"],
  [46, "Am"],
  [48, "F"],
  [50, "C"],
  [52, "G"],
  [54, "F"],
  [57, "C"],
  [59, "G"],
  [60, "F"],
  [64, "G"],
  [66, "C"],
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

// It's a conversation. A question that goes up and hangs there, and an answer
// that comes down and lands. Two voices start it at the table. Then every place
// the idea visits puts something under it, the way they put something on the
// drawing: a pulse, claps, a bass that moves, a bell, the tune. You hear all of
// it together for the first time when the client does. And the last thing in the
// film is the question again, with nobody answering. The chord that does is the
// page's.
const ASK = [
  [3, 72],
  [3, 76],
  [2, 74],
  [8, 79],
];
const ANSWER = [
  [3, 79],
  [3, 76],
  [2, 74],
  [8, 72],
];
/** The whole tune, eight seconds over four chords: asked, answered, asked
 *  higher, and left open. */
const TUNE = [
  ...ASK,
  ...ANSWER,
  ...[
    [3, 74],
    [3, 79],
    [2, 76],
    [8, 83],
  ],
  ...[
    [3, 81],
    [3, 79],
    [2, 76],
    [8, 76],
  ],
];
/** Over Am, F, C, G. */
const SECOND = [
  ...[
    [6, 76],
    [6, 72],
    [4, 74],
  ],
  ...[
    [6, 76],
    [6, 79],
    [4, 81],
  ],
  ...[
    [6, 79],
    [6, 76],
    [4, 74],
  ],
  ...[
    [6, 74],
    [6, 71],
    [4, 74],
  ],
];

const WALK = "x.x.x.x.x.x.x.xo";
// Between the kicks.
const ROLL = "..xx..xx..xo..x5";
const HALF = "..x...x...xo....";
// Three, three and two.
const DRIFT = "0..2..4.1..3..5.";
const RIPPLE = "0.24.2541.35.364";
const SHINE = "..4...7...5.....";
const STAB = "...x..x....x..o.";
const TICK = "5.3.5.3.5.3.5.32";
const SHUFFLE = "7254725472547256";

filter("bass", [
  [8, -2.2],
  [13.9, -0.8],
  [14, -1],
  [21.9, 0],
  [30, -0.4],
  [37.5, 1.2],
  [40, 0.5],
  [46, 0.2],
  [51.9, 0.9],
  [53.6, -1.6],
  [60, -2],
  [65.5, -1],
]);
filter("warm", [
  [0, -2.6],
  [3.4, -1],
  [7.9, 0.2],
  [8, -0.8],
  [14, -0.2],
  [22, -0.3],
  [30, -1],
  [37.4, 1.6],
  [38, -2.4],
  [39.8, -1.2],
  [40, 1],
  [46, 0.2],
  [52, 0.6],
  [53.8, -1.4],
  [54, 0.2],
  [57, 1.2],
  [59.9, 0],
  [60, -1.4],
  [65.5, 0],
  [66, 1],
  [69, -1.5],
]);
filter("pluck", [
  [8, -1.4],
  [13.9, 0.2],
  [22, 0],
  [30, -1.2],
  [37.4, 1],
  [40, 0.6],
  [46, 0],
  [53.5, -1.6],
]);
filter("chords", [
  [34, -2.6],
  [37.4, 0.8],
  [40, 0.5],
  [45.9, 0.9],
  [57, 0],
  [59.9, -1],
  [66, 0.7],
  [69, -2.4],
]);
filter("stabs", [
  [26, -1],
  [30, 0],
  [46, 0.2],
]);

// -------------------------------------------------------- 0:00 a pen, a napkin

// The pen first. Then a low note, and the two of them.
bars(0.4, 3, "3.5.4.63", (t, mark) => drum("pen", t, "hat", Number(mark) / 9));
boom(0.02, 29, 0.35, 1600);
floor(0, 7.9, 84);
lush("warm", 0, 7.9, { vel: 88 });
tune(
  "asks",
  1.5,
  [
    [4, 72],
    [8, 79],
  ],
  { vel: 84 },
);
// "What if it just"
tune("asks", 3.5, ASK, { vel: 104 });
// "Yes, and then"
tune("answers", 5, [...ANSWER.slice(0, 3), [5, 74]], { vel: 112 });
// Both, at the same time.
tune(
  "asks",
  6,
  [
    [3, 74],
    [3, 79],
    [2, 79],
    [6, 83],
  ],
  { vel: 96 },
);
tune(
  "answers",
  6.5,
  [
    [2, 71],
    [2, 74],
    [2, 76],
    [4, 79],
  ],
  { vel: 104 },
);
riser(6.2, 7.95, -9);

// -------------------------------------------------- 0:08 around the world

// It takes off, and there's a pulse.
boom(8, 29, 0.6, 1400);
crash(8, 0.45);
kick(8, 13.75, "x...", 0.78);
bassline(8, 14, WALK, 104);
floor(8, 14, 92);
lush("warm", 8, 14, { vel: 92 });
runs("pluck", 8, 14, DRIFT);
runs("glass", 10, 14, SHINE, { vel: 84, up: 12 });
hats(10, 14, TICK, 0.6);
// A wave from everybody it passes.
for (const [t, midi] of [
  [8.5, 76],
  [10.5, 79],
  [12.5, 83],
])
  tune(
    "asks",
    t,
    [
      [2, midi],
      [6, midi + (midi === 79 ? 4 : 3)],
    ],
    { vel: 88 },
  );
riser(12, 13.95, -10);

// ------------------------------------------------------------- 0:14 India

// Landed. They look at it, and the drums hold their breath.
boom(15, 33, 0.7, 700);
kick(14, 18.25, "x.......", 0.8);
bassline(14, 18.5, HALF, 108);
floor(14, 21.9, 96);
lush("warm", 14, 21.9, { vel: 94 });
runs("pluck", 14, 18.5, DRIFT, { vel: 92 });
ghosts(15, 21.75);
hats(16, 21.9, TICK, 0.75);
// "It should fly!" A wing, and then the other one.
tune("asks", 15.75, ASK, { vel: 104 });
tune(
  "answers",
  17,
  [
    [3, 76],
    [3, 79],
    [2, 81],
    [4, 84],
  ],
  { vel: 108 },
);
riser(17, 18.45, -8);
// It does.
hit(18.5, { root: 36, big: 0.8 });
kick(18.5, 21.75);
clap(18.5, 21.75, 0.85);
bassline(18.5, 21.9, ROLL, 112);
runs("pluck", 18.5, 21.9, RIPPLE);
runs("glass", 18.5, 21.9, SHINE, { vel: 90, up: 12 });
tune(
  "bell",
  18.5,
  [
    [3, 79],
    [3, 84],
    [6, 88],
    [4, 86],
    [8, 83],
  ],
  { vel: 92 },
);

// ---------------------------------------------------- 0:22 everybody adds

// A bar for each of them, and on its second half whatever they came up with.
kick(22, 29.75);
floor(22, 29.9);
lush("warm", 22, 29.9, { vel: 98 });
runs("pluck", 22, 29.9, DRIFT);
hats(22, 29.75, TICK, 0.7);
clap(22, 29.75, 0.8);
bassline(22, 23, HALF, 108);
// Wheels: now it rolls.
boom(23, 29, 0.5, 600);
bassline(23, 29.9, ROLL, 114);
// A light.
crash(25, 0.35);
runs("glass", 25, 29.9, "..4...7...5..4..", { vel: 96, up: 12 });
tune(
  "bell",
  25,
  [
    [2, 84],
    [6, 91],
  ],
  { vel: 104 },
);
// A smile.
tune(
  "answers",
  27,
  [
    [2, 74],
    [2, 79],
    [4, 83],
  ],
  { vel: 116 },
);
opens(27, 29.75, 0.7);
ghosts(27, 29.75);
// And all three.
hit(28, { root: 33, big: 0.7 });
stabs(28, 29.9, STAB, 104);
tune(
  "lead",
  28,
  [
    [3, 81],
    [3, 79],
    [2, 76],
    [7, 76],
  ],
  { vel: 100 },
);
riser(28.5, 29.95, -11);

// --------------------------------------------------------- 0:30 the build

// Everybody's head down. Low, steady, and the hammers are the drums.
boom(30, 29, 0.5, 900);
kick(30, 36.9, "x...", 0.88);
bassline(30, 37, WALK, 112);
floor(30, 37);
lush("warm", 30, 37.4, { vel: 94 });
runs("pluck", 30, 37.4, RIPPLE, { vel: 92 });
bars(30, 36.9, "..x...x...x...x.", (t, _, i) =>
  drum("tools", t, i % 8 > 3 ? "rim" : "tom", i % 16 > 7 ? 0.9 : 0.7),
);
hats(32, 36.9, SHUFFLE, 0.65);
clap(34, 36.9, 0.8);
lush("chords", 34, 37.4, { vel: 100 });
opens(34, 36.9, 0.6);
tune(
  "bell",
  33,
  [
    [2, 84],
    [6, 88],
  ],
  { vel: 90 },
);
tune(
  "lead",
  34,
  [
    [6, 69],
    [6, 76],
    [4, 74],
    [6, 74],
    [2, 79],
  ],
  { vel: 92 },
);
riser(34, 36.95, -5);
// The last wing's on.
hit(37, { root: 31, big: 0.8 });
tune(
  "bell",
  37,
  [
    [1, 79],
    [1, 83],
    [5, 86],
  ],
  { vel: 96 },
);

// ------------------------------------------------------------ 0:38 the face

// Nobody breathes. One low note, and the question, very small.
key("sub", 38, 1.7, 29, 72);
lush("warm", 38, 39.7, { vel: 76 });
tune(
  "asks",
  38.5,
  [
    [3, 72],
    [3, 76],
    [4, 74],
  ],
  { vel: 74 },
);
// Everything.
const full = (from, to) => {
  kick(from, to - 0.25);
  clap(from, to - 0.25);
  bassline(from, to - 0.1, ROLL, 118);
  floor(from, to - 0.1, 110);
  lush("warm", from, to - 0.1, { vel: 108 });
  runs("pluck", from, to - 0.1, RIPPLE, { vel: 108 });
  runs("glass", from, to - 0.1, "..4...7...5..4..", { vel: 94, up: 12 });
  hats(from, to - 0.1, SHUFFLE, 0.88);
  opens(from, to - 0.25, 0.85);
  ghosts(from, to - 0.25);
};
hit(40, { root: 29, big: 1.4 });
full(40, 46);
lush("chords", 40, 45.9, { vel: 112 });
stabs(42, 45.9, STAB, 108);
tune("lead", 40, TUNE.slice(0, 12), { vel: 116 });
tune("bell", 40, TUNE.slice(0, 12), { vel: 92, up: 12 });
key("deep", 40, 1.6, 41, 104);
filter("deep", [
  [39.9, 1],
  [41.6, -1.4],
]);
crash(44, 0.4);

// ----------------------------------------------------------- 0:46 the house

// Six rooms, and it keeps going. The tune makes way, the bass doesn't.
hit(46, { root: 33, big: 0.7 });
full(46, 52);
stabs(46, 51.9, STAB, 112);
tune("lead", 48, SECOND.slice(3, 9), { vel: 98 });
// A room for each note, when you see all six.
for (const [i, midi] of [72, 76, 79, 83, 84, 88].entries())
  key("bell", 49.5 + i * 0.25, 0.4, midi, 90 + i * 4);
// "Waves!" The drums stop to listen, and then he's off.
boom(52, 31, 0.5, 900);
tune(
  "asks",
  51.5,
  [
    [1, 79],
    [1, 83],
    [4, 86],
  ],
  { vel: 112 },
);
lush("warm", 52, 53.8, { vel: 96 });
bars(52.5, 53.9, "xxxxxxxxxxxx", (t, _, i) =>
  drum("tools", t, "tom", 0.45 + i * 0.045),
);
floor(52, 53.7, 90);
runs("pluck", 52, 53.8, "0123456789", { vel: 96 });
riser(52.25, 53.95, -6);

// ----------------------------------------------------------- 0:54 the waves

// Wide open. No hurry in it.
boom(54, 29, 0.9, 2200);
crash(54, 0.6);
floor(54, 59.9, 104);
lush("warm", 54, 59.9, { vel: 108 });
tune(
  "bell",
  54,
  [
    [6, 84],
    [6, 88],
    [4, 86],
    [8, 91],
  ],
  { vel: 88 },
);
runs("glass", 54, 59.9, SHINE, { vel: 84, up: 12 });
kick(54, 56.75, "x.......", 0.7);
riser(55.5, 56.95, -8);
// On it.
hit(57, { root: 36, big: 1.1 });
kick(57, 59.75, "x.....x.", 0.9);
bars(57, 59.75, "........x.......", (t) => {
  drum("claps", t, "clap", 0.9);
  drum("claps", t, "snare", 0.6);
});
bassline(57, 59.9, HALF, 112);
lush("chords", 57, 59.9, { vel: 108 });
runs("pluck", 57, 59.9, RIPPLE, { vel: 100 });
hats(57, 59.9, TICK, 0.8);
tune(
  "lead",
  57,
  [
    [6, 79],
    [6, 76],
    [4, 84],
    [7, 83],
  ],
  { vel: 112 },
);

// ------------------------------------------------------------ 0:60 your turn

// Back to the table. Same low note, same pad, and one voice.
boom(60, 29, 0.35, 1600);
floor(60, 65.6, 84);
lush("warm", 60, 65.6, { vel: 88 });
bassline(62, 65.6, "x.......x.....x.", 88);
// He asks.
tune("asks", 62, ASK, { vel: 106 });
// And waits. And asks again, a little higher.
tune(
  "asks",
  64.5,
  [
    [2, 74],
    [2, 79],
    [6, 83],
  ],
  { vel: 96 },
);
riser(64, 65.7, -10);

// ------------------------------------------------------------- 1:06 his name

hit(66, { root: 31, big: 1.2 });
lush("chords", 66, 68.2, { vel: 112 });
lush("warm", 66, 68.5, { vel: 108 });
key("sub", 66, 2, 36, 108);
key("deep", 66, 1.8, 48, 104);
filter("deep", [
  [65.9, 0.6],
  [68.2, -1.6],
]);
tune("answers", 66, ANSWER, { vel: 112 });
key("lead", 66, 1.8, 79, 104);
key("bell", 66, 1.8, 84, 92);

// ----------------------------------------------------------- the big faders

// Loud is only loud next to quiet: a breath before the face, and before his name.
master.push(
  [0, -1.5],
  [7.9, -1],
  [8, -1],
  [21.9, 0],
  [29.9, 0.3],
  [30, -0.8],
  [37.5, 0.6],
  [37.85, -14],
  [38, -2.5],
  [39.7, -2.5],
  [39.76, -40],
  [39.97, -40],
  [39.99, 1.8],
  [45.9, 1.4],
  [46, 0.8],
  [51.9, 0.8],
  [53.8, 0],
  [57, 1],
  [59.9, 0.6],
  [60, -1.5],
  [65.7, -1],
  [65.8, -40],
  [65.97, -40],
  [65.99, 1.2],
  [67.2, 0.4],
  [68.95, -60],
);

const points = (kind, all) =>
  [...all]
    .sort((a, b) => a[0] - b[0])
    .map(([t, value]) => [kind, time(t), value].join("|"));
const lines = [
  `length|${END}`,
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
