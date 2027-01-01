// The storyboard for the film, one idea going around the world: one picture per scene, drawn with the game's own
// people and places. 384 by 200, with the black bars the film has. `draw.mjs`
// turns them into pictures.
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

const W = 384;
const TOP = 16;
const END = 184;
/** Where people stand. The captions go below. */
const F = 136;

const { figure } = people;
const big = (look: Look, scale = 1.4): Look => ({
  ...look,
  scale: (look.scale ?? 1) * scale,
});
const me = people.andras;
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
const disc = (ctx: Ctx, colour: string, x: number, y: number, r: number) => {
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
const wide = (text: string, size: number) => (text.length * 4 - 1) * size;

function bubble(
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
  wheels?: boolean;
  lamp?: boolean;
  face?: boolean;
};

/** One wing, from where it joins. */
function wing(ctx: Ctx, x: number, y: number, k: number, dir: 1 | -1) {
  for (let i = 0; i < 13 * k; i++) {
    const t = i / (13 * k);
    const top = y - t * 9 * k;
    const deep = (8 - 4 * t) * k;
    const at = dir > 0 ? x + i : x - i - 1;
    rect(ctx, INK, at, top - 1, 1, deep + 2);
    rect(ctx, "#ffffff", at, top, 1, deep);
    rect(ctx, "#b9c9ee", at, top + deep * 0.65, 1, deep * 0.35);
  }
}
/** The idea, once it's real: a box, with what everyone added to it. */
function thing(ctx: Ctx, x: number, base: number, k: number, parts: Parts) {
  const s = Math.round(18 * k);
  const y = base - (parts.wheels ? Math.round(3 * k) : 0);
  const wings = parts.wings ?? 0;
  if (wings > 0) wing(ctx, x - s / 2, y - s * 0.5, k, -1);
  if (wings > 1) wing(ctx, x + s / 2, y - s * 0.5, k, 1);
  if (parts.lamp) {
    rect(ctx, INK, x - k / 2, y - s - 6 * k, Math.max(1, k), 6 * k);
    disc(ctx, INK, x, y - s - 7 * k, Math.round(2.6 * k) + 1);
    disc(ctx, "#ff5f7a", x, y - s - 7 * k, Math.round(2.6 * k));
  }
  if (parts.wheels)
    for (const at of [-5, 5]) {
      disc(ctx, INK, x + at * k, base - 3 * k, Math.round(3.4 * k));
      disc(ctx, "#6fe3d0", x + at * k, base - 3 * k, Math.round(1.5 * k));
    }
  rect(ctx, INK, x - s / 2 - 1, y - s - 1, s + 2, s + 2);
  rect(ctx, "#ffd23f", x - s / 2, y - s, s, s);
  rect(ctx, "#fff6c8", x - s / 2, y - s, s, 2 * k);
  rect(ctx, "#e09a1c", x - s / 2, y - 2 * k, s, 2 * k);
  if (!parts.face) return;
  for (const at of [-5, 3])
    rect(ctx, INK, x + at * k, y - 13 * k, 2 * k, 3.4 * k);
  rect(ctx, INK, x - 3 * k, y - 6 * k, 6 * k, 1.4 * k);
  for (const at of [-4, 3]) rect(ctx, INK, x + at * k, y - 7.4 * k, k, 1.4 * k);
}
/** The same thing as a drawing. What's new is in `fresh`. */
function sketch(
  ctx: Ctx,
  x: number,
  base: number,
  k: number,
  parts: Parts,
  fresh = INK,
  ink = INK,
) {
  const line = (c: string, a: number, b: number, d: number, e: number) =>
    limb(
      ctx,
      c,
      x + a * k,
      base + b * k,
      x + d * k,
      base + e * k,
      k > 2 ? 2 : 1,
    );
  line(ink, -9, 0, 9, -1);
  line(ink, 9, -1, 8, -18);
  line(ink, 8, -18, -9, -17);
  line(ink, -9, -17, -9, 0);
  line(ink, -4, -12, -4, -9);
  line(ink, 3, -12, 3, -9);
  line(ink, -4, -6, 0, -4);
  line(ink, 0, -4, 4, -6);
  if (parts.wings)
    for (const d of [-1, 1]) {
      line(fresh, d * 9, -10, d * 21, -20);
      line(fresh, d * 21, -20, d * 21, -13);
      line(fresh, d * 21, -13, d * 9, -5);
    }
}
/** The napkin, folded. */
function plane(ctx: Ctx, x: number, y: number, k = 1) {
  for (let i = 0; i < 22 * k; i++) {
    const t = i / (22 * k);
    rect(ctx, INK, x - i, y - 1 - t * 9 * k, 1, 2 + t * 14 * k);
    rect(ctx, "#ffffff", x - i, y - t * 9 * k, 1, t * 8 * k + 1);
    rect(ctx, "#ffd98a", x - i, y - t * k, 1, t * 5 * k);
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

function theTalk(ctx: Ctx) {
  dither(ctx, 0, TOP, W, 96, ["#2a1668", "#6a2c90", "#c84a86", "#ff9a5a"]);
  oldTown(ctx, 112);
  dither(ctx, 0, 112, W, END - 112, ["#5a3468", "#2c1a44"]);
  // Lights over the terrace.
  for (let i = 0; i < W; i++) {
    const y = 24 + 10 * Math.sin(((i % 128) / 128) * Math.PI);
    rect(ctx, "#241040", i, y, 1, 1);
    if (i % 16 === 8) {
      rect(ctx, "#ffb52e", i - 1, y + 1, 4, 4);
      rect(ctx, "#fff6c8", i, y + 2, 2, 2);
    }
  }
  glow(ctx, "#ffb07a", 192, 96, 74, 44, 0.9);
  const stool = (x: number) => {
    rect(ctx, "#3a1d3a", x - 15, 126, 30, 4);
    for (const at of [-12, 9]) rect(ctx, "#3a1d3a", x + at, 130, 3, 32);
  };
  stool(124);
  stool(262);
  figure(ctx, big(me, 2), talk, 124, 160, 1);
  figure(
    ctx,
    big(client, 2),
    { ...talk, lean: 0.3, arms: [1.1, 0.8], hands: [2.0, 1.5] },
    262,
    160,
    -1,
  );
  // The napkin they can't leave alone.
  rect(ctx, "#a8502e", 156, 118, 74, 4);
  rect(ctx, "#ffd9a8", 156, 117, 74, 2);
  rect(ctx, "#5a2a30", 190, 122, 5, 40);
  rect(ctx, "#ffffff", 160, 109, 7, 8);
  rect(ctx, "#ffffff", 218, 109, 7, 8);
  rect(ctx, "#ffffff", 173, 84, 38, 33);
  rect(ctx, "#d8cfe8", 209, 86, 2, 31);
  sketch(ctx, 192, 113, 1.35, {});
  bubble(ctx, ["WHAT IF IT", "JUST..."], 312, 34, 282, { size: 2 });
  bubble(ctx, ["YES!", "AND THEN..."], 66, 38, 92, { size: 2 });
}

// --------------------------------------------------------- around the world

function theWorld(ctx: Ctx) {
  const rand = seeded(31);
  dither(ctx, 0, TOP, W, END - TOP, ["#070620", "#1a1250", "#45247c"]);
  for (let i = 0; i < 110; i++)
    rect(ctx, "#e8e0ff", rand() * W, TOP + rand() * 130, 1, 1);
  const [cx, cy, r] = [192, 262, 170];
  for (let j = -r; j < END - cy; j++) {
    const half = arcRow(r, j);
    rect(ctx, "#6fb8ff", cx - half - 2, cy + j, half * 2 + 4, 1);
    rect(ctx, "#1f6fc8", cx - half, cy + j, half * 2, 1);
  }
  // Land, where the people are.
  for (let j = -r; j < END - cy; j++)
    for (let i = -Math.floor(arcRow(r, j)); i < arcRow(r, j); i++) {
      const a = Math.atan2(i, -j);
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
  const stand = (
    deg: number,
    look: Look,
    pose: Pose,
    dir: 1 | -1,
    label: string,
    extra?: (c: Ctx) => void,
  ) => {
    const small = document.createElement("canvas");
    small.width = 120;
    small.height = 90;
    const c = small.getContext("2d") as Ctx;
    extra?.(c);
    figure(c, big(look, 1.15), pose, 60, 80, dir);
    const [x, y] = at(deg, 0);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate((deg * Math.PI) / 180);
    ctx.drawImage(small, -60, -79);
    ctx.restore();
    const [lx, ly] = at(deg, 62);
    const w = wide(label, 1) + 8;
    rect(ctx, INK, lx - w / 2, ly - 5, w, 11);
    sign(ctx, "#ffd23f", label, lx - w / 2 + 4, ly - 2);
  };
  const wave: Pose = {
    ...people.idle(0),
    arms: [-0.3, 2.5],
    hands: [0.2, 2.9],
  };
  stand(-48, america, wave, 1, "AMERICA");
  stand(-24, client, { ...wave, lean: 0.1 }, 1, "EUROPE");
  stand(24, india[0], people.cheer(0.1), -1, "INDIA");
  stand(48, apac, wave, -1, "APAC");
  stand(0, me, { ...reach, lean: 0 }, 1, "TAMARIN", (c) => {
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
  // Where the plane's been.
  for (let deg = -40; deg < 31; deg += 2.4) {
    const [x, y] = at(deg, 75);
    if (y > TOP + 1) rect(ctx, "#ffd98a", x, y, 3, 1);
  }
  const [px, py] = at(38, 72);
  plane(ctx, px + 8, py + 2, 1.2);
}

// --------------------------------------------------------- India

function theTeam(ctx: Ctx) {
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
  // A fan, always.
  rect(ctx, "#6a2a34", 86, TOP, 2, 10);
  rect(ctx, "#6a2a34", 62, 26, 50, 2);
  rect(ctx, "#8a4a40", 81, 25, 12, 5);
  dither(ctx, 0, F, W, END - F, ["#8a4038", "#4d2438"]);
  rect(ctx, "#6a2a34", 0, F - 3, W, 3);

  // The napkin's drawing, as big as they are, with wings on it now.
  rect(ctx, INK, 230, 32, 112, 72);
  rect(ctx, "#ffffff", 232, 34, 108, 68);
  rect(ctx, "#c8c4d8", 232, 102, 108, 3);
  sketch(ctx, 286, 94, 2.2, { wings: 1 }, "#e0457b", "#3a3f6f");
  sign(ctx, "#e0457b", "+ WINGS!", 236, 38, 1);
  figure(
    ctx,
    big(india[0], 1.65),
    { ...people.idle(0), lean: 0.1, arms: [-0.5, 2.0], hands: [0.4, 2.2] },
    222,
    F + 2,
    1,
  );
  // Him, on the screen on the trolley, loving it.
  rect(ctx, INK, 346, 48, 36, 34);
  dither(ctx, 348, 50, 32, 28, ["#6fd0f0", "#a8e8d8", "#ffe0a0"]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(348, 50, 32, 28);
  ctx.clip();
  figure(ctx, big(me, 1.5), people.cheer(0.1), 364, 128, -1);
  ctx.restore();
  rect(ctx, INK, 362, 82, 4, 50);
  rect(ctx, INK, 352, 131, 24, 3);

  figure(ctx, big(india[1], 1.55), { ...people.sit(0), lean: 0.15 }, 48, F, 1);
  figure(ctx, big(india[2], 1.6), people.cheer(0.1), 104, F + 1, 1);
  figure(
    ctx,
    big(india[3], 1.6),
    { ...point, arms: [0.4, 1.2] },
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
    rect(ctx, "#ffffff", x + 1, 100, 1, 3);
    rect(ctx, "#ffffff", x + 3, 97, 1, 3);
  }
  bubble(ctx, ["IT SHOULD", "FLY!"], 186, 25, 206, { size: 2 });
}

// --------------------------------------------------------- everybody adds

function theRelay(ctx: Ctx) {
  const pane = (x: number, w: number, paint: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, TOP, w, END - TOP);
    ctx.clip();
    paint();
    ctx.restore();
  };
  const label = (text: string, x: number) => {
    const w = wide(text, 1) + 8;
    rect(ctx, INK, x, 22, w, 11);
    sign(ctx, "#ffd23f", text, x + 4, 25);
  };
  const desk = (x: number, w: number, top: string, side: string) => {
    rect(ctx, top, x, 112, w, 4);
    rect(ctx, side, x, 116, w, 3);
    for (const at of [x + 3, x + w - 6]) rect(ctx, side, at, 119, 3, F - 119);
  };
  // America, late.
  pane(0, 126, () => {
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
    desk(56, 60, "#c98a5a", "#7a4a3a");
    thing(ctx, 88, 112, 1.5, { wings: 2, wheels: true });
    figure(ctx, big(america, 1.6), { ...point, lean: 0.2 }, 36, F, 1);
    label("AMERICA", 6);
  });
  // Europe, at lunch, with snow on the mountains.
  pane(129, 126, () => {
    dither(ctx, 129, TOP, 126, F - TOP, ["#3f8fe0", "#8cc4f4", "#d8ecf8"]);
    for (let i = 0; i < 126; i++) {
      const h =
        36 + 24 * Math.abs(Math.sin(i / 19 + 0.6)) + 5 * Math.sin(i / 4);
      rect(ctx, "#6a7ab8", 129 + i, 112 - h, 1, h);
      rect(ctx, "#ffffff", 129 + i, 112 - h, 1, 10 + (i % 4) * 2);
    }
    dither(ctx, 129, 104, 126, 32, ["#4fc06a", "#2f9a5a"]);
    dither(ctx, 129, F, 126, END - F, ["#2f8a52", "#1a5a44"]);
    desk(139, 60, "#ffffff", "#9aa8cc");
    thing(ctx, 168, 112, 1.5, { wings: 2, wheels: true, lamp: true });
    figure(ctx, big(europe, 1.6), { ...point, lean: 0.16 }, 224, F, -1);
    label("EUROPE", 135);
  });
  // APAC, with the signs coming on.
  pane(258, 126, () => {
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
    desk(308, 66, "#e0708a", "#7a2a5a");
    thing(ctx, 342, 112, 1.5, {
      wings: 2,
      wheels: true,
      lamp: true,
      face: true,
    });
    figure(ctx, big(apac, 1.6), { ...point, lean: 0.2 }, 290, F, 1);
    label("APAC", 264);
  });
  for (const x of [126, 255]) rect(ctx, "#000000", x, TOP, 3, END - TOP);
}

// --------------------------------------------------------- the night shift

function robot(
  ctx: Ctx,
  x: number,
  y: number,
  dir: 1 | -1,
  arms: "up" | "out" | "down",
  colour = "#8fb8d8",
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
  for (const s of [-1, 1]) {
    const sx = x + (s > 0 ? 7 : -7);
    if (arms === "up") limb(ctx, dark, sx, y - 16, sx + s, y - 31, 2);
    if (arms === "down") limb(ctx, dark, sx, y - 16, sx + s, y - 8, 2);
    if (arms === "out") limb(ctx, dark, sx, y - 15, sx + dir * 9, y - 14, 2);
  }
}

function nightShift(ctx: Ctx) {
  // The night on the left, and the morning it's for on the right.
  const rand = seeded(21);
  dither(ctx, 0, TOP, W, F - TOP, ["#070620", "#120e42", "#2a1c6a", "#47307e"]);
  const image = ctx.getImageData(0, TOP, W, F - TOP);
  const dawn = [
    [70, 48, 140],
    [150, 74, 158],
    [224, 104, 140],
    [255, 158, 112],
    [255, 208, 128],
  ];
  for (let j = 0; j < F - TOP; j++)
    for (let i = 190; i < W; i++) {
      if (rand() > ((i - 190) / 150) ** 1.4) continue;
      const v = (j / (F - TOP)) * 4 + rand() - 0.5;
      const at = Math.max(0, Math.min(4, Math.round(v)));
      image.data.set(dawn[at], (j * W + i) * 4);
    }
  ctx.putImageData(image, 0, TOP);
  for (let i = 0; i < 60; i++)
    rect(ctx, "#cfd0ff", rand() * 230, TOP + rand() * 70, 1, 1);
  disc(ctx, "#fff3cf", 44, 42, 11);
  disc(ctx, "#0f0c3c", 49, 39, 10);
  disc(ctx, "#fff0b0", 374, F - 6, 22);
  dither(ctx, 0, F, W, END - F, ["#2a1f58", "#150f34"]);
  rect(ctx, "#5a4a98", 0, F, W, 2);

  // Him, at a desk in the middle of it.
  glow(ctx, "#3f6a9a", 92, 96, 42, 34, 0.9);
  chair(ctx, 66, 1, "#3c3470");
  figure(
    ctx,
    big(me, 1.45),
    { ...people.sit(0), lean: 0.16, arms: [0.9, 0.8], hands: [1.6, 1.5] },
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

  // The idea, twice as tall as they are, with one wing still to go.
  const px = 206;
  rect(ctx, "#6a5aa8", px - 46, F - 4, 92, 4);
  glow(ctx, "#c98a4a", px, F - 34, 66, 52, 0.85);
  thing(ctx, px, F - 4, 3, { wings: 1, wheels: true, face: true });
  // Scaffolding on the right, robots all over it.
  for (const x of [250, 292]) rect(ctx, "#a98a6a", x, 64, 2, F - 64);
  for (const y of [98, 66]) rect(ctx, "#c9a67a", 246, y, 52, 3);
  limb(ctx, "#a98a6a", 251, 132, 292, 100, 1);
  robot(ctx, 262, 66, -1, "out");
  for (let i = 0; i < 14; i++)
    rect(
      ctx,
      i % 2 ? "#ffffff" : "#ffe27a",
      246 + Math.cos(i * 1.9) * (3 + i),
      52 + Math.sin(i * 1.9) * (3 + i * 0.8),
      i % 3 ? 1 : 2,
      i % 3 ? 1 : 2,
    );
  robot(ctx, 280, 98, -1, "up", "#a8d8c8");
  wing(ctx, 262, 50, 3, 1);
  robot(ctx, 148, F, 1, "out", "#a8d8c8");
  figure(ctx, big(india[0], 1.4), reach, 320, F, -1);
  figure(ctx, big(america, 1.4), point, 350, F, -1);
  robot(ctx, 373, F, -1, "up", "#d8b8e8");
}

// --------------------------------------------------------- the face

function theFace(ctx: Ctx) {
  dither(ctx, 0, TOP, W, END - TOP, [
    "#3a1a6c",
    "#8a2f8a",
    "#e05a7a",
    "#ff9a5a",
  ]);
  const rand = seeded(73);
  glow(ctx, "#ffc27a", 150, 92, 150, 84, 0.95);
  for (let i = 0; i < 70; i++)
    rect(
      ctx,
      ["#ffd23f", "#6fe3d0", "#ffffff", "#ff7f96"][i % 4],
      rand() * W,
      TOP + rand() * 124,
      2 + (i % 2),
      2,
    );
  const x = 132;
  const { skin, skinFar: dark, hair } = client;
  const lit = "#e8ac78";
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
  // Eyes as wide as they go.
  for (const e of [-22, 7]) {
    rect(ctx, "#ffffff", x + e, 66, 16, 14);
    rect(ctx, "#ffffff", x + e + 2, 64, 12, 18);
    rect(ctx, "#4a2618", x + e + 6, 66, 10, 13);
    rect(ctx, "#140a12", x + e + 9, 69, 5, 7);
    rect(ctx, "#ffd23f", x + e + 11, 67, 4, 4);
    rect(ctx, hair, x + e - 1, 62, 18, 2);
    rect(ctx, hair, x + e, 54 - (e > 0 ? 1 : 0), 16, 3);
    rect(ctx, "#e88a72", x + (e > 0 ? 17 : -29), 85, 12, 5);
  }
  rect(ctx, dark, x - 1, 82, 7, 3);
  rect(ctx, lit, x + 2, 74, 3, 8);
  // And the grin.
  rect(ctx, "#6a1a34", x - 17, 91, 34, 7);
  rect(ctx, "#6a1a34", x - 14, 98, 28, 6);
  rect(ctx, "#6a1a34", x - 9, 104, 18, 3);
  rect(ctx, "#ffffff", x - 15, 91, 30, 5);
  rect(ctx, "#ff7f86", x - 7, 101, 14, 4);
  rect(ctx, "#6a1a34", x - 19, 89, 4, 3);
  rect(ctx, "#6a1a34", x + 15, 89, 4, 3);
  // The thing, showing off.
  for (let i = 0; i < 30; i++) {
    const a = i / 30;
    rect(
      ctx,
      "#fff6c8",
      204 + a * 66,
      132 - a * 22 - Math.sin(a * Math.PI * 2) * 12,
      3,
      1,
    );
  }
  thing(ctx, 300, 112, 2.9, {
    wings: 2,
    wheels: true,
    lamp: true,
    face: true,
  });
}

// --------------------------------------------------------- the house

/** Bobo, in his helmet. */
function beaver(ctx: Ctx, x: number, base: number) {
  rect(ctx, "#5a3626", x + 7, base - 8, 11, 6);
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

function theHouse(ctx: Ctx) {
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
    figure(ctx, big(me, k), chat, x + 34, b, 1);
    figure(ctx, big(people.prospect, k), listen, x + 98, b, -1);
  });
  room(1, "MCO", "#3f4a90", "#28306a", "#b8c8ff", (x, b) => {
    rect(ctx, "#c9a07a", x + 48, b - 17, 34, 3);
    for (const at of [51, 76]) rect(ctx, "#8a6048", x + at, b - 14, 3, 14);
    rect(ctx, "#ff5f7a", x + 57, b - 31, 16, 14);
    rect(ctx, "#ffd23f", x + 63, b - 31, 4, 14);
    rect(ctx, "#ffd23f", x + 59, b - 34, 5, 3);
    rect(ctx, "#ffd23f", x + 66, b - 34, 5, 3);
    bubble(ctx, ["ALLOWED?"], x + 66, b - 52, x + 80);
    figure(ctx, big(me, k), listen, x + 32, b, 1);
    figure(ctx, big(europe, k), chat, x + 98, b, -1);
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
    figure(
      ctx,
      big(me, k),
      { ...chat, arms: [0.2, 1.6], hands: [0.7, 1.8] },
      x + 34,
      b,
      1,
    );
    figure(ctx, big(india[3], k), people.cheer(0.1), x + 100, b, -1);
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
    rect(ctx, "#2f7fe0", x + 62, b - 27, 2, 3);
    rect(ctx, "#2f7fe0", x + 62, b - 22, 2, 2);
    figure(ctx, big(me, k), listen, x + 34, b, 1);
    beaver(ctx, x + 91, b);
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
    figure(
      ctx,
      big(me, k),
      { ...chat, arms: [0.2, 2.0], hands: [0.6, 2.2] },
      x + 36,
      b,
      1,
    );
    figure(ctx, big(people.mario.look, k), chat, x + 90, b, -1);
    figure(ctx, big(india[2], k), listen, x + 111, b, -1);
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
    figure(
      ctx,
      big(me, k),
      { ...people.sit(0), lean: 0.2, arms: [0.9, 1.3], hands: [1.5, 2.0] },
      x + 34,
      b + 2,
      1,
    );
    rect(ctx, "#a8683c", x + 25, b - 11, 18, 11);
    figure(ctx, big(people.kid, k), people.cheer(0.1), x + 90, b, -1);
    figure(
      ctx,
      big(
        {
          ...people.kid,
          hair: "#1a1016",
          skin: "#8a5638",
          skinFar: "#643b26",
          shirt: "#ff7f96",
        },
        k,
      ),
      people.idle(0),
      x + 110,
      b,
      -1,
    );
  });
  for (const x of [126, 254]) rect(ctx, INK, x, TOP, 4, h * 2);
  for (const y of [TOP + h - 2, TOP + h * 2 - 2]) rect(ctx, INK, 0, y, W, 4);
  dither(ctx, 0, F + 2, W, END - F - 2, ["#3a2468", "#1c1040"]);
}

// --------------------------------------------------------- the waves

function home(ctx: Ctx) {
  const sky = document.createElement("canvas");
  sky.width = W;
  sky.height = 200;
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
  // The wave they're running for.
  for (let i = 0; i < 196; i++) {
    const k = i / 196;
    const h = 31 * Math.sin(Math.min(1, k * 1.35 + 0.22) * Math.PI) ** 0.7;
    if (!(h > 0)) continue;
    rect(ctx, "#12a0b0", i, 122 - h, 1, h);
    rect(ctx, "#35d0c8", i, 122 - h, 1, h * 0.35);
    rect(ctx, "#ffffff", i, 121 - h, 1, 3 + (i % 3));
    if (i % 5 === 0) rect(ctx, "#8ff0e0", i, 122 - h * 0.6, 1, h * 0.35);
  }
  dither(ctx, 0, 120, W, 16, ["#35c0c8", "#a8e8d8", "#ffe9b0"]);
  dither(ctx, 0, 134, W, END - 134, ["#ffdf9a", "#eab066", "#b8743c"]);
  const rand = seeded(8);
  for (let i = 0; i < 70; i++)
    rect(ctx, "#fff3c8", rand() * W, 138 + rand() * 44, 2, 1);

  const surfboard = (x: number, y: number, long: number, colour: string) => {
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
  };
  // Footprints, from the family to the two of them.
  for (let i = 0; i < 11; i++)
    rect(ctx, "#c98a4c", 158 + i * 11, 148 + (i % 2) * 3, 4, 1);
  figure(ctx, big(people.kid, 1.5), people.run(0.12), 92, 150, -1);
  surfboard(92, 121, 42, "#ffffff");
  figure(ctx, big(me, 1.5), people.run(0.62), 140, 150, -1);
  surfboard(141, 112, 62, "#6fe3d0");

  const [hx, hy] = figure(
    ctx,
    big(people.wife, 1.5),
    people.carry(0),
    300,
    152,
    -1,
  );
  ctx.save();
  ctx.translate(hx - 3, hy - 1);
  ctx.scale(1.5, 1.5);
  people.baby(ctx, 0, 0);
  ctx.restore();
  figure(
    ctx,
    big(people.daughter, 1.5),
    { ...people.idle(0), arms: [2.0, -0.2], hands: [2.3, 0.2] },
    262,
    152,
    -1,
  );
}

// --------------------------------------------------------- your turn

/** Him from the front, arms on a table at 116. */
function portrait(ctx: Ctx, x: number) {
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
  rect(ctx, "#d98a80", x - 6, face + 32, 12, 2);
  rect(ctx, "#d98a80", x - 8, face + 30, 2, 2);
  rect(ctx, "#d98a80", x + 6, face + 30, 2, 2);
  rect(ctx, dark, x - 2, face + 17, 5, 6);
  rect(ctx, skin, x - 2, face + 14, 3, 7);
  for (const e of [-11, 5]) {
    rect(ctx, "#ffffff", x + e, face + 13, 7, 5);
    rect(ctx, "#2a1620", x + e + 2, face + 13, 4, 5);
    rect(ctx, "#ffffff", x + e + 3, face + 14, 1, 1);
    rect(ctx, hair, x + e - 1, face + (e > 0 ? 7 : 8), 9, 2);
  }
}

function yourTurn(ctx: Ctx) {
  sunset(ctx, W, 112);
  disc(ctx, "#fff0a8", 84, 92, 22);
  mountain(ctx, 226, 104, 1.1);
  dither(ctx, 0, 102, W, 22, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
  for (let i = 0; i < 10; i++)
    rect(ctx, "#ffd98a", 66 + ((i * 29) % 30), 103 + i * 2, 16 - i, 1);
  dither(ctx, 0, 122, W, END - 122, ["#c98a5a", "#7a4450", "#3a2048"]);
  glow(ctx, "#ffb07a", 192, 80, 60, 52, 0.8);
  portrait(ctx, 192);
  for (const at of [70, 306]) rect(ctx, "#5a2a30", at, 128, 8, END - 128);
  rect(ctx, "#ffd9a8", 52, 116, 280, 3);
  rect(ctx, "#b8683c", 52, 119, 280, 11);
  // Forearms, hands together.
  const { skin, skinFar: dark } = me;
  limb(ctx, "#ffffff", 158, 106, 168, 114, 11);
  limb(ctx, "#ffffff", 226, 106, 216, 114, 11);
  limb(ctx, skin, 172, 114, 187, 114, 7);
  limb(ctx, skin, 212, 114, 197, 114, 7);
  rect(ctx, skin, 183, 109, 18, 10);
  for (const i of [-6, -2, 2, 6]) rect(ctx, dark, 192 + i, 110, 1, 8);
  thing(ctx, 96, 116, 1.5, { wings: 2, wheels: true, lamp: true, face: true });
  // A clean napkin, a pen and a coffee, on your side.
  for (let j = 0; j < 22; j++)
    rect(ctx, "#ffffff", 250 - j * 0.4, 97 + j, 44, 1);
  rect(ctx, "#d8cfe8", 242, 118, 44, 1);
  limb(ctx, "#e0457b", 262, 113, 280, 104, 2);
  rect(ctx, INK, 260, 113, 2, 2);
  rect(ctx, "#ffffff", 306, 105, 12, 11);
  rect(ctx, "#ffffff", 318, 107, 3, 6);
  rect(ctx, "#6a3a2a", 307, 105, 10, 2);
  for (const [at, y] of [
    [309, 99],
    [313, 95],
  ])
    rect(ctx, "#ffffff", at, y, 1, 4);
}

export const scenes: {
  name: string;
  draw: (ctx: Ctx) => void;
  lines: string[];
}[] = [
  {
    name: "1-the-conversation",
    draw: theTalk,
    lines: ["It always starts with", "a good conversation."],
  },
  {
    name: "2-around-the-world",
    draw: theWorld,
    lines: ["Then it goes around the world."],
  },
  {
    name: "3-india",
    draw: theTeam,
    lines: ["Someone in India", "gives it wings."],
  },
  {
    name: "4-everybody-adds",
    draw: theRelay,
    lines: ["Everyone adds something", "I'd never have thought of."],
  },
  {
    name: "5-the-build",
    draw: nightShift,
    lines: ["We build it together,", "robots included."],
  },
  {
    name: "6-the-face",
    draw: theFace,
    lines: ["And I get to see this face."],
  },
  {
    name: "7-the-house",
    draw: theHouse,
    lines: ["Banks, bathrooms, a surf club.", "All at the same time."],
  },
  { name: "8-the-waves", draw: home, lines: ["Unless the waves are good."] },
  {
    name: "9-your-turn",
    draw: yourTurn,
    lines: ["So, what's your idea?"],
  },
];

/** A scene as the film would show it, captions and all, five times the size. */
export function still(i: number) {
  const small = document.createElement("canvas");
  small.width = W;
  small.height = 200;
  const ctx = small.getContext("2d") as Ctx;
  scenes[i].draw(ctx);
  rect(ctx, "#000000", 0, 0, W, TOP);
  rect(ctx, "#000000", 0, END, W, 200 - END);
  const full = document.createElement("canvas");
  full.width = W * 5;
  full.height = 1000;
  const out = full.getContext("2d") as Ctx;
  out.imageSmoothingEnabled = false;
  out.drawImage(small, 0, 0, full.width, full.height);
  out.font = "100px VT323";
  out.textAlign = "center";
  const { lines } = scenes[i];
  lines.forEach((line, n) => {
    const y = 702 + (lines.length === 1 ? 92 : n * 98);
    const w = out.measureText(line).width + 34;
    out.fillStyle = "#ffd23f";
    out.fillRect(960 - w / 2, y, w, 98);
    out.fillStyle = "#1a0f2e";
    out.fillText(line, 960, y + 76);
  });
  return full.toDataURL("image/png");
}
