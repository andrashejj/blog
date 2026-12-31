// Puts a camera on the film. Same story, same length, same words at the same
// times. The shots are long, and it only moves when it has a reason to.
//
//   node scripts/film-camera.mjs <ffmpeg> <films> <out>
//
// The films are the ones `film-michael.mjs` made. All three sizes come from the
// widest one, and the one to share gets the captions drawn in again. Run
// `film-intro.mjs` on what comes out.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import {
  closeSync,
  mkdirSync,
  openSync,
  readSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { captions } from "../src/versions/captions.ts";

const W = 384;
const H = 200;
const FPS = 60;
const SECONDS = 79;
/** The picture sits between two black bars. */
const TOP = 16;
const TALL = 168;

/** Every shot starts with a cut. After that it's [seconds, how close, x, y] from
 *  one place to the next, slow to start and slow to stop. x and y are the middle
 *  of the view, from the top left of the picture. People stand a little
 *  above the middle, so the captions stay off them. */
const WIDE = [1, W / 2, TALL / 2];
const SHOTS = [
  // Three countries, three postcards.
  [[0, ...WIDE]],
  [[3, ...WIDE]],
  [
    [5, ...WIDE],
    [8, 1.35, 142, 78],
  ],
  // Along the line of friends, at his pace.
  [
    [8, 2, 96, 86],
    [12.9, 2, 288, 86],
  ],
  [[13, ...WIDE]],
  // One take: the thesis, the café, her.
  [
    [15, ...WIDE],
    [16, ...WIDE],
    [18.6, 2.2, 170, 89],
  ],
  // The dinosaur gets the whole room, then we lean in to see if it's breathing.
  [
    [19, ...WIDE],
    [21, ...WIDE],
    [23.9, 2, 150, 84],
  ],
  // And then there's only a museum.
  [[24, ...WIDE]],
  [[26, ...WIDE]],
  // One take: down with the ship, and back up with the next one.
  [
    [29, ...WIDE],
    [30.5, ...WIDE],
    [33, 2.2, 100, 88],
    [34, 2.2, 100, 88],
    [36.9, ...WIDE],
  ],
  [[37, ...WIDE]],
  [[39, 2, 262, 86]],
  [[42, ...WIDE]],
  [[45, ...WIDE]],
  [[48, 2, 206, 85]],
  [[50, ...WIDE]],
  [[55, ...WIDE]],
  [[59, ...WIDE]],
  // The beach, then the people on it.
  [[62, ...WIDE]],
  [
    [65.7, ...WIDE],
    [68.9, 2.2, 240, 88],
  ],
  // In the water with them, then out to see how high he goes.
  [
    [69, 1.8, 212, 84],
    [72, 1.8, 206, 92],
    [73.8, ...WIDE],
  ],
];

/** In the film as it was, scenes melt into each other for a quarter of a second.
 *  That only works when nobody moves, so next to a close shot it's a clean cut:
 *  the first picture without the old scene in it, until the melt is over. */
const MELT = 0.25;
const CLEAN = [8, 13, 19, 42, 48, 69];
function moment(t) {
  const cut = CLEAN.find((from) => t >= from - 1e-6 && t < from + MELT);
  return cut === undefined ? t : cut + MELT + 1 / FPS;
}

/** Where the camera is. */
function camera(t) {
  const path = SHOTS.findLast(([[from]]) => from <= t + 1e-6);
  const next = path.findIndex(([from]) => from > t);
  if (next < 1) return path.at(-1).slice(1);
  const [a, b] = [path[next - 1], path[next]];
  const x = (t - a[0]) / (b[0] - a[0]);
  const ease = x * x * x * (x * (6 * x - 15) + 10);
  const close = a[1] * (b[1] / a[1]) ** ease;
  // Moving in looks steady when the place follows the size of the view.
  const share =
    a[1] === b[1] ? ease : (1 / close - 1 / a[1]) / (1 / b[1] - 1 / a[1]);
  return [close, ...[2, 3].map((i) => a[i] + (b[i] - a[i]) * share)];
}

/** Which two source pixels an output pixel sits on, and how much of the second.
 *  Pixels stay square and sharp, and only their edges blend. */
function lens(count, from, step) {
  const first = new Int32Array(count);
  const share = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const at = from + (i + 0.5) * step;
    const edge = Math.round(at);
    const mix = Math.max(0, Math.min(1, (at - edge) / step + 0.5));
    first[i] = edge - 1;
    share[i] = mix;
  }
  return { first, share };
}

const hold = (x, high) => Math.max(0, Math.min(high, x));
/** Some pictures of the film, `w` by `h`. */
function shoot(film, { w, h, fps, from, to }) {
  const scale = w / W;
  const tall = TALL * scale;
  const out = new Uint8Array((to - from) * w * h * 3);
  for (let n = from; n < to; n++) {
    const source = Math.round(moment(n / fps) * FPS) * W * H * 3;
    const [close, x, y] = camera(n / fps);
    const [vw, vh] = [W / close, TALL / close];
    const step = 1 / (close * scale);
    const across = lens(w, hold(x - vw / 2, W - vw), step);
    const down = lens(tall, hold(y - vh / 2, TALL - vh), step);
    let at = ((n - from) * h + TOP * scale) * w * 3;
    for (let j = 0; j < tall; j++) {
      const v = down.share[j];
      const upper = source + (hold(down.first[j], TALL - 1) + TOP) * W * 3;
      const lower = source + (hold(down.first[j] + 1, TALL - 1) + TOP) * W * 3;
      for (let i = 0; i < w; i++) {
        const u = across.share[i];
        const l = hold(across.first[i], W - 1) * 3;
        const r = hold(across.first[i] + 1, W - 1) * 3;
        for (let c = 0; c < 3; c++) {
          const a = film[upper + l + c] * (1 - u) + film[upper + r + c] * u;
          const b = film[lower + l + c] * (1 - u) + film[lower + r + c] * u;
          out[at++] = a * (1 - v) + b * v + 0.5;
        }
      }
    }
  }
  return out;
}

/** The page's captions, for the film to share, as ffmpeg filters. */
function subtitles(out) {
  const font = new URL("../public/fonts/VT323-Regular.ttf", import.meta.url)
    .pathname;
  return captions.flatMap(({ from, to, lines }, n) =>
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
}

async function main() {
  const [ffmpeg, films, out] = process.argv.slice(2);
  if (!out) throw new Error("Usage: film-camera.mjs <ffmpeg> <films> <out>");
  mkdirSync(out, { recursive: true });
  const raw = `${out}/film.rgb`;
  execFileSync(ffmpeg, [
    ...["-y", "-v", "error", "-i", `${films}/teaser-wide.mp4`],
    ...["-vf", `scale=${W}:${H}:flags=area`],
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", raw],
  ]);
  const size = W * H * 3;
  const film = new Uint8Array(new SharedArrayBuffer(SECONDS * FPS * size));
  const file = openSync(raw, "r");
  for (let n = 0; n < SECONDS * FPS; n++)
    if (readSync(file, film, n * size, size, n * size) !== size)
      throw new Error(`The film stops at ${n / FPS} seconds`);
  closeSync(file);
  rmSync(raw);

  const crew = Array.from(
    { length: Math.min(12, availableParallelism()) },
    () => new Worker(new URL(import.meta.url), { workerData: film }),
  );
  // The settings the opening is made with too: see `film-intro.mjs`.
  for (const { name, w, h, fps, crf, words = [] } of [
    { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 26 },
    { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 27 },
    {
      ...{ name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 28 },
      words: subtitles(out),
    },
  ]) {
    const encoder = spawn(
      ffmpeg,
      [
        ...["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24"],
        ...["-s", `${w}x${h}`, "-r", String(fps), "-i", "-", "-vf"],
        [
          ...words,
          "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1",
        ].join(","),
        ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
        ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
        ...["-colorspace", "bt709", "-color_primaries", "bt709"],
        ...["-color_trc", "bt709", "-color_range", "tv"],
        ...["-video_track_timescale", "15360", `${out}/${name}.mp4`],
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const done = once(encoder, "close");
    // Everybody takes the next few pictures, and they go in in order.
    const some = 10;
    for (let from = 0; from < SECONDS * fps; from += some * crew.length) {
      const parts = crew.map(async (worker, i) => {
        const start = Math.min(SECONDS * fps, from + i * some);
        const to = Math.min(SECONDS * fps, start + some);
        worker.postMessage({ w, h, fps, from: start, to });
        return (await once(worker, "message"))[0];
      });
      for (const part of await Promise.all(parts))
        if (!encoder.stdin.write(part)) await once(encoder.stdin, "drain");
    }
    encoder.stdin.end();
    const [code] = await done;
    if (code) throw new Error(`ffmpeg stopped with ${code} on ${name}`);
  }
  for (const worker of crew) worker.terminate();
}

if (isMainThread) await main();
else
  parentPort.on("message", (job) => {
    const part = shoot(workerData, job);
    parentPort.postMessage(part, [part.buffer]);
  });
