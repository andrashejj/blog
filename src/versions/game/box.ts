import { type Ctx, arcRow, rect, seeded } from "./pixels";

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
