// Cuts the film fast. Same story, same length, same words at the same times, but
// a new shot nearly every beat: wide, then right up close, then somewhere else.
//
//   node scripts/film-cuts.mjs <ffmpeg> <films> <out>
//
// The films are the ones `film-michael.mjs` made. The picture is drawn on a
// small grid, so moving in twice or three times as close stays perfectly sharp.
// All three sizes come from the widest one, and the one to share gets the
// captions drawn in again. Run `film-intro.mjs` on what comes out.
import { execFileSync } from "node:child_process";
import {
  closeSync,
  mkdirSync,
  openSync,
  readSync,
  rmSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { captions } from "../src/versions/captions.ts";

const [ffmpeg, films, out] = process.argv.slice(2);
if (!out) throw new Error("Usage: film-cuts.mjs <ffmpeg> <films> <out>");
mkdirSync(out, { recursive: true });

const W = 384;
const H = 200;
const FPS = 60;
/** The picture sits between two black bars. */
const TOP = 16;
const TALL = 168;

/** [seconds, how close, x, y]. The middle of the shot, counted from the top left
 *  of the picture. Without one it's the whole picture. */
const SHOTS = [
  // Budapest, Germany, Switzerland
  [0, 1],
  [1, 2, 190, 88],
  [1.5, 3, 97, 50],
  [2, 2, 258, 45],
  [2.5, 3, 268, 28],
  [3, 1],
  [3.5, 3, 104, 84],
  [4, 2, 150, 62],
  [4.5, 3, 192, 78],
  [5, 1],
  [5.5, 3, 82, 78],
  [6, 2, 310, 66],
  [6.5, 3, 130, 52],
  [7, 2, 145, 34],
  [7.5, 3, 62, 70],
  // Friends
  [8, 1],
  [8.5, 3, 78, 72],
  [9, 2, 104, 70],
  [9.5, 3, 128, 72],
  [10, 1],
  [10.5, 3, 182, 72],
  [11, 2, 212, 70],
  [11.5, 3, 240, 72],
  [12, 2, 270, 70],
  [12.5, 3, 304, 72],
  // Robots, a thesis, Dori
  [13, 1],
  [13.5, 3, 104, 82],
  [14, 3, 305, 142],
  [14.5, 3, 140, 70],
  [15, 2, 70, 74],
  [15.5, 3, 100, 78],
  [16, 1],
  [16.5, 3, 158, 78],
  [17.5, 2, 170, 72],
  [18.25, 3, 170, 78],
  // The bank
  [19, 1],
  [19.5, 3, 74, 76],
  [20, 2, 150, 72],
  [20.5, 3, 128, 18],
  [21, 3, 124, 80],
  [21.5, 2, 160, 76],
  [22, 3, 352, 76],
  [22.5, 1],
  [23, 3, 172, 74],
  [23.5, 2, 150, 74],
  [24, 1],
  [24.5, 3, 160, 48],
  [25, 3, 120, 76],
  [25.5, 2, 180, 70],
  // Avaloq
  [26, 1],
  [26.5, 3, 96, 80],
  [27, 2, 152, 70],
  [27.5, 3, 206, 78],
  [28, 2, 270, 72],
  [28.5, 3, 334, 78],
  // The pier sinks, and Flipp comes up
  [29, 1],
  [29.5, 3, 308, 70],
  [30, 2, 90, 78],
  [30.5, 3, 98, 82],
  [31, 2, 84, 78],
  [31.5, 3, 98, 88],
  [32, 3, 42, 78],
  [32.5, 2, 90, 86],
  [33, 1],
  [33.5, 3, 98, 88],
  [34, 2, 92, 80],
  [34.5, 3, 98, 82],
  [35, 1],
  [35.5, 3, 98, 72],
  [36, 2, 100, 70],
  [36.5, 3, 94, 66],
  // Motif
  [37, 1],
  [37.5, 3, 232, 76],
  [38, 2, 250, 72],
  [38.5, 3, 274, 76],
  [39, 3, 80, 66],
  [39.5, 2, 262, 72],
  [40, 3, 270, 76],
  [40.5, 1],
  [41, 3, 268, 76],
  // Baubiber, MCO
  [42, 1],
  [42.5, 3, 190, 76],
  [43, 2, 230, 70],
  [43.5, 3, 252, 72],
  [44, 3, 62, 62],
  [44.5, 2, 250, 70],
  [45, 1],
  [45.5, 3, 326, 68],
  [46, 2, 330, 66],
  [46.5, 3, 60, 72],
  [47, 3, 225, 138],
  [47.5, 2, 330, 66],
  // Wondr
  [48, 1],
  [48.5, 3, 196, 78],
  [49, 2, 204, 72],
  [50, 3, 184, 78],
  [50.5, 2, 224, 50],
  [51, 3, 240, 36],
  [51.5, 1],
  [52, 3, 244, 68],
  [52.5, 2, 236, 72],
  [53, 3, 184, 78],
  [53.5, 3, 246, 68],
  [54, 1],
  [54.5, 2, 240, 70],
  // Everything at once: it does its own cutting
  [55, 1],
  [57.5, 2, 96, 60],
  [58, 2, 288, 60],
  [58.5, 1],
  // Horses
  [59.5, 2, 160, 70],
  [60, 3, 120, 60],
  [60.5, 3, 206, 72],
  [61, 2, 160, 74],
  [61.5, 1],
  // The beach takes its time, and then it doesn't
  [63, 2, 140, 60],
  [64, 3, 112, 28],
  [65, 2, 210, 70],
  [66, 3, 252, 76],
  [67, 1],
  [67.5, 3, 176, 74],
  [68, 2, 230, 72],
  [68.5, 3, 256, 76],
  // Surf
  [69, 1],
  [69.5, 3, 194, 76],
  [70, 2, 212, 72],
  [70.5, 3, 238, 68],
  [71, 1],
  [71.5, 3, 186, 74],
  [72, 2, 206, 86],
  [72.5, 3, 182, 94],
  [73, 3, 226, 76],
  [73.5, 2, 188, 58],
  [74, 1],
  [74.5, 3, 170, 24],
  [75, 2, 180, 44],
  [75.5, 3, 178, 70],
  [76, 1],
];

const at = (t) => SHOTS.findLast(([from]) => from <= t + 1e-6);
const hold = (x, high) => Math.max(0, Math.min(high, Math.round(x)));

const raw = `${out}/film.rgb`;
execFileSync(ffmpeg, [
  ...["-y", "-v", "error", "-i", `${films}/teaser-wide.mp4`],
  ...["-vf", `scale=${W}:${H}:flags=area`],
  ...["-f", "rawvideo", "-pix_fmt", "rgb24", raw],
]);
const size = W * H * 3;
const frame = Buffer.alloc(size);
const shot = Buffer.alloc(size);
const source = openSync(raw, "r");
const cut = `${out}/cut.rgb`;
const target = openSync(cut, "w");
for (let n = 0; readSync(source, frame, 0, size, n * size) === size; n++) {
  const [, close, x = 0, y = 0] = at(n / FPS);
  if (close === 1) {
    writeSync(target, frame);
    continue;
  }
  const [w, h] = [W / close, TALL / close];
  const left = hold(x - w / 2, W - w);
  // A bit above the middle, so the captions don't cover it.
  const top = hold(y - h * 0.42, TALL - h) + TOP;
  shot.fill(0);
  for (let j = 0; j < TALL; j++)
    for (let i = 0; i < W; i++) {
      const from =
        ((top + Math.floor(j / close)) * W + left + Math.floor(i / close)) * 3;
      frame.copy(shot, ((j + TOP) * W + i) * 3, from, from + 3);
    }
  writeSync(target, shot);
}
closeSync(source);
closeSync(target);
rmSync(raw);

/** The page's captions, as the film to share has them. */
const font = new URL("../public/fonts/VT323-Regular.ttf", import.meta.url)
  .pathname;
const said = captions.flatMap(({ from, to, lines }, n) =>
  lines.map((line, i) => {
    const file = `${out}/caption-${n}-${i}.txt`;
    writeFileSync(file, line);
    const y = 391 + (lines.length === 1 ? 36 : i * 71);
    // Every letter in this font is as wide as the next.
    const wide = Math.round(line.length * 28.8) + 20;
    const when = `enable='between(t,${from},${to - 0.001})'`;
    return [
      `drawbox=x=(iw-${wide})/2:y=${y}:w=${wide}:h=71:color=0xffd23f:t=fill:${when}`,
      `drawtext=fontfile=${font}:textfile=${file}:fontsize=72:fontcolor=0x1a0f2e:x=(w-text_w)/2:y=${y + 54}-ascent:${when}`,
    ].join(",");
  }),
);

// The settings the opening is made with too: see `film-intro.mjs`.
for (const { name, w, h, fps, crf, words } of [
  { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 26 },
  { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 27 },
  { name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 28, words: said },
])
  execFileSync(ffmpeg, [
    ...["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24"],
    ...["-s", `${W}x${H}`, "-r", String(FPS), "-i", cut, "-vf"],
    [
      `fps=${fps},scale=${w}:${h}:flags=neighbor`,
      ...(words ?? []),
      "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1",
    ].join(","),
    ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
    ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
    ...["-colorspace", "bt709", "-color_primaries", "bt709"],
    ...["-color_trc", "bt709", "-color_range", "tv"],
    ...["-video_track_timescale", "15360", `${out}/${name}.mp4`],
  ]);
rmSync(cut);
