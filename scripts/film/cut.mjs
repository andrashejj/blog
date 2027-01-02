// Cuts the film: puts a camera on what `shoot.mjs` filmed, and the score under
// it.
//
//   node scripts/film/cut.mjs <ffmpeg> <shot> <score.wav> <out>
//
// Two sizes for the page, which draws its own captions and title. The one to
// share has them drawn in, because there's no page to do it.
import { spawn } from "node:child_process";
import { once } from "node:events";
import {
  closeSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism } from "node:os";
import {
  Worker,
  isMainThread,
  parentPort,
  workerData,
} from "node:worker_threads";
import { SPEED, TITLE, captions } from "../../src/versions/captions.ts";

const W = 384;
const H = 200;
const FPS = 60;
const SIZE = W * H * 3;
/** The picture sits between two black bars. */
const TOP = 16;
const TALL = 168;

/** Where the camera is: how close, and the middle of what it sees. */
function camera(cameras, t) {
  const scene = cameras.findLast(({ at }) => at <= t + 1e-6);
  const path = scene.camera ?? [[0, 1, W / 2, H / 2]];
  const age = t - scene.at;
  const next = path.findIndex(([from]) => from > age);
  if (next < 1) return path.at(next ? -1 : 0).slice(1);
  const [a, b] = [path[next - 1], path[next]];
  const x = (age - a[0]) / (b[0] - a[0]);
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
function shoot({ film, cameras }, { w, h, fps, from, to }) {
  const scale = w / W;
  const tall = TALL * scale;
  const out = new Uint8Array((to - from) * w * h * 3);
  for (let n = from; n < to; n++) {
    const time = (n / fps) * SPEED;
    const source = Math.round(time * FPS) * SIZE;
    const [close, x, y] = camera(cameras, time);
    const [vw, vh] = [W / close, TALL / close];
    const step = 1 / (close * scale);
    const across = lens(w, hold(x - vw / 2, W - vw), step);
    const down = lens(tall, hold(y - TOP - vh / 2, TALL - vh), step);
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
  const font = new URL("../../public/fonts/VT323-Regular.ttf", import.meta.url)
    .pathname;
  return captions.flatMap(({ from, to, lines }, n) =>
    lines.map((line, i) => {
      const file = `${out}/caption-${n}-${i}.txt`;
      writeFileSync(file, line);
      const y = 537 - (lines.length - i) * 60;
      // Every letter in this font is as wide as the next.
      const wide = Math.round(line.length * 24) + 20;
      const when = `enable='between(t,${from},${to - 0.001})'`;
      return [
        `drawbox=x=(iw-${wide})/2:y=${y}:w=${wide}:h=60:color=0xffd23f:t=fill:${when}`,
        `drawtext=fontfile=${font}:textfile=${file}:fontsize=60:fontcolor=0x1a0f2e:x=(w-text_w)/2:y=${y + 46}-ascent:${when}`,
      ].join(",");
    }),
  );
}

async function main() {
  const [ffmpeg, shot, score, out] = process.argv.slice(2);
  if (!out) throw new Error("Usage: cut.mjs <ffmpeg> <shot> <score> <out>");
  mkdirSync(out, { recursive: true });
  const { cameras, fps: shotAt } = JSON.parse(
    readFileSync(`${shot}/camera.json`, "utf8"),
  );
  if (shotAt !== FPS) throw new Error(`Shoot it at ${FPS} pictures a second`);
  const pictures = statSync(`${shot}/film.rgb`).size / SIZE;
  const seconds = pictures / FPS / SPEED;
  const film = new Uint8Array(new SharedArrayBuffer(pictures * SIZE));
  const file = openSync(`${shot}/film.rgb`, "r");
  for (let n = 0; n < pictures; n++)
    readSync(file, film, n * SIZE, SIZE, n * SIZE);
  closeSync(file);

  const crew = Array.from(
    { length: Math.min(12, availableParallelism()) },
    () =>
      new Worker(new URL(import.meta.url), { workerData: { film, cameras } }),
  );
  for (const { name, w, h, fps, crf, words = [] } of [
    { name: "teaser-wide", w: 1920, h: 1000, fps: 60, crf: 25 },
    { name: "teaser-small", w: 1152, h: 600, fps: 60, crf: 25 },
    {
      ...{ name: "andras-hejj-share", w: 1152, h: 600, fps: 30, crf: 26 },
      words: subtitles(out),
    },
  ]) {
    const encoder = spawn(
      ffmpeg,
      [
        ...["-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24"],
        ...["-s", `${w}x${h}`, "-r", String(fps), "-i", "-", "-i", score],
        ...["-i", `${shot}/title.png`],
        "-filter_complex",
        [
          `[0:v]${[...words, "format=gbrp"].join(",")}[film]`,
          words.length
            ? `[film][2:v]overlay=format=gbrp:enable='gte(t,${TITLE - 0.01})'[all]`
            : "[film]null[all]",
          "[all]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1[v]",
        ].join(";"),
        ...["-map", "[v]", "-map", "1:a", "-t", String(seconds)],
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
    for (let from = 0; from < seconds * fps; from += some * crew.length) {
      const parts = crew.map(async (worker, i) => {
        const start = Math.min(seconds * fps, from + i * some);
        const to = Math.min(seconds * fps, start + some);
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
