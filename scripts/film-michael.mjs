// Moves Michael from the friends' line-up to Avaloq in the finished film, the
// way the game has it. Run it on the 79-second films (commit 2effba5), and give
// what comes out to `film-camera.mjs`, which cuts the teaser from it.
//
//   node scripts/film-michael.mjs <ffmpeg> <old films> <out>
//
// It works in game pixels: 384 by 200, each one a square of 5 or 3 in the film.
// Only the stretches with a change are encoded again, between two keyframes.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const [ffmpeg, old, out] = process.argv.slice(2);
if (!out) throw new Error("Usage: film-michael.mjs <ffmpeg> <old films> <out>");
mkdirSync(out, { recursive: true });

const W = 384;
const H = 200;
const FPS = 60;
const run = (args) =>
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", ...args], {
    maxBuffer: 2 ** 32,
  });

/** Frames from `from` to `to` in seconds, at the size the game draws them. It
 *  takes the middle of every pixel, where the colours haven't bled. */
function footage(from, to) {
  const count = Math.round((to - from) * FPS);
  const raw = run([
    ...["-ss", String(from), "-i", `${old}/teaser-wide.mp4`],
    ...["-frames:v", String(count), "-vf", `scale=${W}:${H}:flags=neighbor`],
    ...["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
  ]);
  return Array.from({ length: count }, (_, i) =>
    raw.subarray(i * W * H * 3, (i + 1) * W * H * 3),
  );
}
const at = (frame, x, y) => {
  const i = (y * W + x) * 3;
  return [frame[i], frame[i + 1], frame[i + 2]];
};
const apart = (a, b) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

/** Where he and his name are among the friends. */
const TAG = { x: 328, y: 62, w: 31, h: 10 };
const BODY = { x: 333, y: 73, w: 18, h: 49 };
/** His feet reach one row into the path. */
const PATH = 121;
const each = (box, visit) => {
  for (let y = box.y; y < box.y + box.h; y++)
    for (let x = box.x; x < box.x + box.w; x++) visit(x, y);
};

// ---------------------------------------------------- the evening without him

const FRIENDS = 7.5;
const friends = footage(FRIENDS, 13.5);
const frameAt = (t) => Math.round((t - FRIENDS) * FPS);

/** Columns nobody stands in, at the height of the names and below them. */
const free = (x, y) =>
  (x > 7 && x < 33) || (x > 360 && x < 376) || (y > 73 && x > 314 && x < 331);
const FAR = [61, 41, 109];
const NEAR = [42, 27, 84];
/** The colour seen most often. */
function usual(colours) {
  const votes = new Map();
  for (const colour of colours) {
    const key = colour.map((c) => c >> 3).join();
    const vote = votes.get(key) ?? { count: 0, sum: [0, 0, 0] };
    vote.count++;
    vote.sum = vote.sum.map((s, i) => s + colour[i]);
    votes.set(key, vote);
  }
  const best = [...votes.values()].sort((a, b) => b.count - a.count)[0];
  return best?.sum.map((s) => s / best.count);
}
/** Each row of the sky is a dither of two colours. */
const rows = Array.from({ length: PATH }, (_, y) => {
  if (y < TAG.y) return [];
  const seen = [];
  for (let f = frameAt(8.6); f < frameAt(11.9); f += 12)
    for (let x = 0; x < W; x++) {
      if (!free(x, y)) continue;
      const colour = at(friends[f], x, y);
      const hill = Math.min(apart(colour, FAR), apart(colour, NEAR)) < 30;
      const star = Math.min(...colour) > 150;
      if (!star && (y < 76 || !hill)) seen.push(colour);
    }
  const one = usual(seen);
  const two = one && usual(seen.filter((c) => apart(c, one) > 36));
  return [one, two].filter(Boolean);
});
/** The dither drifts with the camera and repeats every eight pixels, so the
 *  same frame has the right one in plenty of other places. */
function sky(frame, x, y) {
  const same = [];
  for (let i = x % 8; i < W; i += 8) {
    const colour = at(frame, i, y);
    if (rows[y].some((c) => apart(colour, c) < 30)) same.push(colour);
  }
  return usual(same) ?? rows[y][0] ?? FAR;
}
/** The top of the hills in a column, from the ground up. */
function ridge(frame, x) {
  let y = 119;
  while (
    y > 75 &&
    Math.min(...[FAR, NEAR].map((c) => apart(at(frame, x, y), c))) < 34
  )
    y--;
  return y + 1;
}
function foot(frame, x) {
  let y = 119;
  while (y > 75 && apart(at(frame, x, y), NEAR) < apart(at(frame, x, y), FAR))
    y--;
  return y + 1;
}
/** What's behind him: sky, then a far hill, then a near one. The hills are read
 *  on either side of him. When I run through there, they're where they were. */
const [LEFT, RIGHT] = [BODY.x - 3, BODY.x + BODY.w];
const hills = [];
for (const [f, frame] of friends.entries()) {
  const last = hills[f - 1];
  const read = [LEFT, RIGHT].flatMap((x) => [ridge(frame, x), foot(frame, x)]);
  const settled = last && f > frameAt(8.3);
  hills.push(
    settled
      ? read.map((y, i) => (Math.abs(y - last[i]) > 1 ? last[i] : y))
      : read,
  );
}
function behind(f) {
  const frame = friends[f];
  const [a, nearA, b, nearB] = hills[f];
  const between = (from, to, x) =>
    Math.round(from + ((to - from) * (x - LEFT)) / (RIGHT - LEFT));
  return (x, y) => {
    if (y === PATH) return at(frame, RIGHT, y);
    const top = between(a, b, x);
    if (y < top) return sky(frame, x, y);
    if (y === top) return at(frame, RIGHT, b);
    return y >= between(nearA, nearB, x) ? NEAR : at(frame, RIGHT, 104);
  };
}

// ----------------------------------------------------------------- Michael

/** What he wears, from `src/versions/game/figure.ts`. */
const LOOK = [
  "#e8a678",
  "#b5744f",
  "#5a3a28",
  "#ff7a2b",
  "#b8501a",
  "#2f3f8f",
  "#1d2860",
].map((hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)));
const nearest = (colour, all) =>
  all
    .map((c) => ({ c, off: apart(c, colour) }))
    .sort((a, b) => a.off - b.off)[0];

/** His pixels in one frame, his name included. */
function michael(frame) {
  const name = [];
  each(TAG, (x, y) => name.push([x, y, at(frame, x, y)]));
  const pixels = [];
  each(BODY, (x, y) => {
    const colour = at(frame, x, y);
    const back = [FAR, NEAR, at(frame, BODY.x - 1, y), ...(rows[y] ?? [])];
    const his = nearest(colour, LOOK);
    if (his.off < nearest(colour, back).off && his.off < 90)
      pixels.push([x, y, his.c]);
  });
  // Now and then a bit of the evening has one of his colours too.
  const near = (a, b) => Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 2;
  const whole = pixels.filter(([x, y]) => x > 339 && x < 345 && y === 90);
  for (const pixel of whole)
    for (const other of pixels)
      if (near(pixel, other) && !whole.includes(other)) whole.push(other);
  return [...name, ...whole];
}

// ----------------------------------------------------------------- changes

/** Frame in the film → the game pixels that change in it. */
const changes = new Map();
const change = (t, list) => changes.set(Math.round(t * FPS), list);

/** Scenes dissolve into each other pixel by pixel. True where a pixel is still,
 *  or already, the scene `mine`. */
const belongs = (now, mine, other, x, y) => {
  const colour = at(now, x, y);
  return apart(colour, at(mine, x, y)) <= apart(colour, at(other, x, y));
};
/** A scene starts and ends with a dissolve of a quarter of a second. Gives the
 *  scene's nearest whole frame, and the one from the scene next to it. */
const FADE = 15;
function fading(all, first, last, f) {
  if (f < first + FADE) return [all[first + FADE], all[first - 1]];
  if (f >= last) return [all[last - 1], all[last + FADE]];
  return null;
}

const [enter, leave] = [frameAt(8), frameAt(13)];
for (let f = enter; f < leave + FADE; f++) {
  const now = friends[f];
  const fade = fading(friends, enter, leave, f);
  const whole = f < enter + FADE ? enter + FADE : Math.min(f, leave - 1);
  const back = behind(whole);
  const list = [];
  const wipe = (x, y) => {
    if (!fade || belongs(now, ...fade, x, y)) list.push([x, y, back(x, y)]);
  };
  each(TAG, wipe);
  each(BODY, wipe);
  change(FRIENDS + f / FPS, list);
}

/** He stands at the end of the line, and puts his hand up as I get there. */
const AVALOQ = 25.5;
const avaloq = footage(AVALOQ, 29.5);
const SHIFT = 5;
const LATER = 28.15 - 11.75;
const [open, close] = [26, 29].map((t) => (t - AVALOQ) * FPS);
for (let f = open; f < close + FADE; f++) {
  const t = AVALOQ + f / FPS;
  const fade = fading(avaloq, open, close, f);
  const pose = friends[frameAt(Math.min(12.8, Math.max(8.6, t - LATER)))];
  const list = michael(pose)
    .map(([x, y, colour]) => [x + SHIFT, y, colour])
    .filter(([x, y]) => !fade || belongs(avaloq[f], ...fade, x, y));
  change(t, list);
}

// ------------------------------------------------------------------- films

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
/** Video levels, the way the film was made. */
const yuv = ([r, g, b]) => {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return [
    clamp(16 + (y * 219) / 255),
    clamp(128 + (((b - y) / 1.8556) * 224) / 255),
    clamp(128 + (((r - y) / 1.5748) * 224) / 255),
  ];
};
function paint(frame, w, h, size, list) {
  const [cw, ch] = [w / 2, h / 2];
  for (const [x, y, colour] of list) {
    const [luma, u, v] = yuv(colour);
    for (let j = y * size; j < (y + 1) * size; j++) {
      frame.fill(luma, j * w + x * size, j * w + (x + 1) * size);
      if (j % 2) continue;
      for (let i = x * size; i < (x + 1) * size; i++) {
        if (i % 2) continue;
        const spot = w * h + (j / 2) * cw + i / 2;
        frame[spot] = u;
        frame[spot + cw * ch] = v;
      }
    }
  }
}

// The same settings as the rest of the film, see `film-camera.mjs`. The numbers
// are the keyframes on either side of each change.
const films = [
  { name: "teaser-wide", size: 5, fps: 60, crf: 26, cuts: [6, 14, 24, 30] },
  { name: "teaser-small", size: 3, fps: 60, crf: 27, cuts: [6, 14, 24, 30] },
  {
    name: "andras-hejj-share",
    size: 3,
    fps: 30,
    crf: 28,
    cuts: [4, 16, 24, 32],
  },
];
for (const { name, size, fps, crf, cuts } of films) {
  const source = `${old}/${name}.mp4`;
  const [w, h] = [W * size, H * size];
  run([
    ...["-i", source, "-map", "0:v", "-c", "copy", "-f", "segment"],
    ...[
      "-segment_times",
      cuts.map((t) => t - 0.1).join(),
      "-reset_timestamps",
      "1",
    ],
    ...["-segment_format_options", "video_track_timescale=15360"],
    `${out}/${name}-%d.mp4`,
  ]);
  for (const part of [0, 1, 2, 3]) {
    const [from, to] = [cuts[part - 1] ?? 0, cuts[part]];
    const raw = run([
      ...["-i", `${out}/${name}-${part}.mp4`],
      ...["-f", "rawvideo", "-pix_fmt", "yuv420p", "-"],
    ]);
    const bytes = (w * h * 3) / 2;
    if (raw.length !== bytes * (to - from) * fps)
      throw new Error(`${name}: part ${part} isn't cut on its keyframes`);
    if (part % 2 === 0) continue;
    for (let i = 0; i < (to - from) * fps; i++) {
      const list = changes.get(Math.round((from + i / fps) * FPS));
      if (list)
        paint(raw.subarray(i * bytes, (i + 1) * bytes), w, h, size, list);
    }
    writeFileSync(`${out}/part.yuv`, raw);
    run([
      ...["-f", "rawvideo", "-pix_fmt", "yuv420p", "-s", `${w}x${h}`],
      ...["-r", String(fps), "-color_range", "tv", "-colorspace", "bt709"],
      ...["-i", `${out}/part.yuv`, "-vf", "setsar=1"],
      ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation"],
      ...["-crf", String(crf), "-g", "120", "-keyint_min", "12"],
      ...["-colorspace", "bt709", "-color_primaries", "bt709"],
      ...["-color_trc", "bt709", "-color_range", "tv"],
      ...["-video_track_timescale", "15360", `${out}/${name}-${part}.mp4`],
    ]);
  }
  const list = `${out}/${name}.txt`;
  writeFileSync(
    list,
    [0, 1, 2, 3, 4].map((i) => `file '${out}/${name}-${i}.mp4'`).join("\n"),
  );
  run([
    ...["-f", "concat", "-safe", "0", "-i", list, "-c", "copy"],
    ...["-video_track_timescale", "15360", `${out}/${name}.mp4`],
  ]);
}
