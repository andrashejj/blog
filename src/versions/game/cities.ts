import {
  FAR_W,
  FLOOR,
  ROOM,
  type Rand,
  SLAB,
  VIEW_H,
  arch,
  hills,
} from "./grid";
import { type Ctx, arcRow, dither, limb, rect, sign } from "./pixels";

// The places I work with: Zug, Ireland and Singapore. `far` slides behind,
// `near` stays.

const disc = (ctx: Ctx, colour: string, x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++)
    rect(ctx, colour, x - arcRow(r, j), y + j, arcRow(r, j) * 2, 1);
};

// Zug old town: painted houses with shutters, and crates counted out the way
// Pythagoras would.
export function zugNear(ctx: Ctx) {
  const y = FLOOR[1];
  const g = FLOOR[2];
  const house = (
    x: number,
    top: number,
    w: number,
    base: number,
    wall: string,
    shutter: string,
    door: number,
    clear = 11,
  ) => {
    rect(ctx, wall, x, top, w, base - top);
    rect(ctx, "#8f7a6a", x + w - 2, top, 2, base - top);
    for (let up = top + 9; up < base - 22; up += 22)
      for (let i = x + 8; i < x + w - 14; i += 20) {
        // Not where the door is, or the sign over it.
        if ((clear > 11 || up > base - 34) && Math.abs(i + 3 - door) < clear)
          continue;
        rect(ctx, "#3c4563", i, up, 7, 10);
        rect(ctx, "#ffe9a8", i + 1, up + 1, 5, 4);
        rect(ctx, shutter, i - 3, up, 3, 10);
        rect(ctx, shutter, i + 7, up, 3, 10);
      }
  };
  house(292, FLOOR[0] + SLAB, 92, y, "#e8b9a0", "#2f6a4c", 327, 32);
  house(96, y + SLAB, 88, g, "#f0d9b8", "#c4503c", 114);
  house(184, y + SLAB, 80, g, "#b9cfd6", "#2f5fa8", 224);
  house(264, y + SLAB, 88, g, "#e9c46a", "#8f4534", 300);
  for (const x of [114, 224, 300]) arch(ctx, "#fff6e0", "#5a3a2c", x, g, 7, 24);
  rect(ctx, "#1d2860", 303, y - 54, 48, 11);
  sign(ctx, "#ffffff", "PYTHAGORAS", 307, y - 51);
  arch(ctx, "#fff6e0", "#3c4563", 327, y, 8, 30);
  // Nine and sixteen make twenty-five.
  for (const [side, x, colour] of [
    [3, 204, "#e0457b"],
    [4, 222, "#19b5a5"],
    [5, 245, "#ffd23f"],
  ] as const)
    for (let i = 0; i < side; i++)
      for (let j = 0; j < side; j++) {
        rect(ctx, "#4a2f2c", x + i * 5, y - 5 - j * 5, 5, 5);
        rect(ctx, colour, x + i * 5, y - 5 - j * 5, 4, 4);
      }
}

// Dublin: hills, the two striped chimneys, a rainbow, and brick terraces with
// painted doors.
export function irelandFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 130, [
    "#5f7fc4",
    "#8faada",
    "#c3d2e6",
    "#f2e8d0",
    "#ffdfae",
  ]);
  const bow = [
    "#e8607a",
    "#ff9a4a",
    "#ffe07a",
    "#7bc86c",
    "#5b9cf0",
    "#9a7be0",
  ];
  for (const [i, colour] of bow.entries()) {
    const r = 116 - i * 2;
    for (let a = 0; a < Math.PI; a += 0.006)
      rect(ctx, colour, 142 - Math.cos(a) * r, 130 - Math.sin(a) * r, 2, 2);
  }
  for (let i = 0; i < 6; i++) {
    const x = rand() * FAR_W;
    const cy = 14 + rand() * 32;
    for (const [dx, r] of [
      [0, 6],
      [9, 9],
      [20, 7],
      [29, 4],
    ])
      disc(ctx, i % 2 ? "#ffffff" : "#e4eaf4", x + dx, cy - r / 3, r);
    rect(ctx, i % 2 ? "#ffffff" : "#e4eaf4", x - 5, cy, 40, 4);
  }
  hills(ctx, 112, 24, 54, "#5f9a6a", "#8fc47a");
  for (const x of [318, 332]) {
    rect(ctx, "#d9cfc4", x, 44, 6, 74);
    for (const up of [44, 54, 64]) rect(ctx, "#d8453c", x, up, 6, 5);
  }
  hills(ctx, 128, 14, 31, "#3f8052", "#66ad5f");
  // Hedges and sheep.
  for (let i = 0; i < 26; i++) {
    const x = rand() * FAR_W;
    rect(ctx, "#2f6644", x, 122 + rand() * 12, 12, 2);
    if (i % 2) rect(ctx, "#fff6e0", x + 4, 119 + rand() * 12, 4, 3);
  }
  // The Liffey, and the white iron bridge over it.
  dither(ctx, 0, 150, FAR_W, 50, ["#6f9fb0", "#3f6f8f", "#2a4a70"]);
  for (let i = 0; i < 40; i++)
    rect(ctx, "#cfe4e8", rand() * FAR_W, 154 + rand() * 40, 5, 1);
  for (let i = -44; i <= 44; i++) {
    const up = 12 * (1 - (i / 44) ** 2);
    rect(ctx, "#ffffff", 142 + i, 153 - up, 1, 3);
    rect(ctx, "#ffffff", 142 + i, 146 - up, 1, 1);
    if (i % 4 === 0) rect(ctx, "#ffffff", 142 + i, 146 - up, 1, 7);
  }
}
/** Brick houses under a flat roof, a door each. */
function terrace(
  ctx: Ctx,
  x: number,
  w: number,
  brick: string,
  line: string,
  doors: string[],
): void {
  const y = FLOOR[1];
  const g = FLOOR[2];
  rect(ctx, brick, x, y + SLAB, w, g - y - SLAB);
  for (let j = y + SLAB + 3; j < g; j += 4) rect(ctx, line, x, j, w, 1);
  const step = w / doors.length;
  for (const [i, colour] of doors.entries()) {
    const at = x + i * step;
    for (const wx of [at + 5, at + step - 13]) {
      rect(ctx, "#fff6e0", wx - 1, y + 11, 10, 15);
      rect(ctx, "#2f3558", wx, y + 12, 8, 13);
      rect(ctx, "#fff6e0", wx, y + 18, 8, 1);
      rect(ctx, "#fff6e0", wx + 4, y + 12, 1, 13);
    }
    arch(ctx, "#fff6e0", "#ffe9a8", at + step / 2, g, 6, 29);
    rect(ctx, colour, at + step / 2 - 6, g - 21, 12, 21);
    rect(ctx, "#ffd23f", at + step / 2 - 1, g - 14, 2, 2);
  }
}
/** More of the street, under the roof the team is on. */
export function irelandFront(ctx: Ctx, width: number) {
  const from = ROOM;
  const doors = ["#19b5a5", "#d8344a", "#2f5fc8", "#ffb03a", "#7a2a86"];
  const houses = Math.round((width - from) / 48);
  if (houses < 1) return;
  const g = FLOOR[2];
  terrace(
    ctx,
    from,
    width - from,
    "#b8604a",
    "#99483a",
    Array.from({ length: houses }, (_, i) => doors[i % doors.length]),
  );
  // The end of the house, so it reads as a wall from the street.
  rect(ctx, "#571f3a", from, FLOOR[1] + SLAB, 3, g - FLOOR[1] - SLAB);
  rect(ctx, "#a8485a", from, g, width - from, SLAB);
  rect(ctx, "#ffc07a", from, g, width - from, 2);
}
export function irelandNear(ctx: Ctx, _: Rand, width: number) {
  const y = FLOOR[1];
  const g = FLOOR[2];
  terrace(ctx, 0, 96, "#a8553f", "#8f4534", ["#2f5fc8", "#d8344a"]);
  terrace(ctx, 288, 96, "#a8553f", "#8f4534", ["#ffb03a", "#7a2a86"]);
  // The pub in the middle.
  rect(ctx, "#c98a4a", 160, y + SLAB, 128, g - y - SLAB);
  for (let x = 170; x < 280; x += 24) {
    rect(ctx, "#fff6e0", x - 1, y + 9, 12, 13);
    rect(ctx, "#ffd98a", x, y + 10, 10, 11);
    rect(ctx, "#fff6e0", x, y + 15, 10, 1);
  }
  rect(ctx, "#1f5a3c", 164, g - 35, 120, 35);
  rect(ctx, "#174430", 164, g - 24, 120, 2);
  sign(ctx, "#ffd23f", "THE PUB", 197, g - 33, 2);
  for (const x of [170, 244]) {
    rect(ctx, "#ffd98a", x, g - 19, 32, 14);
    for (const i of [10, 21]) rect(ctx, "#1f5a3c", x + i, g - 19, 1, 14);
  }
  rect(ctx, "#d8344a", 216, g - 20, 14, 20);
  rect(ctx, "#ffd23f", 226, g - 11, 2, 2);
  // Chimneys, with their pots.
  for (const [x, w, h] of [
    [6, 26, 26],
    [170, 22, 18],
    [366, 16, 22],
    ...(width > ROOM ? [[width - 60, 22, 24]] : []),
  ]) {
    rect(ctx, "#8f4534", x, y - h, w, h);
    rect(ctx, "#c97a5a", x - 1, y - h, w + 2, 3);
    if (x > 6)
      for (let i = 2; i < w - 3; i += 6)
        rect(ctx, "#ffb878", x + i, y - h - 6, 4, 6);
  }
  // The bus, on time or thereabouts.
  rect(ctx, "#ffd23f", 101, g - 36, 54, 32);
  rect(ctx, "#1f5a9c", 101, g - 19, 54, 6);
  for (const up of [32, 17])
    for (let i = 0; i < 5; i++)
      rect(ctx, "#cfeaff", 104 + i * 10, g - up + (up === 17 ? 5 : 0), 8, 8);
  for (const x of [111, 145]) {
    disc(ctx, "#14131c", x, g - 4, 4);
    rect(ctx, "#8f86a8", x - 1, g - 5, 2, 2);
  }
}

// Singapore across the bay: the wheel, the towers with the ship on top, and
// the museum shaped like a lotus.
function bay(ctx: Ctx, rand: Rand, night: boolean) {
  const back = night ? "#1c1650" : "#7a6fa8";
  const front = night ? "#0e0b30" : "#4a4a80";
  const body = night ? "#4a3f8f" : "#d9a0a8";
  const edge = night ? "#8f7fe0" : "#ffd9c4";
  const lit = "#ffcf70";
  const shore = 114;
  for (const [step, colour, high] of [
    [17, back, 58],
    [23, front, 32],
  ] as const)
    for (let x = -4; x < FAR_W; x += step) {
      const h = high * (x < 100 || x > 330 ? 1.2 : 0.55) + rand() * 26;
      rect(ctx, colour, x, shore - h, step - 2, h);
      for (let j = shore - h + 4; j < shore - 2; j += 5)
        for (let i = 3; i < step - 5; i += 4)
          if (rand() < (night ? 0.4 : 0.16)) rect(ctx, lit, x + i, j, 2, 2);
    }
  // The wheel.
  for (let a = 0; a < Math.PI * 2; a += 0.02)
    rect(ctx, edge, 148 + Math.cos(a) * 27, 76 + Math.sin(a) * 27, 1, 1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const [ex, ey] = [148 + Math.cos(a) * 27, 76 + Math.sin(a) * 27];
    limb(ctx, body, 148, 76, ex, ey, 1);
    rect(ctx, i % 2 ? "#ff8fc0" : "#8fe3cf", ex - 1, ey - 1, 3, 3);
  }
  limb(ctx, edge, 148, 76, 138, shore, 2);
  limb(ctx, edge, 148, 76, 158, shore, 2);
  // Three towers, each leaning on itself, and the ship across them.
  for (const x of [232, 262, 292]) {
    for (let j = 0; j < 66; j++) {
      const splay = Math.max(0, (j - 26) / 6);
      rect(ctx, body, x - 7 - splay, shore - 66 + j, 7, 1);
      rect(ctx, edge, x + splay, shore - 66 + j, 6, 1);
      if (j % 4 === 1)
        for (const i of [-5, -2, 2, 4])
          if (rand() < 0.7)
            rect(
              ctx,
              night ? lit : "#a8708a",
              x + i + Math.sign(i) * splay,
              shore - 66 + j,
              1,
              2,
            );
    }
  }
  for (let j = 0; j < 6; j++)
    rect(ctx, j < 2 ? edge : body, 215 + j * 2, shore - 72 + j, 98 - j * 3, 1);
  for (let x = 222; x < 304; x += 7)
    rect(ctx, night ? "#7bd13c" : "#4f8f5a", x, shore - 75, 4, 3);
  // The lotus.
  for (let i = -4; i <= 4; i++)
    limb(
      ctx,
      i % 2 ? "#ffffff" : edge,
      200,
      shore,
      200 + i * 4,
      shore - 15 + Math.abs(i) * 2,
      3,
    );
  dither(
    ctx,
    0,
    shore,
    FAR_W,
    VIEW_H - shore,
    night
      ? ["#2a1f6a", "#15104a", "#0a0828"]
      : ["#ffb08a", "#b87aa0", "#4a4a80"],
  );
  for (let i = 0; i < 70; i++)
    rect(
      ctx,
      ["#ffcf70", "#ff8fc0", "#8fe3cf", "#cfc6ff"][i % 4],
      rand() * FAR_W,
      shore + 1 + rand() * 12,
      2 + rand() * 6,
      1,
    );
}
export function singaporeNight(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 116, ["#070620", "#140f45", "#32207a", "#7a3a8c"]);
  bay(ctx, rand, true);
}
export function singaporeDawn(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 116, ["#3a4f9f", "#8a7fc8", "#f0a0a8", "#ffd9a0"]);
  bay(ctx, rand, false);
}

/** One of the steel trees in the gardens. */
export function supertree(ctx: Ctx, x: number, base: number, h: number) {
  for (let j = 0; j < h; j++) {
    const k = j / h;
    const half = 3 + Math.max(0, k - 0.45) ** 2 * h * 0.95;
    if (k > 0.72)
      for (let i = -half; i <= half; i += 4)
        rect(ctx, "#a8457f", x + i, base - j, 1, 1);
    else
      rect(ctx, j % 5 ? "#3f7f5a" : "#6fb87a", x - half, base - j, half * 2, 1);
  }
  const top = 3 + 0.55 ** 2 * h * 0.95;
  rect(ctx, "#d86aa8", x - top, base - h, top * 2 + 1, 2);
}

// Our engine room, and a big window on the gardens.
export function motifNear(ctx: Ctx, rand: Rand) {
  const y = FLOOR[1];
  rect(ctx, "#061a24", 0, 0, 158, y);
  rect(ctx, "#061a24", 158, 0, ROOM - 158, 13);
  for (const [x, h] of [
    [182, 58],
    [322, 80],
    [344, 56],
  ])
    supertree(ctx, x, y, h);
  for (let x = 158; x < ROOM; x += 56) rect(ctx, "#14424f", x, 13, 3, y - 13);
  rect(ctx, "#1d5c66", 158, 13, ROOM - 158, 1);
  rect(ctx, "#14424f", 158, y - 5, ROOM - 158, 5);
  for (let i = 0; i < 158; i++) {
    const sag = Math.abs(Math.sin((i / 72) * Math.PI)) * 12;
    rect(ctx, "#1d5c66", i, 10 + sag, 1, 1);
    rect(ctx, "#123d49", i, 6 + sag * 0.7, 1, 1);
  }
  for (const x of [4, 58, 112]) {
    const h = 72 + Math.floor(rand() * 3) * 7;
    rect(ctx, "#030a12", x - 1, y - h - 1, 27, h + 1);
    rect(ctx, "#14424f", x, y - h, 25, h);
    rect(ctx, "#1d5c66", x, y - h, 25, 2);
    for (let j = y - h + 5; j < y - 4; j += 7) {
      rect(ctx, "#0a2430", x + 2, j, 21, 5);
      rect(ctx, "#1d5c66", x + 2, j, 21, 1);
    }
  }
}
