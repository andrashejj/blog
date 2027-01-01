// Cuts the teaser: thirty seconds out of the old seventy-nine-second film, with a
// camera on it and the score under it.
//
//   node scripts/film-camera.mjs <ffmpeg> <films> <score.wav> <out>
//
// The films are the ones `film-michael.mjs` made. The two for the page come from
// the widest one. The one to share gets the captions drawn in, and his name from
// its own film at the end, because there's no page to take over.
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
import { TITLE, captions } from "../src/versions/captions.ts";

const W = 384;
const H = 200;
const FPS = 60;
/** The footage, and what becomes of it. */
const FOOTAGE = 79;
const SECONDS = 30;
/** The picture sits between two black bars. */
const TOP = 16;
const TALL = 168;

/** `at` is where the cut is, `from` the second of footage it starts on. `path` is
 *  where the camera is: [seconds into the shot, how close, x, y], slow to start
 *  and slow to stop. x and y are the middle of the view, from the top left of
 *  the picture. People stand a little above the middle, so the captions stay
 *  off them. */
const WIDE = [1, W / 2, TALL / 2];
const SHOTS = [
  // Something large is asleep. Only then do you see where.
  {
    ...{ at: 0, from: 19.27 },
    path: [
      [0, 2.5, 168, 84],
      [1.5, 2.5, 160, 84],
      [3.7, ...WIDE],
    ],
  },
  // The same room, the same place, and only bones.
  { at: 4, from: 24, clean: 24.27, path: [[0, ...WIDE]] },
  // One ship down and the next one up, and the camera never notices the cut.
  {
    ...{ at: 6, from: 30.3 },
    path: [[0, 2.2, 88, 89]],
  },
  {
    ...{ at: 8, from: 34.1 },
    path: [
      [0, 2.2, 88, 89],
      [0.6, 2.2, 88, 89],
      [2, 1.7, 113, 84],
    ],
  },
  // Her.
  {
    ...{ at: 10, from: 16.9 },
    path: [
      [0, 1.5, 172, 84],
      [2, 2.4, 170, 89],
    ],
  },
  // Three times somebody's in a hurry. Along the friends at his pace.
  {
    ...{ at: 12, from: 9, steady: true },
    path: [
      [0, 2, 135, 86],
      [2, 2, 214, 86],
    ],
  },
  {
    ...{ at: 14, from: 39.3 },
    path: [
      [0, 1.9, 262, 86],
      [2, 2.2, 262, 88],
    ],
  },
  { at: 16, from: 59.27, path: [[0, ...WIDE]] },
  // Everything at once.
  { at: 18, from: 55, path: [[0, ...WIDE]] },
  // And then nobody's in a hurry.
  {
    ...{ at: 22, from: 66.4 },
    path: [
      [0, 1.5, 226, 84],
      [2, 2.2, 240, 88],
    ],
  },
  // He goes up, time stretches, and he doesn't come down. `slow` is when it
  // starts to, and the second of footage it ends on.
  {
    ...{ at: 24, from: 70.95, slow: { after: 2.8, to: 74.42 } },
    path: [
      [0, 1.9, 212, 84],
      [1.7, 1.9, 206, 106],
      [2.8, ...WIDE],
    ],
  },
  // The page has its own title here. This is for whoever reads on without it.
  { at: TITLE, from: 76, path: [[0, ...WIDE]] },
];
const shotAt = (t) => SHOTS.findLast(({ at }) => at <= t + 1e-6);

/** The second of footage that goes at `t`. Scenes melt into each other in the
 *  footage, so a shot that starts in a melt holds its first `clean` picture. */
function moment(t) {
  const { at, from, clean = 0, slow } = shotAt(t);
  const age = t - at;
  if (!slow || age < slow.after) return Math.max(clean, from + age);
  // Brakes from full speed down to whatever gets it there on the cut.
  const rest = TITLE - at - slow.after;
  const x = (age - slow.after) / rest;
  const way = slow.to - from - slow.after;
  return from + slow.after + rest * x + (way - rest) * x * x * (1.5 - x / 2);
}

/** Where the camera is. */
function camera(t) {
  const { at, path, steady } = shotAt(t);
  const age = t - at;
  const next = path.findIndex(([from]) => from > age);
  if (next < 1) return path.at(next ? -1 : 0).slice(1);
  const [a, b] = [path[next - 1], path[next]];
  const x = (age - a[0]) / (b[0] - a[0]);
  const ease = steady ? x : x * x * x * (x * (6 * x - 15) + 10);
  const close = a[1] * (b[1] / a[1]) ** ease;
  // Moving in looks steady when the place follows the size of the view.
  const share =
    a[1] === b[1] ? ease : (1 / close - 1 / a[1]) / (1 / b[1] - 1 / a[1]);
  return [close, ...[2, 3].map((i) => a[i] + (b[i] - a[i]) * share)];
}

/** The six strips slide in over the scene before them, dimmed. Here that's a
 *  different one than in the footage, so it's put behind them again. Where they
 *  are and when comes from `film-parallel.mjs`. */
function restage(film) {
  const size = W * H * 3;
  const before = Math.round(moment(18 - 1 / FPS) * FPS) * size;
  const wide = [57, 58, 74, 50, 60, 80];
  for (let n = 0; n < 1.5 * FPS; n++) {
    const to = (55 * FPS + n) * size;
    let x = 0;
    wide.forEach((w, i) => {
      const age = n / FPS - i * 0.25;
      const slide = (1 - Math.min(1, Math.max(0, age) / 0.13)) ** 2;
      const down = Math.round(slide * TALL) * (i % 2 ? 1 : -1);
      for (let y = 0; y < TALL; y++) {
        if (age >= 0 && y - down >= 0 && y - down < TALL) continue;
        const row = ((y + TOP) * W + x) * 3;
        for (let k = row; k < row + Math.min(w + 1, W - x) * 3; k++)
          film[to + k] = film[before + k] * 0.45;
      }
      x += w + 1;
    });
  }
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
  const out = new Uint8Array((to - from) * w * h * 3);
  for (let n = from; n < to; n++) {
    const source = Math.round(moment(n / fps) * FPS) * W * H * 3;
    const [close, x, y] = camera(n / fps);
    // All the way out it's the picture as filmed, black bars and all, because
    // they open when he jumps through the top one.
    const [top, high] = close === 1 ? [0, H] : [TOP, TALL];
    const tall = high * scale;
    const [vw, vh] = [W / close, high / close];
    const step = 1 / (close * scale);
    const across = lens(w, hold(x - vw / 2, W - vw), step);
    const down = lens(tall, hold(y - vh / 2, high - vh), step);
    let at = ((n - from) * h + top * scale) * w * 3;
    for (let j = 0; j < tall; j++) {
      const v = down.share[j];
      const upper = source + (hold(down.first[j], high - 1) + top) * W * 3;
      const lower = source + (hold(down.first[j] + 1, high - 1) + top) * W * 3;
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
  const [ffmpeg, films, score, out] = process.argv.slice(2);
  if (!out)
    throw new Error("Usage: film-camera.mjs <ffmpeg> <films> <score> <out>");
  mkdirSync(out, { recursive: true });
  const raw = `${out}/film.rgb`;
  execFileSync(ffmpeg, [
    ...["-y", "-v", "error", "-i", `${films}/teaser-wide.mp4`],
    ...["-vf", `scale=${W}:${H}:flags=area`],
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", raw],
  ]);
  const size = W * H * 3;
  const film = new Uint8Array(new SharedArrayBuffer(FOOTAGE * FPS * size));
  const file = openSync(raw, "r");
  for (let n = 0; n < FOOTAGE * FPS; n++)
    if (readSync(file, film, n * size, size, n * size) !== size)
      throw new Error(`The film stops at ${n / FPS} seconds`);
  closeSync(file);
  rmSync(raw);
  restage(film);

  const crew = Array.from(
    { length: Math.min(12, availableParallelism()) },
    () => new Worker(new URL(import.meta.url), { workerData: film }),
  );
  for (const { name, w, h, fps, crf, words = [] } of [
    { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 23 },
    { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 24 },
    {
      ...{ name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 25 },
      words: subtitles(out),
    },
  ]) {
    const encoder = spawn(
      ffmpeg,
      [
        ...["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24"],
        ...["-s", `${w}x${h}`, "-r", String(fps), "-i", "-", "-i", score],
        ...["-ss", "76", "-i", `${films}/andras-hejj-share.mp4`],
        "-filter_complex",
        [
          `[0:v]${[...words, "format=gbrp"].join(",")}[film]`,
          words.length
            ? `[2:v]setpts=PTS-STARTPTS+${TITLE}/TB[name];[film][name]overlay=format=gbrp:enable='gte(t,${TITLE - 0.01})':eof_action=repeat[all]`
            : "[film]null[all]",
          "[all]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[v]",
        ].join(";"),
        ...["-map", "[v]", "-map", "1:a", "-t", String(SECONDS)],
        ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
        ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
        ...["-colorspace", "bt709", "-color_primaries", "bt709"],
        ...["-color_trc", "bt709", "-color_range", "tv"],
        ...["-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
        `${out}/${name}.mp4`,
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
