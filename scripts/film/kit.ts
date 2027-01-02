// What the film is drawn with: how things move, the yellow box, and the three
// scenes with a lot of people in them. `scenes.ts` has the rest, and the order.
import * as people from "../../src/versions/game/figure";
import type { Look, Pose } from "../../src/versions/game/figure";
import { mountain } from "../../src/versions/game/level";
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
export const glow = (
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

export const clamp = (x: number) => Math.max(0, Math.min(1, x));
/** From 0 to 1 between two moments, slow at both ends. */
export const ease = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
/** Shows up, a bit too big at first. */
export const pop = (t: number, from: number) => {
  const x = clamp((t - from) / 0.3);
  return x ? 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2 : 0;
};
/** Seconds. The music runs at 100 beats a minute. */
export const BEAT = 0.6;
/** Up and down again on every beat. */
export const hop = (t: number, high: number) =>
  Math.abs(Math.sin((t / BEAT) * Math.PI)) * high;
export const between = (a: number, b: number, k: number) => a + (b - a) * k;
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
export const chatter = (pose: Pose, t: number, much = 1, from = 0): Pose => ({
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
export function backdrop(ctx: Ctx, name: string, paint: (ctx: Ctx) => void) {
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
export const wide = (text: string, size: number) =>
  (text.length * 4 - 1) * size;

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

// --------------------------------------------------------- the idea

export const INK = "#1a0f2e";
export type Parts = {
  wings?: number;
  /** How big they are, from 0 to 1. */
  wheels?: number;
  lamp?: number;
  face?: "awake" | "asleep";
  /** Boardroom dress code. */
  tie?: boolean;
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
  if (parts.tie) {
    rect(ctx, "#e02f3c", x - 2 * k, y - 4 * k, 4 * k, 1.6 * k);
    rect(ctx, "#e02f3c", x - 1.2 * k, y - 2.6 * k, 2.4 * k, 4.6 * k);
  }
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
export const blinks = (t: number) => t % 2.6 < 0.12;
/** Up in the air. */
export const flying = (t: number): Parts => ({
  ...EVERYTHING,
  flap: 0.1 + Math.sin(t * 17) * 1.1,
  lit: t % 1 < 0.25,
  face: blinks(t) ? "asleep" : "awake",
});
// --------------------------------------------------------- around the world

export function theWorld(ctx: Ctx, t: number) {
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
  const [cx, cy, r] = [192, 287, 170];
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
  thing(ctx, px + 12, py + 14, 1.2, flying(t));
}

// --------------------------------------------------------- the night shift

export function robot(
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

/** The sky the way it was on television in 1985. */
export const neon = (ctx: Ctx, height: number) =>
  dither(ctx, 0, 0, W, height, [
    "#120a3e",
    "#3a1478",
    "#8a1f96",
    "#e8348a",
    "#ff6a6a",
    "#ffb25a",
  ]);
/** And its sun, with gaps that get wider on the way down. */
export function neonSun(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  sea: number,
) {
  for (let j = -r; j <= r && y + j < sea; j++) {
    const low = (j + r) / (2 * r);
    if (low > 0.45 && (j + r) % 6 < (low - 0.4) * 7) continue;
    const colour = low < 0.35 ? "#fff0a8" : low < 0.65 ? "#ffc45a" : "#ff7a9a";
    rect(ctx, colour, x - arcRow(r, j), y + j, arcRow(r, j) * 2, 1);
  }
}
/** A palm against the light, moving a little. */
export function palm(
  ctx: Ctx,
  x: number,
  base: number,
  tall: number,
  t: number,
  colour = "#1c0f3e",
  rim = "#5a2286",
) {
  const sway = Math.sin(t * 1.3 + x) * 2;
  const bend = (k: number) => x + (k * k * tall) / 5 + sway * k;
  for (let j = 0; j < tall; j++) {
    const at = bend(j / tall);
    rect(ctx, colour, at, base - j, j < tall * 0.15 ? 5 : 4, 1);
    if (j % 5 === 0) rect(ctx, rim, at, base - j, 4, 1);
  }
  const [cx, cy] = [bend(1) + 2, base - tall];
  const long = tall * 0.42;
  for (const [n, a] of [-3.25, -2.75, -2.2, -1.6, -1, -0.45, 0.1].entries()) {
    const lift = Math.sin(t * 1.7 + n) * 0.05;
    for (let i = 0; i < long; i++) {
      const k = i / long;
      const fx = cx + Math.cos(a + lift) * i;
      const fy = cy + Math.sin(a + lift) * i * 0.75 + k * k * long * 0.55;
      rect(ctx, colour, fx, fy, 2, 2 + Math.sin(k * Math.PI) * 5);
      if (i % 3 === 0) rect(ctx, rim, fx, fy, 2, 1);
    }
  }
}

/** Down the beach, all of them, and two of them don't stop. */
export function theRun(ctx: Ctx, t: number) {
  backdrop(ctx, "beach", (ctx) => {
    neon(ctx, 92);
    neonSun(ctx, 92, 74, 30, 92);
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
  const [son, dad] = [210 - t * 50, 262 - t * 52];
  for (let x = 290; x > dad + 6; x -= 11)
    rect(ctx, "#c98a4c", x, 148 + (x % 2) * 3, 4, 1);
  figure(
    ctx,
    big(people.kid, 1.5),
    people.run(t / BEAT + t / 1.2),
    son,
    150,
    -1,
  );
  surfboard(ctx, son, 121 + hop(t * 1.3, 2), 42, "#ffffff");
  figure(ctx, big(me, 1.5), people.run(t / BEAT + 0.25), dad, 150, -1);
  surfboard(ctx, dad + 1, 112 + hop(t * 1.05, 2), 62, "#6fe3d0");
  const [hx, hy] = figure(
    ctx,
    big(people.wife, 1.5),
    people.carry(t),
    334,
    152,
    -1,
  );
  ctx.save();
  ctx.translate(Math.round(hx - 3), Math.round(hy - 1));
  ctx.scale(1.5, 1.5);
  people.baby(ctx, 0, 0);
  ctx.restore();
  figure(ctx, big(people.daughter, 1.5), people.cheer(t), 302, 152, -1);
}
