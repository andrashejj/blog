// Adds the "all in parallel" shot to the film: six strips of its own footage
// playing at once, then the agents fly in and everything runs at double speed.
// Four seconds, cut in at 0:55 before the riding lesson.
//
//   node scripts/film-parallel.mjs <ffmpeg> <old films> <out>
//
// The old films are the ones from before this shot, at commit 451926a.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [ffmpeg, old, out] = process.argv.slice(2);
if (!out) throw new Error("Usage: film-parallel.mjs <ffmpeg> <old> <out>");
mkdirSync(out, { recursive: true });

const W = 384;
const H = 200;
const FPS = 60;
const RATE = 48000;
/** Where it goes in, and how long it is: eight beats. */
const AT = 55;
const LONG = 4;
/** When the agents arrive. */
const BOOST = 2;
/** The film dissolves into the next scene for this long, straight after. */
const MELT = 16 / FPS;
/** The film's picture sits between two black bars. */
const TOP = 16;
const TALL = 168;

/** `x` is the left edge in the footage, `parts` the seconds to play, on a loop.
 *  They stay clear of the cuts, where the picture zooms and flashes. */
const strips = [
  { name: ["MOTIF"], ink: "#8ff0d0", x: 243, w: 57, parts: [[39.4, 41.3]] },
  {
    name: ["WONDR"],
    ink: "#ff7ac0",
    x: 170,
    w: 58,
    parts: [
      [48.35, 49.45],
      [50, 50.4],
    ],
  },
  {
    name: ["BAUBIBER"],
    ink: "#8fe06a",
    x: 156,
    w: 74,
    parts: [[42.3, 43.1]],
  },
  { name: ["MCO"], ink: "#7aa2ff", x: 306, w: 50, parts: [[45.6, 47.9]] },
  { name: ["FLIPP"], ink: "#ffd23f", x: 66, w: 60, parts: [[34.4, 36.9]] },
  {
    name: ["SUNSET", "DUCKIES"],
    ink: "#ff9a4a",
    x: 162,
    w: 80,
    parts: [[67.8, 69.6]],
  },
];

// The letters come from the game, so the signs match.
const letters = Object.fromEntries(
  [
    ...readFileSync(
      new URL("../src/versions/game/pixels.ts", import.meta.url),
      "utf8",
    ).matchAll(/^ {2}"?(.)"?: "([0-7]{5})",$/gm),
  ].map(([, char, rows]) => [char, rows]),
);

const AGENT = [
  ".....y.....",
  ".....d.....",
  "..ddddddd..",
  ".dwwwwwwwd.",
  ".dwkkkkkwd.",
  "gdwktktkwdg",
  ".dwkkkkkwd.",
  ".dwwwwwwwd.",
  "..ddddddd..",
  "..dgwywgd..",
  "..dgggggd..",
  "...dd.dd...",
];
const BOLT = ["..yy", ".yy.", "yyyy", ".yy.", "yy..", "y..."];
const PAINT = {
  d: "#14131c",
  w: "#fff4d6",
  g: "#b9b4d8",
  k: "#1c0f5a",
  t: "#5ff0e0",
  y: "#ffd23f",
};

const rgb = (hex) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const run = (args, options) =>
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...args], {
    maxBuffer: 2 ** 31,
    ...options,
  });

/** Footage at the size the game draws it, one byte triple per game pixel. */
function footage(from, to) {
  const raw = run([
    ...["-ss", String(from), "-t", String(to - from)],
    ...["-i", `${old}/teaser-wide.mp4`],
    ...["-vf", `scale=${W}:${H}:flags=area`],
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
  ]);
  const size = W * H * 3;
  return Array.from({ length: raw.length / size }, (_, i) =>
    raw.subarray(i * size, (i + 1) * size),
  );
}
for (const strip of strips)
  strip.frames = strip.parts.flatMap(([from, to]) => footage(from, to));
const before = footage(AT - 0.1, AT - 0.02).at(-1);
const melting = footage(AT, AT + MELT);

const picture = Buffer.alloc(W * H * 3);
let clip = [0, W];
function rect(hex, x, y, w, h) {
  const colour = rgb(hex);
  for (let j = Math.max(TOP, y); j < Math.min(TOP + TALL, y + h); j++)
    for (let i = Math.max(clip[0], x); i < Math.min(clip[1], x + w); i++)
      picture.set(colour, (j * W + i) * 3);
}
function sprite(rows, x, y) {
  rows.forEach((row, j) => {
    [...row].forEach((dot, i) => {
      if (dot !== ".") rect(PAINT[dot], x + i, y + j, 1, 1);
    });
  });
}
function write(hex, text, x, y, size) {
  [...text].forEach((char, i) => {
    [...(letters[char] ?? "00000")].forEach((digit, row) => {
      for (let col = 0; col < 3; col++)
        if (Number(digit) & (4 >> col))
          rect(hex, x + (i * 4 + col) * size, y + row * size, size, size);
    });
  });
}

function plate({ name, ink }, x, w, y) {
  const wide = Math.max(...name.map((line) => line.length * 8 - 2)) + 8;
  const left = x + Math.floor((w - wide) / 2);
  const tall = name.length * 13 + 5;
  rect(ink, left - 1, y - 1, wide + 2, tall + 2);
  rect("#14131c", left, y, wide, tall);
  name.forEach((line, i) => {
    const inset = Math.floor((wide - line.length * 8 + 2) / 2);
    write(ink, line, left + inset, y + 4 + i * 13, 2);
  });
}

/** Three to a strip, in from above, hovering, each one scoring. */
function agents(x, w, t, seed) {
  for (let n = 0; n < 3; n++) {
    const age = t - n * 0.2 - seed * 0.05;
    if (age < 0) continue;
    const land = Math.min(1, age / 0.25);
    const home = 50 + ((n + seed) % 2) * 14;
    const bob = Math.round(Math.sin(age * 11 + n * 2 + seed) * 2);
    const left = x + Math.round(((n + 0.5) * w) / 3) - 5;
    const top = Math.round(home - (1 - land) ** 2 * 60) + bob;
    const flame = 3 + (Math.floor(age * 20) % 3);
    rect("#ff7a2b", left + 3, top + 12, 2, flame);
    rect("#ff7a2b", left + 6, top + 12, 2, flame);
    rect("#ffd23f", left + 3, top + 12, 2, 2);
    rect("#ffd23f", left + 6, top + 12, 2, 2);
    sprite(AGENT, left, top);
    const tick = (age + n * 0.15) % 0.5;
    if (age > 0.25 && tick < 0.2) sprite(BOLT, left + 11, top - 2);
  }
}

function draw(t) {
  // The scene before stays up, dimmed, until the strips have covered it.
  for (let i = 0; i < picture.length; i++) picture[i] = before[i] * 0.45;
  let x = 0;
  strips.forEach((strip, i) => {
    const { w, frames } = strip;
    const age = t - i * 0.25;
    if (age >= 0) {
      const slide = (1 - Math.min(1, age / 0.13)) ** 2;
      const down = Math.round(slide * TALL) * (i % 2 ? 1 : -1);
      const played = age + Math.max(0, t - BOOST);
      const frame = frames[Math.floor(played * FPS + 0.01) % frames.length];
      for (let y = TOP; y < TOP + TALL; y++) {
        const to = y + down;
        if (to < TOP || to >= TOP + TALL) continue;
        const from = (y * W + strip.x) * 3;
        frame.copy(picture, (to * W + x) * 3, from, from + w * 3);
      }
      clip = [x, x + w];
      if (t >= BOOST) agents(x, w, t - BOOST, i);
      plate(strip, x, w, TOP + 6 + down);
      clip = [0, W];
      if (i) rect("#000000", x - 1, TOP + Math.max(0, down), 1, TALL);
    }
    x += w + 1;
  });
  const flash = t >= BOOST ? 0.45 * (1 - (t - BOOST) / 0.12) : 0;
  if (flash > 0)
    for (let i = TOP * W * 3; i < (TOP + TALL) * W * 3; i++)
      picture[i] += (rgb("#fff4d6")[i % 3] - picture[i]) * flash;
}

/** The dissolve is an ordered dither, four pixels by four. In the film it comes
 *  from the scene before, so wherever that still shows, the strips go instead. */
function melt(frame) {
  const off = new Float64Array(16);
  const each = (visit) => {
    for (let y = TOP; y < TOP + TALL; y++)
      for (let x = 0; x < W; x++) visit((y % 4) * 4 + (x % 4), (y * W + x) * 3);
  };
  each((cell, at) => {
    for (let i = at; i < at + 3; i++)
      off[cell] += Math.abs(frame[i] - before[i]);
  });
  const count = (W / 4) * (TALL / 4) * 3;
  each((cell, at) => {
    if (off[cell] / count > 30) frame.copy(picture, at, at, at + 3);
  });
}

const shot = `${out}/shot.rgb`;
writeFileSync(
  shot,
  Buffer.concat(
    Array.from({ length: Math.round((LONG + MELT) * FPS) }, (_, i) => {
      draw(i / FPS);
      const next = melting[i - LONG * FPS];
      if (next) melt(next);
      return Buffer.from(picture);
    }),
  ),
);

// The music holds one chord from 0:52 to 0:56 and repeats every two seconds, so
// two more rounds of 0:53-0:55 make the room. A note for each strip, and a run
// of them as the agents land.
const notes = [
  ...[62, 65, 69, 74, 77, 81].map((midi, i) => [i * 0.25, midi]),
  ...[74, 77, 81, 86].map((midi, i) => [BOOST + i * 0.125, midi]),
];
function music(film) {
  const pcm = run([
    ...["-i", film, "-vn", "-ar", String(RATE), "-ac", "2"],
    ...["-f", "s16le", "-"],
  ]);
  const cut = AT * RATE * 4;
  const round = 2 * RATE * 4;
  const added = Buffer.concat([
    pcm.subarray(cut - round, cut),
    pcm.subarray(cut - round, cut),
  ]);
  for (const [at, midi] of notes) {
    const step = (440 * 2 ** ((midi - 69) / 12)) / RATE;
    for (let i = 0; i < 0.16 * RATE; i++) {
      const fade = Math.min(1, i / 60) * Math.exp(-i / (0.045 * RATE));
      const wave = ((i * step) % 1 < 0.25 ? 0.75 : -0.25) * 5200 * fade;
      const to = (Math.round(at * RATE) + i) * 4;
      for (const side of [to, to + 2])
        added.writeInt16LE(
          Math.max(-32768, Math.min(32767, added.readInt16LE(side) + wave)),
          side,
        );
    }
  }
  const whole = Buffer.concat([pcm.subarray(0, cut), added, pcm.subarray(cut)]);
  // Ten milliseconds of crossfade over each join, so none of them clicks.
  const blend = RATE / 100;
  for (const [join, source] of [
    [cut, cut],
    [cut + round, cut],
  ])
    for (let i = 0; i < blend * 2; i++) {
      const to = join + i * 2;
      const mix = Math.floor(i / 2) / blend;
      const was = pcm.readInt16LE(source + i * 2);
      whole.writeInt16LE(
        Math.round(was * (1 - mix) + whole.readInt16LE(to) * mix),
        to,
      );
    }
  return whole;
}

/** The shared film has its captions in the picture. Same text as captions.ts. */
const said = [
  [0, BOOST, 462, "All at the same time,"],
  [BOOST, LONG, 462, "supercharged by agents."],
  [LONG, LONG + 1, 391, "My daughter rides."],
  [LONG, LONG + 1, 462, "I'm her biggest fan."],
];
const font = new URL("../public/fonts/VT323-Regular.ttf", import.meta.url)
  .pathname;
const burn = said
  .map(([from, to, y, text], i) => {
    const size = 70;
    // In a file, because an apostrophe can't be escaped inside a filter.
    const words = `${out}/caption-${i}.txt`;
    writeFileSync(words, text);
    const w = Math.round((text.length * 0.4 + 0.6) * size);
    const on = `enable='between(t,${from},${to - 0.01})'`;
    return (
      `,drawbox=x=${Math.round((1152 - w) / 2)}:y=${y}:w=${w}:h=72:color=0xffd23f:t=fill:${on}` +
      `,drawtext=fontfile=${font}:textfile=${words}:fontsize=${size}:fontcolor=0x1a0d14:x=(w-tw)/2:y=${y}+2+(72-ascent+descent)/2:${on}`
    );
  })
  .join("");

const films = [
  { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 26 },
  { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 27 },
  { name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 28, burn },
];
for (const { name, w, h, fps, crf, burn = "" } of films) {
  const film = `${old}/${name}.mp4`;
  const sound = `${out}/${name}.pcm`;
  writeFileSync(sound, music(film));
  const same = "setpts=PTS-STARTPTS,format=yuv420p,setsar=1";
  const { status } = spawnSync(
    ffmpeg,
    [
      ...["-y", "-loglevel", "error", "-i", film],
      ...["-f", "rawvideo", "-pix_fmt", "rgb24"],
      ...["-s", `${W}x${H}`, "-r", String(FPS), "-i", shot],
      ...["-f", "s16le", "-ar", String(RATE), "-ac", "2", "-i", sound],
      "-filter_complex",
      `[0:v]split[p][q];[p]trim=0:${AT},${same}[a];[q]trim=${AT + MELT},${same}[c];[1:v]fps=${fps},scale=${w}:${h}:flags=neighbor:out_color_matrix=bt709:out_range=tv${burn},${same}[b];[a][b][c]concat=n=3:v=1[v]`,
      ...["-map", "[v]", "-map", "2:a", "-r", String(fps)],
      ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
      ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
      ...["-colorspace", "bt709", "-color_primaries", "bt709"],
      ...["-color_trc", "bt709", "-color_range", "tv"],
      ...["-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart"],
      `${out}/${name}.mp4`,
    ],
    { stdio: "inherit" },
  );
  if (status) throw new Error(`${name} failed`);
}
