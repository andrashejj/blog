import { type Ctx, rect } from "./pixels";

// The measurements of the world, and shapes that more than one place is built from.

export const TILE = 32;
export const WIDE = 12;
export const ROOM = TILE * WIDE;
export const STOREY = 63;
export const VIEW_H = 200;
export const FLOOR = [58, 121, 184];
export const SLAB = 6;
/** How far the distance slides behind you as you cross a room. */
export const DRIFT = 34;
/** The distance is painted wider than a room, so it can slide. */
export const FAR_W = ROOM + DRIFT;

export type Theme = {
  face: string;
  top: string;
  wall: string;
  dark: string;
  light: string;
};
export type Rand = () => number;

export function bricks(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: Pick<Theme, "wall" | "dark" | "light">,
  rand: () => number,
) {
  rect(ctx, theme.dark, x, y, w, h);
  for (let j = 0; j * 8 < h; j++) {
    const shift = j % 2 ? -8 : 0;
    for (let i = 0; i * 16 + shift < w; i++) {
      const bx = Math.max(x, x + i * 16 + shift);
      const bw = Math.min(x + w, x + i * 16 + shift + 15) - bx;
      const bh = Math.min(7, h - j * 8);
      if (bw <= 0 || bh <= 0) continue;
      rect(ctx, theme.wall, bx, y + j * 8, bw, bh);
      if (rand() < 0.22) rect(ctx, theme.light, bx, y + j * 8, bw, 1);
    }
  }
}

export function arch(
  ctx: Ctx,
  rim: string,
  inside: string,
  x: number,
  base: number,
  half: number,
  h: number,
) {
  for (let j = 0; j < h; j++) {
    const at = (r: number) =>
      j < r ? Math.sqrt(Math.max(0, r * r - (r - j) ** 2)) : r;
    rect(ctx, rim, x - at(half + 2), base - h + j, at(half + 2) * 2, 1);
  }
  for (let j = 2; j < h; j++) {
    const k = j - 2;
    const w =
      k < half ? Math.sqrt(Math.max(0, half * half - (half - k) ** 2)) : half;
    rect(ctx, inside, x - w, base - h + j, w * 2, 1);
  }
}

export function barrel(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#3b1a1f", x - 1, y - 21, 20, 21);
  rect(ctx, "#8a4a2c", x, y - 20, 18, 19);
  rect(ctx, "#b06a3c", x + 3, y - 20, 4, 19);
  for (const band of [17, 5]) rect(ctx, "#4d5575", x, y - band, 18, 2);
  rect(ctx, "#1a0d14", x + 11, y - 12, 3, 3);
}

export function hills(
  ctx: Ctx,
  base: number,
  high: number,
  wide: number,
  colour: string,
  edge: string,
) {
  for (let i = 0; i < FAR_W; i++) {
    const h = high * (0.6 + 0.4 * Math.sin(i / wide) + 0.12 * Math.sin(i / 11));
    rect(ctx, colour, i, base - h, 1, VIEW_H - base + h);
    rect(ctx, edge, i, base - h, 1, 1);
  }
}
