// The film's score, written out note by note. Prints the event list that
// `render/render.blood` plays, and says which of her lines `vocal.mjs` puts where.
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
const slow = { loose: 0.012 };
const asRecorded = { how: "", loose: 0 };
const machine = { ...asRecorded, by: "" };
track("hits", "synth", -10.52, 0, 0.12);
track("air", "synth", -14.34, 0, 0.25);
track("choir", "synth", -10.29, 0, 0.6);

tracks["master-bus"] = { lines: [] };

const put = (name, kind, ...fields) =>
  tracks[name].lines.push([kind, ...fields].join("|"));
const time = (t) => Math.max(0, t + INTRO).toFixed(4);

function note(name, t, long, key, vel = 90, gain = 0) {
  const { loose, early } = tracks[name];
  // Nobody comes in late on a big moment, and nobody plays into the silence.
  const at = t - early + around(loose);
  const hit = Math.max(1, Math.min(127, Math.round(vel + around(6))));
  put(name, "note", time(at), long.toFixed(3), key, hit, gain.toFixed(1));
}
const chord = (name, t, long, keys, vel, gain) => {
  for (const key of keys) note(name, t, long, key, vel, gain);
};
/** A fader, as [time, dB] points. */
const fade = (name, points) => {
  for (const [t, db] of points) put(name, "level", time(t), db);
};

// --------------------------------------------------------------- effects

const boom = (t, key = 31, vel = 1, decay = 900) =>
  put("hits", "boom", time(t), key, vel, decay);
const riser = (from, to, db = -4) =>
  put("air", "riser", time(from), time(to), db);
/** A breath in that stops dead on the beat. */
const gasp = (t, long, key = 50, db = -4) =>
  put("air", "swell", time(t), long, key, db);
function choir(t, long, keys, vel = 0.7, attack = 160) {
  keys.forEach((key, i) => {
    const pan = keys.length > 1 ? -0.5 + i / (keys.length - 1) : 0;
    put(
      "choir",
      "voice",
      time(t + i * 0.012),
      long,
      key,
      vel,
      pan.toFixed(2),
      attack,
    );
  });
}

// --------------------------------------------------------------- harmony

const CHORD = {
  Am: [9, 0, 4],
  // The bass has the F. Up here it would only get in her way.
  F: [9, 0, 7],
  C: [0, 4, 7],
};
const BASS = { Am: 33, F: 29, C: 36 };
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
  [-12, "F"],
  [-8, "Am"],
  [-4, "F"],
  [-2, "C"],
  [0, "Am"],
  [2, "F"],
  [4, "C"],
  [6, "Am"],
  [8, "F"],
  [10, "Am"],
  [12, "F"],
  [14, "C"],
  [16, "Am"],
  [18, "F"],
  [19, "Am"],
  [21, "F"],
  [23, "Am"],
  [26, "C"],
  [28, "F"],
  [30, "Am"],
  [32, "F"],
  [34, "C"],
  [36, "F"],
  [38, "Am"],
  [40, "F"],
  [42, "C"],
  [44, "Am"],
  [46, "F"],
  [49, "F"],
  [51, "C"],
  [53, "F"],
  [55, "Am"],
  [57, "F"],
  [59, "Am"],
  [61, "F"],
  [62, "C"],
  [64, "F"],
  [66, "Am"],
  [68, "F"],
  [70, "C"],
  [72, "F"],
  [74, "Am"],
  [75, "F"],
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
  [2, 5, 0.1, 0.3, 1, 240, 2, 0.1, 1.1, 0.003, 0.2, 0.6, 0.05, 1.6],
  -19,
  {
    duck: 9,
  },
);
/** The low one, for the dinosaur. */
patch(
  "deep",
  [3, 9, 0.4, 0.15, 0.7, 260, 1.2, 0.3, 1, 0.02, 0.5, 0.8, 0.15, 1.4],
  -23,
  {
    duck: 9,
    send: 0.12,
  },
);
/** The wall of saws, wide and bright. */
patch(
  "chords",
  [7, 16, 1, 0, 0, 2400, 1.2, 0.8, 0.7, 0.02, 0.9, 0.85, 0.4, 1],
  -23.5,
  {
    duck: 12,
    send: 0.4,
    echo: 0.12,
  },
);
/** Short chords, and the echo does the rest. */
patch(
  "stab",
  [6, 14, 1, 0.15, 0, 1100, 2.2, 0.1, 1, 0.002, 0.16, 0, 0.12, 1.1],
  -24.5,
  {
    duck: 6,
    send: 0.3,
    echo: 0.25,
  },
);
patch(
  "warm",
  [7, 12, 1, 0.1, 0.1, 900, 0.5, 1.2, 0.7, 0.25, 1, 0.95, 0.8, 1],
  -24,
  {
    duck: 7,
    send: 0.6,
  },
);
/** Short and glassy, and the echo does the rest. */
patch(
  "pluck",
  [3, 8, 0.7, 0.3, 0.3, 900, 3, 0.07, 1.4, 0.002, 0.2, 0, 0.18, 1.1],
  -22,
  {
    duck: 4,
    send: 0.4,
    echo: 0.6,
    pan: -0.1,
  },
);
patch(
  "sparkle",
  [2, 6, 0.9, 0.7, 0, 2000, 1.6, 0.05, 1, 0.002, 0.12, 0, 0.14, 1],
  -30,
  {
    duck: 3,
    send: 0.45,
    echo: 0.6,
    pan: 0.25,
  },
);
/** The tune. */
patch(
  "lead",
  [3, 8, 0.6, 0.4, 0.2, 1800, 1.8, 0.15, 1, 0.004, 0.3, 0.3, 0.25, 1.1],
  -24,
  {
    duck: 5,
    send: 0.45,
    echo: 0.5,
  },
);
// The singer, and which bits of her go where. `vocal.mjs` turns it into sound.
const voices = { vocals: [], chops: [] };
track("vocals", "vocals.wav", -16.5, 0, 0.38, machine);
put("vocals", "duck", 1.5);
put("vocals", "echo", 0.28);
track("chops", "chops.wav", -25, 0, 0.4, machine);
put("chops", "duck", 4);
put("chops", "echo", 0.55);
// And three people with real instruments.
track("grand", "UprightPiano.sfz", -20, 0, 0.5, { ...machine, how: "tight" });
put("grand", "echo", 0.25);
fade("grand", [
  [18.9, 1],
  [19, 0],
]);
track("strings", "ViolinEnsSusVib.sfz", -24, -0.1, 0.7, {
  ...slow,
  loose: 0,
  by: "",
});
track("low-strings", "CelloEnsSusVib.sfz", -26, 0.15, 0.5, {
  ...slow,
  loose: 0,
  by: "",
});
track("thump", "drums", -17.5, 0, 0, machine);
track("claps", "drums", -23, 0, 0.28, machine);
track("tops", "drums", -24.5, 0, 0.06, machine);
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
/** Snares that crowd together and stop just short of `to`. */
function build(from, to, loud = 1) {
  const long = to - from;
  for (let t = from; t < to - 0.01; ) {
    const done = (t - from) / long;
    const vel = (0.25 + 0.75 * done) * loud;
    put("claps", "drum", time(t), "snare", vel.toFixed(2), 0);
    t += done < 0.5 ? STEP * 2 : done < 0.8 ? STEP : STEP / 2;
  }
}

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

/** The bass leaves the beat to the kick. */
const ROLL = ".xxx.xxx.xxx.xxo";
const OFF = "..O...O...O...O.";
const BUSY = "xoOoxoOoxoOoxoOo";
/** Threes against the fours, which is what makes it roll. */
const ARP = "0.24.13.52.40.31";
/** The bass answers the kick. */
const OFFBEAT = "..Xo..X...Xo..Xo";
const CHOPS = "0..2..4...2..0..";

/** Chords the way hands would play them, close together and with the notes in
 *  between that make them ache a little. */
const VOICED = {
  Am: [45, 57, 60, 64, 67, 72],
  F: [41, 57, 60, 64, 67, 72],
  C: [48, 55, 60, 64, 67, 74],
};
function lush(name, from, to, { vel = 100, skip = 1, count = 5 } = {}) {
  for (const c of during(from, to)) {
    const all = VOICED[c.name].slice(skip, skip + count);
    keys(name, c.from, c.to - c.from - 0.02, all, vel);
  }
}
/** Strings that hold two notes of the chord, and the cellos its root. */
function bows(from, to, vel = 70, up = 0) {
  for (const c of during(from, to)) {
    const long = c.to - c.from;
    chord(
      "strings",
      c.from,
      long,
      VOICED[c.name].slice(3, 5).map((k) => k + up),
      vel,
    );
    note("low-strings", c.from, long, BASS[c.name] + 12, vel + 4);
  }
}

// ================================================================ the song

// "Straight to the Light" by Snowflake runs at half the film's speed and starts
// a bar at 0.72 seconds and every two after that. So each of her lines can move
// by whole seconds, and the chords under it are the ones she sang to.
const BAR = 0.72;
/** Her words between two times in the song, `moved` that many seconds. */
function she(from, to, moved, { gain = 1, pan = 0 } = {}) {
  const at = from - BAR + moved + INTRO;
  voices.vocals.push({ from, to, at, gain, pan });
}
/** Bits of her voice as a rhythm. Digits pick notes of the chord. */
function chopped(from, to, low, bar, vel = 1) {
  bars(from, to, bar, (t, mark, i, chordName) => {
    voices.chops.push({
      at: t + INTRO,
      key: tones(chordName, low, 9)[Number(mark)],
      long: STEP * (i % 4 ? 1.1 : 1.6),
      vel: (i % 4 ? 0.75 : 1) * vel,
      pan: i % 2 ? 0.4 : -0.3,
    });
  });
}

/** The hook on the synth, for when she isn't singing. Two bars. */
const HOOK = [
  [3, 76],
  [3, 79],
  [2, 81],
  [3, 79],
  [5, 76],
  [3, 76],
  [3, 79],
  [2, 84],
  [3, 81],
  [5, 79],
];
/** Short chords between the beats. */
function stabs(from, to, vel = 96) {
  bars(from, to, "..x..x....x..x..", (t, _, i, chordName) =>
    keys(
      "stab",
      t,
      0.16,
      VOICED[chordName].slice(1, 6),
      i % 16 === 2 ? vel : vel - 10,
    ),
  );
}
/** Everything a house record needs to keep walking. */
function groove(
  from,
  to,
  { vel = 1, hats = BUSY, bass = OFFBEAT, claps = true } = {},
) {
  thump(from, to, FOUR, vel);
  if (claps) clap(from, to, undefined, 0.8 * vel);
  tops(from, to, hats, 0.8 * vel);
  if (bass) bassline(from, to, bass, { vel: 104 });
}

// ================================================================ opening

// His name in the dark. A heartbeat, a pad, and her.
for (const [t, vel] of [
  [-16, 0.4],
  [-15, 0.45],
  [-14, 0.5],
  [-13, 0.55],
]) {
  boom(t + 0.02, 28, vel, 260);
  boom(t + 0.3, 26, vel * 0.7, 220);
}
lush("warm", -15.9, -4, { vel: 92 });
filter("warm", [
  [-16, -2.4],
  [-12, -0.9],
  [-4.1, 1.2],
  [-3, 0],
  [8, 0],
]);
// "Something stirs inside, gratitude replacing pride. You've been lifted up."
she(122.7, 126.2, -138);
she(126.75, 131.1, -138);
she(131.2, 134.05, -138);
runs("pluck", -14, -12, 57, ARP, 78);
gasp(-12, 1.6, 57, -10);

// The cards come with the beat, and it doesn't let go again.
[-12, -10, -8].forEach((t, i) => {
  boom(t, 31, 0.7, 900);
  crash(t, 0.4 + i * 0.1);
});
runs("pluck", -12, -4, 57, ARP, 92);
filter("pluck", [
  [-16, -2.4],
  [-12, -1.6],
  [-4.1, 1],
  [-4, 0],
  [0, -0.4],
]);
thump(-12, -5, FOUR, 0.7);
tops(-10, -4, OFF, 0.5);
bassline(-10, -4, OFFBEAT, { vel: 92 });
filter("bass", [
  [-10, -1.2],
  [-4.1, 0.6],
  [-3, 0],
]);
tops(-8, -4, "x.oxx.oxx.oxx.ox", 0.4);
clap(-8, -5, undefined, 0.6);
stabs(-8, -4, 84);
filter("stab", [
  [-8, -1.4],
  [-4.1, 1],
  [-3, 0],
]);
build(-6, -4, 0.7);
riser(-8, -4, -7);

// Nothing. One heartbeat.
boom(-3.6, 28, 0.5, 240);
boom(-3.32, 26, 0.35, 200);

// "This is who I am." The drop.
hit(-3, { root: 24, big: 1.1 });
groove(-3, 0, { claps: false });
lush("chords", -3, 0, { vel: 104 });
filter("chords", [
  [-3, 0.6],
  [-0.1, -0.8],
]);
lush("warm", -3, 0);
runs("pluck", -3, 0, 57, ARP, 100);
chopped(-3, 0, 60, "0..2..4...2.0.2.");
build(-0.75, 0, 0.5);

// =================================================== 0:00  where I'm from

hit(0, { big: 0.7 });
groove(0, 7.75);
lush("warm", 0, 8, { vel: 96 });
stabs(0, 8);
runs("pluck", 0, 8, 57, ARP, 98);
filter("pluck", [[7.9, 0.4]]);
tune("lead", 0, HOOK, { vel: 92 });
chopped(4, 6, 60, CHOPS);
crash(3, 0.4);
crash(5, 0.4);

// ============================================================ 0:08 friends

// "You've been lifted up by the arms of a friend."
she(33.1, 40.4, -26);
crash(8, 0.7);
groove(8, 13);
lush("warm", 8, 13);
stabs(8, 13, 88);
runs("pluck", 8, 13, 57, ARP, 86);
filter("pluck", [
  [8, -0.4],
  [12.9, 0.4],
]);

// ====================================================== 0:13 robots, thesis

// The bass steps out and the machines blink.
crash(13, 0.4);
groove(13, 15.75, { bass: "", claps: false, vel: 0.8 });
lush("warm", 13, 19, { vel: 96 });
runs("pluck", 13, 16.5, 57, ARP, 98);
runs("sparkle", 13, 16, 81, "..3..1..4..2..5.", 96);
chopped(14, 15.5, 60, CHOPS, 0.8);

// ================================================================ 0:16 Dori

// "The coldest soul can feel the glow of love." Everything else holds still.
she(70.4, 73.4, -54);
keys("grand", 16, 2, [33, 45, 60, 64, 67], 74);
keys("grand", 18, 1, [29, 41, 57, 60, 67], 74);
filter("pluck", [
  [16, 0],
  [16.4, -1.4],
  [18.9, -1.4],
]);
riser(17.5, 19, -10);

// ==================================================== 0:19 a dinosaur sleeps

// "A heavy burden weighs you down."
she(24.45, 29.66, -5);
boom(19, 31, 0.7, 900);
thump(19, 23.75, "x.......x.......", 0.8);
for (const [t, long] of [
  [19, 1.9],
  [21, 1.9],
  [23, 0.95],
]) {
  const root = t === 21 ? 29 : 33;
  keys("deep", t, long, [root, root + 12], 100);
  filter("deep", [
    [t, -2],
    [t + 0.8, 0.6],
    [t + 1.5 * (long / 1.9), -1.4],
    [t + long, -2],
  ]);
}
lush("warm", 19, 24, { vel: 84 });
runs("sparkle", 19, 23.5, 69, "0.....3.....1...", 88);
tops(21, 23.75, OFF, 0.5);
build(22.5, 24, 0.7);
riser(22, 24, -7);

// Extinct.
hit(24, { root: 28, big: 1.1 });
keys("deep", 24, 1.5, [21, 33], 116);
filter("deep", [
  [24, 1],
  [25.6, -2.4],
]);
bend("deep", [
  [24.3, 0],
  [25.6, -12],
  [25.9, -12],
  [26, 0],
]);
keys("chords", 24, 1.5, VOICED.Am, 104);
filter("chords", [
  [24, 0.5],
  [25.7, -3],
  [25.9, -1.4],
]);
gasp(26, 0.9, 57, -8);

// ============================================================= 0:26 fintech

// "Time is turning, pushing you through this endless night, with hope emerging,
// pulling your heart to the light."
she(40.7, 55.7, -14);
crash(26, 0.7);
groove(26, 31);
lush("warm", 26, 42);
runs("pluck", 26, 31, 57, ARP, 92);
filter("pluck", [
  [26, -0.8],
  [30.9, 0.5],
]);
stabs(28, 31, 88);

// The ship goes down in the endless night. No kick, everything under water.
boom(31, 28, 0.9, 1800);
runs("pluck", 31, 34, 57, ARP, 86);
filter("pluck", [
  [31, 0.3],
  [32.5, -2],
  [33.2, -2],
  [33.9, 0],
]);
filter("warm", [
  [30.9, 0.2],
  [32, -1.2],
  [33.9, 0.6],
  [42, 0.2],
]);
keys("deep", 31, 1, [36, 48], 100);
keys("deep", 32, 1.8, [29, 41], 100);
filter("deep", [
  [30.9, 0],
  [33.8, -1.6],
]);
tops(33, 34, "x.x.x.x.xxxxxxxx", 0.4);
riser(32, 33.95, -7);

// Hope emerges.
crash(34, 0.8);
groove(34, 36.75);
lush("chords", 34, 36.9, { vel: 88 });
filter("chords", [
  [34, -1.2],
  [36.9, 0],
]);
runs("pluck", 34, 37, 57, ARP, 96);
build(36, 36.75, 0.5);

// ============================================================== 0:37 a fight

hit(37, { big: 0.8 });
groove(37, 41.75, { bass: ROLL });
stabs(37, 42, 98);
lush("chords", 37, 42, { vel: 90 });
filter("chords", [
  [37, -0.4],
  [41.9, 0.2],
]);
runs("pluck", 37, 42, 57, ARP, 98);
runs("sparkle", 38, 42, 81, "0.3.1.4.2.5.3.1.", 88);

// ============================================ 0:42 a table by the lake, a pub

// The sun is out. Piano house.
crash(42, 0.8);
groove(42, 47.75, { hats: "x.Oox.Oox.Oox.Oo" });
lush("warm", 42, 48);
bars(42, 48, "x..x..x...x..x..", (t, _, i, chordName) =>
  keys("grand", t, 0.3, VOICED[chordName].slice(1, 6), i % 16 ? 88 : 98),
);
runs("pluck", 42, 48, 69, ARP, 84);
tune("lead", 44, HOOK, { vel: 90 });
chopped(42, 47.75, 60, CHOPS);

// ============================================================ 0:48 signed

// Hold it, hold it.
keys("chords", 48, 1.5, VOICED.F, 98);
filter("chords", [
  [47.9, -2],
  [49.5, 0.8],
]);
runs("pluck", 48, 49.5, 57, ARP, 98);
build(48, 49.5, 0.7);
riser(47.5, 49.62, -6);
hit(49.66, { root: 24, big: 0.9 });
keys("chords", 49.66, 0.3, VOICED.F, 108);
key("bass", 49.66, 0.28, 29, 112);

// "Straight to the light."
she(107.2, 109.6, -57);
she(110.05, 112.1, -57);
groove(50, 54.75, { bass: ROLL });
lush("warm", 50, 55);
stabs(50, 55, 98);
lush("chords", 50, 55, { vel: 92 });
filter("chords", [
  [50, -0.2],
  [55, 0.4],
]);
runs("pluck", 50, 55, 57, ARP, 96);
chopped(54, 55, 60, CHOPS);

// ======================================================= 0:55 all at the same time

// Six things, one more every other beat or sooner, each in its own place.
crash(55, 0.7);
thump(55, 58.75);
bassline(55, 59, ROLL, { vel: 104 });
runs("pluck", 55.25, 59, 57, ARP, 100);
runs("sparkle", 55.5, 59, 81, "0.3.1.4.2.5.3.1.", 96);
stabs(55.75, 59, 98);
tops(56, 59, BUSY, 0.8);
chopped(56.25, 60.75, 60, CHOPS);
lush("warm", 56.5, 62);
build(56.25, 57, 0.5);
// Supercharged.
hit(57, { root: 24, big: 0.9 });
clap(57, 58.75);
tune("lead", 57, HOOK, { vel: 100 });

// ============================================================ 0:59 on a horse

crash(59, 0.7);
groove(59, 61.75, { bass: ROLL });
stabs(59, 62, 94);
runs("pluck", 59, 62, 57, ARP, 96);
filter("pluck", [
  [61, 0.4],
  [62, -1.6],
]);

// ============================================================= 1:02 the beach

// The last chorus, and for half of it there's only her, a piano and the sea.
she(158.75, 174.9, -96);
crash(62, 0.5);
boom(62, 28, 0.6, 1800);
lush("warm", 62, 69, { vel: 100 });
filter("warm", [
  [61.9, 0.2],
  [62, -1],
  [66, 0],
  [68.8, 1.6],
  [76, 1],
  [78.8, -1],
]);
for (const c of during(62, 69)) {
  key("grand", c.from, c.to - c.from, BASS[c.name], 72);
  keys("grand", c.from, c.to - c.from, VOICED[c.name].slice(1, 5), 68);
}
bows(65, 69, 78);
runs("pluck", 65, 69, 57, ARP, 92);
filter("pluck", [
  [65, -2],
  [68.8, 0.8],
  [69, 0.5],
]);
thump(66, 68, FOUR, 0.6);
tops(67, 68.75, "x.x.x.x.x.x.x.x.", 0.5);
build(67, 68.75, 0.8);
riser(65, 68.85, -4);

// =================================================================== 1:09 surf

// "With hope emerging, pulling your heart." She has company now: herself, from
// two other choruses.
she(90.9, 97.1, -20, { gain: 0.45, pan: -0.7 });
she(150.5, 157.1, -80, { gain: 0.45, pan: 0.7 });
hit(69, { root: 24, big: 1.3 });
groove(69, 75.5, { bass: ROLL, vel: 1.1 });
lush("warm", 69, 75.72, { vel: 110 });
lush("chords", 69, 75.72, { vel: 112, skip: 1, count: 5 });
filter("chords", [
  [69, 0.6],
  [75.7, 1.3],
]);
stabs(69, 75.7, 108);
runs("pluck", 69, 75.7, 57, ARP, 104);
runs("sparkle", 69, 75.7, 81, "0.3.1.4.2.5.3.1.", 98);
bows(69, 75.7, 96, 12);
chopped(69, 75.5, 60, CHOPS, 0.9);
tune("lead", 71, HOOK, { vel: 84 });
crash(71, 0.6);
crash(73, 0.6);
build(74.5, 75.75, 0.9);
riser(73, 75.75, -5);

// ================================================================== 1:16 title

// "Light."
hit(76, { root: 24, big: 1.1 });
boom(76, 36, 0.6, 2400);
keys("chords", 76, 2.6, VOICED.C, 112);
filter("chords", [
  [76, 1.1],
  [78.6, -1.8],
]);
lush("warm", 76, 78.8);
key("bass", 76, 2.2, 36, 108);
keys("grand", 76, 2.8, [36, 48, 60, 64, 67, 74], 104);
chord("strings", 76, 2.6, [67, 76], 92);
[72, 76, 79, 84, 88, 91].forEach((midi, i) =>
  key("pluck", 76.25 + i * STEP * 2, 0.2, midi, 98 - i * 6),
);

// ----------------------------------------------------------- the big faders

// The plug: everything stops at -4, tails too, and comes back with the title.
for (const [t, db] of [
  [-16, 0],
  [-4.03, 0],
  [-3.97, -60],
  [-3.62, -60],
  [-3.6, 0],
  [0, 0],
  [75.74, 0.5],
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
  const seconds = END + INTRO;
  writeFileSync(`${out}/voices.json`, JSON.stringify({ seconds, ...voices }));
  writeFileSync(`${out}/score.txt`, `${lines.join("\n")}\n`);
}
write();
