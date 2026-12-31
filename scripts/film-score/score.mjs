// The film's score, written out note by note. Prints the event list that
// `render/render.blood` plays, and a small map of the drums it needs.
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
/** `level` is a gain in dB for the players of the opening, and the loudness to
 *  reach for the machines after it, which have `by` empty.
 *  `loose` is how far off the beat its players drift. Bows and horns take a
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
const tight = { how: "tight", loose: 0.005 };
const slow = { loose: 0.012 };
const asRecorded = { how: "", loose: 0 };
const machine = { ...asRecorded, by: "" };
track("violins", "ViolinEnsSusVib.sfz", 1.83, -0.25, 0.4, slow);
track("violins-trem", "ViolinEnsTrem.sfz", -7.5, -0.25, 0.5, slow);
track("violas", "ViolaEnsSusVib.sfz", -4.0, 0.12, 0.4, slow);
track("cellos", "CelloEnsSusVib.sfz", -0.98, 0.25, 0.35, slow);
track("basses", "ContrabassSusVB.sfz", 0.67, 0.3, 0.2, slow);
track("violins-short", "ViolinEnsSpic.sfz", -7.0, -0.3, 0.3, tight);
track("violas-short", "ViolaEnsSpic.sfz", -4.65, 0.15, 0.28, tight);
track("cellos-short", "CelloEnsSpic.sfz", -3.71, 0.25, 0.24, tight);
track("horns", "FHornSus.sfz", 1.0, -0.2, 0.5);
track("trumpets", "TrumpetSus.sfz", -1.82, 0.1, 0.45);
track("trombones", "TromboneSus.sfz", -3.14, 0.2, 0.4);
track("tuba", "TubaSus.sfz", -1.92, 0.2, 0.3);
track("piano", "UprightPiano.sfz", 2.1, -0.05, 0.4, tight);
track("bells", "TubularBells.sfz", -4.55, 0.1, 0.55, tight);
track("timpani", "Timpani.sfz", 0.98, 0.1, 0.4, { ...tight, cents: -50 });
track("timpani-roll", "TimpaniRolls.sfz", -2.99, 0.1, 0.4, tight);
track("taiko", "drums.sfz", 1.37, 0, 0.38, tight);
track("bass-drum", "drums.sfz", -0.3, 0, 0.35, tight);
track("toms", "drums.sfz", -4.19, -0.15, 0.35, tight);
track("snare", "drums.sfz", -7.15, 0.12, 0.35, tight);
track("cymbals", "drums.sfz", -7.05, 0.05, 0.4, tight);
track("swells", "drums.sfz", -6.65, -0.05, 0.4, asRecorded);
track("gong", "drums.sfz", -1.78, 0.15, 0.4, tight);
track("hits", "synth", -10.52, 0, 0.12);
track("braams", "synth", -15.41, 0, 0.25);
track("air", "synth", -14.34, 0, 0.25);
track("choir", "synth", -10.29, 0, 0.6);
track("beat", "synth", -3.59, 0, 0.06);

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
/** Notes one after another: [length, key], or [length] for a rest. */
function line(name, from, notes, vel = 90, gain = 0, tie = 0.06) {
  let t = from;
  for (const [long, key] of notes) {
    if (key) note(name, t, long + tie, key, vel, gain);
    t += long;
  }
}
/** A fader, as [time, dB] points. */
const fade = (name, points) => {
  for (const [t, db] of points) put(name, "level", time(t), db);
};

// ----------------------------------------------------------------- drums

/** Every drum is one key, with louder recordings for harder hits. */
const DRUM = { taiko: 36, stick: 38, rim: 39, bass: 40, low: 43, high: 45 };
const SNARE = 50;
const CRASH = 60;
const CLASH = 61;
const LONG = 62;
const SHORT = 64;
const GONG = 65;
const SOFTGONG = 66;
const P1 = "VSCO 1 Percussion/";
const giant = `${P1}drums/other/ethnic/giant/`;
const tenor = `${P1}drums/tenor/`;
const cymbal = "Percussion/cymbal-crash1_ff_rr";
const kit = [
  [36, 1, 70, [`${giant}mallet/EthnicLargeMallet_hit_mf_1`]],
  [36, 71, 98, [`${giant}mallet/EthnicLargeMallet_hit_f_1`]],
  [
    36,
    99,
    127,
    [1, 2].map((n) => `${giant}mallet/EthnicLargeMallet_hit_ff_${n}`),
  ],
  [
    38,
    1,
    75,
    [1, 2].map((n) => `${giant}sticks/EthnicLargeSticks_hit_mf_${n}`),
  ],
  [
    38,
    76,
    108,
    [1, 2].map((n) => `${giant}sticks/EthnicLargeSticks_hit_f_${n}`),
  ],
  [38, 109, 127, [`${giant}sticks/EthnicLargeSticks_hit_fff_1`]],
  [39, 1, 127, [1, 2, 3].map((n) => `${giant}EthnicLargeStick_rimshot_${n}`)],
  ...[
    [1, 60, 3],
    [61, 100, 5],
    [101, 127, 7],
  ].map(([lo, hi, v]) => [
    40,
    lo,
    hi,
    [1, 2].map((n) => `Percussion/BDrumNewhit_v${v}_rr${n}_Sum`),
  ]),
  [43, 1, 75, [1, 2, 3, 4].map((n) => `${tenor}tenor_lower/tenor_mf_${n}`)],
  [43, 76, 105, [1, 2, 3].map((n) => `${tenor}tenor_lower/tenor_ff_${n}`)],
  [43, 106, 127, [1, 2, 3, 4].map((n) => `${tenor}tenor_lower/tenor_fff_${n}`)],
  [45, 1, 75, [1, 2, 3].map((n) => `${tenor}tenor_higher/tenorH_mf_${n}`)],
  [
    45,
    76,
    105,
    [1, 2, 3, 4, 5, 6].map((n) => `${tenor}tenor_higher/tenorH_ff_${n}`),
  ],
  [
    45,
    106,
    127,
    [1, 2, 3, 4].map((n) => `${tenor}tenor_higher/tenorH_fff_${n}`),
  ],
  ...[
    [1, 35, 1],
    [36, 60, 3],
    [61, 85, 5],
    [86, 110, 7],
    [111, 127, 9],
  ].map(([lo, hi, v]) => [
    50,
    lo,
    hi,
    [1, 2].map((n) => `Percussion/Snare2-HitSN_v${v}_rr${n}_Sum`),
  ]),
  [60, 1, 127, [`${cymbal}1`, `${cymbal}2`]],
  [61, 1, 127, [`${P1}varMetal/Cymbals/clash/crash_hit_fff_loose`]],
  // Rolls that swell. They start partway in, so they peak after 2.4 and 1 second.
  [62, 1, 127, ["Percussion/susCymb1-cresc-Long_v1"], 216000],
  [64, 1, 127, ["Percussion/susCymb1-cresc-Short_v1"], 24000],
  [65, 1, 127, ["Percussion/gongHit_fff"]],
  [66, 1, 127, ["Percussion/gongHit_p"]],
];
writeFileSync(
  `${out}/drums.sfz`,
  kit
    .flatMap(([key, lo, hi, files, skip = 0]) =>
      files.map(
        (file, i) =>
          `<region> key=${key} lovel=${lo} hivel=${hi} seq_length=${files.length} seq_position=${i + 1} amp_veltrack=100 offset=${skip} ampeg_attack=${skip ? 0.1 : 0} ampeg_release=${skip ? 0.5 : 2} sample=${file}.wav`,
      ),
    )
    .join("\n"),
);

/** A cymbal that swells into `t`. */
const wave = (t, key, vel, gain) => {
  const long = key === LONG ? 2.4 : 1;
  note("swells", t - long, long, key, vel, gain);
};

const LEVEL = { X: 122, x: 98, o: 74, ".": 0 };
/** A bar of sixteenths as text, repeated from `from` until `to`. */
function drum(name, key, from, to, bar, push = 0) {
  const steps = [...bar.replaceAll(" ", "")];
  for (let i = 0; from + i * STEP < to - 0.01; i++) {
    const vel = LEVEL[steps[i % steps.length]];
    if (vel) note(name, from + i * STEP, 2, key, vel + push);
  }
}
/** Sixteenths that grow, or thirty-seconds for the last stretch. */
function roll(name, key, from, to, soft, loud, step = STEP) {
  const count = Math.round((to - from) / step);
  for (let i = 0; i < count; i++)
    note(name, from + i * step, 1, key, soft + ((loud - soft) * i) / count);
}
const hats = (from, to, bar, vel = 0.4) => {
  const steps = [...bar.replaceAll(" ", "")];
  for (let i = 0; from + i * STEP < to - 0.01; i++) {
    const step = steps[i % steps.length];
    if (step !== ".")
      put(
        "beat",
        "hat",
        time(from + i * STEP),
        (step === "x" ? vel : vel * 0.55).toFixed(2),
        i % 4 === 2 ? 0.25 : -0.2,
      );
  }
};

const boom = (t, key = 31, vel = 1, decay = 900) =>
  put("hits", "boom", time(t), key, vel, decay);
const braam = (t, long, key, vel = 0.9, swell = 260, rub = 1) =>
  put("braams", "braam", time(t), long, key, vel, swell, rub);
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
/** Everything at once. */
function slam(t, { root = 26, big = 1, gong = false } = {}) {
  boom(t, root + 5, big, 700 + big * 700);
  note("taiko", t, 3, DRUM.taiko, 124);
  note("bass-drum", t, 3, DRUM.bass, 124);
  note("cymbals", t, 4, CRASH, 105 + big * 15);
  if (gong) note("gong", t, 5, GONG, 110);
}

// --------------------------------------------------------------- harmony

const CHORD = {
  Dm: [2, 5, 9],
  Bb: [10, 2, 5],
  F: [5, 9, 0],
  C: [0, 4, 7],
  A: [9, 1, 4],
  D: [2, 6, 9],
};
const BASS = { Dm: 38, Bb: 34, F: 41, C: 36, A: 33, D: 38 };
/** The chord's notes from `low` upwards, as many as asked for. */
function tones(name, low, count) {
  const found = [];
  for (let key = low; found.length < count; key++)
    if (CHORD[name].includes(key % 12)) found.push(key);
  return found;
}

/** [from, chord], to the end of the last one. */
const harmony = [
  [0, "Dm"],
  [2, "Bb"],
  [4, "F"],
  [6, "C"],
  [8, "Dm"],
  [10, "Bb"],
  [12, "C"],
  [13, "Dm"],
  [15, "Bb"],
  [16.5, "F"],
  [18, "C"],
  [19, "Dm"],
  [28, "Bb"],
  [30, "C"],
  [31, "Dm"],
  [34, "Bb"],
  [35, "C"],
  [36, "F"],
  [37, "Dm"],
  [39, "Bb"],
  [40, "C"],
  [41, "A"],
  [42, "F"],
  [44, "C"],
  [45, "Bb"],
  [47, "C"],
  [48, "A"],
  [49.66, "Bb"],
  [51, "C"],
  [52, "F"],
  [54, "C"],
  [55, "Dm"],
  [57, "Bb"],
  [58, "C"],
  [59, "F"],
  [61, "C"],
  [62, "F"],
  [64, "C"],
  [66, "Bb"],
  [68, "C"],
  [69, "Dm"],
  [71, "Bb"],
  [73, "F"],
  [74, "C"],
  [75, "A"],
  [76, "D"],
].map(([from, name], i, all) => ({ from, to: all[i + 1]?.[0] ?? END, name }));
const during = (from, to) =>
  harmony
    .filter((c) => c.to > from && c.from < to)
    .map((c) => ({
      ...c,
      from: Math.max(from, c.from),
      to: Math.min(to, c.to),
    }));

// ================================================================ opening

// Dark. A heartbeat, one low note and something thin far above it.
for (const [t, vel] of [
  [-16, 0.5],
  [-15, 0.55],
  [-14, 0.62],
  [-13, 0.7],
]) {
  put("hits", "boom", time(t + 0.02), 28, vel, 260);
  put("hits", "boom", time(t + 0.3), 26, vel * 0.7, 220);
  note("bass-drum", t + 0.02, 1, DRUM.bass, 40);
  note("bass-drum", t + 0.3, 1, DRUM.bass, 30);
}
note("basses", -15.9, 4, 26, 50, 5);
note("cellos", -15.4, 3.5, 38, 45, 4);
note("violins-trem", -14.5, 2.6, 81, 40, 10);
note("violins-trem", -13.2, 1.3, 82, 45, 11);
// His name, then "presents".
note("piano", -15, 3, 62, 70);
note("piano", -15, 3, 74, 62);
note("bells", -15, 4, 62, 60, 4);
note("piano", -13.5, 2, 57, 66);
note("piano", -13.5, 2, 69, 58);
gasp(-12, 1.6, 50);

// Three cards, each on a hit, with the clock running faster behind them.
[
  [-12, 26],
  [-10, 29],
  [-8, 31],
].forEach(([t, root], i) => {
  boom(t, root + 5, 1, 1100);
  braam(t, 1.5, root, 0.86 + i * 0.05, 90, i === 1 ? 0 : 1);
  note("taiko", t, 3, DRUM.taiko, 112 + i * 5);
  note("bass-drum", t, 3, DRUM.bass, 112);
  note("gong", t, 3, SOFTGONG, 90);
  note("timpani", t, 2, root + 12, 104);
  // The pictures answer half a bar later.
  note("taiko", t + 1, 2, DRUM.stick, 88);
  note("taiko", t + 1.25, 2, DRUM.stick, 74);
  note("taiko", t + 1.75, 2, DRUM.taiko, 84);
  if (i) gasp(t, 0.6, root + 24, -8);
});
const ticks = [
  [-11.5, -10, [50, 50, 53, 50], 48],
  [-10, -8, [53, 53, 57, 53], 60],
  [-8, -6, [55, 55, 58, 55], 72],
  [-6, -4, [57, 58, 61, 58], 86],
];
for (const [from, to, keys, vel] of ticks) {
  const step = from < -8 ? 0.25 : STEP;
  for (let i = 0; from + i * step < to - 0.01; i++) {
    const t = from + i * step;
    const push = i % 4 ? -8 : 10;
    note("cellos-short", t, step, keys[i % 4] - 12, vel + push);
    if (from >= -10) note("violas-short", t, step, keys[i % 4], vel + push - 6);
    if (from >= -8)
      note("violins-short", t, step, keys[i % 4] + 12, vel + push - 4);
  }
}
hats(-12, -8, "..x...x.", 0.22);
hats(-8, -4, "x.xox.xo", 0.3);
note("basses", -12, 2, 26, 80);
note("basses", -10, 2, 29, 84);
note("basses", -8, 2, 31, 90);
note("basses", -6, 2, 33, 100);
// Up and up, then the plug comes out.
[69, 70, 73, 76, 77, 79, 81, 82].forEach((key, i) => {
  note("violins", -6 + i * 0.25, 0.3, key, 70 + i * 7);
  note("violins-trem", -6 + i * 0.25, 0.3, key, 70 + i * 7);
  note("violas", -6 + i * 0.25, 0.3, key - 12, 70 + i * 6);
});
chord("trombones", -6, 1, [45, 52], 80);
chord("trombones", -5, 1, [46, 53], 100);
chord("horns", -5, 1, [61, 64, 67], 100);
note("timpani-roll", -6, 2, 45, 110);
roll("snare", SNARE, -6, -5, 30, 72);
roll("snare", SNARE, -5, -4, 74, 122, STEP / 2);
roll("toms", DRUM.low, -5, -4, 76, 118);
drum("taiko", DRUM.taiko, -6, -4, "x...x...x.x.xxxx");
wave(-4, LONG, 115);
riser(-8, -4, -2);
gasp(-4, 1, 57, -2);

// Nothing. One heartbeat.
put("hits", "boom", time(-3.6), 28, 0.55, 240);
put("hits", "boom", time(-3.32), 26, 0.4, 200);
note("bass-drum", -3.6, 0.5, DRUM.bass, 46);

// "This is who I am."
slam(-3, { root: 26, big: 1.3, gong: true });
boom(-3, 24, 1.2, 2200);
braam(-3, 2.6, 26, 1.1, 60, 0);
note("cymbals", -3, 4, CLASH, 120);
note("timpani", -3, 3, 38, 124);
chord("trombones", -3, 2, [38, 45, 50], 118);
note("tuba", -3, 2.2, 38, 112);
chord("basses", -3, 2.6, [26, 38], 116);
chord("cellos", -3, 2.6, [38, 50], 112);
chord("violas", -3, 2.6, [57, 62], 108);
choir(-3, 2.6, [50, 57, 62, 65, 69], 0.85, 40);
const theme = [
  [0.75, 62],
  [0.25, 64],
  [1.6, 65],
];
line("horns", -3, theme, 122, 1);
line(
  "trumpets",
  -3,
  theme.map(([t, key]) => [t, key + 12]),
  112,
);
line(
  "violins",
  -3,
  theme.map(([t, key]) => [t, key + 12]),
  118,
);
line(
  "violins",
  -3,
  [
    [0.75, 77],
    [0.25, 79],
    [1.6, 81],
  ],
  112,
  -2,
);
note("taiko", -2, 2, DRUM.taiko, 116);
note("taiko", -1.5, 2, DRUM.taiko, 110);
note("taiko", -1, 2, DRUM.taiko, 116);
"xxoxxxxX".split("").forEach((step, i) => {
  note("taiko", -1 + i * STEP, 1, i % 3 ? DRUM.stick : DRUM.taiko, LEVEL[step]);
  if (i > 3)
    note("toms", -1 + i * STEP, 1, i % 2 ? DRUM.high : DRUM.low, LEVEL[step]);
});
wave(0, SHORT, 100);

// ================================================================ the band

// From here on it's all synthesizers and a drum machine. Nothing drifts: every
// hit is exactly where it says.

/** `voices, detune, spread, square, sub, cutoff, sweep, fall, res, attack, decay,
 *  sustain, release, drive`, explained in `render/electro.blood`. */
function patch(name, sound, lufs, { pan = 0, send = 0, duck = 0, echo = 0 }) {
  track(name, "patch", lufs, pan, send, machine);
  put(name, "patch", ...sound);
  put(name, "duck", duck);
  put(name, "echo", echo);
}
/** Rolls along under everything. */
patch(
  "bass",
  [3, 12, 0.25, 0.35, 0.8, 210, 2.8, 0.09, 1.3, 0.002, 0.18, 0.6, 0.03, 2.2],
  -21.5,
  { duck: 11 },
);
/** The rude one, for the fight and the dinosaur. */
patch(
  "growl",
  [5, 24, 0.5, 0.6, 0.6, 340, 3.4, 0.13, 3.2, 0.002, 0.3, 0.7, 0.04, 4.5],
  -19.5,
  { duck: 8, send: 0.05 },
);
/** One saw and a filter that whistles. */
patch(
  "acid",
  [1, 0, 0, 0.1, 0.25, 260, 3.3, 0.1, 9, 0.002, 0.2, 0.5, 0.03, 3],
  -22.5,
  { duck: 6, send: 0.08, echo: 0.15, pan: 0.1 },
);
/** The wall of saws. */
patch(
  "chords",
  [7, 32, 0.95, 0, 0, 2900, 2.4, 0.35, 0.8, 0.004, 0.5, 0.8, 0.14, 1.2],
  -20,
  { duck: 12, send: 0.22, echo: 0.08 },
);
patch(
  "stabs",
  [7, 26, 0.9, 0.2, 0, 1900, 3, 0.09, 1.1, 0.002, 0.16, 0.35, 0.07, 1.6],
  -21.5,
  { duck: 5, send: 0.25, echo: 0.22 },
);
patch(
  "warm",
  [6, 20, 0.95, 0.15, 0, 620, 1, 0.9, 0.7, 0.35, 1, 0.9, 0.5, 1],
  -24,
  { duck: 7, send: 0.45 },
);
patch(
  "arp",
  [2, 9, 0.6, 0.5, 0, 950, 3.2, 0.07, 1.9, 0.002, 0.11, 0.15, 0.06, 1.3],
  -24.5,
  { duck: 5, send: 0.18, echo: 0.4, pan: -0.15 },
);
patch(
  "bleep",
  [1, 0, 0, 1, 0, 2600, 1.6, 0.04, 1.4, 0.001, 0.06, 0.1, 0.03, 1],
  -28,
  { duck: 3, send: 0.2, echo: 0.45, pan: 0.3 },
);
patch(
  "pluck",
  [3, 8, 0.7, 0.3, 0.5, 1000, 3, 0.05, 1, 0.002, 0.2, 0, 0.16, 1],
  -23.5,
  { duck: 3, send: 0.35, echo: 0.4 },
);
/** The tune. */
patch(
  "lead",
  [5, 16, 0.45, 0.35, 0, 2800, 1.9, 0.22, 1.5, 0.004, 0.25, 0.7, 0.09, 1.8],
  -20,
  { duck: 4, send: 0.25, echo: 0.3 },
);
track("thump", "drums", -18.5, 0, 0, machine);
track("claps", "drums", -21.5, 0, 0.16, machine);
track("tops", "drums", -25, 0, 0.05, machine);
track("crashes", "drums", -26, 0, 0.3, machine);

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
const zap = (t, vel = 0.8, pan = 0) =>
  put("crashes", "drum", time(t), "zap", vel, pan);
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
/** Short chords on a rhythm. */
function chop(name, from, to, bar, { low = 57, count = 4, vel = 104 } = {}) {
  bars(from, to, bar, (t, mark, _, chordName) => {
    const held = mark === "X" ? 2.6 : 1.1;
    keys(name, t, STEP * held, tones(chordName, low, count), vel);
  });
}
/** Long chords, a new one whenever the harmony moves. */
function hold(name, from, to, { low = 57, count = 4, vel = 100 } = {}) {
  for (const c of during(from, to)) {
    const all = tones(c.name, low, count);
    keys(name, c.from, c.to - c.from - 0.01, all, vel);
  }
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

const ROLL = "x.xxx.xxx.xxx.xo";
const OFF = "..O...O...O...O.";
const BUSY = "xoOoxoOoxoOoxoOo";
const CHOP = "x..x..x...x.x...";

// The hook, a bar at a time.
const HOOK = {
  Dm: [
    [3, 74],
    [3, 74],
    [2, 77],
    [4, 76],
    [2, 72],
    [2, 74],
  ],
  Bb: [
    [3, 74],
    [3, 77],
    [2, 79],
    [4, 81],
    [2, 79],
    [2, 77],
  ],
  F: [
    [3, 81],
    [3, 81],
    [2, 84],
    [4, 81],
    [2, 79],
    [2, 77],
  ],
  C: [
    [3, 79],
    [3, 79],
    [2, 76],
    [4, 79],
    [4, 76],
  ],
};
const HALF = {
  Bb: [
    [3, 77],
    [3, 77],
    [2, 81],
  ],
  C: [
    [3, 79],
    [3, 76],
    [2, 79],
  ],
  F: [
    [3, 81],
    [3, 81],
    [2, 84],
  ],
  A: [
    [3, 81],
    [3, 81],
    [2, 85],
  ],
};

// =================================================== 0:00  where I'm from

// The beat walks in, and the filters open all the way to the friends.
hit(0, { big: 0.7 });
thump(0, 7.5);
bassline(0, 8, ROLL);
filter("bass", [
  [0, -1.2],
  [7.9, 0.2],
]);
runs("arp", 0, 8, 57, "0213021402130415");
filter("arp", [
  [0, -1.6],
  [7.9, 1],
  [8, 0.2],
]);
tops(1, 8, OFF, 0.7);
hold("warm", 3, 8);
clap(3.5, 7.5, "x.......");
tops(5, 7.5, "xo..xo..xo..xo..", 0.5);
crash(3, 0.35);
crash(5, 0.35);
chop("stabs", 5, 8, "..........X.....");
build(7, 8, 0.8);
riser(6, 8, -6);

// ============================================================ 0:08 friends

hit(8, { big: 0.9 });
thump(8, 12.75);
clap(8, 13);
tops(8, 13, BUSY);
bassline(8, 13, ROLL);
filter("bass", [
  [8, 0.4],
  [13, 0.4],
]);
chop("stabs", 8, 13, CHOP);
hold("chords", 8, 13, { vel: 84 });
filter("chords", [
  [8, -0.8],
  [12.9, 0.4],
]);
tune("lead", 8, HOOK.Dm);
tune("lead", 10, HOOK.Bb);
tune("lead", 12, HALF.C);
runs("arp", 10, 13, 69, "0213021402130415", 84);

// ====================================================== 0:13 robots, thesis

// Only machines, talking.
crash(13, 0.4);
runs("bleep", 13, 16.5, 81, "0.31.2.40.5.1.3.", 104);
runs("bleep", 14, 16.5, 69, ".0..3..1..2..0.4", 90);
bassline(13, 16.5, "x..x..x.o..x..7.", { name: "acid", vel: 104, up: 12 });
filter("acid", [
  [13, -0.6],
  [16.4, 0.9],
  [26, -1.2],
]);
thump(13, 16.4, "x.....x.x.....x.", 0.85);
clap(13, 16.5, "....x.......x..s", 0.7);
tops(13, 16.5, "xoxoxoxoxoxoxoxo", 0.6);

// ================================================================ 0:16 Dori

// The machines go quiet for a moment.
hold("warm", 16.5, 19, { low: 53, count: 5, vel: 108 });
tune(
  "pluck",
  16.5,
  [
    [4, 81],
    [2, 84],
    [4, 88],
    [2, 86],
    [2, 84],
    [6, 79],
  ],
  { vel: 100 },
);
runs("pluck", 16.5, 19, 57, "0...2...3...2...", 70);
gasp(19, 0.9, 50, -8);

// ==================================================== 0:19 a dinosaur sleeps

// It breathes in, it breathes out. The filter is its chest.
for (const [t, long] of [
  [19, 1.9],
  [21, 1.9],
  [23, 0.95],
]) {
  key("growl", t, long, 26, 104);
  key("growl", t, long, 38, 88);
  filter("growl", [
    [t, -2.4],
    [t + 0.8, 0.3],
    [t + 1.5 * (long / 1.9), -2],
    [t + long, -2.4],
  ]);
  boom(t, 31, 0.7, 700);
}
tops(19, 23, "x...o...x...o...", 0.55);
runs("bleep", 19.25, 23, 74, "0.......1.......", 80);
for (const t of [20, 22]) {
  key("pluck", t, 0.3, 74, 84);
  key("pluck", t + 0.25, 0.3, 80, 84);
}
thump(21, 23.75, "x...............", 0.7);
build(22.5, 24, 0.8);
riser(22, 24, -4);

// Extinct. Somebody pulls the plug.
hit(24, { big: 1.3 });
braam(24, 1.4, 26, 0.9, 60, 1);
filter("growl", [
  [24, 1],
  [25.6, -3],
  [36.9, -0.4],
]);
keys("growl", 24, 1.5, [26, 38, 50], 118);
bend("growl", [
  [24.15, 0],
  [25.6, -24],
  [25.9, -24],
  [26, 0],
]);
gasp(26, 0.9, 55, -5);

// ============================================================= 0:26 fintech

// A conveyor belt, and an acid line that opens up along it.
crash(26, 0.6);
thump(26, 31);
bassline(26, 31, "xxoxx7xox5xxo7xo", { name: "acid", vel: 108, up: 12 });
filter("acid", [[30.9, 1.3]]);
bassline(26, 31, "..x...x...x...x.");
tops(26, 31, OFF, 0.75);
clap(27, 31);
tops(28, 31, "xo.oxo.oxo.oxo.o", 0.5);
runs("arp", 28, 31, 69, "0213021402130415", 88);
chop("stabs", 29, 31, CHOP);
build(30.5, 31, 0.6);

// ============================================================ 0:31 it sinks

// The whole record slows down and goes under water.
hit(31, { big: 0.7 });
keys("chords", 31, 2.7, [50, 57, 62, 65, 69], 112);
bend("chords", [
  [31.1, 0],
  [33.6, -17],
  [33.9, -17],
  [34, 0],
]);
filter("chords", [
  [31, 0.6],
  [33.6, -3.6],
  [34, -1.4],
]);
key("bass", 31, 2.7, 38, 112);
bend("bass", [
  [31.1, 0],
  [33.6, -12],
  [33.9, -12],
  [34, 0],
]);
[86, 81, 77, 74, 69, 65, 62, 57].forEach((midi, i) =>
  key("pluck", 31.5 + i * 0.25, 0.2, midi, 96 - i * 5),
);
riser(33, 34, -8);

// ========================================================= 0:34 and turns

// Back up, every bar higher than the last.
crash(34, 0.6);
hold("chords", 34, 36.75, { low: 58, count: 5 });
filter("chords", [[36.7, 1]]);
thump(34, 36.5);
bassline(34, 36.75, "xxxxxxxxxxxxxxxx");
runs("arp", 34, 36.75, 70, "0123456701234567", 92);
tune("lead", 34, [
  [3, 74],
  [3, 77],
  [2, 82],
  [3, 76],
  [3, 79],
  [2, 84],
  [3, 81],
  [3, 84],
]);
tops(34, 36.5, OFF, 0.8);
build(35, 36.75);
riser(34.5, 36.8, -3);

// ============================================================== 0:37 a fight

hit(37, { big: 1.2 });
braam(37, 0.9, 26, 0.8, 50, 1);
thump(37, 41.5, "x...x...x...x.o.");
clap(37, 41.5, "....o.......o...");
tops(37, 41.5, "xoOoxoOoxoOoxxOx", 0.85);
bassline(37, 41.75, "x..xx.o.x.7x.5o.", { name: "growl", vel: 116 });
bassline(37, 41.75, "x..xx.o.x.7x.5o.", { name: "acid", vel: 92, up: 24 });
filter("growl", [
  [37, 0.2],
  [41.7, 1.2],
]);
filter("acid", [
  [37, 0],
  [41.7, 1],
]);
chop("stabs", 37, 41.5, "X.....x...X.....", { vel: 112 });
// Shots, from one side and then the other.
for (let i = 0; i < 9; i++) zap(37.25 + i * 0.5, 0.7, i % 2 ? 0.6 : -0.6);
tune("lead", 39, [
  [3, 77],
  [3, 77],
  [2, 81],
  [3, 79],
  [3, 79],
  [2, 84],
  [2, 85],
  [2, 81],
  [2, 85],
]);
build(41.25, 42);

// ============================================ 0:42 a table by the lake, a pub

// Sun's out: disco.
crash(42, 0.6);
thump(42, 47.75, FOUR, 0.9);
clap(42, 48, "....x.......x...", 0.8);
tops(42, 48, "x.Oox.Oox.Oox.Oo", 0.75);
bassline(42, 48, "x.o.x.oox.o.xoo.");
filter("bass", [
  [42, 0.2],
  [48, 0.6],
]);
filter("stabs", [
  [41.9, 0],
  [42, -1],
  [47.9, 0.6],
  [48, 0],
]);
chop("stabs", 42, 48, "..x..x....x..x..", { low: 60 });
runs("pluck", 42, 45, 69, "0.2.4.2.1.3.2.4.", 92);
tune("pluck", 45, HOOK.Bb, { vel: 108 });
tune("pluck", 47, HALF.C, { vel: 108 });
runs("arp", 45, 48, 69, "0213021402130415", 84);

// ============================================================ 0:48 signed

// Hold it, hold it.
thump(48, 49, "x.x.x.x.");
filter("chords", [
  [36.9, 0],
  [48, -1.6],
  [49.5, 1.2],
]);
hold("chords", 48, 49.5, { low: 57, count: 5 });
runs("arp", 48, 49.5, 69, "0123012301230123", 92);
build(48, 49.5);
riser(48, 49.6, -3);
hit(49.66, { root: 22, big: 1.1 });
keys("chords", 49.66, 0.32, [46, 58, 62, 65, 70, 74], 120);
key("bass", 49.66, 0.3, 34, 116);

thump(50, 54.75);
clap(50, 55);
tops(50, 55, BUSY);
bassline(50, 55, ROLL);
hold("chords", 50, 55, { count: 5, vel: 96 });
filter("chords", [
  [50, 0.3],
  [55, 0.6],
]);
chop("stabs", 50, 55, CHOP);
tune("lead", 50, [...HALF.Bb, ...HALF.C, ...HOOK.F, ...HALF.C]);
runs("arp", 52, 55, 69, "0213021402130415", 88);
build(54.5, 55, 0.7);

// ======================================================= 0:55 all at the same time

// Six things, one more every beat, each with its own line and its own place.
crash(55, 0.6);
thump(55, 58.75);
bassline(55, 59, ROLL);
runs("arp", 55.25, 59, 69, "0213021402130415", 100);
runs("bleep", 55.5, 59, 81, "0.31.2.40.5.1.3.", 108);
bassline(55.75, 59, "xxoxx7xox5xxo7xo", { name: "acid", vel: 100, up: 12 });
runs("pluck", 56, 59, 74, "..2..4..1..3..5.", 100);
tops(56, 59, BUSY, 0.85);
chop("stabs", 56.25, 59, CHOP);
clap(56.5, 58.75, "x.......");
build(56.5, 57, 0.8);
// Supercharged.
hit(57, { root: 22, big: 1 });
hold("chords", 57, 59, { count: 5 });
tune("lead", 57, [...HALF.Bb, ...HALF.C], { up: 0 });
tune("lead", 57, [...HALF.Bb, ...HALF.C], { up: 12, vel: 80 });
build(58.5, 59, 0.8);

// ============================================================ 0:59 on a horse

crash(59, 0.6);
thump(59, 61.75);
clap(59, 62);
tops(59, 62, "xooxxooxxooxxoox", 0.8);
bassline(59, 62, "x.xxx.xxx.xxx.xx");
hold("chords", 59, 62, { vel: 88 });
tune("lead", 59, [...HOOK.F, ...HALF.C]);
runs("arp", 59, 62, 69, "0213021402130415", 84);

// ============================================================= 1:02 the beach

// Breathe. Warm chords, a tune you could whistle, and then the tide comes in.
crash(62, 0.5);
filter("warm", [
  [61.9, 0],
  [62, 0.2],
  [68.9, 1.8],
]);
hold("warm", 62, 69, { low: 53, count: 5, vel: 112 });
runs("pluck", 62, 68, 65, "0..2..4.3..2..1.", 88);
tune("pluck", 62, [...HOOK.F, ...HOOK.C, ...HOOK.Bb], { vel: 112 });
key("bass", 62, 1.9, 41, 80);
key("bass", 64, 1.9, 36, 80);
tops(63, 66, OFF, 0.5);
thump(64, 68, FOUR, 0.75);
bassline(66, 68.75, "..x...x...x...x.", { vel: 96 });
filter("bass", [
  [62, -0.8],
  [68.7, 0.4],
]);
clap(66, 68, "....x.......x...", 0.6);
runs("arp", 65, 68.75, 69, "0213021402130415", 96);
filter("arp", [
  [61.9, 0.2],
  [65, -1.4],
  [68.7, 1.2],
  [69, 0.5],
]);
build(67, 68.75);
riser(66, 68.85, -2);

// =================================================================== 1:09 surf

// Everything we have.
hit(69, { big: 1.3 });
thump(69, 75.25);
clap(69, 75.5, "....o.......o...");
tops(69, 75.5, BUSY, 0.95);
bassline(69, 75.7, ROLL, { vel: 110 });
hold("chords", 69, 75.72, { count: 6, vel: 110 });
filter("chords", [
  [69, 0.6],
  [75.7, 1.3],
]);
chop("stabs", 69, 75.7, CHOP);
const last = [...HOOK.Dm, ...HOOK.Bb, ...HALF.F, ...HALF.C];
tune("lead", 69, last, { vel: 114 });
tune("lead", 69, last, { vel: 88, up: 12 });
tune("lead", 75, [
  [2, 81],
  [2, 85],
  [1, 88],
  [0.8, 93],
]);
runs("arp", 69, 75.7, 69, "0213021402130415", 100);
runs("bleep", 71, 75.7, 81, "0.31.2.40.5.1.3.", 96);
crash(71, 0.6);
crash(73, 0.6);
build(74.5, 75.75);
riser(73, 75.75, -3);

// ================================================================== 1:16 title

hit(76, { big: 1.4 });
boom(76, 26, 1.1, 2400);
braam(76, 2, 26, 0.8, 50, 0);
filter("chords", [
  [76, 1.6],
  [78.6, -2],
]);
keys("chords", 76, 2.6, [50, 57, 62, 66, 69, 74, 76], 122);
key("bass", 76, 2.2, 38, 116);
keys("lead", 76, 0.5, [74, 86], 112);
[74, 78, 81, 86, 90, 93].forEach((midi, i) =>
  key("pluck", 76 + i * STEP, 0.2, midi, 104 - i * 6),
);

// ----------------------------------------------------------- the big faders

// The plug: everything stops at -4, tails too, and comes back with the title.
for (const [t, db] of [
  [-16, -2],
  [-12.05, -2],
  [-12, 0],
  [-4.03, 0.5],
  [-3.97, -60],
  [-3.62, -60],
  [-3.6, 0],
  [-3.04, 0],
  [-3, 1],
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
    const map =
      t.instrument === "drums.sfz" ? `${out}/drums.sfz` : t.instrument;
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
