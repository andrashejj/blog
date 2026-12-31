// Puts the opening in front of the film and the score under all of it.
//
//   node scripts/film-intro.mjs <ffmpeg> <films> <cut films> <score.wav> <Jacquard24.ttf> <out> [--shot]
//
// The films are the ones from before the opening, at commit 2effba5, after
// `film-michael.mjs` has been over them. The cut films are what
// `film-cuts.mjs` then makes of those. The score comes from scripts/film-score. The font is Jacquard 24 from Google
// Fonts. With --shot it stops after the opening itself.
//
// Sixteen seconds at 120 beats a minute: his name in the dark, three cards with
// four glimpses of the film after each, a rush of pictures, a second of nothing,
// and then the title.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [ffmpeg, old, cuts, score, jacquard, out, only] = process.argv.slice(2);
if (!out)
  throw new Error(
    "Usage: film-intro.mjs <ffmpeg> <old> <cuts> <score> <font> <out>",
  );
mkdirSync(out, { recursive: true });

const W = 384;
const H = 200;
const FPS = 60;
const LONG = 16;
/** The film's picture sits between two black bars. */
const TOP = 16;
const FOOT = 184;
/** Where the sea meets the sky. */
const SEA = 128;

const NIGHT = "#08040f";
const CREAM = "#fff4d6";
const SUN = "#ffd23f";

const rgb = (hex) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const run = (args) =>
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...args], {
    maxBuffer: 2 ** 31,
  });
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const ease = (x) => 1 - (1 - clamp(x)) ** 3;
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Whether a pixel is on when only a share of them should be. */
const some = (x, y, share) => share > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const picture = Buffer.alloc(W * H * 3);
function dot(x, y, colour) {
  if (x < 0 || x >= W || y < TOP || y >= FOOT) return;
  const at = (y * W + x) * 3;
  picture[at] = colour[0];
  picture[at + 1] = colour[1];
  picture[at + 2] = colour[2];
}
function fill(hex) {
  picture.fill(0);
  const colour = rgb(hex);
  for (let y = TOP; y < FOOT; y++)
    for (let x = 0; x < W; x++) dot(x, y, colour);
}

// ----------------------------------------------------------------- letters

/** Words as a mask of game pixels, cropped to what's there. */
function words(text, font, size) {
  const file = `${out}/words.txt`;
  writeFileSync(file, text);
  const raw = run([
    ...["-f", "lavfi", "-i", "color=black:s=800x240:d=0.04:r=25"],
    "-vf",
    `drawtext=fontfile=${font}:textfile=${file}:fontsize=${size}:fontcolor=white:x=40:y=60`,
    ...["-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
  ]);
  let [left, right, top, foot] = [800, 0, 240, 0];
  for (let y = 0; y < 240; y++)
    for (let x = 0; x < 800; x++)
      if (raw[y * 800 + x] > 127) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        foot = Math.max(foot, y);
      }
  const [w, h] = [right - left + 1, foot - top + 1];
  const on = (x, y) => raw[(y + top) * 800 + x + left] > 127;
  return { w, h, on };
}
/** `share` of the pixels, for fading in and out the way the game does. */
function say(mask, hex, x, y, share = 1) {
  const colour = rgb(hex);
  for (let j = 0; j < mask.h; j++)
    for (let i = 0; i < mask.w; i++)
      if (mask.on(i, j) && some(x + i, y + j, share)) dot(x + i, y + j, colour);
}
const middle = (mask) => Math.round((W - mask.w) / 2);

const VT = new URL("../public/fonts/VT323-Regular.ttf", import.meta.url)
  .pathname;
const name = words("Andras Hejj", jacquard, 72);
const presents = words("presents", VT, 32);
const title = [words("This is", jacquard, 96), words("who I am", jacquard, 96)];
const cards = [
  { at: 4, lines: ["20 years", "of building."] },
  { at: 6, lines: ["One bank,", "extinct."] },
  { at: 8, lines: ["One ship,", "sunk."] },
].map(({ at, lines }) => ({ at, lines: lines.map((l) => words(l, VT, 64)) }));

// ---------------------------------------------------------------- glimpses

/** Footage at the size the game draws it. */
function footage(from, long) {
  const raw = run([
    ...["-ss", String(from), "-t", String(long + 0.05)],
    ...["-i", `${old}/teaser-wide.mp4`],
    ...["-vf", `scale=${W}:${H}:flags=area`],
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
  ]);
  const size = W * H * 3;
  return Array.from({ length: Math.floor(raw.length / size) }, (_, i) =>
    raw.subarray(i * size, (i + 1) * size),
  );
}
/** `at` in the opening, `from` in the film, `x` and `y` the middle of what the
 *  camera sees at twice the size, `pan` how far it drifts. The later ones are
 *  the whole picture. `colour` is how much of its own colour it has. */
const glimpses = [
  { at: 5, from: 27, x: 170, y: 88, pan: 14, colour: 0 },
  { at: 5.25, from: 13.7, x: 110, y: 96, pan: -10, colour: 0 },
  { at: 5.5, from: 37.8, x: 245, y: 92, pan: 10, colour: 0 },
  { at: 5.75, from: 36, x: 100, y: 86, pan: -8, colour: 0 },
  { at: 7, from: 20.2, x: 150, y: 92, pan: 12, colour: 0 },
  { at: 7.25, from: 22, x: 130, y: 90, pan: -8, colour: 0 },
  { at: 7.5, from: 24.2, x: 150, y: 78, pan: 0, colour: 0 },
  { at: 7.75, from: 25.2, x: 140, y: 92, pan: 10, colour: 0 },
  { at: 9, from: 30.2, x: 90, y: 94, pan: -10, colour: 0 },
  { at: 9.25, from: 31.2, x: 96, y: 96, pan: -8, colour: 0 },
  { at: 9.5, from: 31.7, x: 98, y: 100, pan: -6, colour: 0 },
  { at: 9.75, from: 33.2, x: 60, y: 96, pan: 8, colour: 0 },
  { at: 10, from: 39.6, x: 262, y: 92, pan: 8, colour: 0.25 },
  { at: 10.25, from: 17.4, x: 160, y: 88, pan: -6, colour: 0.35 },
  { at: 10.5, from: 9.6, x: 120, y: 88, pan: 8, colour: 0.45 },
  { at: 10.75, from: 59.6, x: 190, y: 88, pan: -8, colour: 0.55 },
  { at: 11, from: 45.7, x: 326, y: 84, pan: 6, colour: 0.65 },
  { at: 11.25, from: 49, x: 204, y: 90, pan: -6, colour: 0.75 },
  { at: 11.5, from: 58, colour: 0.9 },
  { at: 11.75, from: 73.7, colour: 1 },
].map((shot) => ({
  ...{ ...shot, long: 0.25 },
  frames: footage(shot.from, 0.25),
}));

const TONES = [
  "#0b0618",
  "#2a1257",
  "#7a1f6b",
  "#e4560c",
  "#ffd23f",
  "#fff4d6",
].map(rgb);
function glimpse(shot, t) {
  const age = t - shot.at;
  const frame =
    shot.frames[Math.min(shot.frames.length - 1, Math.floor(age * FPS + 0.01))];
  const zoom = shot.x ? 2 : 1;
  const left = shot.x
    ? Math.round(
        clamp(shot.x - W / 4 + shot.pan * (age / shot.long - 0.5), 0, W / 2),
      )
    : 0;
  const top = shot.x ? clamp(shot.y - 42, TOP, FOOT - 84) : TOP;
  for (let y = TOP; y < FOOT; y++)
    for (let x = 0; x < W; x++) {
      const from =
        ((top + Math.floor((y - TOP) / zoom)) * W +
          left +
          Math.floor(x / zoom)) *
        3;
      const [r, g, b] = [frame[from], frame[from + 1], frame[from + 2]];
      // Its light, in the colours of a sunrise.
      const light = ((r * 0.3 + g * 0.59 + b * 0.11) / 255) ** 1.25 * 4.4;
      const step = Math.min(4, Math.floor(light));
      const tone = TONES[some(x, y, light - step) ? step + 1 : step];
      dot(
        x,
        y,
        [r, g, b].map((c, i) => tone[i] + (c - tone[i]) * shot.colour),
      );
    }
}

// ------------------------------------------------------------------- scenes

/** A gradient through flat colours, thinning out into the night. */
function sky(stops, from, to, strength = 1) {
  const colours = stops.map(rgb);
  for (let y = from; y < to; y++) {
    const f = ((y - from) / (to - from)) * (colours.length - 1);
    const base = Math.floor(f);
    for (let x = 0; x < W; x++) {
      if (strength < 1 && !some(x + 2, y + 1, strength)) continue;
      dot(
        x,
        y,
        colours[
          Math.min(colours.length - 1, base + (some(x, y, f - base) ? 1 : 0))
        ],
      );
    }
  }
}

const BEATS = [0.02, 1.02, 2.02, 3.02];
const throb = (t, beats) =>
  beats.reduce((sum, at) => {
    const hit = (lag) => (t >= at + lag ? Math.exp(-(t - at - lag) * 7) : 0);
    return Math.max(sum, hit(0), hit(0.28) * 0.7);
  }, 0);

/** A line of light on the water, wider and warmer with every heartbeat. */
function dawn(t, reach, beat) {
  const height = Math.round(6 + reach * 38 + beat * 12);
  const half = 14 + reach * 178 + beat * 26;
  const [core, warm, pink, dark] = [CREAM, "#ff7a2b", "#8a1f6b", "#2a1257"].map(
    rgb,
  );
  for (let y = SEA - height; y < SEA; y++) {
    const up = (SEA - y) / height;
    for (let x = 0; x < W; x++) {
      const side = Math.abs(x - W / 2) / half;
      const glow =
        (1 - up) * (1 - side * side) * (0.35 + reach * 0.45 + beat * 0.5);
      if (glow <= 0) continue;
      const colour = glow > 0.75 ? warm : glow > 0.42 ? pink : dark;
      if (some(x, y, glow * 1.5)) dot(x, y, colour);
    }
  }
  for (let x = 0; x < W; x++) {
    const side = Math.abs(x - W / 2) / half;
    if (side < 1) dot(x, SEA, side < 0.55 * (0.5 + beat) ? core : warm);
  }
  // The same light, broken up on the water.
  for (let y = SEA + 3; y < FOOT; y += 3) {
    const deep = (y - SEA) / (FOOT - SEA);
    const w = half * (0.5 - deep * 0.42);
    for (let x = Math.round(W / 2 - w); x < W / 2 + w; x++) {
      const ripple =
        Math.sin(x * 0.35 + y * 1.7 + t * 2.4) + Math.sin(x * 0.11 - y + t);
      if (ripple > 0.9 + deep - beat * 0.5) dot(x, y, deep < 0.3 ? warm : pink);
    }
  }
}

function opening(t) {
  fill(NIGHT);
  const out = 1 - smooth((t - 3.55) / 0.4);
  const beat = throb(t, BEATS) * out;
  dawn(t, smooth(t / 4) * 0.8 * out, beat);
  const shown = smooth((t - 1) / 0.35) * out;
  say(name, CREAM, middle(name), 34, shown);
  say(
    presents,
    SUN,
    middle(presents),
    34 + name.h + 7,
    smooth((t - 2.5) / 0.25) * out,
  );
}

/** Words that hit, then hold still while the light behind them dies down. */
function card({ at, lines }, t) {
  const age = t - at;
  fill(NIGHT);
  const flare = Math.exp(-age * 4);
  const colour = rgb("#3a1470");
  for (let y = TOP; y < FOOT; y++)
    for (let x = 0; x < W; x++) {
      const far = Math.hypot((x - W / 2) / 200, (y - 100) / 84);
      if (some(x, y, (1.05 - far) * (0.25 + flare * 0.9))) dot(x, y, colour);
    }
  const jolt =
    age < 0.2 ? Math.round(Math.sin(age * 90) * 4 * (1 - age / 0.2)) : 0;
  const gap = 14;
  const tall = lines[0].h + gap + lines[1].h;
  let y = Math.round((H - tall) / 2) + jolt;
  lines.forEach((mask, i) => {
    // The second line is the punchline, a beat behind.
    if (i === 1 && age < 0.25) return;
    const x = middle(mask);
    say(mask, "#6a1440", x + 2, y + 2);
    say(mask, i ? SUN : CREAM, x, y);
    y += mask.h + gap;
  });
}

/** The bars close in on the last pictures until there's nothing left. */
function shut(t) {
  const share = clamp((t - 10) / 2) ** 5;
  const tall = Math.round((share * (FOOT - TOP)) / 2);
  for (let y = TOP; y < TOP + tall; y++)
    for (let x = 0; x < W; x++) {
      dot(x, y, [0, 0, 0]);
      dot(x, FOOT - 1 - (y - TOP), [0, 0, 0]);
    }
}

// Splinters of the title hit, thrown out from the middle. Same ones every time.
let seed = 3;
const chance = () => {
  seed = (seed * 1103515245 + 12345) % 2 ** 31;
  return seed / 2 ** 31;
};
const sparks = Array.from({ length: 150 }, () => {
  const way = chance() * Math.PI * 2;
  const speed = 60 + chance() * 230;
  return {
    vx: Math.cos(way) * speed,
    vy: Math.sin(way) * speed * 0.6 - 50,
    life: 0.5 + chance() * 1.3,
    size: chance() > 0.7 ? 2 : 1,
    colour: rgb([CREAM, SUN, "#ff7a2b", "#ff7ac0"][Math.floor(chance() * 4)]),
  };
});

const DUSK = ["#1c0f5a", "#4a1a7a", "#8a1f7a", "#c2307a", "#f0586a", "#ff8a4a"];
function reveal(t) {
  const age = t - 13;
  fill(NIGHT);
  sky(DUSK, TOP, SEA);
  // Rays turning behind the sun.
  const rise = ease(age / 1.6);
  const [sx, sy] = [W / 2, SEA + 26 - rise * 46];
  const r = 54;
  const light = rgb("#ff9a4a");
  const reach = 40 + ease(age / 0.5) * 260;
  for (let y = TOP; y < SEA; y++)
    for (let x = 0; x < W; x++) {
      const [dx, dy] = [x - sx, y - sy];
      const far = Math.hypot(dx, dy);
      if (far <= r) {
        dot(
          x,
          y,
          rgb(some(x, y, clamp((y - sy + 44) / 70)) ? "#c2255c" : "#ff5a36"),
        );
        continue;
      }
      const turn = (((Math.atan2(dy, dx) + age * 0.16) / Math.PI) * 9 + 18) % 1;
      const share = turn < 0.5 ? (1 - far / reach) * 0.75 : 0;
      if (far < reach && some(x, y, share)) dot(x, y, light);
    }
  // The sea, with the sun in it.
  sky(["#5a2a8a", "#2a1a6a", "#140a3a"], SEA, FOOT);
  for (let y = SEA; y < FOOT; y += 2) {
    const deep = (y - SEA) / (FOOT - SEA);
    for (let x = 0; x < W; x++) {
      const off = Math.abs(x - W / 2) / (r * (1 + deep * 0.6));
      const ripple =
        Math.sin(x * 0.3 + y * 1.9 + age * 5) +
        Math.sin(x * 0.13 - y * 0.7 - age * 3);
      if (off < 1 && ripple > off * 1.8 - 0.4)
        dot(x, y, rgb(deep < 0.4 ? "#ff8a4a" : "#c2307a"));
      else if (ripple > 1.75) dot(x, y, rgb("#a02a86"));
    }
  }
  // The blow itself: one ring going out.
  const ring = ease(age / 0.7) * 260;
  if (age < 0.7)
    for (let a = 0; a < 2400; a++) {
      const way = (a / 2400) * Math.PI * 2;
      for (let k = 0; k < 5; k++) {
        const x = Math.round(W / 2 + Math.cos(way) * (ring - k));
        const y = Math.round(92 + Math.sin(way) * (ring - k) * 0.6);
        if (some(x, y, 1 - age / 0.7)) dot(x, y, rgb(CREAM));
      }
    }
  for (const { vx, vy, life, size, colour } of sparks) {
    if (age > life) continue;
    const x = Math.round(W / 2 + vx * age);
    const y = Math.round(92 + vy * age + 120 * age * age);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) dot(x + i, y + j, colour);
  }
  // The title drops in from big thick shadows, the way his name does later.
  const jolt =
    age < 0.35 ? Math.round(Math.sin(age * 80) * 5 * (1 - age / 0.35)) : 0;
  let y = 30 + jolt;
  for (const mask of title) {
    const x = middle(mask);
    for (let k = 6; k > 0; k--)
      say(
        mask,
        k > 4 ? "#1c0f5a" : k > 2 ? "#6a1440" : "#e4560c",
        x + k,
        y + k,
      );
    say(mask, SUN, x, y);
    y += mask.h + 8;
  }
  // One flash, gone in a sixth of a second.
  const flash = 0.85 * (1 - age / 0.16);
  if (flash > 0) {
    const white = rgb(CREAM);
    for (let i = TOP * W * 3; i < FOOT * W * 3; i++)
      picture[i] += (white[i % 3] - picture[i]) * flash;
  }
}

const first = footage(0, 0.4);
function draw(t) {
  const shot = glimpses.find((g) => t >= g.at && t < g.at + g.long);
  const words = cards.find((c) => t >= c.at && t < c.at + 1);
  if (t < 4) opening(t);
  else if (words) card(words, t);
  else if (shot) {
    glimpse(shot, t);
    if (t >= 10) shut(t);
  } else if (t < 13) {
    fill("#000000");
    // One more heartbeat, hardly there.
    const beat = throb(t, [12.4]);
    const colour = rgb("#ff7a2b");
    for (let x = 0; x < W; x++)
      if (
        some(x, SEA, beat * 1.4 * (1 - Math.abs(x - W / 2) / (20 + beat * 50)))
      )
        dot(x, SEA, colour);
  } else {
    reveal(t);
    // Melts into the first picture of the film.
    const share = (t - (LONG - 0.27)) / 0.27;
    if (share > 0)
      for (let y = TOP; y < FOOT; y++)
        for (let x = 0; x < W; x++)
          if (some(x, y, share)) {
            const at = (y * W + x) * 3;
            dot(x, y, first[0].subarray(at, at + 3));
          }
  }
}

const shot = `${out}/opening.rgb`;
writeFileSync(
  shot,
  Buffer.concat(
    Array.from({ length: LONG * FPS }, (_, i) => {
      draw(i / FPS);
      return Buffer.from(picture);
    }),
  ),
);

// These have to be the settings the film was made with. The two halves share one
// header, and a different `crf` changes it and garbles everything after the join.
// `zones` saves some weight without touching it.
const films = [
  { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 26 },
  { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 27 },
  { name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 28 },
];
for (const { name, w, h, fps, crf } of only ? films.slice(1, 2) : films) {
  const opening = `${out}/${name}-opening.mp4`;
  run([
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`],
    ...["-r", String(FPS), "-i", shot, "-vf"],
    `fps=${fps},scale=${w}:${h}:flags=neighbor:out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1`,
    ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
    ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
    ...["-x264-params", `zones=0,${LONG * fps},b=0.55`],
    ...["-colorspace", "bt709", "-color_primaries", "bt709"],
    ...["-color_trc", "bt709", "-color_range", "tv"],
    ...["-video_track_timescale", "15360", opening],
  ]);
  if (only) break;
  // The rest of the film goes in as it is, so it doesn't lose anything.
  const list = `${out}/${name}.txt`;
  writeFileSync(list, `file '${opening}'\nfile '${cuts}/${name}.mp4'\n`);
  run([
    ...["-f", "concat", "-safe", "0", "-i", list, "-i", score],
    ...["-map", "0:v", "-map", "1:a", "-c:v", "copy"],
    ...["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
    `${out}/${name}.mp4`,
  ]);
}
