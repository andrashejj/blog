// The film, scene by scene: one idea that starts on a napkin, goes around the
// world and comes back with wings. It's drawn with the game's own people and
// places, 384 by 200, with a black bar above and below. `shoot.mjs` films it and
// `cut.mjs` puts the camera, the music and the captions on.
//
// Every scene gets the seconds since its own start. It runs at 120 beats a
// minute and every scene starts on a beat, so things land on halves of a second.
import * as people from "../../src/versions/game/figure";
import type { Look, Pose } from "../../src/versions/game/figure";
import { mountain, sunset } from "../../src/versions/game/level";
import {
  type Ctx,
  arcRow,
  dither,
  limb,
  rect,
  seeded,
  sign,
} from "../../src/versions/game/pixels";

export const W = 384;
export const TOP = 16;
export const END = 184;
/** Where people stand. The captions go below. */
export const F = 136;

const { figure } = people;
export const big = (look: Look, scale = 1.4): Look => ({
  ...look,
  scale: (look.scale ?? 1) * scale,
});
export const me = people.andras;
/** The client whose idea it is. */
const client: Look = {
  skin: "#c98a5e",
  skinFar: "#96603d",
  hair: "#2a1624",
  shirt: "#ff7a2b",
  shirtFar: "#b8501a",
  shorts: "#4a2a5c",
  shortsFar: "#341c42",
  long: true,
  scale: 0.96,
};
export const disc = (
  ctx: Ctx,
  colour: string,
  x: number,
  y: number,
  r: number,
) => {
  for (let j = -r; j <= r; j++)
    rect(ctx, colour, x - arcRow(r, j), y + j, arcRow(r, j) * 2, 1);
};
/** Light, as loose dots that thin out from the middle. */
const glow = (
  ctx: Ctx,
  colour: string,
  x: number,
  y: number,
  w: number,
  h: number,
  strength = 0.8,
) => {
  const rand = seeded(99);
  for (let j = -h; j <= h; j++)
    for (let i = -w; i <= w; i++)
      if (
        (i + j) % 2 === 0 &&
        Math.hypot(i / w, j / h) < strength * (0.35 + 0.65 * rand())
      )
        rect(ctx, colour, x + i, y + j, 1, 1);
};
// ------------------------------------------------------------- moving things

const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** From 0 to 1 between two moments, slow at both ends. */
const ease = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
/** Shows up, a bit too big at first. */
const pop = (t: number, from: number) => {
  const x = clamp((t - from) / 0.3);
  return x ? 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2 : 0;
};
/** Up and down again on every beat. */
const hop = (t: number, high: number) =>
  Math.abs(Math.sin(t * 2 * Math.PI)) * high;
const between = (a: number, b: number, k: number) => a + (b - a) * k;
export function blend(a: Pose, b: Pose, k: number): Pose {
  const two = (key: "thighs" | "shins" | "arms" | "hands") =>
    [0, 1].map((i) => between(a[key][i], b[key][i], k)) as [number, number];
  return {
    lean: between(a.lean, b.lean, k),
    thighs: two("thighs"),
    shins: two("shins"),
    arms: two("arms"),
    hands: two("hands"),
    lift: between(a.lift ?? 0, b.lift ?? 0, k),
  };
}
/** Talking with both hands. `from` is so they don't all do it in step. */
const chatter = (pose: Pose, t: number, much = 1, from = 0): Pose => ({
  ...pose,
  lean: pose.lean + Math.sin(t * 3.1 + from) * 0.03 * much,
  arms: [
    pose.arms[0] + Math.sin(t * 5.3 + from) * 0.22 * much,
    pose.arms[1] + Math.sin(t * 4.1 + from + 1) * 0.2 * much,
  ],
  hands: [
    pose.hands[0] + Math.sin(t * 6.7 + from) * 0.4 * much,
    pose.hands[1] + Math.sin(t * 5.9 + from + 2) * 0.35 * much,
  ],
});
const sets = new Map<string, HTMLCanvasElement>();
/** What never moves gets painted once. */
function backdrop(ctx: Ctx, name: string, paint: (ctx: Ctx) => void) {
  let set = sets.get(name);
  if (!set) {
    set = document.createElement("canvas");
    set.width = W;
    set.height = 200;
    paint(set.getContext("2d") as Ctx);
    sets.set(name, set);
  }
  ctx.drawImage(set, 0, 0);
}
/** Something that's only there for a while, and rises into place. */
const rising = (ctx: Ctx, t: number, from: number, paint: () => void) => {
  if (t < from) return;
  ctx.save();
  ctx.translate(0, Math.round(5 * (1 - ease(t, from, from + 0.15))));
  paint();
  ctx.restore();
};
/** Bits of paper, for when it works. */
function confetti(ctx: Ctx, t: number, many: number) {
  if (t < 0) return;
  const rand = seeded(73);
  for (let i = 0; i < many; i++) {
    const [x, speed, late] = [rand() * W, 26 + rand() * 40, rand() * 2.4];
    const age = t - late;
    if (age < 0) continue;
    const y = TOP - 4 + age * speed;
    if (y > END) continue;
    rect(
      ctx,
      ["#ffd23f", "#6fe3d0", "#ffffff", "#ff7f96"][i % 4],
      x + Math.sin(age * 3 + i) * 6,
      y,
      2 + (i % 2),
      1 + Math.round(Math.abs(Math.sin(age * 7 + i)) * 2),
    );
  }
}
const wide = (text: string, size: number) => (text.length * 4 - 1) * size;

export function bubble(
  ctx: Ctx,
  lines: string[],
  x: number,
  y: number,
  tail: number,
  { size = 1, ink = "#1a0f2e", paper = "#ffffff", rim = "#1a0f2e" } = {},
) {
  const w = Math.max(...lines.map((line) => wide(line, size))) + 6 + size * 4;
  const h = lines.length * size * 7 - size * 2 + 4 + size * 4;
  const left = Math.round(x - w / 2);
  rect(ctx, rim, left, y - 1, w, h + 2);
  rect(ctx, rim, left - 1, y, w + 2, h);
  for (let j = 0; j < 7; j++) rect(ctx, rim, tail - 1, y + h + j, 8 - j, 1);
  rect(ctx, paper, left, y, w, h);
  for (let j = 0; j < 5; j++) rect(ctx, paper, tail, y + h + j, 5 - j, 1);
  lines.forEach((line, i) => {
    sign(
      ctx,
      ink,
      line,
      x - wide(line, size) / 2,
      y + 2 + size * 2 + i * size * 7,
      size,
    );
  });
}

/** A swivel chair, from the side. */
function chair(ctx: Ctx, x: number, dir: 1 | -1, colour = "#3a3560") {
  rect(ctx, colour, dir > 0 ? x - 11 : x + 6, F - 46, 5, 32);
  rect(ctx, colour, x - 10, F - 18, 20, 5);
  rect(ctx, "#17142c", x - 1, F - 13, 3, 10);
  rect(ctx, "#17142c", x - 9, F - 3, 19, 3);
}

// ------------------------------------------------- the people it meets

const person = (
  skin: string,
  skinFar: string,
  hair: string,
  shirt: string,
  shirtFar: string,
  more: Partial<Look> = {},
): Look => ({
  skin,
  skinFar,
  hair,
  shirt,
  shirtFar,
  shorts: "#3a3f6f",
  shortsFar: "#282c50",
  ...more,
});
const india: Look[] = [
  person("#b0744a", "#7f5032", "#1a1016", "#e0457b", "#a32a5b", {
    long: true,
    scale: 0.95,
  }),
  person("#9a6240", "#6e442a", "#1a1016", "#6fe3d0", "#3fa598", {
    beard: true,
  }),
  person("#b87e54", "#875838", "#2a1a1a", "#ffd23f", "#c99a1e"),
  person("#a66c46", "#784c2e", "#1a1016", "#c79bff", "#8f68c4", {
    long: true,
    scale: 0.93,
  }),
];
const america = person("#7a4a30", "#57331f", "#1a1016", "#7bd13c", "#549428");
const europe = person("#f0b48a", "#bd7f58", "#c9803a", "#5b8cff", "#3c62bd", {
  long: true,
  scale: 0.95,
});
const apac = person("#eebc90", "#bb8a62", "#15101c", "#ffffff", "#b9c3dc");

const reach: Pose = {
  ...people.idle(0),
  lean: 0.12,
  arms: [2.3, 2.1],
  hands: [2.5, 2.3],
};
const point: Pose = {
  ...people.idle(0),
  lean: 0.1,
  arms: [-0.2, 1.7],
  hands: [0.5, 1.95],
};
const talk: Pose = {
  ...people.sit(0),
  lean: 0.26,
  arms: [1.0, 1.35],
  hands: [1.5, 2.2],
};

// --------------------------------------------------------- the idea

const INK = "#1a0f2e";
type Parts = {
  wings?: number;
  /** How big they are, from 0 to 1. */
  wheels?: number;
  lamp?: number;
  face?: "awake" | "asleep";
  /** 1 is wings up, -1 is down. */
  flap?: number;
  /** The lamp's on. */
  lit?: boolean;
};

/** One wing, from where it joins. */
function wing(
  ctx: Ctx,
  x: number,
  y: number,
  k: number,
  dir: 1 | -1,
  flap = 1,
) {
  for (let i = 0; i < 13 * k; i++) {
    const t = i / (13 * k);
    const top = y - t * 9 * k * flap;
    const deep = (8 - 4 * t) * k;
    const at = dir > 0 ? x + i : x - i - 1;
    rect(ctx, INK, at, top - 1, 1, deep + 2);
    rect(ctx, "#ffffff", at, top, 1, deep);
    rect(ctx, "#b9c9ee", at, top + deep * 0.65, 1, deep * 0.35);
  }
}
/** The idea, once it's real: a box, with what everyone added to it. */
export function thing(
  ctx: Ctx,
  x: number,
  base: number,
  k: number,
  parts: Parts,
) {
  const s = Math.round(18 * k);
  const { wings = 0, wheels = 0, lamp = 0, flap = 1, face } = parts;
  const y = base - Math.round(3 * k * wheels);
  if (wings > 0) wing(ctx, x - s / 2, y - s * 0.5, k, -1, flap);
  if (wings > 1) wing(ctx, x + s / 2, y - s * 0.5, k, 1, flap);
  if (lamp) {
    const r = Math.round(2.6 * k * lamp);
    const high = 7 * k * Math.min(1, lamp);
    rect(ctx, INK, x - k / 2, y - s - high, Math.max(1, k), high);
    if (parts.lit) glow(ctx, "#ff9aa8", x, y - s - high, r * 3, r * 3, 0.9);
    disc(ctx, INK, x, y - s - high, r + 1);
    disc(ctx, parts.lit ? "#ffb3bd" : "#ff5f7a", x, y - s - high, r);
  }
  if (wheels)
    for (const at of [-5, 5]) {
      disc(ctx, INK, x + at * k, base - 3 * k, Math.round(3.4 * k * wheels));
      disc(
        ctx,
        "#6fe3d0",
        x + at * k,
        base - 3 * k,
        Math.round(1.5 * k * wheels),
      );
    }
  rect(ctx, INK, x - s / 2 - 1, y - s - 1, s + 2, s + 2);
  rect(ctx, "#ffd23f", x - s / 2, y - s, s, s);
  rect(ctx, "#fff6c8", x - s / 2, y - s, s, 2 * k);
  rect(ctx, "#e09a1c", x - s / 2, y - 2 * k, s, 2 * k);
  if (!face) return;
  const awake = face === "awake";
  for (const at of [-5, 3])
    if (awake) rect(ctx, INK, x + at * k, y - 13 * k, 2 * k, 3.4 * k);
    else rect(ctx, INK, x + (at - 0.5) * k, y - 10.6 * k, 3 * k, k);
  rect(ctx, INK, x - 3 * k, y - 6 * k, 6 * k, 1.4 * k);
  for (const at of [-4, 3]) rect(ctx, INK, x + at * k, y - 7.4 * k, k, 1.4 * k);
}
export const EVERYTHING: Parts = {
  wings: 2,
  wheels: 1,
  lamp: 1,
  face: "awake",
};
const blinks = (t: number) => t % 2.6 < 0.12;
/** Up in the air. */
const flying = (t: number): Parts => ({
  ...EVERYTHING,
  flap: 0.1 + Math.sin(t * 17) * 1.1,
  lit: t % 1 < 0.25,
  face: blinks(t) ? "asleep" : "awake",
});
/** In the order a hand would draw it. */
const BOX = [
  [-9, -17, -9, 0],
  [-9, 0, 9, -1],
  [9, -1, 8, -18],
  [8, -18, -9, -17],
  [-4, -12, -4, -9],
  [3, -12, 3, -9],
  [-4, -6, 0, -4],
  [0, -4, 4, -6],
];
const WINGS = [1, -1].flatMap((d) => [
  [d * 9, -10, d * 21, -20],
  [d * 21, -20, d * 21, -13],
  [d * 21, -13, d * 9, -5],
]);
/** The same thing as a drawing, as far as it's done. Says where the pen is. */
function sketch(
  ctx: Ctx,
  x: number,
  base: number,
  k: number,
  lines: number[][],
  done: number,
  ink = INK,
  flap = 1,
) {
  const long = lines.map(([a, b, c, d]) => Math.hypot(c - a, d - b) + 3);
  let left = done * long.reduce((a, b) => a + b);
  let tip = [x + lines[0][0] * k, base + lines[0][1] * k];
  // The tips of the wings are what moves.
  const up = (u: number, v: number) =>
    base + (v + (Math.abs(u) > 20 ? (1 - flap) * 7 : 0)) * k;
  for (const [i, [a, b, c, d]] of lines.entries()) {
    if (left <= 0) break;
    const share = Math.min(1, left / (long[i] - 3));
    left -= long[i];
    tip = [x + between(a, c, share) * k, between(up(a, b), up(c, d), share)];
    limb(ctx, ink, x + a * k, up(a, b), tip[0], tip[1], k > 2 ? 2 : 1);
  }
  return tip;
}
/** A pen at work, and the hand it's in, from wherever the arm left off. */
function pen(
  ctx: Ctx,
  [x, y]: number[],
  skin: string,
  [hx, hy]: readonly [number, number],
  side: 1 | -1,
) {
  limb(ctx, skin, hx, hy, x + side * 6, y - 5, 4);
  limb(ctx, INK, x, y, x + side, y - 2, 1);
  limb(ctx, "#e0457b", x + side * 2, y - 3, x + side * 7, y - 13, 2);
  rect(ctx, skin, x + side * 5 - 3, y - 9, 6, 6);
}
/** The napkin, folded. */
function plane(ctx: Ctx, x: number, y: number, k = 1, climb = 0) {
  for (let i = 0; i < 22 * k; i++) {
    const t = i / (22 * k);
    const at = y + i * climb;
    rect(ctx, INK, x - i, at - 1 - t * 9 * k, 1, 2 + t * 14 * k);
    rect(ctx, "#ffffff", x - i, at - t * 9 * k, 1, t * 8 * k + 1);
    rect(ctx, "#ffd98a", x - i, at - t * k, 1, t * 5 * k);
  }
}

// --------------------------------------------------------- the conversation

/** Gabled houses by the water, somewhere in Europe. */
function oldTown(ctx: Ctx, base: number) {
  const rand = seeded(17);
  const walls = ["#7a3f78", "#5f3a80", "#93496f", "#4f3478"];
  for (let x = -6, i = 0; x < W; i++) {
    const w = 26 + rand() * 16;
    const h = 34 + rand() * 20;
    rect(ctx, walls[i % 4], x, base - h, w, h);
    for (let j = 0; j < w / 2; j++)
      rect(ctx, "#3a1d52", x + j - 1, base - h - j * 0.8, w - j * 2 + 2, 1);
    for (let wy = base - h + 6; wy < base - 8; wy += 11)
      for (let wx = x + 5; wx < x + w - 6; wx += 9)
        rect(ctx, rand() < 0.6 ? "#ffd98a" : "#341a50", wx, wy, 4, 6);
    x += w;
  }
  rect(ctx, "#4a2a68", 184, base - 82, 16, 82);
  for (let j = 0; j < 24; j++)
    rect(ctx, "#2f8f86", 192 - j * 0.34, base - 106 + j, j * 0.68 + 1, 1);
  disc(ctx, "#ffe9b0", 192, base - 70, 5);
  limb(ctx, INK, 192, base - 70, 192, base - 73, 1);
  limb(ctx, INK, 192, base - 70, 194, base - 69, 1);
}

function theTalk(ctx: Ctx, t: number) {
  backdrop(ctx, "talk", (c) => {
    dither(c, 0, TOP, W, 96, ["#2a1668", "#6a2c90", "#c84a86", "#ff9a5a"]);
    oldTown(c, 112);
    dither(c, 0, 112, W, END - 112, ["#5a3468", "#2c1a44"]);
    glow(c, "#ffb07a", 192, 96, 74, 44, 0.9);
    for (const x of [124, 262]) {
      rect(c, "#3a1d3a", x - 15, 126, 30, 4);
      for (const at of [-12, 9]) rect(c, "#3a1d3a", x + at, 130, 3, 32);
    }
  });
  // Lights over the terrace, in a bit of wind.
  for (let i = 0; i < W; i++) {
    const sway = Math.sin(t * 1.3 + i / 90) * 1.5;
    const y = 24 + (10 + sway) * Math.sin(((i % 128) / 128) * Math.PI);
    rect(ctx, "#241040", i, y, 1, 1);
    if (i % 16 === 8) {
      const dim = Math.sin(t * 2 + i * 1.7) < -0.8;
      rect(ctx, dim ? "#d08a2e" : "#ffb52e", i - 1, y + 1, 4, 4);
      rect(ctx, "#fff6c8", i, y + 2, 2, 2);
    }
  }
  // First there's a pen. Then you see whose, and then they can't stop.
  const done = clamp((t - 0.4) / 2.6);
  const gone = ease(t, 6.9, 7.3);
  const hers = t > 3.4 && t < 5 ? 1 : 0.35;
  const his = t > 4.9 ? 1 : 0.3;
  figure(ctx, big(me, 2), chatter(talk, t, his), 124, 160, 1);
  const draws: Pose = {
    ...talk,
    lean: 0.36,
    arms: [1.25, 0.8],
    hands: [1.5 + Math.sin(t * 9) * 0.12, 1.5],
  };
  const tells: Pose = {
    ...talk,
    lean: 0.26,
    arms: [1.1, 0.8],
    hands: [2.0, 1.5],
  };
  const look = blend(
    blend(draws, chatter(tells, t, hers, 2), ease(t, 3, 3.4)),
    people.cheer(0),
    ease(t, 7, 7.4) * 0.5,
  );
  const wrist = figure(ctx, big(client, 2), { ...look, lift: 0 }, 262, 160, -1);
  rect(ctx, "#a8502e", 156, 118, 74, 4);
  rect(ctx, "#ffd9a8", 156, 117, 74, 2);
  rect(ctx, "#5a2a30", 190, 122, 5, 40);
  for (const x of [160, 218]) {
    rect(ctx, "#ffffff", x, 109, 7, 8);
    for (let i = 0; i < 3; i++)
      rect(
        ctx,
        "#ffe2c8",
        x + 3 + Math.sin(t * 3 + i * 2 + x) * 1.5,
        106 - ((t * 6 + i * 4) % 12),
        1,
        2,
      );
  }
  // The napkin they can't leave alone, until it takes off.
  if (gone < 1) {
    const s = 1 - gone;
    const [w, h] = [38 * between(0.5, 1, s), 33 * s];
    rect(ctx, "#ffffff", 192 - w / 2, 117 - h - gone * 20, w, h);
    rect(ctx, "#d8cfe8", 192 + w / 2 - 2, 119 - h - gone * 20, 2, h - 2);
    const tip = sketch(ctx, 192, 117 - 4 * s - gone * 20, 1.35 * s, BOX, done);
    if (t < 3.3) pen(ctx, tip, client.skin, wrist, 1);
  } else {
    const k = t - 7.3;
    const x = 200 + k * 60 + k * k * 300;
    plane(ctx, x, 92 - k * 50 - k * k * 90, 1.2, 0.5);
  }
  const over = t > 6.8;
  if (!over)
    rising(ctx, t, 3.5, () =>
      bubble(ctx, ["WHAT IF IT", "JUST..."], 312, 34, 282, { size: 2 }),
    );
  if (!over)
    rising(ctx, t, 5, () =>
      bubble(ctx, ["YES!", "AND THEN..."], 66, 38, 92, { size: 2 }),
    );
}

// --------------------------------------------------------- around the world

export function theWorld(ctx: Ctx, t: number, box = false) {
  const rand = seeded(31);
  // The world turns under it, from Europe to India and on.
  const turn = between(26, -32, clamp(t / 6));
  backdrop(ctx, "space", (c) =>
    dither(c, 0, TOP, W, END - TOP, ["#070620", "#1a1250", "#45247c"]),
  );
  for (let i = 0; i < 110; i++) {
    const x = (rand() * W + turn * (0.4 + (i % 3) * 0.3) + W) % W;
    rect(ctx, "#e8e0ff", x, TOP + rand() * 150, 1, 1);
  }
  const [cx, cy, r] = [192, 276, 170];
  for (let j = -r; j < END - cy; j++) {
    const half = arcRow(r, j);
    rect(ctx, "#6fb8ff", cx - half - 2, cy + j, half * 2 + 4, 1);
    rect(ctx, "#1f6fc8", cx - half, cy + j, half * 2, 1);
  }
  const spin = (turn * Math.PI) / 180;
  for (let j = -r; j < END - cy; j++)
    for (let i = -Math.floor(arcRow(r, j)); i < arcRow(r, j); i++) {
      const a = Math.atan2(i, -j) - spin;
      const d = Math.hypot(i, j);
      const n = Math.sin(a * 19 + 1.2) + Math.sin(d / 9 + a * 11) * 0.55;
      if (n > 0.25)
        rect(ctx, n > 0.5 ? "#35b06a" : "#1f8a6a", cx + i, cy + j, 1, 1);
      if (d > r - 3)
        rect(ctx, n > 0.1 ? "#7be08a" : "#8fd4ff", cx + i, cy + j, 1, 1);
    }
  const at = (deg: number, up: number) => {
    const a = (deg * Math.PI) / 180;
    return [cx + Math.sin(a) * (r + up), cy - Math.cos(a) * (r + up)];
  };
  // It starts over Europe and gets a little ahead.
  const ahead = between(-14, 12, ease(t, 0, 5));
  const stand = (
    place: number,
    look: Look,
    label: string,
    extra?: (c: Ctx) => void,
  ) => {
    const deg = place + turn;
    const small = document.createElement("canvas");
    small.width = 120;
    small.height = 90;
    const c = small.getContext("2d") as Ctx;
    extra?.(c);
    // They see it coming, and they jump when it's over them.
    const off = deg - ahead;
    const near = clamp(1.5 - Math.abs(off) / 14);
    const pose = blend(
      people.wave(t + place),
      people.cheer(t + place / 9),
      near,
    );
    figure(c, big(look, 1.15), pose, 60, 80, off > 0 ? -1 : 1);
    const [x, y] = at(deg, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(small, -60, -79);
    ctx.restore();
    const [lx, ly] = at(deg, 64);
    const w = wide(label, 1) + 8;
    rect(ctx, INK, lx - w / 2, ly - 5, w, 11);
    sign(ctx, "#ffd23f", label, lx - w / 2 + 4, ly - 2);
  };
  stand(-48, america, "AMERICA");
  stand(-24, client, "EUROPE");
  stand(24, india[0], "INDIA");
  stand(48, apac, "APAC");
  stand(0, me, "TAMARIN", (c) => {
    limb(c, "#8a5a3a", 34, 80, 38, 46, 3);
    for (const a of [-2.9, -2.3, -1.5, -0.8, -0.2])
      for (let i = 0; i < 17; i++)
        rect(
          c,
          i % 3 ? "#2fa860" : "#7be08a",
          38 + Math.cos(a) * i,
          45 + Math.sin(a) * i * 0.6 + (i * i) / 30,
          2,
          3,
        );
  });
  const high = (deg: number) => 79 + Math.sin(deg / 7 + t) * 2;
  for (let n = 1; n < 24; n++) {
    const deg = ahead - 6 - n * 2.2 - ((t * 30) % 2.2);
    const [x, y] = at(deg, high(deg));
    if (y > TOP + 1 && n < t * 14) rect(ctx, "#ffd98a", x, y, 3, 1);
  }
  const [px, py] = at(ahead, high(ahead));
  if (box) thing(ctx, px + 12, py + 14, 1.2, flying(t));
  else
    plane(ctx, px + 12, py + 2, 1.2, -Math.sin((ahead * Math.PI) / 180) * 0.6);
}

// --------------------------------------------------------- India

function theTeam(ctx: Ctx, t: number) {
  backdrop(ctx, "india", (ctx) => {
    rect(ctx, "#b8503e", 0, TOP, W, F - TOP);
    rect(ctx, "#d06a48", 0, TOP, W, 8);
    // Morning, and the city's already going.
    dither(ctx, 12, 32, 150, 78, ["#5aa0e8", "#a8c8f0", "#ffd8a0", "#ffb070"]);
    disc(ctx, "#fff6c8", 128, 80, 13);
    const rand = seeded(44);
    for (let x = 12; x < 158; x += 19) {
      const h = 18 + rand() * 34;
      rect(ctx, x % 2 ? "#7a86b8" : "#96789e", x, 110 - h, 16, h);
      for (let y = 114 - h; y < 106; y += 6)
        for (let i = 2; i < 14; i += 4) rect(ctx, "#ffe6b0", x + i, y, 2, 3);
    }
    for (const [x, tall] of [
      [32, 40],
      [98, 34],
      [150, 46],
    ]) {
      limb(ctx, "#5a3a30", x, 110, x + 2, 110 - tall, 2);
      for (const a of [-2.9, -2.2, -1.5, -0.9, -0.2])
        for (let i = 0; i < 13; i++)
          rect(
            ctx,
            "#1f7a50",
            x + 2 + Math.cos(a) * i,
            110 - tall + Math.sin(a) * i * 0.6 + (i * i) / 24,
            2,
            2,
          );
    }
    for (const x of [9, 86, 162]) rect(ctx, "#6a2a34", x, 29, 3, 84);
    for (const y of [29, 110]) rect(ctx, "#6a2a34", 9, y, 156, 3);
    rect(ctx, "#6a2a34", 86, TOP, 2, 10);
    dither(ctx, 0, F, W, END - F, ["#8a4038", "#4d2438"]);
    rect(ctx, "#6a2a34", 0, F - 3, W, 3);
    rect(ctx, INK, 230, 32, 112, 72);
    rect(ctx, "#ffffff", 232, 34, 108, 68);
    rect(ctx, "#c8c4d8", 232, 102, 108, 3);
    rect(ctx, INK, 346, 48, 36, 34);
    dither(ctx, 348, 50, 32, 28, ["#6fd0f0", "#a8e8d8", "#ffe0a0"]);
    rect(ctx, INK, 362, 82, 4, 50);
    rect(ctx, INK, 352, 131, 24, 3);
  });
  // A fan, always.
  const blade = Math.abs(Math.cos(t * 9)) * 25;
  rect(ctx, "#6a2a34", 87 - blade, 26, blade * 2, 2);
  rect(ctx, "#8a4a40", 81, 25, 12, 5);

  // It comes in through the window and unfolds on the board.
  const WIN = 4.5;
  const won = ease(t, WIN, WIN + 0.25);
  const landed = t - 1;
  const party = (t > 6 ? hop(t, 2) : 0) * won;
  if (landed > 0) {
    const k = 2.2 * Math.min(1.08, pop(t, 1));
    sketch(ctx, 286, 94 - party, k, BOX, 1, "#3a3f6f");
  }
  const wings = clamp((t - 2.7) / 1.7);
  const flap = t > 5 ? Math.cos((t - 5) * 2 * Math.PI) : 1;
  const tip = sketch(
    ctx,
    ...([286, 94 - party, 2.2, WINGS, wings, "#e0457b", flap] as const),
  );
  if (t > WIN) sign(ctx, "#e0457b", "+ WINGS!", 236, 38, 1);

  // She's the one with the pen, and steps over to reach the other side.
  const drawing = t > 2.7 && t < WIN;
  const aim = clamp((94 - tip[1]) / 60);
  const draws: Pose = {
    ...people.idle(t),
    lean: 0.12,
    arms: [1.3 + aim * 1.3, -0.3],
    hands: [1.5 + aim * 1.3, 0.3],
  };
  const waits = chatter({ ...people.idle(t), arms: [0.9, -0.3] }, t, 0.8);
  const wrist = figure(
    ctx,
    big(india[0], 1.65),
    blend(blend(waits, draws, ease(t, 2.3, 2.6)), people.cheer(t), won),
    // To the far wing first, then back to this one.
    between(222, 310, ease(t, 2.3, 2.7) - ease(t, 3.4, 3.7)),
    F + 2,
    1,
  );
  if (drawing) pen(ctx, tip, india[0].skin, wrist, -1);

  ctx.save();
  ctx.beginPath();
  ctx.rect(348, 50, 32, 28);
  ctx.clip();
  figure(
    ctx,
    big(me, 1.5),
    blend({ ...people.wave(t), arms: [0.6, 0.1] }, people.cheer(t), won),
    364,
    between(122, 128, won),
    -1,
  );
  ctx.restore();

  const sat = { ...chatter(people.sit(t), t, 0.5), lean: 0.15 };
  const clapping: Pose = {
    ...people.sit(t),
    arms: [1.9, 1.7],
    hands: [2.4 + Math.sin(t * 16) * 0.3, 2.3],
  };
  figure(ctx, big(india[1], 1.55), blend(sat, clapping, won), 48, F, 1);
  const watches = { ...people.idle(t + 1), lean: 0.08 };
  figure(
    ctx,
    big(india[2], 1.6),
    blend(watches, people.cheer(t + 0.2), won),
    104,
    F + 1,
    1,
  );
  figure(
    ctx,
    big(india[3], 1.6),
    blend(
      chatter({ ...people.idle(t), arms: [0.4, 0.9] }, t, t < 2 ? 1 : 0.3, 3),
      people.cheer(t + 0.35),
      won,
    ),
    158,
    F + 1,
    1,
  );
  rect(ctx, "#6a2a34", 36, F - 15, 26, 4);
  for (const x of [38, 57]) rect(ctx, "#6a2a34", x, F - 11, 3, 11);
  rect(ctx, "#ffd9a8", 66, 112, 30, 3);
  rect(ctx, "#8a4a40", 66, 115, 30, 2);
  rect(ctx, "#8a4a40", 79, 117, 4, F - 117);
  for (const x of [71, 84]) {
    rect(ctx, "#e8f4ff", x, 105, 5, 7);
    rect(ctx, "#b8703a", x, 107, 5, 5);
    for (let i = 0; i < 2; i++)
      rect(
        ctx,
        "#ffffff",
        x + 2 + Math.sin(t * 3 + i * 2 + x) * 1.5,
        103 - ((t * 6 + i * 5) % 10),
        1,
        2,
      );
  }
  if (landed < 0) {
    const k = clamp(t);
    plane(
      ctx,
      between(20, 282, k),
      58 - Math.sin(k * Math.PI) * 14 + k * 14,
      1.2 + k * 0.5,
      between(-0.3, 0.3, k) * -1,
    );
  }
  if (t < 3.3)
    rising(ctx, t, 1.75, () =>
      bubble(ctx, ["IT SHOULD", "FLY!"], 186, 25, 206, { size: 2 }),
    );
}

// --------------------------------------------------------- everybody adds

function theRelay(ctx: Ctx, t: number) {
  const label = (ctx: Ctx, text: string, x: number) => {
    const w = wide(text, 1) + 8;
    rect(ctx, INK, x, 22, w, 11);
    sign(ctx, "#ffd23f", text, x + 4, 25);
  };
  const desk = (ctx: Ctx, x: number, w: number, top: string, side: string) => {
    rect(ctx, top, x, 112, w, 4);
    rect(ctx, side, x, 116, w, 3);
    for (const at of [x + 3, x + w - 6]) rect(ctx, side, at, 119, 3, F - 119);
  };
  // Each slides in on a bar, and a second later there's something new on it.
  const pane = (
    n: number,
    left: number,
    spot: [number, number, number, 1 | -1],
    look: Look,
    parts: Parts,
    added: Parts,
    paint: (ctx: Ctx) => void,
  ) => {
    const age = t - n * 2;
    if (age < 0) return;
    const away = (1 - clamp(age / 0.25)) ** 2 * (END - TOP);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, TOP, 126, END - TOP);
    ctx.clip();
    ctx.translate(0, Math.round(n % 2 ? away : -away));
    backdrop(ctx, `relay-${n}`, paint);
    const [desk, man, k, dir] = spot;
    const party = ease(t, 6, 6.2);
    const size = pop(age, 1);
    const jump = age > 1 ? Math.sin(clamp((age - 1) / 0.5) * Math.PI) * 9 : 0;
    const now: Parts = { ...parts };
    if (added.wheels) now.wheels = size;
    if (added.lamp) now.lamp = size;
    if (added.face && age > 1) now.face = blinks(t + 1) ? "asleep" : "awake";
    now.flap = party || jump ? Math.cos(t * 4 * Math.PI) : 1;
    now.lit = Boolean(now.lamp) && (age < 1.6 || t % 1 < 0.25);
    thing(ctx, desk, 112 - jump - hop(t, 5) * party, 1.5, now);
    if (age > 1 && age < 1.5)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const far = 20 + (age - 1) * 44;
        rect(
          ctx,
          i % 2 ? "#ffffff" : "#ffe27a",
          desk + Math.cos(a) * far,
          96 - jump + Math.sin(a) * far * 0.8,
          2,
          2,
        );
      }
    const busy: Pose = {
      ...point,
      lean: 0.2,
      arms: [-0.2, 1.5 + Math.sin(age * 14) * 0.12],
      hands: [0.5, 1.8 + Math.sin(age * 17) * 0.2],
    };
    const proud = blend(people.idle(t), people.cheer(t + n / 3), 1);
    figure(
      ctx,
      big(look, k),
      blend(
        blend(busy, people.cheer(age), ease(age, 1, 1.15)),
        age > 2 && !party ? people.idle(t + n) : proud,
        ease(age, 1.8, 2.1),
      ),
      man,
      F,
      dir,
    );
    ctx.restore();
  };
  // America, late.
  pane(0, 0, [88, 36, 1.6, 1], america, { wings: 2 }, { wheels: 1 }, (ctx) => {
    const rand = seeded(61);
    dither(ctx, 0, TOP, 126, F - TOP, ["#0a0a38", "#2a1c6a", "#7a3a8a"]);
    for (let x = 0; x < 126; x += 17) {
      const h = 44 + rand() * 46;
      rect(ctx, "#171244", x, F - h, 15, h);
      for (let y = F - h + 4; y < F - 4; y += 6)
        for (let i = 2; i < 13; i += 4)
          if (rand() < 0.5) rect(ctx, "#ffd98a", x + i, y, 2, 3);
      if (x % 3 === 1) rect(ctx, "#171244", x + 7, F - h - 10, 1, 10);
    }
    dither(ctx, 0, F, 126, END - F, ["#3a2c68", "#1a1440"]);
    desk(ctx, 56, 60, "#c98a5a", "#7a4a3a");
    label(ctx, "AMERICA", 6);
  });
  // Europe, at lunch, with snow on the mountains.
  pane(
    1,
    129,
    [168, 224, 1.6, -1],
    europe,
    { wings: 2, wheels: 1 },
    { lamp: 1 },
    (ctx) => {
      dither(ctx, 129, TOP, 126, F - TOP, ["#3f8fe0", "#8cc4f4", "#d8ecf8"]);
      for (let i = 0; i < 126; i++) {
        const h =
          36 + 24 * Math.abs(Math.sin(i / 19 + 0.6)) + 5 * Math.sin(i / 4);
        rect(ctx, "#6a7ab8", 129 + i, 112 - h, 1, h);
        rect(ctx, "#ffffff", 129 + i, 112 - h, 1, 10 + (i % 4) * 2);
      }
      dither(ctx, 129, 104, 126, 32, ["#4fc06a", "#2f9a5a"]);
      dither(ctx, 129, F, 126, END - F, ["#2f8a52", "#1a5a44"]);
      desk(ctx, 139, 60, "#ffffff", "#9aa8cc");
      label(ctx, "EUROPE", 135);
    },
  );
  // APAC, with the signs coming on.
  pane(
    2,
    258,
    [342, 290, 1.6, 1],
    apac,
    { wings: 2, wheels: 1, lamp: 1 },
    { face: "awake" },
    (ctx) => {
      const rand = seeded(67);
      dither(ctx, 258, TOP, 126, F - TOP, ["#3a1468", "#a82e8a", "#ff8a6a"]);
      for (let x = 258, i = 0; x < 384; x += 22, i++) {
        const h = 62 + rand() * 34;
        rect(ctx, "#2a1050", x, F - h, 20, h);
        rect(
          ctx,
          ["#ff5fa0", "#4fe0e0", "#ffd23f"][i % 3],
          x + 3,
          F - h + 6,
          5,
          26,
        );
        for (let j = 0; j < 4; j++)
          rect(ctx, "#2a1050", x + 4, F - h + 9 + j * 6, 3, 2);
        for (let y = F - h + 6; y < F - 6; y += 7)
          rect(ctx, "#ffb0c8", x + 12, y, 5, 3);
      }
      dither(ctx, 258, F, 126, END - F, ["#4a1c5c", "#220f3a"]);
      desk(ctx, 308, 66, "#e0708a", "#7a2a5a");
      label(ctx, "APAC", 264);
    },
  );
}

// --------------------------------------------------------- the night shift

function robot(
  ctx: Ctx,
  x: number,
  y: number,
  dir: 1 | -1,
  arms: "up" | "out" | "down",
  colour = "#8fb8d8",
  /** How far into a swing of the hammer, from 0 to 1. */
  swing?: number,
) {
  const dark = "#4a6a92";
  for (const at of [-4, 2]) {
    rect(ctx, dark, x + at, y - 6, 3, 5);
    rect(ctx, "#2a3a5c", x + at - 1, y - 2, 5, 2);
  }
  rect(ctx, colour, x - 6, y - 18, 13, 12);
  rect(ctx, "#d5ecff", x - 6, y - 18, 13, 1);
  rect(ctx, "#ffd23f", x - 2, y - 14, 4, 3);
  rect(ctx, colour, x - 5, y - 28, 11, 9);
  rect(ctx, "#101a34", x - 4 + (dir > 0 ? 2 : 0), y - 26, 7, 4);
  for (const e of [0, 4])
    rect(ctx, "#7dffd8", x - 4 + (dir > 0 ? 3 : 0) + e, y - 25, 2, 2);
  rect(ctx, dark, x, y - 32, 1, 4);
  rect(ctx, "#ff5f7a", x - 1, y - 34, 3, 3);
  if (swing !== undefined) {
    const a = between(2.5, 1.2, swing) * dir;
    const [sx, sy] = [x + 6 * dir, y - 16];
    const [hx, hy] = [sx + Math.sin(a) * 11, sy + Math.cos(a) * 11];
    limb(ctx, dark, sx, sy, hx, hy, 2);
    const [nx, ny] = [hx + Math.sin(a) * 6, hy + Math.cos(a) * 6];
    limb(ctx, "#c9a67a", hx, hy, nx, ny, 1);
    limb(
      ctx,
      "#e8f0ff",
      nx - Math.cos(a) * 3,
      ny + 2,
      nx + Math.cos(a) * 3,
      ny - 2,
      3,
    );
    return;
  }
  for (const s of [-1, 1]) {
    const sx = x + (s > 0 ? 7 : -7);
    if (arms === "up") limb(ctx, dark, sx, y - 16, sx + s, y - 31, 2);
    if (arms === "down") limb(ctx, dark, sx, y - 16, sx + s, y - 8, 2);
    if (arms === "out") limb(ctx, dark, sx, y - 15, sx + dir * 9, y - 14, 2);
  }
}

const DAWN = [
  [70, 48, 140],
  [150, 74, 158],
  [224, 104, 140],
  [255, 158, 112],
  [255, 208, 128],
];
const grain = (() => {
  const rand = seeded(21);
  return Float32Array.from({ length: W * (F - TOP) * 2 }, rand);
})();
function theBuild(ctx: Ctx, t: number) {
  // One night, from the left to the right of the picture and then all of it.
  backdrop(ctx, "night", (c) => {
    dither(c, 0, TOP, W, F - TOP, ["#070620", "#120e42", "#2a1c6a", "#47307e"]);
    const rand = seeded(22);
    for (let i = 0; i < 90; i++)
      rect(c, "#cfd0ff", rand() * W, TOP + rand() * 70, 1, 1);
  });
  const moon = 42 + t * 4;
  disc(ctx, "#fff3cf", 44 - t * 2, moon, 11);
  disc(ctx, "#0f0c3c", 49 - t * 2, moon - 3, 10);
  const image = ctx.getImageData(0, TOP, W, F - TOP);
  const edge = between(400, 110, clamp((t - 0.5) / 7));
  for (let j = 0; j < F - TOP; j++)
    for (let i = Math.max(0, Math.ceil(edge)); i < W; i++) {
      const n = (j * W + i) * 2;
      if (grain[n] > ((i - edge) / 150) ** 1.4) continue;
      const v = (j / (F - TOP)) * 4 + grain[n + 1] - 0.5;
      image.data.set(DAWN[Math.round(clamp(v / 4) * 4)], (j * W + i) * 4);
    }
  ctx.putImageData(image, 0, TOP);
  disc(ctx, "#fff0b0", 374, between(F + 26, F - 8, ease(t, 2, 8)), 22);
  backdrop(ctx, "yard", (c) => {
    dither(c, 0, F, W, END - F, ["#2a1f58", "#150f34"]);
    rect(c, "#5a4a98", 0, F, W, 2);
    glow(c, "#3f6a9a", 92, 96, 42, 34, 0.9);
    chair(c, 66, 1, "#3c3470");
  });
  figure(
    ctx,
    big(me, 1.45),
    {
      ...people.sit(0),
      lean: 0.16,
      arms: [0.9, 0.8],
      hands: [1.6 + Math.sin(t * 23) * 0.13, 1.5 + Math.sin(t * 19) * 0.13],
    },
    66,
    F,
    1,
  );
  rect(ctx, "#8a5638", 80, 110, 44, 4);
  for (const x of [84, 117]) rect(ctx, "#5a3626", x, 114, 3, F - 114);
  rect(ctx, "#b9c6e8", 92, 107, 17, 3);
  limb(ctx, "#b9c6e8", 109, 107, 114, 91, 2);
  limb(ctx, "#7dffd8", 107, 105, 111, 92, 1);
  rect(ctx, "#ffffff", 118, 105, 4, 5);

  // The idea, twice as tall as they are. The last wing goes on at seven.
  const px = 206;
  const ON = 7;
  const on = t >= ON;
  const party = ease(t, ON, ON + 0.2);
  const shake = on ? Math.sin(clamp((t - ON) / 0.4) * Math.PI) * 5 : 0;
  rect(ctx, "#6a5aa8", px - 46, F - 4, 92, 4);
  glow(ctx, "#c98a4a", px, F - 34, 66, 52, 0.85);
  for (const x of [250, 292]) rect(ctx, "#a98a6a", x, 64, 2, F - 64);
  for (const y of [98, 66]) rect(ctx, "#c9a67a", 246, y, 52, 3);
  limb(ctx, "#a98a6a", 251, 132, 292, 100, 1);
  thing(ctx, px, F - 4 - shake, 3, {
    wings: on ? 2 : 1,
    wheels: 1,
    lamp: ease(t, 3, 3.2),
    lit: t > 3 && t % 1 < 0.25,
    face: t > ON + 0.5 ? "awake" : "asleep",
    flap: on ? Math.cos((t - ON) * 4 * Math.PI) : 1,
  });
  // Hammers land on the beat.
  const beat = (late: number) => {
    const x = (t * 2 + late) % 1;
    return x < 0.6
      ? 0.5 - Math.cos((x / 0.6) * Math.PI) / 2
      : 1 - (x - 0.6) / 0.4;
  };
  const sparks = (x: number, y: number, late: number) => {
    const age = ((t * 2 + late + 0.4) % 1) / 2;
    if (age > 0.2 || on) return;
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.3;
      rect(
        ctx,
        i % 2 ? "#ffffff" : "#ffe27a",
        x + Math.cos(a) * (3 + age * 60),
        y + Math.sin(a) * (3 + age * 50),
        1 + (i % 2),
        1 + (i % 2),
      );
    }
  };
  const busy = (late: number) => (on ? undefined : beat(late));
  const bounce = (n: number) => hop(t + n * 0.13, 4) * party;
  robot(ctx, 262, 66 - bounce(1), -1, on ? "up" : "down");
  robot(ctx, 280, 98 - bounce(2), -1, "up", "#a8d8c8", busy(0.5));
  robot(ctx, 152, F - bounce(3), 1, "up", "#a8d8c8", busy(0));
  sparks(168, F - 20, 0);
  sparks(262, 84, 0.5);
  if (!on) {
    // On a rope, down and over to where it goes.
    const k = ease(t, 4.5, ON);
    const wx = between(268, px + 27, k);
    const wy = between(44, F - 4 - 9 - 27, k) + Math.sin(t * 3) * (1 - k) * 2;
    limb(ctx, "#e8dcc0", wx + 16, TOP, wx + 16, wy - 10, 1);
    wing(ctx, wx, wy, 3, 1);
  }
  const helps = (from: number): Pose => ({
    ...reach,
    lean: 0.12 + Math.sin(t * 2 + from) * 0.04,
    arms: [2.3 + Math.sin(t * 4 + from) * 0.15, 2.1],
    hands: [2.5 + Math.sin(t * 5 + from) * 0.2, 2.3],
  });
  figure(
    ctx,
    big(india[0], 1.4),
    blend(helps(0), people.cheer(t), party),
    320,
    F,
    -1,
  );
  figure(
    ctx,
    big(america, 1.4),
    blend(chatter(point, t, 0.7), people.cheer(t + 0.3), party),
    348,
    F,
    -1,
  );
  robot(ctx, 373, F - bounce(4), -1, "up", "#d8b8e8", busy(0.25));
}

// --------------------------------------------------------- the face

/** Where it is, once it flies. */
function flight(t: number) {
  const come = 1 - ease(t, 2, 2.9);
  // Every now and then it can't help itself.
  const a = ease(t, 4.9, 6.3) * Math.PI * 2;
  return [
    302 + Math.sin(t * 1.7) * 7 - Math.sin(a) * 40 - come * 70,
    114 + Math.sin(t * 2.6) * 5 - (1 - Math.cos(a)) * 17 + come * come * 130,
  ];
}
function theFace(ctx: Ctx, t: number) {
  const WOW = 2;
  backdrop(ctx, "face", (ctx) =>
    dither(ctx, 0, TOP, W, END - TOP, [
      "#3a1a6c",
      "#8a2f8a",
      "#e05a7a",
      "#ff9a5a",
    ]),
  );
  if (t < WOW) {
    ctx.globalAlpha = 0.55;
    rect(ctx, "#12082c", 0, TOP, W, END - TOP);
    ctx.globalAlpha = 1;
  } else
    backdrop(ctx, "face-glow", (c) =>
      glow(c, "#ffc27a", 150, 92, 150, 84, 0.95),
    );
  const x = 132;
  const { skin, skinFar: dark, hair } = client;
  const lit = "#e8ac78";
  backdrop(ctx, "her", (ctx) => {
    // Hair behind, shoulders, neck.
    rect(ctx, hair, x - 42, 46, 84, 96);
    rect(ctx, hair, x - 47, 62, 94, 74);
    for (let j = 0; j < 50; j++)
      rect(
        ctx,
        client.shirt,
        x - Math.min(72, 38 + j * 3),
        134 + j,
        Math.min(144, 76 + j * 6),
        1,
      );
    rect(ctx, dark, x - 13, 116, 26, 20);
    for (let j = 0; j < 10; j++)
      rect(ctx, dark, x - 13 + j, 134 + j, 26 - j * 2, 1);
    // The face, lit from the right, where it is.
    rect(ctx, skin, x - 31, 42, 62, 66);
    rect(ctx, skin, x - 27, 108, 54, 7);
    rect(ctx, skin, x - 20, 115, 40, 5);
    rect(ctx, lit, x + 23, 54, 8, 52);
    rect(ctx, lit, x + 18, 108, 9, 5);
    // Fringe.
    rect(ctx, hair, x - 36, 28, 72, 18);
    rect(ctx, hair, x - 28, 23, 56, 6);
    for (let i = 0; i < 64; i++)
      rect(ctx, hair, x - 32 + i, 44, 1, 15 - Math.abs(i - 42) * 0.33);
    rect(ctx, "#57304a", x - 14, 28, 30, 3);
  });
  // Waiting. Then it flies, and there's no hiding it.
  const wow = ease(t, WOW, WOW + 0.14);
  const blink =
    (t > 0.8 && t < 0.92) || (t > 3.9 && t < 4.02) || (t > 6.8 && t < 6.9);
  const [fx, fy] = flight(t);
  const to = t < WOW ? [3, 2] : [(fx - 250) / 14, (fy - 90) / 9];
  const lx = Math.round(Math.max(1, Math.min(6, to[0])));
  const ly = Math.round(Math.max(-2, Math.min(3, to[1])));
  for (const e of [-22, 7]) {
    const shut = Math.round(between(4, 0, wow));
    if (blink) rect(ctx, hair, x + e, 74, 16, 2);
    else {
      rect(ctx, "#ffffff", x + e, 66 + shut, 16, 14 - shut);
      rect(ctx, "#ffffff", x + e + 2, 64 + shut, 12, 18 - shut);
      rect(ctx, "#4a2618", x + e + lx, 67 + ly, 10, 12);
      rect(ctx, "#140a12", x + e + lx + 3, 69 + ly, 5, 7);
      rect(ctx, t < WOW ? "#ffffff" : "#ffd23f", x + e + lx + 5, 68 + ly, 3, 3);
      rect(ctx, skin, x + e, 62, 16, shut);
      rect(ctx, hair, x + e - 1, 62 + shut, 18, 2);
    }
    const brow = Math.round(between(55, 53, wow));
    rect(ctx, hair, x + e, brow - (e > 0 ? 1 : 0), 16, 3);
    if (wow > 0.5) rect(ctx, "#e88a72", x + (e > 0 ? 17 : -29), 85, 12, 5);
  }
  rect(ctx, dark, x - 1, 82, 7, 3);
  rect(ctx, lit, x + 2, 74, 3, 8);
  if (wow < 0.3) {
    rect(ctx, "#6a1a34", x - 7, 98, 14, 2);
    rect(ctx, "#6a1a34", x + 7, 97, 3, 2);
  } else if (wow < 0.8) {
    rect(ctx, "#6a1a34", x - 8, 93, 16, 12);
    rect(ctx, "#ffffff", x - 6, 93, 12, 3);
  } else {
    rect(ctx, "#6a1a34", x - 17, 91, 34, 7);
    rect(ctx, "#6a1a34", x - 14, 98, 28, 6);
    rect(ctx, "#6a1a34", x - 9, 104, 18, 3);
    rect(ctx, "#ffffff", x - 15, 91, 30, 5);
    rect(ctx, "#ff7f86", x - 7, 101, 14, 4);
    rect(ctx, "#6a1a34", x - 19, 89, 4, 3);
    rect(ctx, "#6a1a34", x + 15, 89, 4, 3);
  }
  if (t < WOW) return;
  confetti(ctx, t - WOW, 110);
  for (let n = 2; n < 34; n++) {
    const then = t - n * 0.025;
    if (then < WOW) break;
    const [x1, y1] = flight(then);
    if (n % 2) rect(ctx, "#fff6c8", x1, y1 - 20, 2, 2);
  }
  thing(ctx, fx, fy, 2.5, flying(t));
}

// --------------------------------------------------------- the house

/** Bobo, in his helmet. */
function beaver(ctx: Ctx, x: number, base: number, t: number) {
  // The tail goes on the beat.
  rect(ctx, "#5a3626", x + 7, base - 8 - (t % 1 < 0.5 ? 2 : 0), 11, 6);
  rect(ctx, "#8a5638", x - 8, base - 22, 17, 21);
  rect(ctx, "#c98d5a", x - 7, base - 15, 9, 12);
  rect(ctx, "#8a5638", x - 9, base - 33, 16, 13);
  rect(ctx, "#c98d5a", x - 11, base - 26, 9, 6);
  rect(ctx, INK, x - 12, base - 27, 4, 3);
  rect(ctx, "#ffffff", x - 9, base - 20, 4, 4);
  rect(ctx, INK, x - 5, base - 30, 2, 3);
  rect(ctx, "#ffd23f", x - 9, base - 38, 17, 6);
  rect(ctx, "#e09a1c", x - 12, base - 33, 21, 2);
  for (const at of [-8, 2]) rect(ctx, "#5a3626", x + at, base - 2, 6, 2);
}

export function theHouse(ctx: Ctx, t: number) {
  const OFF = 6.5;
  /** Him, in the middle of something, until he hears about the waves. */
  const busy = (n: number, pose: Pose, x: number, base: number) => {
    const age = t - OFF - ((n * 2) % 6) * 0.07;
    if (age < 0) {
      const ear = ease(t, 6.1, 6.3);
      const now = chatter(pose, t, t % 4 < 2 === n % 2 > 0 ? 1 : 0.35, n);
      figure(
        ctx,
        big(me, k),
        blend(now, people.idle(t), ear),
        x,
        base,
        ear > 0.5 && n !== 5 ? -1 : 1,
      );
    } else
      figure(ctx, big(me, k), people.run(age * 2.4), x - age * 95, base, -1);
  };
  const guest = (
    n: number,
    look: Look,
    pose: Pose,
    x: number,
    base: number,
  ) => {
    const alone = ease(t, OFF + 0.3, OFF + 0.5);
    const now = chatter(pose, t, t % 4 < 2 === n % 2 > 0 ? 0.35 : 1, n + 3);
    figure(
      ctx,
      big(look, k),
      blend(now, people.wave(t + n), alone),
      x,
      base,
      -1,
    );
  };
  const [w, h] = [128, 60];
  const room = (
    i: number,
    name: string,
    wall: string,
    floor: string,
    ink: string,
    paint: (x: number, base: number) => void,
  ) => {
    const x = (i % 3) * w;
    const y = TOP + Math.floor(i / 3) * h;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    rect(ctx, wall, x, y, w, h);
    rect(ctx, floor, x, y + h - 6, w, 6);
    paint(x, y + h - 6);
    const lw = wide(name, 1) + 8;
    rect(ctx, INK, x + 4, y + 5, lw, 11);
    sign(ctx, ink, name, x + 8, y + 8);
    ctx.restore();
  };
  const k = 1.05;
  const chat: Pose = {
    ...people.idle(0),
    lean: 0.08,
    arms: [0.3, 1.1],
    hands: [0.9, 1.9],
  };
  const listen: Pose = {
    ...people.idle(0),
    lean: 0.06,
    arms: [0.2, 0.5],
    hands: [0.5, 1.6],
  };
  rect(ctx, "#1a0f2e", 0, TOP, W, END - TOP);
  room(0, "MOTIF", "#1f5a6a", "#123a48", "#8ff0d0", (left, b) => {
    const x = left + 8;
    rect(ctx, INK, x + 44, b - 46, 40, 27);
    rect(ctx, "#0f3040", x + 46, b - 44, 36, 23);
    limb(ctx, "#7dffb0", x + 49, b - 26, x + 60, b - 32, 1);
    limb(ctx, "#7dffb0", x + 60, b - 32, x + 66, b - 29, 1);
    limb(ctx, "#7dffb0", x + 66, b - 29, x + 78, b - 41, 1);
    busy(0, chat, x + 34, b);
    guest(0, people.prospect, listen, x + 98, b);
  });
  room(1, "MCO", "#3f4a90", "#28306a", "#b8c8ff", (x, b) => {
    rect(ctx, "#c9a07a", x + 48, b - 17, 34, 3);
    for (const at of [51, 76]) rect(ctx, "#8a6048", x + at, b - 14, 3, 14);
    rect(ctx, "#ff5f7a", x + 57, b - 31, 16, 14);
    rect(ctx, "#ffd23f", x + 63, b - 31, 4, 14);
    rect(ctx, "#ffd23f", x + 59, b - 34, 5, 3);
    rect(ctx, "#ffd23f", x + 66, b - 34, 5, 3);
    bubble(ctx, ["ALLOWED?"], x + 66, b - 52, x + 80);
    busy(1, listen, x + 32, b);
    guest(1, europe, chat, x + 98, b);
  });
  room(2, "WONDR", "#8a3a78", "#5a2456", "#ff9fd0", (x, b) => {
    rect(ctx, INK, x + 50, b - 46, 28, 36);
    rect(ctx, "#fff0f8", x + 52, b - 44, 24, 32);
    for (let j = 0; j < 5; j++) {
      rect(
        ctx,
        ["#e0457b", "#19b5a5", "#ffb52e"][j % 3],
        x + 54,
        b - 41 + j * 6,
        4,
        4,
      );
      rect(ctx, "#b8a8c8", x + 60, b - 40 + j * 6, 13, 2);
    }
    rect(ctx, INK, x + 63, b - 10, 3, 10);
    busy(2, { ...chat, arms: [0.2, 1.6], hands: [0.7, 1.8] }, x + 37, b);
    if (t < OFF) figure(ctx, big(india[3], k), people.cheer(t), x + 100, b, -1);
    else guest(2, india[3], listen, x + 100, b);
  });
  room(3, "BAUBIBER", "#7ac0c8", "#4a8a98", "#a8f07a", (left, b) => {
    const x = left + 20;
    for (let j = 0; j < 9; j++)
      for (let i = 0; i < 16; i++)
        rect(ctx, "#93d2d8", left + 1 + i * 8, b - 53 + j * 6, 7, 5);
    rect(ctx, "#ffffff", x + 50, b - 20, 26, 7);
    rect(ctx, "#c8d4e8", x + 59, b - 13, 8, 13);
    limb(ctx, "#6a7a98", x + 54, b - 20, x + 54, b - 30, 2);
    limb(ctx, "#6a7a98", x + 54, b - 30, x + 62, b - 30, 2);
    rect(ctx, "#2f7fe0", x + 62, b - 29 + ((t * 2) % 1) ** 2 * 9, 2, 3);
    busy(3, listen, x + 34, b);
    beaver(ctx, x + 91, b - hop(t / 2, 2), t);
  });
  room(4, "FLIPP", "#d8803a", "#9a5028", "#ffd23f", (x, b) => {
    for (const at of [50, 62, 74])
      rect(
        ctx,
        ["#fff6c8", "#6fe3d0", "#ff9fb0"][(at - 50) / 12],
        x + at,
        b - 46,
        10,
        10,
      );
    for (const at of [50, 74]) rect(ctx, "#fff6c8", x + at, b - 34, 10, 10);
    busy(4, { ...chat, arms: [0.2, 2.0], hands: [0.6, 2.2] }, x + 36, b);
    guest(4, people.mario.look, chat, x + 90, b);
    guest(6, india[2], listen, x + 111, b);
  });
  room(5, "DUCKIES", "#3fb0c8", "#ffdf9a", "#ffd23f", (x, b) => {
    for (const [at, c] of [
      [60, "#ffffff"],
      [72, "#ffd23f"],
    ] as const)
      for (let j = 0; j < 44; j++) {
        const half = 5 * Math.sin(((j + 1) / 46) * Math.PI) ** 0.5;
        rect(ctx, c, x + at - half, b - 45 + j, half * 2, 1);
        if (j > 26 && j < 31)
          rect(ctx, "#e0457b", x + at - half, b - 45 + j, half * 2, 1);
      }
    rect(ctx, "#a8683c", x + 25, b - 11, 18, 11);
    if (t < 6) {
      const sits = {
        ...people.sit(t),
        lean: 0.2,
        arms: [0.9, 1.3],
        hands: [1.5, 2],
      };
      figure(ctx, big(me, k), chatter(sits as Pose, t, 0.8), x + 34, b + 2, 1);
    } else busy(5, people.idle(t), x + 44, b);
    // His son's the one who checks.
    const late = t - OFF - 0.1;
    if (late < 0)
      figure(
        ctx,
        big(people.kid, k),
        t > 5.5 ? people.cheer(t) : people.idle(t),
        x + 90,
        b,
        -1,
      );
    else
      figure(
        ctx,
        big(people.kid, k),
        people.run(late * 3),
        x + 90 - late * 100,
        b,
        -1,
      );
    const friend: Look = {
      ...people.kid,
      hair: "#1a1016",
      skin: "#8a5638",
      skinFar: "#643b26",
      shirt: "#ff7f96",
    };
    if (late < 0.2) figure(ctx, big(friend, k), people.idle(t), x + 110, b, -1);
    else
      figure(
        ctx,
        big(friend, k),
        people.run(late * 3 + 0.4),
        x + 130 - late * 100,
        b,
        -1,
      );
    if (t > 5.5 && t < 7) bubble(ctx, ["WAVES!"], x + 92, b - 51, x + 88);
  });
  for (const x of [126, 254]) rect(ctx, INK, x, TOP, 4, h * 2);
  for (const y of [TOP + h - 2, TOP + h * 2 - 2]) rect(ctx, INK, 0, y, W, 4);
  backdrop(ctx, "ground", (c) =>
    dither(c, 0, F + 2, W, END - F - 2, ["#3a2468", "#1c1040"]),
  );
}

// --------------------------------------------------------- the waves

export function surfboard(
  ctx: Ctx,
  x: number,
  y: number,
  long: number,
  colour: string,
) {
  for (let i = 0; i < long; i++) {
    const half = 4 * Math.sin(((i + 2) / (long + 4)) * Math.PI) ** 0.5;
    rect(
      ctx,
      i > long * 0.6 && i < long * 0.7 ? "#e0457b" : colour,
      x - long / 2 + i,
      y - half - i * 0.1,
      1,
      half * 2,
    );
  }
}

/** Down the beach, all of them, and two of them don't stop. */
export function theRun(ctx: Ctx, t: number) {
  backdrop(ctx, "beach", (ctx) => {
    sunset(ctx, W, 92);
    disc(ctx, "#fff0a8", 92, 80, 20);
    mountain(ctx, 226, 92, 1.15);
    dither(ctx, 0, 92, W, 34, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
    for (let i = 0; i < 20; i++)
      rect(
        ctx,
        "#ffd98a",
        74 + ((i * 29) % 40) - i * 0.4,
        93 + i * 1.3,
        14 - i * 0.4,
        1,
      );
  });
  // The wave they're running for.
  const far = 196 + t * 22;
  for (let i = 0; i < far; i++) {
    const k = i / far;
    const h =
      (26 + t * 3) * Math.sin(Math.min(1, k * 1.35 + 0.22) * Math.PI) ** 0.7;
    if (!(h > 0)) continue;
    rect(ctx, "#12a0b0", i, 122 - h, 1, h);
    rect(ctx, "#35d0c8", i, 122 - h, 1, h * 0.35);
    rect(ctx, "#ffffff", i, 121 - h, 1, 3 + ((i + Math.floor(t * 20)) % 3));
    if ((i + Math.floor(t * 14)) % 5 === 0)
      rect(ctx, "#8ff0e0", i, 122 - h * 0.6, 1, h * 0.35);
  }
  backdrop(ctx, "sand", (ctx) => {
    dither(ctx, 0, 120, W, 16, ["#35c0c8", "#a8e8d8", "#ffe9b0"]);
    dither(ctx, 0, 134, W, END - 134, ["#ffdf9a", "#eab066", "#b8743c"]);
    const rand = seeded(8);
    for (let i = 0; i < 70; i++)
      rect(ctx, "#fff3c8", rand() * W, 138 + rand() * 44, 2, 1);
  });
  const [son, dad] = [192 - t * 56, 240 - t * 60];
  for (let x = 264; x > dad + 6; x -= 11)
    rect(ctx, "#c98a4c", x, 148 + (x % 2) * 3, 4, 1);
  figure(ctx, big(people.kid, 1.5), people.run(t * 2.6), son, 150, -1);
  surfboard(ctx, son, 121 + hop(t * 1.3, 2), 42, "#ffffff");
  figure(ctx, big(me, 1.5), people.run(t * 2.1 + 0.5), dad, 150, -1);
  surfboard(ctx, dad + 1, 112 + hop(t * 1.05, 2), 62, "#6fe3d0");
  const [hx, hy] = figure(
    ctx,
    big(people.wife, 1.5),
    people.carry(t),
    322,
    152,
    -1,
  );
  ctx.save();
  ctx.translate(Math.round(hx - 3), Math.round(hy - 1));
  ctx.scale(1.5, 1.5);
  people.baby(ctx, 0, 0);
  ctx.restore();
  figure(ctx, big(people.daughter, 1.5), people.cheer(t), 284, 152, -1);
}

/** And this is why. */
function theRide(ctx: Ctx, t: number) {
  backdrop(ctx, "ride-sky", (c) => {
    sunset(c, W, 136);
    disc(c, "#fff0a8", 74, 74, 22);
  });
  let sea = sets.get("sea");
  if (!sea) {
    sea = document.createElement("canvas");
    sea.width = W;
    sea.height = 200;
    dither(sea.getContext("2d") as Ctx, 0, 0, W, 170, [
      "#a8f4e0",
      "#3fd8cc",
      "#16a8b8",
      "#1470a0",
      "#123f7c",
    ]);
    sets.set("sea", sea);
  }
  // The face of it, steepest on the right, where it's breaking.
  const crest = (x: number) =>
    118 - 74 * clamp((x + 30) / 330) ** 1.3 + Math.sin(x / 23 + t * 3) * 1.5;
  for (let x = 0; x < W; x++) {
    const y = Math.round(crest(x));
    ctx.drawImage(sea, x, 0, 1, 200 - y, x, y, 1, 200 - y);
    rect(ctx, "#ffffff", x, y - 1, 1, 2 + ((x + Math.floor(t * 18)) % 3));
  }
  // Water going up the face.
  for (let n = 0; n < 46; n++) {
    const x = (n * 53 + t * 170) % (W + 40);
    const way = ((n * 31) % 17) / 17;
    const y = between(crest(x) + 8, 180, way);
    limb(ctx, way < 0.5 ? "#d8fff4" : "#4fb8d0", x - 14, y + 7, x, y, 1);
  }
  const rand = seeded(5 + Math.floor(t * 14));
  const puff = (x: number, y: number, r: number) =>
    disc(ctx, rand() < 0.3 ? "#c8f0f0" : "#ffffff", x, y, Math.round(r));
  for (let n = 0; n < 60; n++) {
    const y = 44 + rand() * 140;
    puff(318 + (y - 44) * 0.1 + rand() * 80, y, 4 + rand() * 8);
  }
  const rider = (
    look: Look,
    scale: number,
    x: number,
    y: number,
    long: number,
    colour: string,
    late: number,
  ) => {
    for (let n = 0; n < 26; n++) {
      const back = rand() * 44;
      rect(
        ctx,
        rand() < 0.5 ? "#ffffff" : "#c8f8f0",
        x + long / 2 + back,
        y - back * 0.35 - rand() * (4 + back * 0.3),
        2,
        2,
      );
    }
    const low = 0.5 + Math.sin(t * 3 + late) * 0.4;
    figure(ctx, big(look, scale), people.surfing(low, t + late), x, y - 2, -1);
    surfboard(ctx, x, y + 1, long, colour);
  };
  const bob = (late: number) => Math.sin(t * 2.4 + late) * 5;
  rider(me, 1.75, 232 - t * 5, 116 + bob(0), 70, "#6fe3d0", 0);
  rider(people.kid, 1.75, 128 - t * 7, 128 + bob(1.4), 48, "#ffffff", 1.4);
}

// --------------------------------------------------------- your turn

/** Him from the front, arms on a table at 116. */
function portrait(
  ctx: Ctx,
  x: number,
  { blink = false, brow = 0, smile = 0 } = {},
) {
  const skin = me.skin;
  const dark = me.skinFar;
  const hair = me.hair;
  rect(ctx, "#b9c3dc", x - 37, 91, 74, 27);
  rect(ctx, "#ffffff", x - 35, 89, 70, 29);
  rect(ctx, "#ffffff", x - 29, 86, 58, 5);
  rect(ctx, dark, x - 8, 78, 16, 10);
  for (let j = 0; j < 9; j++) rect(ctx, dark, x - 8 + j, 86 + j, 16 - j * 2, 1);
  rect(ctx, "#b9c3dc", x - 24, 100, 2, 16);
  rect(ctx, "#b9c3dc", x + 22, 100, 2, 16);
  const face = 40;
  rect(ctx, skin, x - 17, face + 2, 34, 36);
  rect(ctx, skin, x - 14, face + 38, 28, 3);
  rect(ctx, dark, x - 20, face + 15, 3, 9);
  rect(ctx, dark, x + 17, face + 15, 3, 9);
  rect(ctx, hair, x - 18, face - 5, 36, 10);
  rect(ctx, hair, x - 14, face - 8, 29, 4);
  rect(ctx, hair, x - 19, face, 4, 16);
  rect(ctx, hair, x + 15, face, 4, 16);
  rect(ctx, "#48303a", x - 10, face - 6, 12, 2);
  // Beard, with a smile in it.
  rect(ctx, hair, x - 17, face + 20, 4, 18);
  rect(ctx, hair, x + 13, face + 20, 4, 18);
  rect(ctx, hair, x - 15, face + 27, 30, 14);
  rect(ctx, hair, x - 11, face + 41, 22, 3);
  rect(ctx, skin, x - 13, face + 24, 7, 3);
  rect(ctx, skin, x + 6, face + 24, 7, 3);
  rect(ctx, smile ? "#ffffff" : "#d98a80", x - 6, face + 31, 12, 2);
  rect(ctx, "#d98a80", x - 6, face + 33, 12, smile);
  rect(ctx, "#d98a80", x - 8, face + 30 - smile, 2, 2 + smile);
  rect(ctx, "#d98a80", x + 6, face + 30 - smile, 2, 2 + smile);
  rect(ctx, dark, x - 2, face + 17, 5, 6);
  rect(ctx, skin, x - 2, face + 14, 3, 7);
  for (const e of [-11, 5]) {
    if (blink) rect(ctx, dark, x + e, face + 16, 7, 2);
    else {
      rect(ctx, "#ffffff", x + e, face + 13, 7, 5);
      rect(ctx, "#2a1620", x + e + 2, face + 13, 4, 5);
      rect(ctx, "#ffffff", x + e + 3, face + 14, 1, 1);
    }
    rect(ctx, hair, x + e - 1, face + (e > 0 ? 7 - brow * 2 : 8 - brow), 9, 2);
  }
}

const shore = (ctx: Ctx) => {
  sunset(ctx, W, 112);
  disc(ctx, "#fff0a8", 84, 92, 22);
  mountain(ctx, 226, 104, 1.1);
  dither(ctx, 0, 102, W, 22, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
  for (let i = 0; i < 10; i++)
    rect(ctx, "#ffd98a", 66 + ((i * 29) % 30), 103 + i * 2, 16 - i, 1);
  dither(ctx, 0, 122, W, END - 122, ["#c98a5a", "#7a4450", "#3a2048"]);
};
function yourTurn(ctx: Ctx, t: number) {
  backdrop(ctx, "shore", shore);
  for (let i = 0; i < 14; i++)
    rect(
      ctx,
      "#ffb0b0",
      (i * 61 + Math.sin(t * 1.5 + i) * 6 + W) % W,
      105 + ((i * 7) % 16),
      8 + (i % 3) * 3,
      1,
    );
  backdrop(ctx, "turn-glow", (c) => glow(c, "#ffb07a", 192, 80, 60, 52, 0.8));
  const asks = ease(t, 2, 2.2);
  portrait(ctx, 192, {
    blink: (t > 0.9 && t < 1.02) || (t > 3.7 && t < 3.82) || (t > 5 && t < 5.1),
    brow: asks > 0.5 && t < 3.6 ? 1 : 0,
    smile: asks > 0.5 ? 1 : 0,
  });
  for (const at of [70, 306]) rect(ctx, "#5a2a30", at, 128, 8, END - 128);
  rect(ctx, "#ffd9a8", 52, 116, 280, 3);
  rect(ctx, "#b8683c", 52, 119, 280, 11);
  // A clean napkin and a pen, over to your side of the table.
  const give = ease(t, 1.2, 1.9);
  const back = ease(t, 2.1, 2.5);
  const at = between(-34, 0, give);
  for (let j = 0; j < 22; j++)
    rect(ctx, "#ffffff", at + 250 - j * 0.4, 97 + j, 44, 1);
  rect(ctx, "#d8cfe8", at + 242, 118, 44, 1);
  limb(ctx, "#e0457b", at + 262, 113, at + 280, 104, 2);
  rect(ctx, INK, at + 260, 113, 2, 2);
  // Hands together, except for the one that's busy.
  const { skin, skinFar: dark } = me;
  const out = ease(t, 0.7, 1.1) * (1 - back);
  const hand = between(201, between(216, 250, give), out);
  limb(ctx, "#ffffff", 158, 106, 168, 114, 11);
  limb(
    ctx,
    "#ffffff",
    226,
    106,
    between(216, 232, out),
    between(114, 110, out),
    11,
  );
  limb(ctx, skin, 172, 114, 187, 114, 7);
  limb(
    ctx,
    skin,
    between(212, 234, out),
    between(114, 111, out),
    hand - 4,
    114,
    7,
  );
  rect(ctx, skin, 183, 109, 9, 10);
  rect(ctx, skin, hand - 9, 109, 9, 10);
  for (const i of [-6, -2]) rect(ctx, dark, 192 + i, 110, 1, 8);
  for (const i of [-7, -3]) rect(ctx, dark, hand + i, 110, 1, 8);
  rect(ctx, "#ffffff", 306, 105, 12, 11);
  rect(ctx, "#ffffff", 318, 107, 3, 6);
  rect(ctx, "#6a3a2a", 307, 105, 10, 2);
  for (let i = 0; i < 3; i++)
    rect(
      ctx,
      "#ffffff",
      311 + Math.sin(t * 3 + i * 2) * 2,
      102 - ((t * 7 + i * 5) % 14),
      1,
      3,
    );
  // It lands next to him, and it's as curious as he is.
  const come = 1 - ease(t, 0, 0.9);
  const sat = t > 0.9;
  const keen = sat && asks ? hop(t, 3) * (t < 4 ? 1 : 0) : 0;
  thing(ctx, 96 - come * 90, 116 - come * 70 - keen, 1.5, {
    ...flying(t),
    flap: sat ? 1 : Math.sin(t * 17),
  });
}

/** The page has its own title here. This is for whoever watches without it. */
function theEnd(ctx: Ctx, t: number) {
  backdrop(ctx, "shore", shore);
  for (let i = 0; i < 14; i++)
    rect(
      ctx,
      "#ffb0b0",
      (i * 61 + Math.sin(t * 1.5 + i) * 6 + W) % W,
      105 + ((i * 7) % 16),
      8 + (i % 3) * 3,
      1,
    );
  thing(ctx, 60 + t * 62, 153 + Math.sin(t * 5) * 2, 1.3, flying(t));
}

/** `at` is the second it starts. `camera` is where the camera is: [seconds in,
 *  how close, x, y], with x and y the middle of what you see. Without one you
 *  see everything. People stand a bit above the middle, so the captions stay
 *  off them. */
export const scenes: {
  name: string;
  at: number;
  draw: (ctx: Ctx, t: number) => void;
  camera?: [number, number, number, number][];
}[] = [
  {
    ...{ name: "the conversation", at: 0, draw: theTalk },
    camera: [
      [0, 3.6, 192, 104],
      [2.2, 3.3, 192, 104],
      [4.2, 1, 192, 100],
    ],
  },
  {
    ...{ name: "around the world", at: 8, draw: theWorld },
    camera: [
      [0, 1.5, 192, 74],
      [2.4, 1, 192, 100],
    ],
  },
  {
    ...{ name: "India", at: 14, draw: theTeam },
    camera: [
      [0, 1, 192, 100],
      [1.6, 1, 192, 100],
      [3.2, 1.5, 254, 84],
      [4.3, 1.5, 254, 84],
      [5.2, 1, 192, 100],
    ],
  },
  { name: "everybody adds", at: 22, draw: theRelay },
  {
    ...{ name: "the build", at: 30, draw: theBuild },
    camera: [
      [0, 2.3, 96, 104],
      [0.8, 2.3, 96, 104],
      [4, 1, 192, 100],
      [5, 1, 192, 100],
      [7, 1.35, 222, 92],
    ],
  },
  {
    ...{ name: "the face", at: 38, draw: theFace },
    camera: [
      [0, 1.9, 132, 78],
      [1.95, 2.15, 132, 78],
      [2.5, 1, 192, 100],
    ],
  },
  {
    ...{ name: "the house", at: 46, draw: theHouse },
    camera: [
      [0, 2.7, 66, 104],
      [1.6, 2.7, 72, 104],
      [3.6, 1, 192, 100],
    ],
  },
  { name: "the waves", at: 54, draw: theRun },
  { name: "the ride", at: 57, draw: theRide },
  {
    ...{ name: "your turn", at: 60, draw: yourTurn },
    camera: [
      [0, 1, 192, 100],
      [6, 1.14, 196, 96],
    ],
  },
  { name: "the end", at: 66, draw: theEnd },
];

const small = document.createElement("canvas");
small.width = W;
small.height = 200;
const lens = small.getContext("2d", { willReadFrequently: true }) as Ctx;
/** The film at `t`, as 384 by 200 pixels. */
export function picture(t: number) {
  const scene = scenes.findLast(({ at }) => at <= t + 1e-6) ?? scenes[0];
  rect(lens, "#000000", 0, 0, W, 200);
  scene.draw(lens, Math.max(0, t - scene.at));
  rect(lens, "#000000", 0, 0, W, TOP);
  rect(lens, "#000000", 0, END, W, 200 - END);
  return lens.getImageData(0, 0, W, 200).data;
}
