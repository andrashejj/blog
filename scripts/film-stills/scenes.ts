// The storyboard for the film: one picture per scene, drawn with the game's own
// people and places. 384 by 200, with the black bars the film has. `draw.mjs`
// turns them into pictures.
import * as people from "../../src/versions/game/figure";
import type { Look, Pose } from "../../src/versions/game/figure";
import { arch } from "../../src/versions/game/grid";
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
/** The client we follow from the first meeting to the campfire. */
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
const board: Look[] = [
  people.prospect,
  {
    skin: "#f0b48a",
    skinFar: "#bd7f58",
    hair: "#c9a05a",
    shirt: "#3f4a78",
    shirtFar: "#2a3258",
    shorts: "#3f4a78",
    shortsFar: "#2a3258",
    long: true,
  },
  {
    skin: "#8a5638",
    skinFar: "#643b26",
    hair: "#1a1016",
    shirt: "#6a5a8a",
    shirtFar: "#4a3d66",
    shorts: "#3c3c50",
    shortsFar: "#2a2a3a",
  },
  {
    skin: "#e8b08a",
    skinFar: "#b9805c",
    hair: "#7a4a30",
    shirt: "#4a6a78",
    shirtFar: "#334b56",
    shorts: "#3c3c50",
    shortsFar: "#2a2a3a",
  },
];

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

// ------------------------------------------------------- the boardroom

type Light = {
  sky: string[];
  far: string;
  near: string;
  lit: string;
  wall: string;
  frame: string;
  floor: string[];
  table: [string, string];
};
const COLD: Light = {
  sky: ["#5f6f94", "#8795b4", "#aab4c8", "#c6ccd6"],
  far: "#7c89a8",
  near: "#5b6788",
  lit: "#8592ae",
  wall: "#4b5272",
  frame: "#343a58",
  floor: ["#3b4060", "#2a2e4a"],
  table: ["#8b93ab", "#5d6484"],
};
const SUNNY: Light = {
  sky: ["#6a7fe0", "#c48ae0", "#ff9fa0", "#ffd68a"],
  far: "#c07ab0",
  near: "#8a5596",
  lit: "#ffe29a",
  wall: "#8a4a68",
  frame: "#54294e",
  floor: ["#7a3c58", "#4d2444"],
  table: ["#d98a4e", "#9a5634"],
};
const DUSK: Light = {
  sky: ["#1c0f5a", "#5a2286", "#c03a86", "#ff8a4a"],
  far: "#5a2a78",
  near: "#331757",
  lit: "#ffd23f",
  wall: "#2b1650",
  frame: "#170b33",
  floor: ["#2a1548", "#170b2e"],
  table: ["#a85e3c", "#6e3830"],
};

function boardroom(ctx: Ctx, light: Light) {
  const rand = seeded(7);
  rect(ctx, light.wall, 0, TOP, W, F - TOP);
  dither(ctx, 110, 26, 202, 82, light.sky);
  for (const [colour, low, high, step] of [
    [light.far, 18, 30, 15],
    [light.near, 8, 26, 21],
  ] as const)
    for (let x = 110; x < 312; x += step) {
      const h = low + rand() * high;
      const w = Math.min(step - 1, 312 - x);
      rect(ctx, colour, x, 108 - h, w, h);
      for (let y = 111 - h; y < 105; y += 5)
        for (let i = 2; i < w - 2; i += 4)
          if (rand() < 0.35) rect(ctx, light.lit, x + i, y, 2, 2);
    }
  for (const x of [108, 176, 244, 311]) rect(ctx, light.frame, x, 24, 3, 86);
  rect(ctx, light.frame, 108, 24, 206, 3);
  rect(ctx, light.frame, 108, 107, 206, 4);
  rect(ctx, light.frame, 0, F - 5, W, 5);
  dither(ctx, 0, F, W, END - F, light.floor);
}
function longTable(ctx: Ctx, light: Light, x: number, w: number) {
  const [top, side] = light.table;
  rect(ctx, top, x, 112, w, 4);
  rect(ctx, side, x, 116, w, 5);
  for (const at of [x + 10, x + w - 16]) rect(ctx, side, at, 121, 6, F - 119);
}
/** The screen on the wall, with the chart that only goes one way. */
function chart(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#12142a", x, y, 82, 54);
  rect(ctx, "#f4f6ff", x + 3, y + 3, 76, 48);
  for (let i = 0; i < 7; i++)
    rect(
      ctx,
      i === 6 ? "#ffb52e" : "#4a7ae0",
      x + 10 + i * 9,
      y + 45 - i * i * 0.7 - 5,
      6,
      i * i * 0.7 + 5,
    );
  limb(ctx, "#19a08f", x + 11, y + 32, x + 64, y + 10, 1);
  rect(ctx, "#19a08f", x + 60, y + 9, 6, 2);
  rect(ctx, "#19a08f", x + 64, y + 9, 2, 6);
}
/** The month on the wall. `full` is how many days have something in them. */
function calendar(ctx: Ctx, x: number, y: number, full: number, web: boolean) {
  rect(ctx, "#12142a", x - 1, y - 1, 52, 58);
  rect(ctx, "#fffaf0", x, y, 50, 56);
  rect(ctx, "#e0457b", x, y, 50, 11);
  sign(ctx, "#ffffff", "FOLLOW-UP", x + 8, y + 3);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 5; i++) {
      rect(ctx, "#d3cde0", x + 4 + i * 9, y + 14 + j * 8, 7, 6);
      if ((i * 7 + j * 11) % 25 < full)
        rect(
          ctx,
          ["#19b5a5", "#ffb52e", "#e0457b"][(i + j) % 3],
          x + 4 + i * 9,
          y + 14 + j * 8,
          7,
          6,
        );
    }
  if (!web) return;
  // A cobweb from the corner, and whoever made it.
  const [cx, cy] = [x + 50, y + 11];
  for (const a of [1.65, 1.95, 2.3, 2.65, 2.95])
    limb(
      ctx,
      "#8b90a8",
      cx,
      cy,
      cx + Math.cos(a) * 34,
      cy + Math.sin(a) * 34,
      1,
    );
  for (const r of [11, 20, 29])
    for (let a = 1.65; a < 2.95; a += 0.03)
      rect(ctx, "#8b90a8", cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1);
  rect(ctx, "#8b90a8", cx - 20, cy + 20, 1, 20);
  disc(ctx, "#1a1230", cx - 20, cy + 41, 3);
  for (const s of [-1, 1])
    for (const j of [-2, 0, 2])
      limb(
        ctx,
        "#1a1230",
        cx - 20,
        cy + 41,
        cx - 20 + s * 6,
        cy + 41 + j * 2,
        1,
      );
}

const clap: Pose = {
  ...people.sit(0),
  arms: [1.3, 1.1],
  hands: [1.9, 1.7],
};
const point: Pose = {
  ...people.idle(0),
  arms: [-0.2, -2.0],
  hands: [0.9, -2.2],
};

/** The thing itself, once it's built: one box that does one job. */
function product(ctx: Ctx, x: number, y: number, k = 1, shine = true) {
  const s = 18 * k;
  if (shine) glow(ctx, "#fff0a8", x, y - s / 2, s * 2, s * 1.5, 0.9);
  rect(ctx, "#8a4a10", x - s / 2 - 1, y - s - 1, s + 2, s + 1);
  rect(ctx, "#ffd23f", x - s / 2, y - s, s, s);
  rect(ctx, "#fff6c8", x - s / 2, y - s, s, 2 * k);
  rect(ctx, "#e09a1c", x - s / 2, y - 2 * k, s, 2 * k);
  limb(ctx, "#1a0f2e", x - 4 * k, y - 9 * k, x - k, y - 6 * k, 2 * k);
  limb(ctx, "#1a0f2e", x - k, y - 6 * k, x + 5 * k, y - 13 * k, 2 * k);
}

function politeNo(ctx: Ctx) {
  boardroom(ctx, COLD);
  chart(ctx, 14, 36);
  calendar(ctx, 322, 40, 0, true);
  figure(ctx, big(people.suited), point, 112, F, 1);
  const seats = [168, 212, 256, 300];
  seats.forEach((x, i) => {
    chair(ctx, x, -1, "#30365a");
    figure(ctx, big(board[i]), i % 2 ? people.sit(1) : clap, x, F, -1);
  });
  longTable(ctx, COLD, 142, 176);
  for (const x of [160, 204, 248]) {
    rect(ctx, "#e6e9f2", x, 109, 10, 3);
    rect(ctx, "#ffffff", x + 16, 107, 4, 5);
  }
  bubble(ctx, ["VERY", "INTERESTING!"], 162, 42, 164);
  bubble(ctx, ["VERY", "INTERESTING!"], 226, 32, 210);
  bubble(ctx, ["SO", "INTERESTING!"], 286, 50, 262);
}

// --------------------------------------------------------- going back

function goingBack(ctx: Ctx) {
  rect(ctx, "#2c2a52", 0, TOP, W, F - TOP);
  // The boardroom, behind glass, still at it.
  dither(ctx, 10, 30, 132, 102, ["#56648c", "#7482a6", "#8b97b4"]);
  rect(ctx, "#a9b4cc", 24, 42, 42, 28);
  for (let i = 0; i < 5; i++)
    rect(ctx, "#5f6e96", 29 + i * 7, 64 - i * 4, 5, 3 + i * 4);
  const ghost: Look = {
    skin: "#46527a",
    skinFar: "#3d4870",
    hair: "#36406a",
    shirt: "#414c76",
    shirtFar: "#38426a",
    shorts: "#38426a",
    shortsFar: "#333c62",
  };
  for (const [i, x] of [58, 84, 110].entries())
    figure(ctx, big(ghost, 1.15), people.sit(i), x, 131, -1);
  rect(ctx, "#566390", 40, 112, 92, 4);
  for (const x of [8, 74, 140]) rect(ctx, "#1a1838", x, 28, 3, F - 28);
  rect(ctx, "#1a1838", 8, 27, 135, 3);
  limb(ctx, "#a9b6d4", 92, 104, 128, 40, 1);
  limb(ctx, "#a9b6d4", 98, 104, 134, 40, 1);
  rect(ctx, "#1a1838", 46, 20, 58, 9);
  sign(ctx, "#8b97b4", "BOARDROOM", 57, 22);
  dither(ctx, 0, F, W, END - F, ["#3a2c4c", "#211a38"]);

  // Her desk, and the lamp.
  glow(ctx, "#6a4a6a", 258, 92, 110, 62, 0.95);
  glow(ctx, "#a8704e", 262, 100, 64, 40, 0.85);
  rect(ctx, "#1a1838", 262, TOP, 2, 20);
  for (let j = 0; j < 9; j++)
    rect(ctx, "#ffb52e", 258 - j * 1.4, 36 + j, 10 + j * 2.8, 1);
  rect(ctx, "#fff6c8", 250, 45, 26, 2);
  chair(ctx, 294, -1, "#5a3a6a");
  figure(
    ctx,
    big(client, 1.5),
    { ...people.sit(0), lean: 0.12, arms: [1.0, 1.5], hands: [2.3, 1.7] },
    292,
    F,
    -1,
  );
  // He took a box. The chair was hers.
  rect(ctx, "#a8703c", 198, F - 20, 26, 20);
  rect(ctx, "#c98d50", 198, F - 20, 26, 3);
  rect(ctx, "#7a4c2a", 209, F - 20, 3, 20);
  figure(
    ctx,
    big(me, 1.5),
    { ...people.sit(0), lean: 0.3, arms: [0.9, 0.5], hands: [2.2, 1.2] },
    212,
    F,
    1,
  );
  rect(ctx, "#b57440", 234, 110, 46, 4);
  rect(ctx, "#7a4630", 234, 114, 46, 3);
  for (const x of [237, 274]) rect(ctx, "#7a4630", x, 117, 3, F - 117);
  for (let i = 0; i < 5; i++)
    rect(
      ctx,
      i % 3 ? "#fff6e0" : "#d8cbb8",
      258 + ((i * 5) % 4),
      108 - i * 2,
      16,
      2,
    );
  rect(ctx, "#e0457b", 262, 98, 9, 2);
  // What's really the matter.
  bubble(ctx, ["", "", "", "", ""], 322, 32, 298);
  rect(ctx, "#1a0f2e", 291, 31, 64, 43);
  rect(ctx, "#ffffff", 292, 32, 62, 41);
  rect(ctx, "#ffffff", 298, 73, 5, 1);
  const rand = seeded(5);
  let [px, py] = [306, 50];
  for (let i = 0; i < 30; i++) {
    const nx = 298 + rand() * 50;
    const ny = 36 + rand() * 29;
    limb(ctx, i % 4 ? "#1a0f2e" : "#e0457b", px, py, nx, ny, 1);
    [px, py] = [nx, ny];
  }
  // The slides.
  rect(ctx, "#8b90b4", 166, F - 19, 18, 19);
  for (let x = 168; x < 184; x += 4) rect(ctx, "#5d6288", x, F - 17, 1, 16);
  limb(ctx, "#ffffff", 168, F - 23, 178, F - 29, 8);
  limb(ctx, "#4a7ae0", 170, F - 22, 177, F - 26, 2);
  rect(ctx, "#c3c8de", 165, F - 20, 20, 2);
  sign(ctx, "#a9b0d4", "SLIDES", 164, F - 43);
}

// --------------------------------------------------------- the one thing

function oneThing(ctx: Ctx) {
  dither(ctx, 0, TOP, W, 112, ["#2a1a5c", "#5a2a7c", "#a8487c", "#e07a6a"]);
  glow(ctx, "#ffb07a", 206, 84, 120, 60, 0.9);
  figure(
    ctx,
    big(me, 2.1),
    { ...people.idle(0), lean: 0.22, arms: [-1.55, 1.1], hands: [-1.75, 1.9] },
    128,
    160,
    1,
  );
  figure(
    ctx,
    big(client, 2.1),
    { ...people.idle(0), lean: 0.42, arms: [0.9, 1.2], hands: [1.9, 1.8] },
    286,
    160,
    -1,
  );
  rect(ctx, "#d98a4e", 0, 124, W, 5);
  rect(ctx, "#9a5634", 0, 129, W, 6);
  dither(ctx, 0, 135, W, END - 135, ["#5a2c48", "#301838"]);
  product(ctx, 206, 124, 1.9);
  const tag = (
    text: string,
    x: number,
    y: number,
    colour: string,
    tilt: number,
  ) => {
    const w = wide(text, 1) + 9;
    for (let i = 0; i < w; i++) {
      const up = Math.round(i * tilt);
      rect(ctx, "#1a0f2e", x + i, y - 1 + up, 1, 17);
      rect(ctx, colour, x + i, y + up, 1, 15);
      rect(ctx, "#ffffff", x + i, y + up, 1, 1);
    }
    [...text].forEach((char, i) => {
      const at = 5 + i * 4;
      sign(ctx, "#ffffff", char, x + at, y + 5 + Math.round(at * tilt));
    });
    for (let i = 0; i < 3; i++)
      rect(ctx, "#ffd9c4", x + w + 4 + i * 3, y + 4 + i * 4, 9 - i * 2, 1);
  };
  tag("DASHBOARD", 50, 30, "#4a7ae0", -0.2);
  tag("CHATBOT", 8, 52, "#19a08f", 0.22);
  tag("CRYPTO", 56, 62, "#e0457b", -0.28);
  tag("42 REPORTS", 4, 92, "#8a5ad0", -0.12);
  tag("DARK MODE", 46, 108, "#5a5a72", 0.1);
  // Two that are still waiting for their turn.
  rect(ctx, "#1a0f2e", 149, 110, 31, 14);
  rect(ctx, "#c4503c", 150, 111, 29, 13);
  sign(ctx, "#ffffff", "AVATAR", 153, 115);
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

  // The thing, twice as tall as they are, on its way up.
  const [px, s] = [212, 62];
  rect(ctx, "#6a5aa8", px - 46, F - 4, 92, 4);
  glow(ctx, "#c98a4a", px, F - 34, 66, 52, 0.85);
  rect(ctx, "#8a4a10", px - s / 2 - 1, F - 4 - s, s + 2, s);
  rect(ctx, "#ffd23f", px - s / 2, F - 4 - s, s, s);
  rect(ctx, "#e09a1c", px - s / 2, F - 10, s, 6);
  rect(ctx, "#fff6c8", px - s / 2, F - 4 - s, 40, 4);
  // The corner that's still open.
  rect(ctx, "#5a3a10", px + 9, F - 4 - s, 22, 22);
  for (const i of [0, 7, 14, 21])
    rect(ctx, "#c98a2a", px + 9 + i, F - 4 - s, 1, 22);
  for (const j of [0, 10, 21])
    rect(ctx, "#c98a2a", px + 9, F - 4 - s + j, 22, 1);
  limb(ctx, "#1a0f2e", px - 15, F - 36, px - 5, F - 26, 5);
  limb(ctx, "#1a0f2e", px - 5, F - 26, px + 8, F - 40, 5);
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
  rect(ctx, "#ffd23f", 272, 54, 17, 13);
  rect(ctx, "#fff6c8", 272, 54, 17, 2);
  robot(ctx, 158, F, 1, "out", "#a8d8c8");
  limb(ctx, "#e8f0ff", 173, F - 14, 180, F - 20, 2);
  robot(ctx, 322, F, -1, "up");
  rect(ctx, "#ffd23f", 313, F - 44, 19, 12);
  rect(ctx, "#fff6c8", 313, F - 44, 19, 2);
  robot(ctx, 352, F, -1, "up", "#d8b8e8");
  rect(ctx, "#ffd23f", 343, F - 44, 19, 12);
  rect(ctx, "#fff6c8", 343, F - 44, 19, 2);
  robot(ctx, 190, F - 4 - s, 1, "down", "#d8b8e8");
}

// --------------------------------------------------------- the turn

function theTurn(ctx: Ctx) {
  boardroom(ctx, SUNNY);
  chart(ctx, 14, 36);
  rect(ctx, "#6a3a62", 17, 39, 76, 48);
  limb(ctx, "#8a5278", 30, 84, 62, 42, 2);
  calendar(ctx, 322, 40, 11, false);
  // He's stopped talking. She's doing it.
  chair(ctx, 44, 1, "#54294e");
  figure(
    ctx,
    big(people.suited),
    { ...people.sit(0), lean: -0.16, arms: [0.3, 0.4], hands: [1.2, 1.3] },
    44,
    F,
    1,
  );
  figure(
    ctx,
    big(client, 1.45),
    { ...people.idle(0), lean: 0.05, arms: [1.35, -0.2], hands: [1.7, 0.6] },
    126,
    F,
    1,
  );
  const lean: Pose = {
    ...people.idle(0),
    lean: 0.38,
    arms: [0.8, 1.0],
    hands: [1.0, 1.1],
  };
  figure(ctx, big(board[0]), lean, 234, F, -1);
  figure(ctx, big(board[2]), { ...lean, lean: 0.25 }, 262, F, -1);
  figure(ctx, big(board[1]), lean, 288, F, -1);
  figure(ctx, big(board[3]), people.cheer(0.1), 312, F, -1);
  longTable(ctx, SUNNY, 142, 176);
  product(ctx, 180, 112, 1.3);
  bubble(ctx, ["HOW CAN WE", "AFFORD THIS?"], 222, 28, 222, { size: 2 });
}

// --------------------------------------------------------- the close

function theClose(ctx: Ctx) {
  const pane = (x: number, w: number, paint: () => void) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, TOP, w, END - TOP);
    ctx.clip();
    paint();
    ctx.restore();
  };
  // Signed.
  const first = document.createElement("canvas");
  first.width = W;
  first.height = 200;
  pane(0, 100, () => {
    rect(ctx, "#e0457b", 0, TOP, 100, 168);
    for (let i = -8; i < 20; i++)
      limb(ctx, "#cc3a6e", i * 16, TOP, i * 16 - 60, END, 4);
    rect(ctx, "#9a2452", 17, 53, 70, 84);
    rect(ctx, "#fffaf0", 14, 50, 70, 84);
    sign(ctx, "#1a0f2e", "CONTRACT", 20, 56, 1);
    for (let i = 0; i < 7; i++)
      rect(ctx, "#cfc6d8", 20, 66 + i * 5, 56 - ((i * 13) % 20), 2);
    limb(ctx, "#2f4fb0", 22, 124, 28, 116, 1);
    limb(ctx, "#2f4fb0", 28, 116, 32, 125, 1);
    limb(ctx, "#2f4fb0", 32, 125, 40, 119, 1);
    limb(ctx, "#2f4fb0", 40, 119, 52, 122, 1);
    rect(ctx, "#1a0f2e", 20, 128, 38, 1);
    // The stamp, just lifted.
    rect(ctx, "#19a06a", 40, 100, 42, 15);
    rect(ctx, "#fffaf0", 42, 102, 38, 11);
    sign(ctx, "#19a06a", "SIGNED", 50, 105);
    rect(ctx, "#5a3626", 46, 80, 32, 7);
    rect(ctx, "#8a5638", 46, 76, 32, 5);
    rect(ctx, "#8a5638", 57, 58, 10, 18);
    disc(ctx, "#b57440", 62, 54, 8);
    limb(ctx, "#ffffff", 100, 22, 84, 38, 13);
    limb(ctx, me.skin, 84, 38, 68, 51, 9);
    rect(ctx, me.skin, 55, 48, 16, 9);
    for (const x of [58, 62, 66]) rect(ctx, me.skinFar, x, 50, 1, 7);
  });
  // Live.
  pane(103, 100, () => {
    dither(ctx, 103, TOP, 100, 168, ["#04202a", "#0a4a52", "#12807a"]);
    glow(ctx, "#4fd8a8", 153, 50, 50, 32, 0.95);
    rect(ctx, "#06141c", 117, 34, 72, 32);
    rect(ctx, "#7dff9a", 117, 34, 72, 2);
    rect(ctx, "#7dff9a", 117, 64, 72, 2);
    disc(ctx, "#ff3b4b", 129, 50, 5);
    sign(ctx, "#7dff9a", "LIVE", 139, 43, 3);
    // A switch the size of a person, and the person.
    rect(ctx, "#2a4a5c", 166, 84, 24, F - 84);
    rect(ctx, "#4a7a8c", 166, 84, 24, 3);
    rect(ctx, "#06141c", 175, 92, 6, 32);
    limb(ctx, "#d5ecff", 178, 108, 164, 92, 4);
    disc(ctx, "#ff5f7a", 163, 91, 5);
    figure(
      ctx,
      big(client, 1.35),
      { ...people.idle(0), lean: 0.14, arms: [2.1, -2.3], hands: [1.9, -2.7] },
      142,
      F,
      1,
    );
    rect(ctx, "#06282e", 103, F, 100, END - F);
    rect(ctx, "#1d8a80", 103, F, 100, 2);
  });
  // Happy campers.
  pane(206, 178, () => {
    const rand = seeded(3);
    dither(ctx, 206, TOP, 178, F - TOP, [
      "#0a0830",
      "#241558",
      "#5a2a7c",
      "#a8487c",
    ]);
    for (let i = 0; i < 46; i++)
      rect(ctx, "#ffffff", 206 + rand() * 178, TOP + rand() * 60, 1, 1);
    for (let x = 206; x < 384; x += 13) {
      const h = 26 + rand() * 22;
      for (let j = 0; j < h; j++)
        rect(ctx, "#1d1446", x + 6 - j * 0.22, F - h + j, 1 + j * 0.44, 1);
    }
    dither(ctx, 206, F, 178, END - F, ["#3a2c4c", "#1c1434"]);
    glow(ctx, "#a85a4a", 292, F - 14, 76, 40, 0.9);
    for (let j = 0; j < 50; j++) {
      const half = 34 * (1 - j / 50);
      rect(ctx, "#ff7a2b", 352 - half, F - 1 - j, half * 2, 1);
      rect(ctx, "#b8501a", 352, F - 1 - j, half, 1);
      if (j < 34)
        rect(ctx, "#2a1624", 343 - half * 0.25, F - 1 - j, half * 0.5, 1);
    }
    rect(ctx, "#ffd23f", 351, F - 60, 1, 10);
    rect(ctx, "#ffd23f", 352, F - 60, 9, 5);
    for (const [x, w] of [
      [229, 22],
      [313, 20],
    ]) {
      rect(ctx, "#6b4a2f", x - w / 2, F - 15, w, 8);
      rect(ctx, "#8a6340", x - w / 2, F - 15, w, 2);
    }
    const roast: Pose = {
      ...people.sit(0),
      lean: 0.1,
      arms: [1.2, 0.8],
      hands: [1.65, 1.4],
    };
    const marshmallow = (look: Look, x: number, dir: 1 | -1, scale: number) => {
      const [hx, hy] = figure(ctx, big(look, scale), roast, x, F, dir);
      const tip = 284 - dir * 12;
      limb(ctx, "#a98a6a", hx, hy, tip, F - 31, 1);
      rect(ctx, "#ffffff", tip - 2, F - 34, 5, 5);
      rect(ctx, "#e8b98a", tip - 2, F - 31, 5, 2);
    };
    marshmallow(client, 230, 1, 1.35);
    marshmallow(board[0], 312, -1, 1.3);
    for (const at of [-9, 1])
      limb(ctx, "#6b4a2f", 282 + at, F - 1, 293 + at, F - 4, 3);
    for (let i = -8; i <= 8; i += 2) {
      const tall = (24 - Math.abs(i) * 2.2) * (0.8 + ((i * i) % 5) / 14);
      rect(ctx, "#e4560c", 287 + i, F - 4 - tall, 2, tall);
      rect(ctx, "#ffb03a", 287 + i, F - 4 - tall * 0.6, 2, tall * 0.6);
      if (Math.abs(i) < 5)
        rect(ctx, "#fff0a8", 287 + i, F - 4 - tall * 0.3, 2, tall * 0.3);
    }
    for (let i = 0; i < 9; i++)
      rect(ctx, "#ffb03a", 274 + rand() * 28, F - 40 - rand() * 40, 1, 1);
  });
  for (const x of [100, 203]) rect(ctx, "#000000", x, TOP, 3, 168);
}

// --------------------------------------------------------- the proof

function theProof(ctx: Ctx) {
  const rand = seeded(12);
  dither(ctx, 0, TOP, W, 80, ["#0b0a34", "#241a66", "#5a3590", "#b0568e"]);
  for (let i = 0; i < 50; i++)
    rect(ctx, "#e8e0ff", rand() * W, TOP + rand() * 34, 1, 1);
  // The far shore: everywhere he's worked, with the lights on.
  const shore = 92;
  for (let i = 0; i < W; i++) {
    const h = 20 + 9 * Math.sin(i / 31) + 5 * Math.sin(i / 9);
    rect(ctx, "#33246e", i, shore - h, 1, h);
  }
  dither(ctx, 0, shore, W, END - shore, [
    "#8a4a8c",
    "#4a3a8c",
    "#26286c",
    "#151848",
  ]);
  const signs: [string, number, number, string][] = [
    ["CREDIT SUISSE", 34, 42, "#8fb4ff"],
    ["AVALOQ", 97, 34, "#6fe3d0"],
    ["MOTIF", 137, 54, "#8ff0d0"],
    ["WONDR", 177, 40, "#ff8fc8"],
    ["BAUBIBER", 226, 54, "#a8f07a"],
    ["MCO", 268, 36, "#9ab4ff"],
  ];
  for (const [text, x, y, ink] of signs) {
    const w = wide(text, 1) + 10;
    rect(ctx, "#150f3c", x - w / 2 + 3, y + 10, w - 6, shore - y - 10);
    for (let wy = y + 17; wy < shore - 3; wy += 6)
      for (let wx = x - w / 2 + 6; wx < x + w / 2 - 6; wx += 5)
        if (rand() < 0.6) rect(ctx, "#ffd98a", wx, wy, 2, 3);
    rect(ctx, ink, x - w / 2 - 1, y - 1, w + 2, 13);
    rect(ctx, "#0c0828", x - w / 2, y, w, 11);
    sign(ctx, ink, text, x - w / 2 + 5, y + 3);
    for (let j = 0; j < 26; j += 2)
      rect(ctx, ink, x - w / 4 + ((j * 7) % 9) - 4, shore + 2 + j, w / 2, 1);
  }
  // Pier, most of the way down, by the bow.
  for (let i = 0; i < 74; i++) {
    const x = 36 + i;
    const y = 112 - i * 0.42 + 8;
    rect(ctx, "#f4f6ff", x, y, 1, 148 - y);
    if (i % 18 > 5 && i % 18 < 15) rect(ctx, "#4a6ab8", x, y + 9, 1, 9);
    rect(ctx, "#3f5fd0", x, y - 4, 1, 5);
  }
  limb(ctx, "#c3c9e0", 78, 96, 74, 84, 2);
  for (let i = 0; i < 44; i++) {
    const y = 74 - i * 0.42 + 8;
    rect(ctx, "#1d2860", 54 + i, y, 1, 18);
  }
  [..."PIER"].forEach((char, i) => {
    sign(ctx, "#ffd23f", char, 59 + i * 9, 78 - i * 3.8, 2);
  });
  dither(ctx, 0, 124, 236, END - 124, ["#3a3486", "#232463", "#151848"]);
  for (let i = 0; i < 26; i++)
    rect(ctx, "#7a74c8", rand() * 230, 128 + rand() * 50, 5 + rand() * 9, 1);
  for (let i = 0; i < 16; i++)
    rect(ctx, "#dbe6ff", 32 + rand() * 84, 119 + rand() * 8, 3, 3);
  rect(ctx, "#dbe6ff", 30, 125, 88, 1);

  // Mario has him by the hand.
  const deck = 126;
  const swim: Pose = {
    lean: 0.5,
    thighs: [-0.3, -0.5],
    shins: [-0.6, -0.9],
    arms: [2.0, 0.9],
    hands: [2.1, 1.4],
  };
  figure(ctx, big(me, 1.45), swim, 178, 158, 1);
  dither(ctx, 150, 134, 60, 50, ["#33307e", "#232463", "#151848"]);
  for (const x of [156, 164, 186, 196])
    rect(ctx, "#dbe6ff", x, 133 + (x % 3), 7, 2);
  for (const x of [214, 266, 318, 370]) {
    rect(ctx, "#3a2438", x, deck, 7, END - deck);
    rect(ctx, "#5a3a4a", x, deck, 2, END - deck);
  }
  rect(ctx, "#a8683c", 208, deck, W - 208, 5);
  rect(ctx, "#d08a50", 208, deck, W - 208, 2);
  rect(ctx, "#6b3f30", 208, deck + 5, W - 208, 2);
  figure(
    ctx,
    big(people.mario.look, 1.45),
    {
      lean: 0.75,
      thighs: [1.1, -0.35],
      shins: [-0.3, -0.75],
      arms: [1.25, -0.9],
      hands: [1.15, -1.1],
    },
    234,
    deck,
    -1,
  );
  // And the next one's already on the jetty.
  rect(ctx, "#ffd23f", 284, deck - 34, 74, 30);
  rect(ctx, "#e09a1c", 284, deck - 8, 74, 4);
  for (const x of [292, 312, 332]) rect(ctx, "#1d2860", x, deck - 27, 12, 10);
  rect(ctx, "#ff7a2b", 278, deck - 39, 58, 5);
  for (const x of [340, 348, 356]) rect(ctx, "#a98a6a", x, deck - 46, 2, 12);
  for (const x of [292, 344]) rect(ctx, "#6b4a2f", x, deck - 4, 8, 4);
  rect(ctx, "#ffd23f", 288, deck - 62, 46, 18);
  rect(ctx, "#fff6c8", 288, deck - 62, 46, 2);
  sign(ctx, "#14131c", "FLIPP", 292, deck - 58, 2);
  for (const x of [296, 324]) rect(ctx, "#a98a6a", x, deck - 44, 2, 5);
  limb(ctx, "#a98a6a", 362, deck - 1, 374, deck - 36, 2);
  limb(ctx, "#a98a6a", 370, deck - 1, 382, deck - 36, 2);
  for (let i = 1; i < 6; i++)
    rect(ctx, "#a98a6a", 362 + i * 2, deck - i * 6, 9, 1);
}

// --------------------------------------------------------- home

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

// --------------------------------------------------------- the ask

function theAsk(ctx: Ctx) {
  boardroom(ctx, DUSK);
  calendar(ctx, 322, 40, 15, false);
  product(ctx, 54, 74, 1.5);
  rect(ctx, "#6e3830", 26, 74, 56, 4);
  rect(ctx, "#a85e3c", 26, 74, 56, 1);
  glow(ctx, "#8a3a78", 186, 76, 74, 56, 0.9);

  // Him, from the front, arms on the table.
  const x = 186;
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
  for (const at of [76, 288]) rect(ctx, DUSK.table[1], at, 130, 8, 10);
  rect(ctx, DUSK.table[0], 62, 116, 248, 6);
  rect(ctx, DUSK.table[1], 62, 122, 248, 8);
  // Forearms, hands together.
  limb(ctx, "#ffffff", x - 34, 106, x - 24, 114, 11);
  limb(ctx, "#ffffff", x + 34, 106, x + 24, 114, 11);
  limb(ctx, skin, x - 20, 114, x - 5, 114, 7);
  limb(ctx, skin, x + 20, 114, x + 5, 114, 7);
  rect(ctx, skin, x - 9, 109, 18, 10);
  for (const i of [-6, -2, 2, 6]) rect(ctx, dark, x + i, 110, 1, 8);

  // The chair's yours.
  const cx = 322;
  rect(ctx, "#0d0620", cx - 30, 103, 60, 62);
  rect(ctx, "#5a3a8c", cx - 28, 101, 56, 62);
  rect(ctx, "#7a54b4", cx - 28, 101, 56, 3);
  rect(ctx, "#452a70", cx - 21, 109, 42, 46);
  rect(ctx, "#0d0620", cx - 40, 138, 8, 26);
  rect(ctx, "#0d0620", cx + 32, 138, 8, 26);
  rect(ctx, "#5a3a8c", cx - 42, 134, 12, 5);
  rect(ctx, "#5a3a8c", cx + 30, 134, 12, 5);
  rect(ctx, "#0d0620", cx - 38, 163, 76, 8);
  rect(ctx, "#0d0620", cx - 3, 171, 6, 13);
}

export const scenes: {
  name: string;
  draw: (ctx: Ctx) => void;
  lines: string[];
}[] = [
  {
    name: "1-the-polite-no",
    draw: politeNo,
    lines: ['"Very interesting."', "In sales, that's a no."],
  },
  {
    name: "2-going-back",
    draw: goingBack,
    lines: ["So I go back without", "the slides, and I listen."],
  },
  {
    name: "3-the-one-thing",
    draw: oneThing,
    lines: ["They don't need all this.", "They need one thing to work."],
  },
  {
    name: "4-the-night-shift",
    draw: nightShift,
    lines: ["And I can build it,", "so they don't wait long."],
  },
  {
    name: "5-the-turn",
    draw: theTurn,
    lines: ["That's when", "the questions change."],
  },
  {
    name: "6-the-close",
    draw: theClose,
    lines: ["Signed. Live. Happy campers."],
  },
  {
    name: "7-the-proof",
    draw: theProof,
    lines: ["One sank.", "We built the next one."],
  },
  { name: "8-home", draw: home, lines: [] },
  {
    name: "9-the-ask",
    draw: theAsk,
    lines: ["So, who's telling you", 'it\'s "very interesting"?'],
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
    const y = 702 + (lines.length === 1 ? 50 : n * 98);
    const w = out.measureText(line).width + 34;
    out.fillStyle = "#ffd23f";
    out.fillRect(960 - w / 2, y, w, 98);
    out.fillStyle = "#1a0f2e";
    out.fillText(line, 960, y + 76);
  });
  return full.toDataURL("image/png");
}
