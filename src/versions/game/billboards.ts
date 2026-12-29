import { type Ctx, rect, sign } from "./pixels";

/** What a sign is made of. Each belongs in the room it hangs in. */
export type Look = "neon" | "trail" | "site";

export type Board = {
  look: Look;
  /** Text and size. */
  lines: [string, number][];
  /** Top edge. */
  y: number;
};

const PAD = 5;

/** Where it is, for painting it and for clicking on it. */
export function boardArea({ look, lines, y }: Board, x: number) {
  const w =
    Math.max(...lines.map(([text, size]) => (text.length * 4 - 1) * size)) +
    PAD * 2 +
    (look === "trail" ? 8 : 0);
  const h = lines.reduce((sum, [, size]) => sum + size * 5 + 3, -3) + PAD * 2;
  return { x: Math.round(x - w / 2), y, w, h };
}

const ink: Record<Look, [string, string]> = {
  neon: ["#ff8fc0", "#8fe3ef"],
  trail: ["#14131c", "#14131c"],
  site: ["#2a1d2c", "#a8543c"],
};

/** `floor` is what the posts stand on. */
export function paintBoard(ctx: Ctx, board: Board, at: number, floor: number) {
  const { look, lines } = board;
  const { x, y, w, h } = boardArea(board, at);
  const post = (colour: string, px: number, from: number, to: number) =>
    rect(ctx, colour, px, from, 3, to - from);

  if (look === "neon") {
    // On the roof of the building across the street.
    for (let px = x + 4; px < x + w; px += 11)
      rect(ctx, "#2a2150", px, y + h, 2, 10);
    rect(ctx, "#0e0b30", x - 2, y + h + 9, w + 4, floor - 23 - y - h);
    rect(ctx, "#0a0722", x, y, w, h);
    rect(ctx, "#e0457b", x, y, w, 1);
    rect(ctx, "#e0457b", x, y + h - 1, w, 1);
    rect(ctx, "#e0457b", x, y, 1, h);
    rect(ctx, "#e0457b", x + w - 1, y, 1, h);
  }
  if (look === "trail") {
    post("#8f97b0", Math.round(at) - 1, y - 4, floor);
    rect(ctx, "#ffd23f", x, y, w - 7, h);
    for (let j = 0; j < h; j++)
      rect(
        ctx,
        "#ffd23f",
        x + w - 7,
        y + j,
        7 * (1 - Math.abs(j - h / 2 + 0.5) / (h / 2)),
        1,
      );
    rect(ctx, "#d99a1c", x, y + h - 1, w - 7, 1);
  }
  if (look === "site") {
    for (const px of [x + 4, x + w - 7]) post("#8a5638", px, y - 2, floor);
    rect(ctx, "#ffffff", x, y, w, h);
    rect(ctx, "#d9c4c0", x, y + h - 1, w, 1);
    rect(ctx, "#ff7a2b", x, y, w, 3);
    for (let i = 0; i < w; i += 8)
      rect(ctx, "#2a1d2c", x + i, y, Math.min(4, w - i), 3);
  }

  const left = look === "trail" ? -4 : 0;
  let top = y + PAD;
  lines.forEach(([text, size], i) => {
    const tx = Math.round(at - ((text.length * 4 - 1) * size) / 2) + left;
    const colour = ink[look][i === 0 ? 0 : 1];
    if (look === "neon") sign(ctx, "#5a1f5e", text, tx + 1, top + 1, size);
    sign(ctx, colour, text, tx, top, size);
    top += size * 5 + 3;
  });
}
