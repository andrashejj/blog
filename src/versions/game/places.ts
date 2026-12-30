import {
  FAR_W,
  FLOOR,
  ROOM,
  type Rand,
  SLAB,
  VIEW_H,
  arch,
  barrel,
  bricks,
  hills,
} from "./grid";
import { type Ctx, dither, limb, rect, sign } from "./pixels";

// The places I grew up, studied and worked. `far` slides behind, `near` stays.

const disc = (ctx: Ctx, colour: string, x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++) {
    const half = Math.sqrt(r * r - j * j);
    rect(ctx, colour, x - half, y + j, half * 2, 1);
  }
};
/** A roof, or anything else that narrows to a point. */
const spire = (
  ctx: Ctx,
  colour: string,
  x: number,
  y: number,
  w: number,
  h: number,
) => {
  for (let j = 0; j < h; j++) {
    const half = (w / 2) * (1 - j / h);
    rect(ctx, colour, x - half, y - j - 1, Math.max(1, half * 2), 1);
  }
};
/** Letters over a door, on a plate. */
const plaque = (
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  plate: string,
) => {
  const w = (text.length * 4 - 1) * size;
  rect(ctx, plate, x - w / 2 - 4, y - 4, w + 8, size * 5 + 8);
  sign(ctx, ink, text, x - w / 2, y, size);
};
const windows = (
  ctx: Ctx,
  colour: string,
  x: number,
  y: number,
  count: number,
  step: number,
  w: number,
  h: number,
) => {
  for (let i = 0; i < count; i++) rect(ctx, colour, x + i * step, y, w, h);
};

// Budapest: Parliament over the Danube, the Chain Bridge, and the little
// yellow underground below the street.
export function budapestFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 112, [
    "#2a1a6a",
    "#6a2f92",
    "#c44a8a",
    "#ff8a6a",
    "#ffcf8a",
  ]);
  for (let i = 0; i < 26; i++)
    rect(ctx, "#e8d9ff", rand() * FAR_W, rand() * 30, 1, 1);
  disc(ctx, "#fff0c0", 262, 60, 14);
  hills(ctx, 104, 22, 58, "#5a3a86", "#7a55a0");
  dither(ctx, 0, 104, FAR_W, 24, ["#ffb07a", "#a8588e", "#4a3a86"]);
  const wall = "#ffe3b8";
  const shade = "#d99a86";
  const roof = "#a8434f";
  const y = 105;
  rect(ctx, wall, 26, y - 24, 168, 24);
  rect(ctx, shade, 26, y - 3, 168, 3);
  rect(ctx, roof, 26, y - 28, 168, 4);
  windows(ctx, "#8a4a72", 30, y - 20, 28, 6, 2, 6);
  windows(ctx, "#8a4a72", 30, y - 10, 28, 6, 2, 6);
  for (let x = 26; x <= 194; x += 12) spire(ctx, wall, x, y - 26, 4, 11);
  for (const x of [84, 136]) {
    rect(ctx, wall, x - 5, y - 44, 10, 44);
    spire(ctx, roof, x, y - 44, 11, 20);
  }
  rect(ctx, wall, 94, y - 46, 32, 46);
  windows(ctx, "#8a4a72", 98, y - 42, 5, 6, 3, 12);
  for (let j = 0; j < 18; j++) {
    const half = 16 * Math.sqrt(1 - (j / 18) ** 2);
    rect(ctx, j % 5 ? roof : "#c9606a", 110 - half, y - 47 - j, half * 2, 1);
  }
  spire(ctx, wall, 110, y - 63, 6, 24);
  // The Chain Bridge, lamps lit.
  const deck = 100;
  for (let i = 0; i < 206; i++) {
    const at = (i + 26) % 104;
    const sag = 27 * (1 - Math.sin((at / 104) * Math.PI));
    rect(ctx, "#ffe0a0", 212 + i, deck - 4 - sag, 1, 1);
    if (i % 6 === 0) rect(ctx, "#8a5a82", 212 + i, deck - 4 - sag, 1, 4 + sag);
  }
  rect(ctx, "#5a3560", 206, deck, 212, 4);
  for (const x of [290, 394]) {
    arch(ctx, "#ffe3b8", "#c46a86", x, deck + 1, 5, 34);
    rect(ctx, "#ffe3b8", x - 9, deck - 35, 18, 4);
    rect(ctx, "#5a3560", x - 9, deck + 4, 18, 10);
  }
  for (let i = 0; i < 40; i++)
    rect(ctx, "#ffd9a0", rand() * FAR_W, 108 + rand() * 18, 4 + rand() * 8, 1);
}
export function budapestNear(ctx: Ctx) {
  const y = FLOOR[1];
  // Embankment railing, a lamp, and a column for posters.
  for (let x = 0; x < ROOM; x += 9) rect(ctx, "#3a2450", x, y - 13, 1, 13);
  rect(ctx, "#3a2450", 0, y - 14, ROOM, 2);
  for (const x of [34, 128, 342]) {
    rect(ctx, "#2a1838", x, y - 50, 2, 50);
    rect(ctx, "#ffe9a8", x - 3, y - 57, 8, 7);
    rect(ctx, "#2a1838", x - 4, y - 59, 10, 2);
  }
  rect(ctx, "#1f5a4c", 205, y - 66, 38, 66);
  rect(ctx, "#2f7a64", 207, y - 66, 7, 66);
  rect(ctx, "#174438", 201, y - 69, 46, 4);
  disc(ctx, "#1f5a4c", 224, y - 70, 9);
  rect(ctx, "#ffd23f", 223, y - 84, 2, 6);
  rect(ctx, "#174438", 201, y - 4, 46, 4);
  // The underground.
  const g = FLOOR[2];
  rect(ctx, "#efe6d2", 0, y + 6, ROOM, g - y - 6);
  for (let j = y + 12; j < g; j += 6) rect(ctx, "#d3c5b4", 0, j, ROOM, 1);
  for (let x = 0; x < ROOM; x += 12)
    rect(ctx, "#d3c5b4", x, y + 6, 1, g - y - 6);
  rect(ctx, "#7a2f3f", 0, g - 12, ROOM, 3);
  for (const x of [4, 124, 376]) {
    rect(ctx, "#2f6a4c", x, y + 6, 4, g - y - 6);
    rect(ctx, "#2f6a4c", x - 3, y + 6, 10, 4);
  }
  rect(ctx, "#1c1428", 140, g - 46, 226, 46);
  rect(ctx, "#ffd23f", 146, g - 38, 208, 32);
  rect(ctx, "#d99a1c", 146, g - 12, 208, 6);
  rect(ctx, "#8a2f2a", 146, g - 20, 208, 2);
  for (let x = 152; x < 340; x += 29) {
    rect(ctx, "#5a2f2a", x - 1, g - 35, 22, 14);
    rect(ctx, "#fff0c0", x, g - 34, 20, 12);
    rect(ctx, "#d9b880", x + 9, g - 34, 1, 12);
  }
  for (const x of [168, 196, 300, 330]) disc(ctx, "#14101a", x, g - 4, 4);
}

// Germany: timber-framed houses, a church and a lot of green.
export function germanyFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 128, ["#3f6fd0", "#7fa8ea", "#c4d9f4", "#ffe9c8"]);
  for (let i = 0; i < 6; i++) {
    const x = rand() * FAR_W;
    const y = 14 + rand() * 32;
    rect(ctx, "#ffffff", x, y, 34, 5);
    rect(ctx, "#ffffff", x + 7, y - 4, 18, 5);
    rect(ctx, "#d5e0f5", x, y + 4, 34, 1);
  }
  hills(ctx, 92, 26, 52, "#7fa0b8", "#a4c0c8");
  hills(ctx, 108, 20, 37, "#5f9a5c", "#94c46a");
  rect(ctx, "#f0e4d0", 196, 62, 14, 44);
  rect(ctx, "#cdbfae", 206, 62, 4, 44);
  spire(ctx, "#4a5a6a", 203, 62, 18, 34);
  rect(ctx, "#4a5a6a", 201, 70, 4, 7);
  rect(ctx, "#f0e4d0", 210, 84, 32, 22);
  for (let j = 0; j < 10; j++)
    rect(ctx, "#a8543c", 208 + j, 84 - j, 36 - j * 2, 1);
  for (let i = 0; i < 26; i++) {
    const x = rand() * FAR_W;
    disc(ctx, i % 2 ? "#3f7a4c" : "#549a50", x, 112, 5 + rand() * 5);
  }
  rect(ctx, "#549a50", 0, 114, FAR_W, VIEW_H - 114);
}
function timbered(
  ctx: Ctx,
  x: number,
  w: number,
  h: number,
  wall: string,
  beam: string,
  roof: string,
) {
  const y = FLOOR[1];
  rect(ctx, wall, x, y - h, w, h);
  for (let j = 0; j < 26; j++)
    rect(
      ctx,
      j % 4 ? roof : "#7a3a34",
      x - 4 + (j * (w + 8)) / 54,
      y - h - j,
      (w + 8) * (1 - j / 27),
      1,
    );
  for (const up of [h, Math.round(h / 2), 2]) rect(ctx, beam, x, y - up, w, 2);
  const step = w / 3;
  for (let i = 0; i <= 3; i++)
    rect(ctx, beam, Math.min(x + i * step, x + w - 2), y - h, 2, h);
  for (const i of [0, 2]) {
    limb(ctx, beam, x + i * step + 2, y - 2, x + (i + 1) * step, y - h / 2, 1);
    limb(ctx, beam, x + (i + 1) * step, y - h / 2, x + i * step + 2, y - h, 1);
  }
  rect(ctx, "#6aa8c8", x + step + 4, y - h + 6, step - 6, 10);
  rect(ctx, "#ffffff", x + step + 4, y - h + 11, step - 6, 1);
  rect(ctx, "#e0457b", x + step + 2, y - h + 17, step - 2, 3);
  arch(ctx, beam, "#3b2326", x + w / 2, y, 5, h / 2 - 5);
}
export function germanyNear(ctx: Ctx) {
  const y = FLOOR[1];
  timbered(ctx, 12, 48, 54, "#fff0d8", "#5a3428", "#b8543c");
  timbered(ctx, 72, 42, 46, "#f4d9a8", "#4a2c30", "#a04a3c");
  timbered(ctx, 292, 44, 50, "#ffe9d0", "#5a3428", "#b8543c");
  timbered(ctx, 342, 40, 58, "#e8c9a0", "#4a2c30", "#8f4534");
  // Bikes, because of course.
  for (const x of [222, 242]) {
    for (const r of [0, 13]) {
      disc(ctx, "#2a2438", x + r - 6, y - 5, 5);
      disc(ctx, "#94b8c8", x + r - 6, y - 5, 3);
    }
    limb(ctx, "#e02f3c", x - 6, y - 5, x, y - 12, 1);
    limb(ctx, "#e02f3c", x, y - 12, x + 7, y - 5, 1);
    limb(ctx, "#e02f3c", x + 6, y - 5, x + 4, y - 14, 1);
  }
  for (const x of [28, 200, 262, 332]) {
    arch(ctx, "#74604a", "#1f1818", x, FLOOR[2], 21, 46);
  }
}

// Zurich: the lake, the hills and the two round towers of the Grossmünster.
export function zurichFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 100, [
    "#33409a",
    "#6a62c4",
    "#c486c8",
    "#ffb49a",
    "#ffe0a8",
  ]);
  for (let i = 0; i < FAR_W; i++) {
    const top = 74 - 13 * Math.abs(Math.sin(i / 23)) - 7 * Math.sin(i / 7);
    rect(ctx, "#8d86c4", i, top, 1, 30);
    rect(ctx, "#fff0f0", i, top, 1, 4 + (i % 3));
  }
  hills(ctx, 92, 16, 64, "#6a62a4", "#8a80bc");
  dither(ctx, 0, 92, FAR_W, 40, ["#ffcfa8", "#8a86d0", "#4a5cb0"]);
  for (let x = -3; x < FAR_W; x += 17) {
    const h = 13 + rand() * 15;
    rect(ctx, x % 2 ? "#e8b9a0" : "#d49a98", x, 112 - h, 16, h + 20);
    for (let j = 0; j < 7; j++)
      rect(ctx, "#8f4a5a", x + j, 112 - h - j, 16 - j * 2, 1);
    for (let i = 0; i < 3; i++)
      rect(
        ctx,
        rand() < 0.5 ? "#ffe9a8" : "#7a5a86",
        x + 3 + i * 4,
        117 - h,
        2,
        3,
      );
  }
  for (const x of [58, 76]) {
    rect(ctx, "#f4dcc0", x, 58, 12, 54);
    rect(ctx, "#cfa8a0", x + 9, 58, 3, 54);
    windows(ctx, "#6a4a7a", x + 2, 64, 2, 5, 3, 7);
    disc(ctx, "#6a5a9a", x + 6, 57, 6);
    rect(ctx, "#ffd23f", x + 5, 46, 1, 6);
  }
  rect(ctx, "#f4dcc0", 88, 84, 32, 28);
  rect(ctx, "#e4ccb4", 258, 76, 12, 36);
  spire(ctx, "#3f9a8a", 264, 76, 13, 40);
}
export function ethNear(ctx: Ctx) {
  const y = FLOOR[1];
  const wall = "#efe2c8";
  const shade = "#cdb9a4";
  // The main building and its dome.
  rect(ctx, wall, 14, y - 50, 250, 50);
  rect(ctx, shade, 14, y - 50, 250, 3);
  rect(ctx, shade, 14, y - 25, 250, 2);
  for (let x = 22; x < 258; x += 17) {
    if (x > 104 && x < 164) continue;
    arch(ctx, shade, "#4a5a8a", x + 4, y - 27, 4, 17);
    rect(ctx, "#4a5a8a", x, y - 19, 9, 13);
  }
  rect(ctx, wall, 106, y - 60, 66, 60);
  rect(ctx, shade, 104, y - 62, 70, 3);
  for (let j = 0; j < 27; j++) {
    const half = 27 * Math.sqrt(1 - (j / 28) ** 2);
    rect(
      ctx,
      j % 7 === 6 ? "#a85a4c" : "#c4705a",
      139 - half,
      y - 63 - j,
      half * 2,
      1,
    );
  }
  rect(ctx, wall, 134, y - 96, 10, 7);
  spire(ctx, "#4a5a8a", 139, y - 96, 12, 9);
  sign(ctx, "#8a4a3c", "ETH", 139 - 16.5, y - 56, 3);
  for (const x of [112, 126, 148, 162]) rect(ctx, shade, x, y - 36, 4, 36);
  arch(ctx, shade, "#2a2d52", 139, y, 6, 26);
  // The robot lab underneath.
  const g = FLOOR[2];
  rect(ctx, "#10182e", 0, y + 6, ROOM, g - y - 6);
  for (let x = 0; x < ROOM; x += 16)
    rect(ctx, "#1a2644", x, y + 6, 1, g - y - 6);
  for (let j = y + 14; j < g; j += 12) rect(ctx, "#1a2644", 0, j, ROOM, 1);
  for (const x of [16, 296, 336]) {
    rect(ctx, "#2f3f6a", x, g - 16, 30, 16);
    rect(ctx, "#4a5c92", x, g - 16, 30, 2);
    rect(ctx, "#0a1020", x + 6, g - 34, 20, 14);
    for (let i = 0; i < 4; i++)
      rect(ctx, "#8fe3cf", x + 8, g - 32 + i * 3, 5 + ((i * 5 + x) % 11), 1);
  }
}
export function officeNear(ctx: Ctx) {
  const y = FLOOR[1];
  const wall = "#e4d3c4";
  // A wall with two big windows cut out of it.
  rect(ctx, wall, 0, 0, ROOM, 24);
  rect(ctx, wall, 0, 96, ROOM, y - 96);
  for (const [x, w] of [
    [0, 22],
    [110, 162],
    [366, 18],
  ])
    rect(ctx, wall, x, 0, w, y);
  rect(ctx, "#c4ac9c", 0, y - 5, ROOM, 5);
  for (const [x, w] of [
    [22, 88],
    [272, 94],
  ]) {
    rect(ctx, "#8a6a5c", x, 94, w, 3);
    rect(ctx, "#8a6a5c", x, 23, w, 2);
    for (const at of [0, w / 2, w - 2]) rect(ctx, "#8a6a5c", x + at, 24, 2, 72);
  }
  plaque(ctx, "MARC BRANDIS CONSULTING", 191, 27, 1, "#fff6e0", "#2f3f6a");
  // Whiteboard: boxes, arrows, and the box everybody argues about.
  rect(ctx, "#8f86a8", 124, 70, 104, 40);
  rect(ctx, "#ffffff", 126, 72, 100, 36);
  for (const [x, by, colour] of [
    [132, 78, "#3f6fd0"],
    [166, 78, "#3f6fd0"],
    [200, 78, "#e02f3c"],
    [166, 96, "#19a06a"],
  ] as const) {
    rect(ctx, colour, x, by, 19, 9);
    rect(ctx, "#ffffff", x + 1, by + 1, 17, 7);
  }
  rect(ctx, "#2a2d52", 151, 82, 15, 1);
  rect(ctx, "#2a2d52", 185, 82, 15, 1);
  rect(ctx, "#2a2d52", 175, 87, 1, 9);
  sign(ctx, "#e02f3c", "?", 208, 80);
  // Desks, and the kind of screens we had.
  for (const x of [34, 74, 252]) {
    rect(ctx, "#8a5a3c", x, y - 17, 34, 3);
    rect(ctx, "#5a3a2c", x + 2, y - 14, 2, 14);
    rect(ctx, "#5a3a2c", x + 30, y - 14, 2, 14);
    rect(ctx, "#d9cdb4", x + 6, y - 34, 19, 15);
    rect(ctx, "#0f2a2a", x + 8, y - 32, 13, 10);
    for (let i = 0; i < 3; i++)
      rect(ctx, "#7bd13c", x + 9, y - 31 + i * 3, 4 + ((i * 3 + x) % 7), 1);
    rect(ctx, "#b8a98f", x + 11, y - 19, 9, 2);
  }
  // A plant that's doing its best.
  rect(ctx, "#a8543c", 368, y - 11, 11, 11);
  for (const a of [-0.7, -0.2, 0.3, 0.8])
    limb(ctx, "#3f8a4c", 373, y - 11, 373 + a * 13, y - 34, 2);
}
export function bankNear(ctx: Ctx, _: Rand, width: number) {
  const y = FLOOR[1];
  const marble = "#d5dcec";
  const vein = "#aab6d0";
  // Windows from floor to ceiling, columns between them.
  rect(ctx, marble, 0, 0, width, 42);
  rect(ctx, vein, 0, 40, width, 2);
  rect(ctx, marble, 0, y - 12, width, 12);
  rect(ctx, vein, 0, y - 12, width, 1);
  for (let x = 0; x <= width; x += 64) {
    rect(ctx, marble, x - 8, 26, 16, y - 26);
    for (const i of [-5, 0, 5]) rect(ctx, vein, x + i, 48, 1, y - 60);
    rect(ctx, "#f4f7ff", x - 11, 42, 22, 5);
    rect(ctx, "#f4f7ff", x - 11, y - 14, 22, 4);
  }
  plaque(ctx, "CREDIT SUISSE", 128, 24, 2, "#ffffff", "#0f2a5a");
  // The counter, with the two things I built on the screens.
  rect(ctx, "#1f3566", 18, y - 22, 66, 22);
  rect(ctx, "#5b7fc4", 18, y - 23, 66, 3);
  for (const x of [26, 54]) {
    rect(ctx, "#0a1430", x, y - 44, 24, 18);
    rect(ctx, "#5b7fc4", x + 10, y - 26, 4, 3);
  }
  for (let i = 0; i < 5; i++)
    rect(
      ctx,
      i === 4 ? "#ffd23f" : "#5b8cff",
      29 + i * 4,
      y - 30 - i * 2,
      3,
      2 + i * 2,
    );
  disc(ctx, "#19b5a5", 66, y - 35, 6);
  rect(ctx, "#ffd23f", 66, y - 41, 6, 6);
  // The vault, on the other side of the gate.
  disc(ctx, "#55648a", 352, y - 27, 25);
  disc(ctx, "#8f9cc0", 352, y - 27, 22);
  disc(ctx, "#6a789f", 352, y - 27, 17);
  for (let a = 0; a < 6; a++)
    limb(
      ctx,
      "#ffd23f",
      352,
      y - 27,
      352 + Math.cos((a * Math.PI) / 3) * 11,
      y - 27 + Math.sin((a * Math.PI) / 3) * 11,
      2,
    );
}
export function factoryNear(ctx: Ctx, _: Rand, width: number) {
  const y = FLOOR[1];
  // An overhead rail the building blocks travel on, and a press at each end.
  rect(ctx, "#14424f", 0, 24, width, 5);
  rect(ctx, "#1d5c66", 0, 24, width, 1);
  for (let x = 10; x < width; x += 46) rect(ctx, "#1d5c66", x, 0, 2, 24);
  for (const x of [16, 292]) {
    rect(ctx, "#0c2c38", x, y - 74, 34, 74);
    rect(ctx, "#1d5c66", x, y - 74, 34, 2);
    rect(ctx, "#1d5c66", x, y - 74, 1, 74);
    rect(ctx, "#04101a", x + 5, y - 66, 24, 16);
    for (let i = 0; i < 3; i++)
      rect(
        ctx,
        ["#8fe3cf", "#ffd23f", "#e0457b"][i],
        x + 7,
        y - 63 + i * 5,
        8 + i * 5,
        2,
      );
    for (let i = 0; i < 3; i++)
      rect(
        ctx,
        ["#ff3b3b", "#ffd23f", "#7bd13c"][i],
        x + 7 + i * 8,
        y - 44,
        4,
        4,
      );
  }
  plaque(ctx, "AVALOQ", 178, 48, 2, "#ffffff", "#0f7f86");
  // Finished products: the same few blocks, stacked differently each time.
  const colours = ["#ffd23f", "#ff7a2b", "#19b5a5", "#c79bff", "#e0457b"];
  for (const [i, stack] of [
    [0, 1],
    [2, 3, 0],
    [4, 1, 2, 3],
    [0, 4],
  ].entries()) {
    const x = 84 + i * 50;
    rect(ctx, "#14424f", x - 3, y - 8, 28, 8);
    for (const [j, block] of stack.entries()) {
      rect(ctx, colours[block], x, y - 18 - j * 11, 22, 10);
      rect(ctx, "#ffffff", x, y - 18 - j * 11, 22, 1);
      for (const at of [4, 14])
        rect(ctx, colours[block], x + at, y - 20 - j * 11, 4, 2);
    }
  }
}
export function pierNear(ctx: Ctx) {
  const y = FLOOR[1];
  for (const x of [10, 72, 118, 168, 214, 262, 300, 340, 374]) {
    rect(ctx, "#4a2f2c", x, y, 6, 72);
    rect(ctx, "#6b4538", x, y, 2, 72);
    rect(ctx, "#cfe4ff", x - 2, y + 50, 10, 1);
  }
  for (const x of [22, 236]) {
    rect(ctx, "#2f3558", x, y - 52, 2, 52);
    rect(ctx, "#ffe9a8", x - 3, y - 58, 8, 6);
    rect(ctx, "#2f3558", x - 4, y - 60, 10, 2);
  }
  // The boathouse we start in.
  rect(ctx, "#a8543c", 296, y - 54, 82, 54);
  for (let x = 296; x < 378; x += 7) rect(ctx, "#8a4034", x, y - 54, 1, 54);
  for (let j = 0; j < 20; j++)
    rect(
      ctx,
      j % 5 ? "#4a4f6a" : "#5f668a",
      290 + j * 1.2,
      y - 54 - j,
      94 - j * 2.4,
      1,
    );
  plaque(ctx, "NBK LABS", 326, y - 46, 1, "#fff6e0", "#1d2860");
  arch(ctx, "#fff6e0", "#2a1a24", 316, y, 9, 32);
  rect(ctx, "#fff6e0", 329, y - 31, 20, 15);
  rect(ctx, "#ffd98a", 331, y - 29, 16, 11);
  rect(ctx, "#fff6e0", 338, y - 29, 2, 11);
}

// Budapest again, the summer of the thesis: the Basilica, pastel houses, and a café that
// stays open late.
export function hungaryFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 116, [
    "#3a3aa0",
    "#8a4fb8",
    "#e8749a",
    "#ffab7a",
    "#ffe09a",
  ]);
  for (let i = 0; i < 24; i++)
    rect(ctx, "#ffe9ff", rand() * FAR_W, rand() * 34, 1, 1);
  hills(ctx, 104, 20, 71, "#8a62a8", "#ab84c0");
  for (let x = -4; x < FAR_W; x += 26) {
    const h = 26 + rand() * 18;
    const wall = ["#ffd98a", "#f4b8a0", "#c8dcb0", "#f0e0c8"][
      Math.floor(rand() * 4)
    ];
    rect(ctx, wall, x, 122 - h, 25, h + 8);
    for (let j = 0; j < 9; j++)
      rect(ctx, "#a84f4a", x + j, 122 - h - j, 25 - j * 2, 1);
    for (const up of [h - 6, h - 17])
      for (let i = 0; i < 3; i++)
        rect(
          ctx,
          rand() < 0.4 ? "#fff6c8" : "#8a5a7a",
          x + 4 + i * 7,
          122 - up,
          4,
          6,
        );
  }
  for (const x of [218, 250]) {
    rect(ctx, "#ffeac0", x, 48, 14, 74);
    rect(ctx, "#d9b490", x + 11, 48, 3, 74);
    disc(ctx, "#3f9a8a", x + 7, 45, 8);
    spire(ctx, "#3f9a8a", x + 7, 38, 5, 14);
    rect(ctx, "#8a5a7a", x + 5, 56, 4, 9);
  }
  // The Basilica's dome, between its two towers.
  rect(ctx, "#ffeac0", 226, 52, 30, 30);
  windows(ctx, "#8a5a7a", 229, 55, 5, 5, 3, 9);
  for (let j = 0; j < 20; j++) {
    const half = 15 * Math.sqrt(1 - (j / 20) ** 2);
    rect(ctx, j % 6 ? "#3f9a8a" : "#66bba6", 241 - half, 51 - j, half * 2, 1);
  }
  rect(ctx, "#ffeac0", 238, 26, 6, 7);
  spire(ctx, "#3f9a8a", 241, 26, 7, 9);
  rect(ctx, "#ffeac0", 230, 72, 22, 50);
  for (let j = 0; j < 11; j++)
    rect(ctx, "#a84f4a", 230 + j, 72 - j, 22 - j * 2, 1);
  disc(ctx, "#8a5a7a", 241, 84, 5);
}
export function hungaryNear(ctx: Ctx, rand: Rand) {
  const y = FLOOR[1];
  // Under the street, the cellars every old town there has.
  const stone = { wall: "#6a4450", dark: "#432b3c", light: "#8a5c60" };
  bricks(ctx, 0, y + SLAB, ROOM, VIEW_H - y - SLAB, stone, rand);
  for (const x of [40, 118, 284, 352]) {
    arch(ctx, "#8a5c60", "#1d1218", x, FLOOR[2], 21, 46);
    barrel(ctx, x - 9, FLOOR[2]);
  }
  // The faculty, where the thesis got written.
  rect(ctx, "#f0dcc0", 0, y - 78, 84, 78);
  rect(ctx, "#cdb098", 0, y - 80, 88, 4);
  rect(ctx, "#cdb098", 0, y - 5, 84, 5);
  for (const x of [8, 58]) {
    arch(ctx, "#cdb098", "#ffe9a8", x + 9, y - 14, 9, 40);
    rect(ctx, "#cdb098", x + 8, y - 54, 2, 40);
  }
  plaque(ctx, "THESIS", 43, y - 71, 1, "#fff6e0", "#7a2f3f");
  // Desk, screen, and everything I'd read so far.
  rect(ctx, "#8a5638", 26, y - 17, 40, 3);
  for (const x of [28, 62]) rect(ctx, "#5a3a2c", x, y - 14, 2, 14);
  rect(ctx, "#2a2438", 32, y - 31, 18, 12);
  rect(ctx, "#8fe3cf", 34, y - 29, 14, 8);
  rect(ctx, "#2a2438", 39, y - 19, 4, 2);
  for (let i = 0; i < 7; i++)
    rect(
      ctx,
      i % 2 ? "#ffffff" : "#d9cdb4",
      53 + (i % 3),
      y - 19 - i * 2,
      10,
      2,
    );
  // The café, with its awning and its lights.
  rect(ctx, "#7a3f5a", 232, y - 66, 84, 66);
  rect(ctx, "#ffe0a0", 240, y - 40, 26, 30);
  rect(ctx, "#7a3f5a", 252, y - 40, 2, 30);
  arch(ctx, "#4a2438", "#2a1624", 292, y, 10, 40);
  for (let i = 0; i < 12; i++)
    rect(
      ctx,
      i % 2 ? "#fff6e0" : "#e0457b",
      228 + i * 8,
      y - 52,
      8,
      8 + (i % 2),
    );
  plaque(ctx, "KÁVÉHÁZ", 274, y - 63, 1, "#ffd23f", "#4a2438");
  for (let i = 100; i < 232; i++) {
    const sag = y - 60 + Math.sin(((i - 100) / 132) * Math.PI) * 11;
    rect(ctx, "#4a2438", i, sag, 1, 1);
    if (i % 12 === 0) rect(ctx, "#fff0a8", i - 1, sag + 1, 3, 3);
  }
  rect(ctx, "#4a2438", 98, y - 62, 3, 62);
}

// Late, outside, everybody still there.
export function eveningFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 128, [
    "#0f0c3a",
    "#2f1f72",
    "#7a358a",
    "#d85a86",
    "#ffa86a",
  ]);
  for (let i = 0; i < 60; i++)
    rect(ctx, "#ffffff", rand() * FAR_W, rand() * 58, 1, 1);
  disc(ctx, "#fff0c8", 330, 28, 10);
  disc(ctx, "#2a1c6a", 334, 25, 9);
  hills(ctx, 106, 22, 60, "#3f2a70", "#5f3f8a");
  hills(ctx, 120, 14, 33, "#2a1c52", "#43306e");
}
export function eveningNear(ctx: Ctx, rand: Rand, width: number) {
  const y = FLOOR[1];
  for (let x = 2; x < width; x += 126) rect(ctx, "#2a1830", x, 26, 4, y - 26);
  for (let i = 0; i < width; i++) {
    const sag = 30 + Math.sin((((i - 4) % 126) / 126) * Math.PI) * 13;
    rect(ctx, "#2a1830", i, sag, 1, 1);
    if (i % 14 === 7) {
      rect(
        ctx,
        ["#ffd23f", "#ff8fc0", "#8fe3cf"][Math.floor(i / 14) % 3],
        i - 1,
        sag + 1,
        3,
        4,
      );
    }
  }
  for (let i = 0; i < width / 8.3; i++) {
    const x = rand() * width;
    rect(ctx, "#1f4a4a", x, y - 4 - rand() * 9, 3, 13);
  }
}
