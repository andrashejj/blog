import { type Ctx, rect, sign } from "./pixels";

/** What a sign is made of. Each belongs in the room it hangs in. */
export type Look =
  | "paper"
  | "screen"
  | "lightbox"
  | "painted"
  | "neon"
  | "trail"
  | "roof"
  | "banner"
  | "site"
  | "driftwood";

export type Board = {
  look: Look;
  /** Text and size. */
  lines: [string, number][];
  /** Top edge. */
  y: number;
};

const PAD = 5;
/** Room for a small picture above the words. */
const PICTURE = 17;

/** Where it is, for painting it and for clicking on it. */
export function boardArea({ look, lines, y }: Board, x: number) {
  const w =
    Math.max(...lines.map(([text, size]) => (text.length * 4 - 1) * size)) +
    PAD * 2 +
    (look === "trail" ? 8 : 0);
  const h =
    lines.reduce((sum, [, size]) => sum + size * 5 + 3, -3) +
    PAD * 2 +
    (look === "lightbox" ? PICTURE : 0);
  return { x: Math.round(x - w / 2), y, w, h };
}

const ink: Record<Look, [string, string]> = {
  paper: ["#4a2230", "#8f3f3a"],
  screen: ["#8fe3cf", "#ffd23f"],
  lightbox: ["#1c0f5a", "#c41e6a"],
  painted: ["#fff6e0", "#ffd23f"],
  neon: ["#ff8fc0", "#8fe3ef"],
  trail: ["#14131c", "#14131c"],
  roof: ["#ffffff", "#ffd23f"],
  banner: ["#ffffff", "#c79bff"],
  site: ["#2a1d2c", "#a8543c"],
  driftwood: ["#fff6e0", "#ffd23f"],
};

/** `floor` is what the posts stand on. */
export function paintBoard(ctx: Ctx, board: Board, at: number, floor: number) {
  const { look, lines } = board;
  const { x, y, w, h } = boardArea(board, at);
  const post = (colour: string, px: number, from: number, to: number) =>
    rect(ctx, colour, px, from, 3, to - from);

  if (look === "paper") {
    rect(ctx, "#150b22", x + 2, y + 2, w, h);
    rect(ctx, "#f0d9a8", x, y, w, h);
    rect(ctx, "#d9b880", x, y + h - 2, w, 2);
    // Torn along the bottom.
    for (let i = 0; i < w; i += 5)
      rect(ctx, "#f0d9a8", x + i, y + h, 3, 1 + (i % 2));
    for (const px of [x + 2, x + w - 4]) rect(ctx, "#e4560c", px, y + 2, 2, 2);
  }
  if (look === "screen") {
    for (const px of [x + 6, x + w - 7]) rect(ctx, "#1d5c66", px, 0, 1, y);
    rect(ctx, "#1d5c66", x - 2, y - 2, w + 4, h + 4);
    rect(ctx, "#8fe3cf", x - 2, y - 2, w + 4, 1);
    rect(ctx, "#04101a", x, y, w, h);
    for (let j = 1; j < h; j += 2) rect(ctx, "#071a26", x, y + j, w, 1);
  }
  if (look === "lightbox") {
    for (const px of [x + 5, x + w - 8]) post("#4a4f7a", px, y + h, floor);
    rect(ctx, "#4a4f7a", x - 2, y - 2, w + 4, h + 4);
    rect(ctx, "#fff6e0", x, y, w, h);
    // Sun, sea and a palm tree.
    rect(ctx, "#ff9a5a", x, y, w, 7);
    rect(ctx, "#ffcf6a", x, y + 7, w, 5);
    rect(ctx, "#19b5a5", x, y + 12, w, PICTURE - 12);
    for (let i = 0; i < w; i += 9) rect(ctx, "#8fe3ef", x + i, y + 14, 5, 1);
    rect(ctx, "#fff0a8", x + w - 20, y + 5, 9, 7);
    rect(ctx, "#fff0a8", x + w - 18, y + 4, 5, 1);
    rect(ctx, "#4b1f5e", x + 11, y + 5, 2, 10);
    for (const [px, py, pw] of [
      [6, 4, 12],
      [4, 6, 4],
      [16, 6, 4],
      [8, 2, 3],
      [13, 2, 4],
    ])
      rect(ctx, "#4b1f5e", x + px, y + py, pw, 2);
  }
  if (look === "painted") {
    for (const px of [x + 8, x + w - 11]) post("#571f3a", px, y + h, floor);
    rect(ctx, "#571f3a", x + 8, y + h + 8, w - 16, 2);
    rect(ctx, "#ffd23f", x - 3, y - 3, w + 6, h + 6);
    rect(ctx, "#d6336c", x - 1, y - 1, w + 2, h + 2);
    rect(ctx, "#0f7f86", x, y, w, h);
    // Truck-art corners.
    for (const px of [x - 3, x + w])
      for (const py of [y - 3, y + h]) rect(ctx, "#ffffff", px, py, 3, 3);
  }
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
  if (look === "roof") {
    for (const px of [x + 5, x + w - 8]) post("#5b6685", px, y + h, y + h + 6);
    rect(ctx, "#1d2860", x, y, w, h);
    rect(ctx, "#ffffff", x, y, w, 1);
    rect(ctx, "#e02f3c", x, y + h - 2, w, 2);
  }
  if (look === "banner") {
    for (const px of [x - 3, x + w]) post("#7a5a58", px, y - 3, floor);
    rect(ctx, "#4a2a86", x, y, w, h);
    rect(ctx, "#c79bff", x, y + 1, w, 1);
    rect(ctx, "#c79bff", x, y + h - 2, w, 1);
    for (let i = 3; i < w; i += 12) rect(ctx, "#ffffff", x + i, y - 1, 2, 2);
  }
  if (look === "site") {
    for (const px of [x + 4, x + w - 7]) post("#8a5638", px, y - 2, floor);
    rect(ctx, "#ffffff", x, y, w, h);
    rect(ctx, "#d9c4c0", x, y + h - 1, w, 1);
    rect(ctx, "#ff7a2b", x, y, w, 3);
    for (let i = 0; i < w; i += 8)
      rect(ctx, "#2a1d2c", x + i, y, Math.min(4, w - i), 3);
  }
  if (look === "driftwood") {
    for (const px of [x + 5, x + w - 8]) post("#6b4030", px, y - 3, floor);
    const plank = Math.ceil(h / 3);
    for (let i = 0; i < 3; i++) {
      const slip = [0, -2, 1][i];
      rect(ctx, "#8a5638", x + slip, y + i * plank, w, plank);
      rect(ctx, "#b57440", x + slip, y + i * plank, w, 1);
      rect(ctx, "#6b4030", x + slip, y + (i + 1) * plank - 1, w, 1);
    }
  }

  const left = look === "trail" ? -4 : 0;
  let top = y + PAD + (look === "lightbox" ? PICTURE : 0);
  lines.forEach(([text, size], i) => {
    const tx = Math.round(at - ((text.length * 4 - 1) * size) / 2) + left;
    const colour = ink[look][i === 0 ? 0 : 1];
    if (look === "neon") sign(ctx, "#5a1f5e", text, tx + 1, top + 1, size);
    if (look === "driftwood") sign(ctx, "#4a2a24", text, tx + 1, top + 1, size);
    sign(ctx, colour, text, tx, top, size);
    top += size * 5 + 3;
  });
}
