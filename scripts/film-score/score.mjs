// The film's score, written out note by note. Prints the event list that
// `render/render.blood` plays.
//
//   node scripts/film-score/score.mjs <out folder>
//
// The teaser runs at 120 beats a minute, so a bar is two seconds and every cut
// is on the first beat of one. Times below are seconds into it.
import { mkdirSync, writeFileSync } from "node:fs";

const out = process.argv[2];
if (!out) throw new Error("Usage: score.mjs <out folder>");
mkdirSync(out, { recursive: true });

const END = 30;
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
  [0, "Dm"],
  [6, "F"],
  [8, "G"],
  [10, "F"],
  [11.25, "C"],
  [12, "Am"],
  [14, "F"],
  [16, "C"],
  [18, "G"],
  [20, "Am"],
  [22, "F"],
  [24, "Am"],
  [26, "F"],
  [27, "G"],
  [28, "C"],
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

// It holds back. Ten seconds of low notes and bad news, two seconds of her, and
// only then a beat. Everything leans on the same uneven count, three, three and
// two, and so does the theme. It never gets to finish: the last bar stops with
// him in the air, and the page has the chord it was waiting for.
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
};
/** One chord's worth of it, two seconds. */
const theme = (t, name, options) => tune("lead", t, THEME[name], options);

// Before there are drums: steady, and a little harder every fourth.
const WALK = "x.x.x.x.x.x.x.xo";
// Between the kicks.
const ROLL = "..xx..xx..xo..x5";
// The same three, three, two.
const DRIFT = "0..2..4.1..3..5.";
const RIPPLE = "0.24.2541.35.364";
const SHINE = "..4...7...5.....";
const STAB = "...x..x....x..o.";
const TICK = "5.3.5.3.5.3.5.32";
const SHUFFLE = "7254725472547256";

filter("bass", [
  [6, -0.6],
  [7.9, -2.4],
  [8, -2],
  [9.9, 0.3],
  [12, 0.2],
  [18, 0],
  [21.9, 1],
  [24, 0.5],
  [27, 1.2],
]);
filter("warm", [
  [0, -3],
  [3.9, -1.4],
  [6, 0],
  [7.9, -2],
  [9.9, 0.4],
  [10, -0.4],
  [12, 0.2],
  [22, -0.8],
  [23.8, 0.8],
  [24, 0.6],
  [26.8, 0.9],
  [27.7, 2],
  [28, 1],
  [30, -1],
]);
filter("pluck", [
  [8, -1.8],
  [9.9, 0.4],
  [12, 0.1],
  [18, 0],
  [21.9, 1],
  [22, -1.4],
  [23.8, 0.4],
  [24, 0.7],
]);
filter("chords", [
  [18, -2],
  [21.9, 0.4],
  [24, 0.1],
  [26.8, 0.6],
  [27.7, 1.6],
  [28, 0.7],
  [30, -2.4],
]);
filter("stabs", [
  [20, -0.4],
  [21.9, 0.6],
  [24, 0.3],
]);

// ------------------------------------------------------- 0:00 something large

// Asleep. Two breaths, and the second one shows you the room.
for (const t of [0, 2]) {
  key("deep", t, 1.9, 38, 114);
  key("deep", t, 1.9, 50, 92);
  key("sub", t, 1.9, 26, 106);
  filter("deep", [
    [t, -1.6],
    [t + 0.8, t ? 1.2 : 0.7],
    [t + 1.6, -1],
    [t + 1.99, -1.6],
  ]);
  boom(t + 0.01, 31, 0.5, 1000);
}
lush("warm", 0, 3.9, { vel: 92 });
// A clock, somewhere in the bank.
hats(0.5, 3.75, "7...4...", 0.8);
riser(2, 3.95, -8);
// Extinct. One blow, and then you hear the room.
hit(4, { root: 29, big: 1.3 });
key("deep", 4, 1.3, 38, 122);
key("deep", 4, 1.3, 50, 104);
filter("deep", [
  [4, 1.4],
  [5.2, -2.2],
]);
bend("deep", [
  [4.2, 0],
  [5.4, -12],
  [5.8, -12],
  [5.9, 0],
]);

// --------------------------------------------------- 0:06 one down, one up

// The pulse goes under with the ship, and comes back up with the next one.
boom(6, 31, 0.6, 1800);
lush("warm", 6, 9.9, { vel: 100 });
bassline(6, 8, WALK, 108);
floor(6, 9.9, 96);
bassline(8, 9.9, WALK, 112);
runs("pluck", 8, 9.9, DRIFT);
hats(8.5, 9.9, SHUFFLE, 0.55);
riser(8, 9.95, -9);

// ------------------------------------------------------------------ 0:10 her

// Everything stops, and there's a tune with nothing under it.
boom(10, 33, 0.35, 1600);
key("sub", 10, 1.2, 29, 84);
lush("warm", 10, 11.9, { vel: 92 });
const HER = [
  [5, 72],
  [5, 76],
  [6, 79],
];
tune("lead", 10, HER, { vel: 88 });
tune("bell", 10, HER, { vel: 92, up: 12 });

// ------------------------------------------------------------ 0:12 in a hurry

hit(12, { root: 33, big: 0.9 });
kick(12, 17.75, "x...", 0.92);
bassline(12, 18, ROLL, 112);
floor(12, 18);
lush("warm", 12, 18, { vel: 100 });
runs("pluck", 12, 18, DRIFT);
runs("glass", 12, 18, SHINE, { vel: 88, up: 12 });
hats(12, 14, TICK, 0.8);
hats(14, 17.75, SHUFFLE, 0.75);
ghosts(12, 17.75);
opens(12, 17.75, 0.6);
clap(14, 17.75, 0.85);
theme(12, "Am", { vel: 102 });
theme(14, "F", { vel: 102 });
theme(16, "C", { vel: 102 });
crash(14, 0.4);

// ------------------------------------------------------- 0:18 everything at once

// A strip lands every half beat, and so does a note.
for (const [i, midi] of [62, 67, 71, 74, 79, 83].entries())
  key("bell", 18 + i * 0.25, 0.4, midi, 92 + i * 5);
boom(18, 31, 0.5, 900);
kick(18, 21.5, "x...", 0.95);
clap(18, 21.5, 0.85);
bassline(18, 21.9, ROLL, 114);
floor(18, 21.9);
lush("warm", 18, 21.9);
lush("chords", 18, 21.9, { vel: 100 });
runs("pluck", 18, 21.9, RIPPLE);
hats(18, 21.9, SHUFFLE, 0.8);
ghosts(18, 21.5);
opens(19.5, 21.5, 0.75);
// The robots.
hit(20, { root: 33, big: 0.8 });
stabs(20, 21.9, STAB);
riser(20, 21.95, -8);

// ------------------------------------------------------------- 0:22 the beach

// And all of it was for this.
boom(22, 29, 0.45, 2000);
key("sub", 22, 1.6, 29, 84);
lush("warm", 22, 23.75, { vel: 108 });
tune(
  "bell",
  22,
  [
    [6, 84],
    [8, 88],
  ],
  { vel: 88 },
);
runs("pluck", 22.5, 23.75, DRIFT, { vel: 92 });
riser(22.25, 23.78, -6);

// --------------------------------------------------------------- 0:24 surf

hit(24, { root: 33, big: 1.4 });
kick(24, 26.75);
clap(24, 26.75);
bassline(24, 27, ROLL, 118);
floor(24, 27, 110);
lush("warm", 24, 27.8, { vel: 110 });
lush("chords", 24, 27.8, { vel: 112 });
stabs(24, 27, STAB, 112);
runs("pluck", 24, 27.8, RIPPLE, { vel: 110 });
runs("glass", 24, 27.8, "..4...7...5..4..", { vel: 96, up: 12 });
hats(24, 27, SHUFFLE, 0.9);
opens(24, 26.75, 0.85);
ghosts(24, 26.75);
theme(24, "Am", { vel: 116 });
tune("bell", 24, THEME.Am, { vel: 92, up: 12 });
// He takes off and the ground goes: no kick, no bass, one note held up there.
const UP = [
  [6, 72],
  [6, 76],
  [3, 79],
];
tune("lead", 26, UP, { vel: 116 });
tune("bell", 26, UP, { vel: 92, up: 12 });
riser(26, 27.8, -5);

// ------------------------------------------------------------- 0:28 his name

hit(28, { root: 31, big: 1.3 });
lush("chords", 28, 29.4, { vel: 114 });
lush("warm", 28, 29.6, { vel: 110 });
key("sub", 28, 1.5, 36, 110);
key("deep", 28, 1.4, 48, 106);
filter("deep", [
  [27.9, 0.6],
  [29.6, -1.6],
]);
key("lead", 28, 1.4, 79, 108);
key("bell", 28, 1.4, 91, 96);

// ----------------------------------------------------------- the big faders

// Two gaps, tails and all: a breath before the surf, and him in the air.
master.push(
  [0, 1],
  [5.9, 0],
  [21.9, 0],
  [22, -1],
  [23.76, -1],
  [23.8, -40],
  [23.97, -40],
  [23.99, 1.8],
  [27.78, 1.8],
  [27.82, -50],
  [27.97, -50],
  [27.99, 1.8],
  [28.8, 0.5],
  [29.95, -60],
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
