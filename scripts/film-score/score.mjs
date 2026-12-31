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
  Gm: [7, 10, 2],
  // F with its third at the bottom.
  Fa: [5, 9, 0],
};
const BASS = { Dm: 38, Bb: 34, F: 29, C: 36, Gm: 31, Fa: 33 };
/** The chord's notes from `low` upwards, as many as asked for. */
function tones(name, low, count) {
  const found = [];
  for (let key = low; found.length < count; key++)
    if (CHORD[name].includes(key % 12)) found.push(key);
  return found;
}

/** [from, chord], to the end of the last one. */
const harmony = [
  [0, "Bb"],
  [2, "Fa"],
  [4, "Gm"],
  [6, "C"],
  [8, "Bb"],
  [10, "Fa"],
  [12, "C"],
  [13, "Dm"],
  [15, "C"],
  [16.5, "Bb"],
  [18.5, "C"],
  [19, "Dm"],
  [26, "Bb"],
  [28, "Fa"],
  [30, "C"],
  [31, "Dm"],
  [34, "Bb"],
  [35, "C"],
  [36, "Dm"],
  [36.5, "C"],
  [37, "Dm"],
  [39, "Bb"],
  [41, "C"],
  [42, "F"],
  [44, "Gm"],
  [46, "Bb"],
  [48, "C"],
  [49.66, "Bb"],
  [52, "Fa"],
  [54, "C"],
  [55, "Dm"],
  [57, "Bb"],
  [58, "C"],
  [59, "Fa"],
  [61, "C"],
  [62, "Bb"],
  [64, "Fa"],
  [66, "Gm"],
  [68, "C"],
  [69, "Bb"],
  [71, "Fa"],
  [73, "Gm"],
  [75, "C"],
  [76, "F"],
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
/** Fills the gaps between the kicks. */
patch(
  "bass",
  [3, 6, 0.15, 0.1, 1.1, 210, 1.5, 0.12, 0.8, 0.004, 0.25, 0.7, 0.06, 1.3],
  -20.5,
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
  [7, 16, 1, 0, 0, 3000, 1.2, 0.8, 0.7, 0.02, 0.9, 0.85, 0.45, 1],
  -20.5,
  {
    duck: 12,
    send: 0.4,
    echo: 0.12,
  },
);
/** The same chords, opening and closing in sixteenths. */
patch(
  "gate",
  [7, 14, 1, 0.1, 0, 1200, 2, 0.08, 0.8, 0.003, 0.12, 0.35, 0.08, 1],
  -26,
  {
    duck: 6,
    send: 0.3,
    echo: 0.25,
  },
);
patch(
  "warm",
  [7, 12, 1, 0.1, 0.1, 1000, 0.6, 1.2, 0.7, 0.35, 1, 0.95, 1, 1],
  -21.5,
  {
    duck: 7,
    send: 0.6,
  },
);
/** Short and glassy, and the echo does the rest. */
patch(
  "pluck",
  [3, 7, 0.8, 0.15, 0.3, 1100, 2.8, 0.07, 1, 0.003, 0.22, 0, 0.2, 1],
  -24,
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
  [5, 12, 0.7, 0.1, 0.1, 3200, 1, 0.5, 0.8, 0.02, 0.5, 0.85, 0.3, 1.1],
  -21.5,
  {
    duck: 5,
    send: 0.45,
    echo: 0.5,
  },
);
// Two singers and what they sing. `voice.mjs` turns it into sound.
const voices = { vocals: [], chops: [] };
track("vocals", "vocals.wav", -18.5, 0, 0.55, machine);
put("vocals", "duck", 3);
put("vocals", "echo", 0.4);
track("chops", "chops.wav", -27, 0, 0.4, machine);
put("chops", "duck", 4);
put("chops", "echo", 0.55);
// Two players come back from the opening for the quiet parts.
track("grand", "UprightPiano.sfz", -20, 0, 0.5, { ...machine, how: "tight" });
put("grand", "echo", 0.25);
fade("grand", [
  [0, 1],
  [7.9, 1],
  [8, 5],
  [12.9, 5],
  [16.4, 1.5],
  [25.9, 1],
  [26, 5],
  [30.9, 5],
  [31, 1],
  [41.9, 1],
  [42, 0],
  [48, 0],
  [59, 4],
  [61.9, 4],
  [62, 1],
  [75.9, -1],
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
track("thump", "drums", -19, 0, 0, machine);
track("claps", "drums", -23.5, 0, 0.28, machine);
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
/** A sung line, as [sixteenths, key, vowel]. Without a vowel it stays on the last
 *  one. `f5` and `f8` are low voices, `f4` is a high one. */
function sing(from, notes, options = {}) {
  const { singer = "f5", pan = 0, gain = 1, up = 0, into = "vocals" } = options;
  let t = from;
  let vowel = "a";
  const sung = [];
  for (const [long, midi, next] of notes) {
    vowel = next ?? vowel;
    const at = t + INTRO;
    const pitch = midi + up;
    // Both are notes the singers really held. Reaching up from the low one
    // makes the top of the tune go thin.
    const from = pitch > 74 ? 77 : 72;
    if (midi)
      sung.push({ at, long: long * STEP, key: pitch, from, vowel, vel: 1 });
    t += long * STEP;
  }
  // The last one stops in time to breathe.
  sung.at(-1).long -= 0.09;
  voices[into].push({
    ...{ singer, pan, gain, notes: sung },
    ...{ attack: 0.07, release: 0.2, glide: 0.09, vibrato: 0.28 },
  });
}
/** The same line by three people, one in the middle and one on each side. */
function sung(from, notes, gain = 1) {
  sing(from, notes, { gain });
  sing(from + 0.012, notes, { singer: "f8", pan: -0.7, gain: gain * 0.5 });
  sing(from + 0.021, notes, { singer: "f4", pan: 0.7, gain: gain * 0.45 });
}
/** A voice cut into pieces. Digits pick notes of the chord, as in `runs`. */
function chopped(from, to, low, bar, vowel = "a") {
  bars(from, to, bar, (t, mark, i, chordName) => {
    const midi = tones(chordName, low, 9)[Number(mark)];
    const at = t + INTRO;
    const vel = i % 4 ? 0.75 : 1;
    voices.chops.push({
      ...{ singer: "f4", pan: i % 2 ? 0.4 : -0.4, gain: 1 },
      notes: [{ at, long: STEP * 0.7, key: midi, from: 72, vowel, vel }],
      ...{ attack: 0.006, release: 0.06, glide: 0.02, vibrato: 0 },
    });
  });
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
/** Longer notes that leave more air. */
const DEEP = "..X...x...X...xo";
const OFF = "..O...O...O...O.";
const BUSY = "xoOoxoOoxoOoxoOo";
const RIPPLE = "0.2.4.1.3.5.2.4.";
const FLOW = "0241352413524635";
/** Where the bits of voice go. */
const SCRAPS = "0..0..2.....1.2.";

/** Chords the way hands would play them, close together and with the notes in
 *  between that make them ache a little. */
const VOICED = {
  Dm: [50, 57, 62, 65, 69, 72],
  Bb: [46, 58, 62, 65, 69, 72],
  F: [41, 57, 60, 65, 69, 72],
  Fa: [45, 57, 60, 65, 69, 72],
  C: [48, 60, 62, 67, 72, 76],
  Gm: [43, 58, 62, 65, 70, 74],
};
function lush(name, from, to, { vel = 100, skip = 1, count = 5 } = {}) {
  for (const c of during(from, to)) {
    const all = VOICED[c.name].slice(skip, skip + count);
    keys(name, c.from, c.to - c.from - 0.02, all, vel);
  }
}
/** The same chords in sixteenths. */
function gated(from, to, bar = "x.xx.xx.x.xx.xxx", vel = 100) {
  bars(from, to, bar, (t, mark, i, chordName) => {
    const all = VOICED[chordName].slice(1, 5);
    keys("gate", t, STEP * 0.75, all, vel - (i % 4 ? 10 : 0));
  });
}

// The tune, one bar at a time. Every bar is five notes, the last one held, so
// "this is who I am" fits on it. It's the only tune there is: a piano has it
// first, then a singer, then everybody.
const SONG = {
  Bb: [[2], [2, 69], [2, 72], [2, 74], [2, 72], [6, 69]],
  Fa: [[2], [2, 69], [2, 72], [2, 77], [2, 74], [6, 72]],
  Gm: [[2], [2, 70], [2, 72], [2, 74], [2, 77], [6, 74]],
  C: [[2], [2, 74], [2, 72], [2, 69], [2, 67], [6, 67]],
};
/** Half a bar that climbs into whatever comes next. */
const CLIMB = [
  [2, 72],
  [2, 74],
  [2, 76],
];
const VOWELS = ["u", "o", "a", "o", "a"];
/** A bar of the tune with vowels on it. */
const words = (bar) => {
  let n = 0;
  return bar.map(([long, midi]) => (midi ? [long, midi, VOWELS[n++]] : [long]));
};
/** One bar of singing. The rest at the start is a breath. */
const verse = (t, name, options) => sing(t, words(SONG[name]), options);
const everyone = (t, name, gain) => sung(t, words(SONG[name]), gain);
/** The tune on the piano, soft, with the pedal down. */
const played = (t, name, { vel = 82, up = 12 } = {}) =>
  tune("grand", t, SONG[name], { vel, up, tie: 1.5 });
/** Left hand: the root, and the chord rolled slowly over it. */
function hands(from, to, vel = 62) {
  for (const c of during(from, to)) {
    const all = VOICED[c.name];
    key("grand", c.from, c.to - c.from, all[0], vel + 6);
    for (let i = 1; c.from + i * 0.25 < c.to - 0.01; i++)
      key(
        "grand",
        c.from + i * 0.25,
        Math.min(0.7, c.to - c.from - i * 0.25),
        all[1 + ((i * 2) % 3)],
        vel - 8,
      );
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

// =================================================== 0:00  where I'm from

// The title rings out and there's a piano. Nothing else is in a hurry.
boom(0, 29, 0.6, 1800);
lush("warm", 0, 8, { vel: 92 });
filter("warm", [
  [0, -1.2],
  [7.9, 0.4],
  [13, 0.4],
]);
hands(0, 8);
played(0, "Bb");
played(2, "Fa");
played(4, "Gm");
played(6, "C");
bows(4, 8, 60);
thump(4, 7.75, FOUR, 0.55);
runs("pluck", 4, 8, 62, RIPPLE, 84);
filter("pluck", [
  [0, -2],
  [4, -2],
  [7.9, -0.4],
  [12.9, 0.2],
]);
tops(6, 7.75, OFF, 0.4);
riser(6, 7.95, -12);

// ============================================================ 0:08 friends

// The beat walks in, and one voice in the distance.
crash(8, 0.5);
boom(8, 29, 0.5, 1200);
thump(8, 12.75, FOUR, 0.8);
clap(8, 13, undefined, 0.5);
tops(8, 13, OFF, 0.6);
tops(10, 13, "o.x.o.x.o.x.o.x.", 0.35);
bassline(8, 13, DEEP);
lush("warm", 8, 13, { vel: 100 });
lush("chords", 8, 13, { vel: 74 });
filter("chords", [
  [8, -1.6],
  [12.9, -0.4],
]);
runs("pluck", 8, 13, 62, RIPPLE, 92);
played(8, "Bb", { vel: 88 });
played(10, "Fa", { vel: 88 });
verse(10, "Fa", { singer: "f4", gain: 0.35, pan: 0.3 });

// ====================================================== 0:13 robots, thesis

// The drums step out, the machines keep blinking.
crash(13, 0.3);
lush("warm", 13, 16.5, { vel: 96 });
runs("pluck", 13, 16.5, 62, FLOW, 92);
runs("sparkle", 13, 16.5, 81, "..3..1..4..2..5.", 92);
filter("pluck", [
  [13, 0.2],
  [16.4, -1.2],
  [16.5, -1],
]);
thump(13, 16, "x.......x.......", 0.55);
tops(13, 16.5, OFF, 0.35);
bows(15, 16.5, 62);

// ================================================================ 0:16 Dori

// Everything stops for her. A piano, and the tune sung for the first time.
lush("warm", 16.5, 19, { vel: 90 });
hands(16.5, 19, 58);
bows(16.5, 19, 66);
verse(16.5, "Bb", { gain: 0.8 });

// ==================================================== 0:19 a dinosaur sleeps

// It breathes in, it breathes out. The filter is its chest.
for (const [t, long] of [
  [19, 1.9],
  [21, 1.9],
  [23, 0.95],
]) {
  keys("deep", t, long, [38, 45], 96);
  filter("deep", [
    [t, -2],
    [t + 0.8, 0.4],
    [t + 1.5 * (long / 1.9), -1.6],
    [t + long, -2],
  ]);
  boom(t, 31, 0.5, 700);
}
runs("sparkle", 19, 23.5, 74, "0.....3.....1...", 84);
for (const [t, midi] of [
  [19.5, 81],
  [20.5, 77],
  [21.5, 76],
  [22.5, 74],
])
  key("grand", t, 0.95, midi, 72);
note("strings", 21, 1.5, 69, 58);
note("strings", 22.5, 1.5, 74, 68);
riser(22, 24, -8);

// Extinct. It falls a long way.
hit(24, { big: 0.9 });
filter("deep", [
  [24, 0.8],
  [25.6, -2.6],
]);
keys("deep", 24, 1.5, [26, 38], 112);
keys("chords", 24, 1.5, VOICED.Dm, 100);
filter("chords", [
  [24, 0.4],
  [25.7, -3.4],
  [25.9, -2],
]);
bend("deep", [
  [24.3, 0],
  [25.6, -12],
  [25.9, -12],
  [26, 0],
]);
gasp(26, 0.9, 58, -9);

// ============================================================= 0:26 fintech

// Night drive. Deep and steady, with the city going by.
crash(26, 0.5);
thump(26, 30.75, FOUR, 0.85);
bassline(26, 31, DEEP);
lush("warm", 26, 31, { vel: 96 });
runs("pluck", 26, 31, 62, FLOW, 94);
filter("pluck", [
  [26, -1],
  [30.9, 0.4],
]);
tops(26, 31, OFF, 0.6);
clap(28, 30.5, undefined, 0.55);
lush("chords", 28, 31, { vel: 78 });
filter("chords", [
  [28, -1.8],
  [30.9, -0.2],
]);
played(28, "Fa", { vel: 90 });
chopped(28, 31, 65, SCRAPS, "o");

// ============================================================ 0:31 it sinks

// The whole record slows down and goes under water.
boom(31, 31, 0.8, 1600);
keys("chords", 31, 2.7, VOICED.Dm, 104);
filter("chords", [
  [31, 0.2],
  [33.6, -3.6],
  [34, -1.6],
]);
key("bass", 31, 2.7, 38, 108);
for (const name of ["chords", "bass"])
  bend(name, [
    [31.1, 0],
    [33.6, -12],
    [33.9, -12],
    [34, 0],
  ]);
[81, 77, 74, 69, 65, 62, 57].forEach((midi, i) =>
  key("grand", 31.5 + i * 0.25, 0.8, midi, 86 - i * 4),
);
riser(33, 34, -12);

// ========================================================= 0:34 and turns

// Back up to the light, one chord at a time.
crash(34, 0.5);
lush("warm", 34, 36.9);
lush("chords", 34, 36.9, { vel: 92 });
filter("chords", [[36.8, 0]]);
bows(34, 36.9, 80);
bassline(34, 36.75, DEEP);
thump(34, 36.25, FOUR, 0.8);
runs("pluck", 34, 36.9, 65, FLOW, 94);
tune(
  "grand",
  34,
  [
    [4, 81],
    [4, 86],
    [4, 84],
    [4, 88],
    [4, 89],
    [4, 91],
  ],
  {
    vel: 98,
    tie: 1.1,
  },
);
build(35.5, 36.75, 0.5);
riser(34.5, 36.9, -7);

// ============================================================== 0:37 a fight

// It pushes, but it doesn't shout.
hit(37, { big: 0.7 });
thump(37, 41.75);
clap(37, 41.75, undefined, 0.7);
tops(37, 41.75, BUSY, 0.6);
bassline(37, 42, ROLL);
lush("warm", 37, 42);
lush("chords", 37, 42, { vel: 92 });
filter("chords", [
  [37, -0.6],
  [41.9, 0.2],
]);
runs("pluck", 37, 42, 69, FLOW, 96);
filter("pluck", [
  [37, 0.2],
  [41.9, 0.6],
]);
chopped(37, 41.75, 65, SCRAPS);
tune("lead", 39, SONG.Bb, { vel: 84 });
tune(
  "lead",
  41,
  [
    [4, 72],
    [4, 76],
  ],
  { vel: 84 },
);

// ============================================ 0:42 a table by the lake, a pub

// The sun is out. Piano in the middle of the dance floor.
crash(42, 0.6);
thump(42, 47.75, FOUR, 0.85);
clap(42, 48, undefined, 0.6);
tops(42, 48, "x.Oox.Oox.Oox.Oo", 0.5);
bassline(42, 48, "..x..x.x..x..xo.");
lush("warm", 42, 48);
bars(42, 48, "x..x..x...x..x..", (t, _, i, chordName) =>
  keys("grand", t, 0.4, VOICED[chordName].slice(1, 5), i % 16 ? 80 : 90),
);
runs("pluck", 42, 48, 69, RIPPLE, 88);
played(44, "Gm", { vel: 96 });
played(46, "Bb", { vel: 96 });

// ============================================================ 0:48 signed

// Hold it, hold it.
keys("chords", 48, 1.5, VOICED.C, 96);
filter("chords", [
  [47.9, -2],
  [49.5, 0.6],
]);
lush("warm", 48, 49.5);
runs("pluck", 48, 49.5, 69, FLOW, 94);
build(48.5, 49.5, 0.6);
riser(47.5, 49.62, -6);
hit(49.66, { root: 22, big: 0.8 });
keys("chords", 49.66, 0.32, VOICED.Bb, 106);
key("bass", 49.66, 0.3, 34, 110);

// Happy campers, singing.
thump(50, 54.75);
clap(50, 55, undefined, 0.8);
tops(50, 55, BUSY, 0.7);
bassline(50, 55, ROLL);
lush("warm", 50, 55);
lush("chords", 50, 55, { vel: 96 });
filter("chords", [
  [50, -0.4],
  [55, 0.2],
]);
runs("pluck", 50, 55, 69, RIPPLE, 92);
everyone(50, "Bb", 0.8);
everyone(52, "Fa", 0.8);
tune(
  "lead",
  54,
  [
    [4, 72],
    [4, 76],
  ],
  { vel: 84 },
);

// ======================================================= 0:55 all at the same time

// Six things, one more every other beat or sooner, each in its own place.
crash(55, 0.5);
thump(55, 58.75, FOUR, 0.9);
bassline(55, 59, ROLL);
runs("pluck", 55.25, 59, 62, FLOW, 98);
runs("sparkle", 55.5, 59, 81, "0.3.1.4.2.5.3.1.", 96);
gated(55.75, 59, undefined, 88);
lush("warm", 56, 59);
tops(56, 59, BUSY, 0.65);
chopped(56, 59, 65, SCRAPS);
build(56.25, 57, 0.5);
// Supercharged.
hit(57, { root: 22, big: 0.8 });
clap(57, 58.75, undefined, 0.8);
lush("chords", 57, 59, { vel: 100 });
tune(
  "lead",
  57,
  [
    [4, 74],
    [4, 77],
    [4, 76],
    [4, 79],
  ],
  { vel: 94 },
);

// ============================================================ 0:59 on a horse

crash(59, 0.5);
thump(59, 61.5, FOUR, 0.9);
clap(59, 61.5, undefined, 0.7);
tops(59, 61.75, BUSY, 0.6);
bassline(59, 61.5, ROLL);
lush("warm", 59, 62);
lush("chords", 59, 61.9, { vel: 90 });
filter("chords", [
  [59, 0.2],
  [61.9, -1.6],
]);
runs("pluck", 59, 61.9, 69, RIPPLE, 92);
filter("pluck", [
  [59, 0.6],
  [61.9, -1.6],
]);
played(59, "Fa", { vel: 98 });

// ============================================================= 1:02 the beach

// All the room in the world. She sings it once through, over a piano. The
// strings find her, then the others do, and the tide comes in under them.
crash(62, 0.4);
boom(62, 29, 0.6, 1800);
lush("warm", 62, 68.85, { vel: 100 });
filter("warm", [
  [61.9, 0.4],
  [62, -0.9],
  [66, 0],
  [68.8, 1.6],
]);
hands(62, 68.75, 64);
bows(64, 66, 66);
bows(66, 68.85, 86);
verse(62, "Bb");
verse(64, "Fa");
sing(64, [[8], [8, 69, "u"]], { singer: "f8", pan: -0.45, gain: 0.4 });
everyone(66, "Gm", 0.95);
sing(66, [[2], [2, 74, "u"], [2, 77, "o"], [2, 77], [2, 81, "a"], [6, 77]], {
  ...{ singer: "f4", pan: 0.35, gain: 0.35 },
});
const rising = CLIMB.map(([long, midi], i) => [long, midi, "oaa"[i]]);
sung(68, rising, 1);
tune("grand", 68, CLIMB, { vel: 100, up: 12, tie: 1.3 });
choir(66, 1.9, [62, 65, 70], 0.4, 400);
choir(68, 0.75, [64, 67, 72], 0.5, 200);
runs("pluck", 65, 68.75, 69, FLOW, 92);
filter("pluck", [
  [62, -2.4],
  [65, -2.4],
  [68.7, 0.8],
]);
lush("chords", 66, 68.75, { vel: 92 });
filter("chords", [
  [62, -2.8],
  [66, -2.8],
  [68.7, 0.8],
]);
build(67, 68.75, 0.7);
riser(65, 68.85, -4);

// =================================================================== 1:09 surf

// This is what it was all saving up for.
hit(69, { big: 1.3 });
thump(69, 75.5);
clap(69, 75.5, "....o.......o...");
tops(69, 75.5, BUSY, 0.9);
bassline(69, 75.7, ROLL, { vel: 110 });
lush("warm", 69, 75.72, { vel: 110 });
lush("chords", 69, 75.72, { vel: 114, skip: 0, count: 6 });
filter("chords", [
  [69, 0.7],
  [75.7, 1.3],
]);
gated(69, 75.7, undefined, 92);
filter("gate", [
  [69, 0],
  [75.7, 0.8],
]);
runs("pluck", 69, 75.7, 69, FLOW, 100);
runs("sparkle", 71, 75.7, 81, "0.3.1.4.2.5.3.1.", 98);
bows(69, 75.7, 100, 12);
[
  [69, "Bb"],
  [71, "Fa"],
  [73, "Gm"],
].forEach(([t, name], i) => {
  everyone(t, name, 1);
  tune("lead", t, SONG[name], { vel: 104, tie: 0.96 });
  tune("lead", t, SONG[name], { vel: 88, up: 12, tie: 0.96 });
  choir(t, 1.95, VOICED[name].slice(2, 5), 0.45, 60);
  if (i) crash(t, 0.6);
});
sung(75, rising, 1);
tune("lead", 75, CLIMB, { vel: 106 });
tune("lead", 75, CLIMB, { vel: 92, up: 12 });
chopped(71, 75, 72, SCRAPS);
build(74.5, 75.75, 0.9);
riser(73, 75.75, -4);

// ================================================================== 1:16 title

// Home, and it rings.
sung(76, [[19, 77, "a"]], 0.9);
sing(76, [[19, 72, "o"]], { singer: "f8", pan: -0.4, gain: 0.5 });
sing(76, [[19, 69, "o"]], { pan: 0.3, gain: 0.5 });
hit(76, { root: 24, big: 1 });
boom(76, 29, 0.6, 2400);
filter("chords", [
  [76, 1.2],
  [78.6, -1.8],
]);
keys("chords", 76, 2.6, VOICED.F, 116);
lush("warm", 76, 78.8);
key("bass", 76, 2.2, 29, 110);
keys("grand", 76, 2.8, [41, 53, 60, 69, 72, 77], 104);
chord("strings", 76, 2.6, [72, 77], 98);
note("low-strings", 76, 2.6, 53, 96);
choir(76, 2.4, [60, 65, 69, 72], 0.6, 60);
[77, 81, 84, 89, 93, 96].forEach((midi, i) =>
  key("pluck", 76.25 + i * STEP * 2, 0.2, midi, 98 - i * 6),
);

// ----------------------------------------------------------- the big faders

// The plug: everything stops at -4, tails too, and comes back with the title.
for (const [t, db] of [
  [-16, -1.3],
  [-12.05, -1.3],
  [-12, 0.6],
  [-4.03, 1.1],
  [-3.97, -60],
  [-3.62, -60],
  [-3.6, 0],
  [-3.04, 0],
  [-3, 1.1],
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
    const ours = /^drums\.sfz$|\.wav$/.test(t.instrument);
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
  writeFileSync(
    `${out}/voices.json`,
    JSON.stringify({ seconds, tracks: voices }),
  );
  writeFileSync(`${out}/score.txt`, `${lines.join("\n")}\n`);
}
write();
