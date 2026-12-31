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
/** `loose` is how far off the beat its players drift. Bows and horns take a
 *  moment to speak, so they start that much before the beat. */
function track(name, instrument, lufs, pan, send, options = {}) {
  const { how = "speak", loose = 0.006, cents = 0 } = options;
  const early = how === "speak" ? 0.055 : 0;
  tracks[name] = {
    instrument,
    lufs,
    pan,
    send,
    how,
    loose,
    early,
    cents,
    lines: [],
  };
}
const tight = { how: "tight", loose: 0.005 };
const slow = { loose: 0.012 };
const asRecorded = { how: "", loose: 0 };
track("violins", "ViolinEnsSusVib.sfz", -20, -0.25, 0.4, slow);
track("violins-trem", "ViolinEnsTrem.sfz", -30, -0.25, 0.5, slow);
track("violas", "ViolaEnsSusVib.sfz", -26, 0.12, 0.4, slow);
track("cellos", "CelloEnsSusVib.sfz", -24, 0.25, 0.35, slow);
track("basses", "ContrabassSusVB.sfz", -25, 0.3, 0.2, slow);
track("violins-short", "ViolinEnsSpic.sfz", -26, -0.3, 0.3, tight);
track("violas-short", "ViolaEnsSpic.sfz", -24, 0.15, 0.28, tight);
track("cellos-short", "CelloEnsSpic.sfz", -22, 0.25, 0.24, tight);
track("basses-pizz", "ContrabassPizz.sfz", -25, 0.3, 0.2, tight);
track("violins-pizz", "ViolinEnsPizz.sfz", -27, -0.25, 0.35, tight);
track("cellos-pizz", "CelloEnsPizz.sfz", -26, 0.25, 0.3, tight);
track("horns", "FHornSus.sfz", -20.5, -0.2, 0.5);
track("trumpets", "TrumpetSus.sfz", -22, 0.1, 0.45);
track("trombones", "TromboneSus.sfz", -22.5, 0.2, 0.4);
track("trombones-short", "TromboneStac.sfz", -20, 0.2, 0.38, tight);
track("horns-short", "FHornStac.sfz", -19.5, -0.2, 0.42, tight);
track("tuba", "TubaSus.sfz", -26, 0.2, 0.3);
track("flute", "FluteSusVib.sfz", -26, -0.1, 0.5);
track("harp", "Harp.sfz", -27, -0.35, 0.45, tight);
track("piano", "UprightPiano.sfz", -23.5, -0.05, 0.4, tight);
track("glockenspiel", "Glockenspiel.sfz", -33, -0.2, 0.5, tight);
track("bells", "TubularBells.sfz", -26, 0.1, 0.55, tight);
track("timpani", "Timpani.sfz", -24, 0.1, 0.4, { ...tight, cents: -50 });
track("timpani-roll", "TimpaniRolls.sfz", -27, 0.1, 0.4, tight);
track("taiko", "drums.sfz", -19.5, 0, 0.38, tight);
track("bass-drum", "drums.sfz", -21, 0, 0.35, tight);
track("toms", "drums.sfz", -25, -0.15, 0.35, tight);
track("snare", "drums.sfz", -28, 0.12, 0.35, tight);
track("cymbals", "drums.sfz", -27, 0.05, 0.4, tight);
track("swells", "drums.sfz", -29, -0.05, 0.4, asRecorded);
track("gong", "drums.sfz", -28, 0.15, 0.4, tight);
track("hits", "synth", -22, 0, 0.12);
track("braams", "synth", -23, 0, 0.25);
track("air", "synth", -26, 0, 0.25);
track("choir", "synth", -24.5, 0, 0.6);
track("sub", "synth", -24, 0, 0);
track("beat", "synth", -24.5, 0, 0.06);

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
const kick = (from, to, bar, vel = 0.9) => {
  const steps = [...bar.replaceAll(" ", "")];
  for (let i = 0; from + i * STEP < to - 0.01; i++)
    if (steps[i % steps.length] !== ".")
      put("beat", "kick", time(from + i * STEP), vel);
};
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
  Dm: { bass: 38, tones: [2, 5, 9] },
  Bb: { bass: 34, tones: [10, 2, 5] },
  F: { bass: 29, tones: [5, 9, 0] },
  C: { bass: 36, tones: [0, 4, 7] },
  Gm: { bass: 31, tones: [7, 10, 2] },
  A: { bass: 33, tones: [9, 1, 4] },
  Asus: { bass: 33, tones: [9, 2, 4] },
  D: { bass: 38, tones: [2, 6, 9] },
};
/** The chord's notes from `low` upwards, as many as asked for. */
function tones(name, low, count) {
  const found = [];
  for (let key = low; found.length < count; key++)
    if (CHORD[name].tones.includes(key % 12)) found.push(key);
  return found;
}

/** [from, chord], to the end of the last one. */
const harmony = [
  [0, "Dm"],
  [2, "Bb"],
  [3, "F"],
  [5, "Bb"],
  [6.5, "C"],
  [8, "Dm"],
  [10, "Bb"],
  [11, "F"],
  [12, "C"],
  [13, "Dm"],
  [15, "Bb"],
  [16.5, "F"],
  [18, "C"],
  [19, "Dm"],
  [26, "Gm"],
  [27, "Dm"],
  [28, "Bb"],
  [29, "F"],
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
  [43.5, "C"],
  [45, "Bb"],
  [46.5, "C"],
  [48, "Dm"],
  [48.75, "A"],
  [49.625, "Bb"],
  [51, "C"],
  [52, "F"],
  [54, "C"],
  [55, "Dm"],
  [57, "Bb"],
  [58, "C"],
  [59, "F"],
  [60.5, "C"],
  [61.25, "Bb"],
  [62, "F"],
  [64, "C"],
  [65.5, "Bb"],
  [67, "F"],
  [68, "C"],
  [69, "Dm"],
  [71, "Bb"],
  [73, "C"],
  [74, "Asus"],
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

/** Short strings running in sixteenths over the harmony. Digits pick a chord
 *  note, counted up from `low`; accents fall in threes and twos. */
function run(name, from, to, low, figure, vel = 84, scale = [0, 0]) {
  const steps = [...figure.replaceAll(" ", "")];
  for (const c of during(from, to)) {
    const keys = tones(c.name, low, 6);
    for (let t = c.from; t < c.to - 0.01; t += STEP) {
      const i = Math.round((t - from) / STEP);
      const step = steps[i % steps.length];
      if (step === ".") continue;
      const accent = [0, 3, 6, 8, 11, 14].includes(i % 16) ? 16 : -10;
      const grown =
        scale[0] + ((scale[1] - scale[0]) * (t - from)) / (to - from);
      // The violins were recorded up to a high D.
      const key = keys[Number(step)];
      const top = name.startsWith("violins") && key > 86 ? key - 12 : key;
      note(name, t, STEP, top, vel + accent + grown);
    }
  }
}
/** Long notes under everything, a new one when the chord changes. */
function pad(name, from, to, low, count, vel, gain = 0) {
  for (const c of during(from, to))
    chord(
      name,
      c.from,
      c.to - c.from + 0.08,
      tones(c.name, low, count),
      vel,
      gain,
    );
}
function low(name, from, to, octave, vel, gain = 0) {
  for (const c of during(from, to))
    note(
      name,
      c.from,
      c.to - c.from + 0.05,
      CHORD[c.name].bass + octave,
      vel,
      gain,
    );
}
/** The pulse you feel more than hear, in threes and twos. */
function pulse(from, to, vel = 0.8, bar = "x..x..x.x..x..x.") {
  const steps = [...bar];
  for (const c of during(from, to))
    for (let t = c.from; t < c.to - 0.01; t += STEP)
      if (steps[Math.round((t - from) / STEP) % steps.length] === "x") {
        const root = CHORD[c.name].bass;
        put("sub", "bass", time(t), 0.3, root > 34 ? root - 12 : root, vel);
      }
}
/** Brass and drums landing together. */
function stabs(from, to, bar, vel = 104) {
  const steps = [...bar];
  for (const c of during(from, to))
    for (let t = c.from; t < c.to - 0.01; t += STEP)
      if (steps[Math.round((t - from) / STEP) % steps.length] === "x") {
        chord("trombones-short", t, 0.3, tones(c.name, 46, 3), vel);
        chord("horns-short", t, 0.3, tones(c.name, 57, 3), vel);
      }
}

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

// "My life so far."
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

// =================================================== 0:00  where I'm from

slam(0, { root: 26, big: 0.8 });
run("cellos-short", 0, 8, 50, "0010201030201020", 84);
run("violas-short", 0, 8, 57, "0.1.0.2.0.1.2.1.", 78);
run("violins-short", 3, 8, 69, "..0...1...0...2.", 78);
pulse(0, 8, 0.72);
low("basses", 0, 8, 0, 74, -3);
pad("violas", 0, 8, 57, 2, 58, -3);
drum("taiko", DRUM.taiko, 0, 8, "x.....o.x.....o.", -4);
drum("taiko", DRUM.stick, 3, 8, "...o..o....o..oo", -8);
kick(0, 8, "x...x...x...x...", 0.62);
hats(0, 8, "..x...x...x...xo", 0.3);
line(
  "piano",
  0,
  [
    [0.75, 74],
    [0.25, 76],
    [1, 77],
    [0.75, 77],
    [0.25, 79],
  ],
  86,
);
line(
  "piano",
  3,
  [
    [0.5, 81],
    [0.5, 77],
    [1, 72],
  ],
  84,
);
note("cymbals", 3, 3, CRASH, 74, -6);
// A horn across a valley.
line(
  "horns",
  5,
  [
    [0.5, 58],
    [1, 65],
    [0.5, 60],
    [0.5, 67],
    [0.5, 64],
  ],
  84,
);
note("cymbals", 5, 3, CRASH, 70, -7);
wave(8, SHORT, 90, -3);
roll("toms", DRUM.low, 7.5, 8, 80, 112);

// ============================================================ 0:08 friends

slam(8, { root: 26, big: 0.85 });
run("cellos-short", 8, 13, 50, "0010201030201020", 96);
run("violas-short", 8, 13, 57, "0212021202120212", 88);
run("violins-short", 8, 13, 69, "0.1.2.1.0.1.2.1.", 84);
pulse(8, 13, 0.85);
low("basses", 8, 13, 0, 92, -1);
low("tuba", 8, 13, 0, 80, -2);
pad("cellos", 8, 13, 45, 2, 84, -2);
drum("taiko", DRUM.taiko, 8, 13, "X..x..x.X..x..xx", -4);
drum("taiko", DRUM.stick, 8, 13, "..o..o.o..o..o.o", 0);
drum("snare", SNARE, 8, 13, "....x.......x..o", 0);
kick(8, 13, "x...x...x...x...", 0.85);
hats(8, 13, "x.xox.xox.xox.xo", 0.36);
const friends = [
  [0.75, 62],
  [0.25, 64],
  [1, 65],
  [0.75, 65],
  [0.25, 67],
  [1, 69],
  [1, 67],
];
line("horns", 8, friends, 108);
line(
  "violins",
  8,
  friends.map(([t, key]) => [t, key + 12]),
  100,
);
pad("trombones", 10, 13, 50, 3, 76, -3);
note("cymbals", 10, 3, CRASH, 88, -4);

// ====================================================== 0:13 robots, thesis

note("cymbals", 13, 3, CRASH, 80, -5);
note("taiko", 13, 2, DRUM.taiko, 100);
run("violins-pizz", 13, 16.5, 69, "0.2.1.3.0.2.1.4.", 90);
run("cellos-pizz", 13, 16.5, 50, "0..0..1.0..0..2.", 92);
run("violas-short", 13, 15.5, 57, "0000000000000000", 64);
run("glockenspiel", 13, 15, 81, "0...2...1...3...", 84);
pulse(13, 15, 0.6);
hats(13, 15.5, "xoxoxoxoxoxoxoxo", 0.34);
kick(13, 15, "x.....x.x.....x.", 0.6);
low("basses-pizz", 13, 16.5, 0, 90);
pad("violas", 15, 16.5, 57, 2, 56, -3);

// ================================================================ 0:16 Dori

pad("violins", 16.5, 19, 69, 2, 56, -2);
pad("violas", 16.5, 19, 57, 2, 58);
pad("cellos", 16.5, 19, 45, 2, 60);
low("basses", 16.5, 19, 0, 56, -2);
line(
  "piano",
  16.5,
  [
    [0.5, 69],
    [0.5, 72],
    [0.5, 77],
    [0.5, 76],
    [0.5, 72],
  ],
  78,
  1,
);
chord("piano", 16.5, 1.5, [41, 48, 53], 60);
chord("piano", 18, 1, [36, 43, 52], 58);
[53, 57, 60, 65, 69, 72].forEach((key, i) =>
  note("harp", 16.5 + i * 0.25, 2, key, 84),
);
[48, 52, 55, 60].forEach((key, i) => note("harp", 18 + i * 0.25, 2, key, 78));
note("flute", 17.5, 0.5, 81, 70, -2);
note("flute", 18, 0.9, 79, 70, -2);

// ==================================================== 0:19 a dinosaur sleeps

// Big, slow and in no hurry. Only the clock is moving.
[19, 20, 21, 22, 23].forEach((t, i) => {
  note("timpani", t, 1.5, i % 2 ? 41 : 38, 76 + i * 5);
  note("taiko", t, 2, DRUM.taiko, 60 + i * 5);
  note("basses-pizz", t, 0.6, i % 2 ? 29 : 26, 92);
  note("cellos-pizz", t + 0.5, 0.5, [50, 53, 56, 53, 56][i], 84);
  note("cellos-pizz", t + 0.75, 0.4, [49, 52, 55, 52, 57][i], 74);
});
note("tuba", 19, 1.9, 38, 76, 3);
note("tuba", 21, 1.4, 41, 76, 3);
note("tuba", 22.5, 1.4, 44, 86, 3);
note("basses", 19, 5, 26, 70);
note("gong", 19, 4, SOFTGONG, 90);
hats(19, 24, "x...o...x...o...", 0.34);
chord("violins-trem", 21, 1.6, [74, 80], 52);
chord("violins-trem", 22.5, 1.5, [75, 81], 78, 2);
wave(24, LONG, 90);
riser(22, 24, -6);

// Extinct.
slam(24, { root: 26, big: 1.2, gong: true });
braam(24, 1.7, 26, 1, 60, 1);
chord("trombones", 24, 0.9, [38, 44, 50], 118);
note("tuba", 24, 1, 38, 116);
chord("basses", 24, 1.4, [26, 38], 112);
note("timpani", 24, 2, 38, 120);
note("piano", 25, 1, 74, 60);
note("piano", 25.5, 1, 69, 54);
gasp(26, 0.9, 55, -6);

// ============================================================= 0:26 fintech

note("taiko", 26, 2, DRUM.taiko, 112);
note("cymbals", 26, 3, CRASH, 80, -5);
run("cellos-short", 26, 31, 50, "0010201030201020", 86, [0, 12]);
run("violas-short", 26, 31, 57, "0212021202120212", 74, [0, 14]);
run("violins-short", 28, 31, 69, "0.1.2.1.0.1.2.1.", 74, [0, 10]);
pulse(26, 31, 0.78);
low("basses", 26, 31, 0, 78, -2);
kick(26, 31, "x...x...x...x...", 0.75);
hats(26, 31, "x.xox.xox.xox.xo", 0.32);
drum("taiko", DRUM.stick, 26, 31, "..o..o.o..o..ooo", -4);
drum("snare", SNARE, 27, 31, "....o.......o...", 0);
pad("horns", 29, 31, 60, 2, 76, -2);
line(
  "violins",
  29,
  [
    [0.75, 77],
    [0.25, 79],
    [1, 79],
  ],
  84,
);

// ============================================================ 0:31 it sinks

// The bass walks down, step by step, until it's under water.
slam(31, { root: 26, big: 0.6 });
[38, 37, 36, 35, 34, 33].forEach((key, i) => {
  note("basses", 31 + i * 0.5, 0.55, key, 92 - i * 7);
  note("cellos", 31 + i * 0.5, 0.55, key + 12, 88 - i * 7);
  note("trombones", 31 + i * 0.5, 0.55, key + 12, 84 - i * 8, -1);
  note("timpani", 31 + i * 0.5, 1, key + 12, 84 - i * 6);
});
chord("violins-trem", 31, 1.5, [74, 77], 84, 3);
chord("violins-trem", 32.5, 1.2, [73, 76], 62, 2);
note("violas", 31, 2.6, 57, 70);
[86, 81, 77, 74, 69, 65, 62, 57, 53, 50].forEach((key, i) =>
  note("harp", 31.5 + i * 0.18, 2, key, 82 - i * 3),
);
note("gong", 33, 3, SOFTGONG, 84);

// ========================================================= 0:34 and turns

// Up out of the water.
[41, 46, 50, 53, 58, 62, 65, 70, 74, 77, 82, 86].forEach((key, i) =>
  note("harp", 33.5 + i * 0.05, 3, key, 86 + i * 2),
);
wave(34, SHORT, 110);
gasp(34, 1, 58, -3);
slam(34, { root: 22, big: 0.8 });
pad("cellos", 34, 37, 45, 2, 92);
pad("violas", 34, 37, 57, 3, 92);
low("basses", 34, 37, 0, 96);
low("tuba", 34, 37, 0, 84);
pad("trombones", 34, 37, 46, 3, 84, -2);
run("violins-short", 34, 37, 69, "0123210101232101", 84, [0, 24]);
run("violas-short", 34, 37, 57, "0101020201010202", 84, [0, 20]);
pulse(34, 37, 0.85);
const rises = [
  [0.75, 65],
  [0.25, 67],
  [0.75, 67],
  [0.25, 69],
  [1, 72],
];
line("horns", 34, rises, 114, 1);
line(
  "violins",
  34,
  rises.map(([t, key]) => [t, key + 12]),
  112,
);
line(
  "trumpets",
  35,
  [
    [0.75, 67],
    [0.25, 69],
    [1, 72],
  ],
  98,
  -1,
);
choir(34, 1.05, [58, 62, 65], 0.6);
choir(35, 1.05, [60, 64, 67], 0.7);
choir(36, 1.1, [60, 65, 69, 72], 0.8);
drum("taiko", DRUM.taiko, 34, 36.5, "X.....x.X..x..x.", -4);
kick(34, 37, "x...x...x...x...", 0.85);
hats(34, 37, "x.xox.xox.xox.xo", 0.36);
note("cymbals", 36, 3, CRASH, 112);
note("timpani-roll", 36, 1, 41, 110);
roll("snare", SNARE, 36, 37, 40, 112);
roll("toms", DRUM.low, 36.5, 37, 84, 120);

// ============================================================== 0:37 a fight

slam(37, { root: 26, big: 1.1, gong: true });
braam(37, 1.6, 26, 0.95, 80, 1);
run("cellos-short", 37, 42, 38, "0010001000100210", 112);
run("violas-short", 37, 42, 50, "0010201030201020", 106);
run("violins-short", 37, 42, 69, "0100100101001001", 96);
low("basses", 37, 42, 0, 108);
pulse(37, 42, 1, "x.xx.xx.x.xx.xx.");
drum("taiko", DRUM.taiko, 37, 41.5, "X.xX.xX.X.xX.xXx", 0);
drum("taiko", DRUM.stick, 37, 41.5, "xoxoxxoxxoxoxxox", -4);
drum("bass-drum", DRUM.bass, 37, 41.5, "X.....X.X.....X.", 0);
drum("toms", DRUM.high, 38, 41.5, "............xxxX", 0);
drum("snare", SNARE, 37, 41.5, "....X.......X.oo", 0);
kick(37, 41.5, "x...x...x...x...", 1);
hats(37, 41.5, "xoxoxoxoxoxoxoxo", 0.4);
stabs(37, 41.5, "x..x..x.....x.x.", 112);
line(
  "trumpets",
  39,
  [
    [0.75, 74],
    [0.25, 72],
    [0.75, 76],
    [0.25, 74],
    [1, 73],
  ],
  112,
);
line(
  "violins",
  39,
  [
    [0.75, 77],
    [0.25, 76],
    [0.75, 79],
    [0.25, 77],
    [1, 76],
  ],
  112,
);
line(
  "horns",
  39,
  [
    [1, 65],
    [1, 67],
    [1, 69],
  ],
  112,
);
choir(37, 2, [50, 57, 62], 0.7, 60);
choir(39, 1, [53, 58, 62], 0.75, 60);
choir(40, 1, [52, 60, 64], 0.8, 60);
choir(41, 0.9, [57, 61, 64], 0.9, 60);
note("cymbals", 39, 3, CRASH, 106);
note("cymbals", 41, 2, CRASH, 112);
roll("toms", DRUM.low, 41.5, 42, 90, 124);
roll("snare", SNARE, 41.5, 42, 80, 120, STEP / 2);

// ============================================ 0:42 a table by the lake, a pub

note("cymbals", 42, 3, CRASH, 90, -4);
note("taiko", 42, 2, DRUM.taiko, 104);
run("violins-pizz", 42, 48, 65, "0.2.1.2.0.2.1.3.", 92);
run("cellos-pizz", 42, 48, 48, "0...1...0...2...", 96);
low("basses-pizz", 42, 48, 0, 98);
pad("violas", 42, 48, 57, 2, 62, -2);
pad("cellos", 42, 48, 48, 2, 60, -3);
line(
  "flute",
  42,
  [
    [0.5, 81],
    [0.5, 84],
    [0.5, 77],
    [0.75, 79],
    [0.25, 76],
    [0.5, 79],
  ],
  92,
);
run("harp", 42, 45, 53, "0.1.2.3.4.3.2.1.", 80);
hats(42, 48, "..x...x...x...x.", 0.26);
kick(42, 48, "x.......x.......", 0.6);
drum("snare", SNARE, 45, 48, "....o..o....o.oo", 0);
drum("taiko", DRUM.stick, 45, 48, "o..o..o.o..o..o.", -6);
kick(45, 48, "....x.......x...", 0.6);
line(
  "horns",
  45,
  [
    [0.5, 65],
    [0.5, 70],
    [0.5, 69],
    [0.75, 67],
    [0.25, 69],
    [0.5, 72],
  ],
  92,
  -1,
);
line(
  "violins",
  45,
  [
    [0.5, 77],
    [0.5, 82],
    [0.5, 81],
    [0.75, 79],
    [0.25, 81],
    [0.5, 84],
  ],
  86,
);
pulse(45, 48, 0.62);
note("cymbals", 45, 3, CRASH, 78, -6);

// ============================================================ 0:48 signed

run("cellos-short", 48, 49.6, 50, "0.0.1.0.0.2.0.1.", 74, [0, 24]);
run("violas-short", 48, 49.6, 57, "0000111100002222", 62, [0, 34]);
note("violins-trem", 48, 0.8, 74, 70, 2);
note("violins-trem", 48.75, 0.85, 76, 92, 4);
roll("snare", SNARE, 48, 49, 26, 60);
roll("snare", SNARE, 49, 49.625, 62, 116, STEP / 2);
note("timpani-roll", 48.4, 1.2, 45, 100);
hats(48, 49.5, "x.x.x.x.x.x.x.x.", 0.24);
riser(48, 49.66, -5);
slam(49.66, { root: 22, big: 1 });
note("cymbals", 49.66, 4, CLASH, 112);
chord("horns", 49.66, 0.6, [58, 65, 70], 114);
chord("trumpets", 49.66, 0.6, [70, 74, 77], 104);
chord("trombones", 49.66, 0.6, [46, 53, 58], 104);

const live = [
  [1, 74],
  [1, 76],
  [0.75, 77],
  [0.25, 79],
  [1, 81],
  [1, 79],
];
line("violins", 50, live, 104);
line(
  "horns",
  50,
  live.map(([t, key]) => [t, key - 12]),
  104,
);
pad("violas", 49.66, 55, 57, 3, 86);
pad("cellos", 49.66, 55, 45, 2, 88);
low("basses", 49.66, 55, 0, 92);
pad("trombones", 51, 55, 48, 3, 74, -2);
run("violins-short", 50, 55, 69, "0121012101210121", 80);
run("cellos-short", 50, 55, 48, "0010201030201020", 88);
run("harp", 52, 55, 53, "0.1.2.3.4.3.2.1.", 80);
pulse(50, 55, 0.82);
drum("taiko", DRUM.taiko, 50, 54.5, "X..x..x.X..x..x.", -6);
drum("snare", SNARE, 50, 54.5, "....x.......x...", 0);
kick(50, 54.5, "x...x...x...x...", 0.85);
hats(50, 54.5, "x.xox.xox.xox.xo", 0.34);
choir(52, 2.9, [57, 60, 65, 69], 0.55);
slam(51, { root: 24, big: 0.7 });
wave(55, SHORT, 110);
gasp(55, 0.8, 62, -4);

// ================================================= 0:55 all at the same time

// One hit for each strip as it slams in, climbing.
[50, 53, 57, 62, 65, 69].forEach((key, i) => {
  const t = 55 + i * 0.25;
  chord(
    "trombones-short",
    t,
    0.35,
    [key - 12, key - 5].map((k) => Math.max(34, k)),
    116,
  );
  chord("horns-short", t, 0.35, [key, key + 7], 116);
  chord("trumpets", t, 0.22, [key + 12], 108);
  chord(
    "violins",
    t,
    0.25,
    [key + 12, key + 24].filter((k) => k <= 86),
    110,
  );
  note("taiko", t, 2, DRUM.taiko, 122);
  note("bass-drum", t, 2, DRUM.bass, 118);
  boom(t, 31 + i, 0.75, 420);
  note("timpani", t, 1, [38, 41, 45, 38, 41, 45][i], 116);
});
slam(55, { root: 26, big: 1.1 });
low("basses", 55, 57, 0, 104);
run("cellos-short", 55, 57, 50, "0010201030201020", 104);
run("violas-short", 55, 57, 57, "0212021202120212", 98);
roll("snare", SNARE, 56, 56.5, 60, 90);
roll("snare", SNARE, 56.5, 57, 90, 124, STEP / 2);
roll("toms", DRUM.high, 56.5, 57, 90, 124);
wave(57, SHORT, 124);
riser(55, 57, -4);

// The agents arrive, and everybody plays.
slam(57, { root: 22, big: 1.35, gong: true });
note("cymbals", 57, 4, CLASH, 124);
braam(57, 1.8, 22, 0.95, 60, 0);
const all = [
  [0.75, 65],
  [0.25, 67],
  [0.75, 67],
  [0.25, 69],
];
line("horns", 57, all, 124, 1);
line(
  "trumpets",
  57,
  all.map(([t, key]) => [t, key + 12]),
  118,
);
line(
  "violins",
  57,
  all.map(([t, key]) => [t, key + 12]),
  120,
);
line(
  "violins",
  57,
  [
    [0.75, 82],
    [0.25, 84],
    [0.75, 84],
    [0.25, 86],
  ],
  114,
  -2,
);
pad("trombones", 57, 59, 46, 3, 112);
low("tuba", 57, 59, 0, 112);
low("basses", 57, 59, 0, 116);
pad("cellos", 57, 59, 45, 2, 108);
pad("violas", 57, 59, 57, 3, 108);
for (const [name, base] of [
  ["cellos-short", 50],
  ["violas-short", 57],
  ["violins-short", 69],
])
  run(name, 57, 59, base, "0123432101234321", 110);
run("glockenspiel", 57, 59, 81, "0123210101232101", 96);
choir(57, 1.05, [58, 62, 65, 70, 74], 0.95, 40);
choir(58, 1.05, [60, 64, 67, 72, 76], 1, 40);
pulse(57, 59, 1, "x.xxx.xxx.xxx.xx");
drum("taiko", DRUM.taiko, 57, 58.5, "X.xXx.XxX.xXx.Xx", 2);
drum("taiko", DRUM.stick, 57, 58.5, "xxxxxxxxxxxxxxxx", -8);
drum("bass-drum", DRUM.bass, 57, 58.5, "X.....X.X.....X.", 0);
drum("snare", SNARE, 57, 58.5, "..o.X.o...o.X.oo", 2);
kick(57, 58.5, "x...x...x...x...", 1);
hats(57, 59, "xxxxxxxxxxxxxxxx", 0.38);
note("cymbals", 58, 3, CRASH, 116);
roll("toms", DRUM.low, 58.5, 59, 90, 124);
roll("taiko", DRUM.stick, 58.5, 59, 90, 124);

// ============================================================ 0:59 she rides

// A gallop: one long, two short.
note("cymbals", 59, 4, CRASH, 110);
note("taiko", 59, 2, DRUM.taiko, 116);
run("cellos-short", 59, 62, 48, "0.000.000.000.00", 98);
run("violas-short", 59, 62, 57, "1.111.112.221.11", 88);
drum("taiko", DRUM.stick, 59, 62, "x.oox.oox.oox.oo", -6);
drum("toms", DRUM.high, 59, 62, "x.oox.oox.oox.oo", -22);
low("basses-pizz", 59, 62, 0, 104);
low("basses", 59, 62, 0, 78, -3);
pulse(59, 62, 0.68, "x...x...x...x...");
pad("violas", 59, 62, 57, 2, 74, -2);
line(
  "horns",
  59,
  [
    [0.5, 65],
    [0.5, 69],
    [0.5, 72],
    [0.75, 67],
    [0.25, 69],
    [0.5, 70],
  ],
  100,
);
line(
  "violins",
  59,
  [
    [0.5, 77],
    [0.5, 81],
    [0.5, 84],
    [0.75, 79],
    [0.25, 81],
    [0.5, 82],
  ],
  100,
);
line(
  "flute",
  59,
  [
    [0.5, 77],
    [0.5, 81],
    [0.5, 84],
    [0.75, 79],
    [0.25, 81],
    [0.5, 82],
  ],
  84,
  -4,
);
wave(62, SHORT, 80, -4);

// =========================================================== 0:62 the beach

// The same tune, now that there's time for it.
note("cymbals", 62, 4, CRASH, 74, -7);
note("taiko", 62, 2, DRUM.taiko, 82);
line(
  "piano",
  62,
  [
    [0.75, 69],
    [0.25, 70],
    [1, 72],
    [0.75, 72],
    [0.25, 70],
    [0.5, 67],
    [0.75, 74],
    [0.25, 76],
    [0.5, 77],
    [1, 81],
    [1, 79],
  ],
  90,
  1,
);
for (const [t, a, b] of [
  [62, 41, 53],
  [63, 48, 57],
  [64, 36, 52],
  [64.75, 43, 55],
  [65.5, 34, 53],
  [66.25, 41, 58],
  [67, 41, 57],
  [68, 36, 55],
])
  chord("piano", t, 1.2, [a, b], 64);
pad("violins", 62, 65.5, 69, 2, 62, -2);
line(
  "violins",
  65.5,
  [
    [0.75, 74],
    [0.25, 76],
    [0.5, 77],
    [1, 81],
    [1, 79],
  ],
  82,
);
pad("violas", 62, 69, 57, 2, 68);
pad("cellos", 62, 69, 45, 2, 72);
low("basses", 62, 69, 0, 72);
run("harp", 62, 69, 53, "0.1.2.3.4.3.2.1.", 82);
line(
  "horns",
  65.5,
  [
    [1.5, 62],
    [1, 60],
    [1, 64],
  ],
  78,
  -2,
);
choir(62, 2.1, [57, 60, 65], 0.4, 400);
choir(64, 1.6, [55, 60, 64], 0.42, 300);
choir(65.5, 1.6, [58, 62, 65], 0.52, 300);
choir(67, 1.1, [57, 60, 65, 69], 0.6, 200);
choir(68, 1.1, [55, 60, 64, 67], 0.7, 200);
drum("taiko", DRUM.taiko, 65.5, 68.5, "o.......o.......", 4);
hats(65.5, 69, "..x...x.", 0.22);
wave(69, LONG, 100);
roll("toms", DRUM.low, 68.5, 69, 76, 116);
roll("taiko", DRUM.stick, 68.5, 69, 76, 112);
gasp(69, 0.9, 62, -5);

// ================================================================ 0:69 surf

slam(69, { root: 26, big: 1.1 });
note("cymbals", 69, 4, CLASH, 110);
run("cellos-short", 69, 75.5, 50, "0010201030201020", 100, [0, 16]);
run("violas-short", 69, 75.5, 57, "0212021202120212", 92, [0, 20]);
run("violins-short", 69, 75.5, 69, "0123210101232101", 84, [0, 24]);
low("basses", 69, 75.75, 0, 104);
low("tuba", 69, 75.75, 0, 92, -1);
pad("cellos", 69, 75.75, 45, 2, 94);
pad("violas", 71, 75.75, 57, 2, 92);
pulse(69, 75.5, 0.92);
drum("taiko", DRUM.taiko, 69, 75, "X..x..x.X..x..xx", -2);
drum("taiko", DRUM.stick, 71, 75, "xoxoxxoxxoxoxxox", -10);
drum("bass-drum", DRUM.bass, 69, 75, "X.......X.......", 0);
drum("snare", SNARE, 69, 74, "....x.......x..o", 4);
kick(69, 75, "x...x...x...x...", 0.92);
hats(69, 75.5, "x.xox.xox.xox.xo", 0.38);
const surf = [
  [0.75, 62],
  [0.25, 64],
  [1, 65],
  [0.75, 65],
  [0.25, 67],
  [1, 70],
  [0.75, 67],
  [0.25, 69],
  [1, 69],
];
line("horns", 69, surf, 114, 1);
line(
  "violins",
  69,
  surf.map(([t, key]) => [t, key + 12]),
  110,
);
line(
  "trumpets",
  71,
  surf.slice(3).map(([t, key]) => [t, key + 12]),
  104,
);
// The sun, the wave, one more bar.
chord("horns", 75, 0.75, [61, 64, 69], 118);
note("trumpets", 75, 0.75, 76, 114);
chord("violins", 75, 0.75, [73, 85], 116);
pad("trombones", 71, 75.75, 46, 3, 92, -1);
choir(71, 2.05, [58, 62, 65], 0.65);
choir(73, 1.05, [60, 64, 67], 0.75);
choir(74, 1.05, [57, 62, 64, 69], 0.85);
choir(75, 0.8, [57, 61, 64, 69, 73], 1, 60);
note("cymbals", 71, 4, CRASH, 108);
note("cymbals", 73, 4, CRASH, 112);
note("timpani-roll", 74, 1.75, 45, 120);
roll("snare", SNARE, 74, 75, 60, 90);
roll("snare", SNARE, 75, 75.75, 90, 124, STEP / 2);
roll("toms", DRUM.low, 75, 75.75, 90, 124);
wave(75.75, LONG, 124);
riser(72, 75.8, -2);

// ============================================================= 0:76 the name

slam(76, { root: 26, big: 1.35, gong: true });
boom(76, 26, 1.2, 2400);
note("cymbals", 76, 4, CLASH, 124);
note("timpani", 76, 3, 38, 124);
note("timpani", 77, 3, 38, 122);
note("bells", 76, 3, 62, 110, 4);
note("bells", 77, 3, 74, 100, 2);
chord("trombones", 76, 2.2, [38, 45, 50, 54], 118);
note("tuba", 76, 2.3, 38, 116);
chord("basses", 76, 2.6, [26, 38], 116);
chord("cellos", 76, 2.6, [45, 50, 57], 112);
chord("violas", 76, 2.6, [57, 62, 66], 112);
choir(76, 2.4, [50, 57, 62, 66, 69, 74], 1, 40);
const home = [
  [0.75, 62],
  [0.25, 64],
  [1.4, 66],
];
line("horns", 76, home, 124, 1);
line(
  "horns",
  76,
  [
    [1, 57],
    [1.4, 57],
  ],
  112,
);
line(
  "trumpets",
  76,
  home.map(([t, key]) => [t, key + 12]),
  118,
);
line(
  "violins",
  76,
  home.map(([t, key]) => [t, key + 12]),
  120,
);
line(
  "violins",
  76,
  [
    [1, 81],
    [1.4, 81],
  ],
  112,
);
line(
  "violins",
  76,
  [
    [1, 86],
    [1.4, 86],
  ],
  112,
  -3,
);
[50, 54, 57, 62, 66, 69, 74, 78, 81, 86].forEach((key, i) =>
  note("harp", 76.75 + i * 0.03, 3, key, 96),
);
slam(77, { root: 26, big: 1.1 });
drum("taiko", DRUM.taiko, 76, 77, "X.....xx", 0);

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
  [23.9, 0],
  [36.9, 0],
  [55, 0.5],
  [59, 0.5],
  [62, 0],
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
  const lines = [`length|${END + INTRO}`, "loudness|-15|-1.5"];
  for (const [name, t] of Object.entries(tracks)) {
    if (!t.lines.length || name === "master-bus") continue;
    const map =
      t.instrument === "drums.sfz" ? `${out}/drums.sfz` : t.instrument;
    lines.push(
      ["track", name, map, t.lufs, t.pan, t.send, t.how, t.cents].join("|"),
      ...t.lines,
    );
  }
  lines.push(...tracks["master-bus"].lines);
  writeFileSync(`${out}/score.txt`, `${lines.join("\n")}\n`);
}
write();
