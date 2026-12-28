import { FLOOR } from "./grid";
import { type Ctx, arcRow, limb, rect, sign } from "./pixels";

// The things in the rooms that move, and that aren't people.

const Y = FLOOR[1];

const disc = (ctx: Ctx, colour: string, x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++)
    rect(ctx, colour, x - arcRow(r, j), y + j, arcRow(r, j) * 2, 1);
};

export function coin(ctx: Ctx, x: number, y: number, t: number) {
  const half = Math.max(1, Math.round(Math.abs(Math.cos(t * 4)) * 4));
  rect(ctx, "#1a0d14", x - half - 1, y - 5, half * 2 + 2, 11);
  rect(ctx, "#d98f1c", x - half, y - 4, half * 2, 9);
  rect(ctx, "#ffd23f", x - half, y - 4, Math.max(1, half * 2 - 1), 8);
  if (half > 2) rect(ctx, "#fff6c8", x - 1, y - 2, 1, 4);
}

/** Asleep on the money, in a tie. */
export function dinosaur(ctx: Ctx, x: number, t: number, awake = false) {
  const skin = "#5fae6a";
  const belly = "#a4d48a";
  const dark = "#3f7f52";
  const breath = Math.round(Math.sin(t * 1.6) * 1.5);
  // What it's lying on.
  for (let j = 0; j < 9; j++)
    rect(
      ctx,
      j % 3 ? "#ffd23f" : "#d98f1c",
      x - 50 + j * 4,
      Y - 1 - j,
      100 - j * 8,
      1,
    );
  for (let i = 0; i < 13; i++)
    rect(ctx, "#fff6c8", x - 44 + i * 7, Y - 2 - ((i * 5) % 6), 2, 1);
  const back = Y - 25 - breath;
  limb(ctx, dark, x + 24, Y - 17, x + 44, Y - 8, 8);
  limb(ctx, dark, x + 44, Y - 8, x + 62, Y - 4, 4);
  for (let i = 0; i < 5; i++)
    rect(ctx, "#ffb03a", x - 15 + i * 9, back - 17 + Math.abs(i - 2) * 2, 5, 6);
  disc(ctx, skin, x - 6, back + 3, 17);
  disc(ctx, skin, x + 8, back + 4, 16);
  rect(ctx, belly, x - 18, Y - 13, 38, 5);
  for (const at of [-18, 14])
    limb(ctx, dark, x + at, Y - 12, x + at - 5, Y - 5, 6);
  // The neck hangs over the front, with the head on the floor.
  limb(ctx, skin, x - 18, back, x - 36, back - 2, 9);
  limb(ctx, skin, x - 36, back - 2, x - 46, Y - 9, 8);
  rect(ctx, skin, x - 62, Y - 11, 20, 10);
  rect(ctx, belly, x - 62, Y - 4, 18, 3);
  if (awake) {
    rect(ctx, "#ffffff", x - 56, Y - 11, 6, 5);
    rect(ctx, "#14131c", x - 56, Y - 10, 3, 3);
  } else rect(ctx, dark, x - 55, Y - 8, 5, 1);
  rect(ctx, dark, x - 61, Y - 8, 1, 1);
  // Boardroom dress code.
  limb(ctx, "#ffffff", x - 41, back + 5, x - 33, back + 6, 3);
  limb(ctx, "#e02f3c", x - 36, back + 7, x - 34, Y - 6, 4);
  for (let i = 0; i < 3 && !awake; i++) {
    const up = (t * 0.45 + i / 3) % 1;
    sign(
      ctx,
      "#1d2860",
      "Z",
      x - 62 + up * 14 + i * 2,
      Y - 18 - up * 30,
      up > 0.5 ? 2 : 1,
    );
  }
}

/** The same animal, some time later. */
export function fossil(ctx: Ctx, x: number) {
  const bone = "#fff6e0";
  const old = "#cdb8a8";
  rect(ctx, "#5a3a2c", x - 66, Y - 5, 132, 5);
  rect(ctx, "#8a5638", x - 66, Y - 6, 132, 2);
  // A dark panel behind, as museums do.
  rect(ctx, "#0f1a3a", x - 68, Y - 64, 136, 59);
  rect(ctx, "#ffd23f", x - 68, Y - 65, 136, 1);
  const back = Y - 34;
  limb(ctx, bone, x - 36, back - 4, x - 14, back, 2);
  limb(ctx, bone, x - 14, back, x + 22, back + 4, 3);
  limb(ctx, bone, x + 22, back + 4, x + 44, Y - 14, 2);
  limb(ctx, bone, x + 44, Y - 14, x + 62, Y - 9, 1);
  limb(ctx, bone, x - 36, back - 4, x - 48, Y - 18, 2);
  for (let i = 0; i < 8; i++) {
    const rx = x - 13 + i * 5;
    const long = 13 + Math.round(5 * Math.sin((i / 7) * Math.PI));
    rect(ctx, i % 2 ? old : bone, rx, back + 2, 2, long);
    rect(ctx, i % 2 ? old : bone, rx - 2, back + 1 + long, 3, 1);
    rect(ctx, bone, rx, back - 4, 2, 3);
  }
  for (const at of [-14, -8, 18, 24]) {
    limb(ctx, at % 4 ? bone : old, x + at, back + 5, x + at + 2, back + 16, 2);
    limb(ctx, at % 4 ? bone : old, x + at + 2, back + 16, x + at - 1, Y - 7, 2);
  }
  rect(ctx, bone, x - 63, Y - 22, 18, 8);
  rect(ctx, bone, x - 61, Y - 13, 14, 2);
  rect(ctx, "#0f1a3a", x - 53, Y - 20, 3, 3);
  for (let i = 0; i < 5; i++)
    rect(ctx, "#0f1a3a", x - 61 + i * 3, Y - 15, 1, 2);
  // Somebody left the tie on.
  limb(ctx, "#e02f3c", x - 40, back + 4, x - 38, back + 19, 3);
  const text = "1856-2023";
  const w = text.length * 8 + 5;
  rect(ctx, "#0f2a5a", x - w / 2, back - 25, w, 16);
  rect(ctx, "#ffd23f", x - w / 2, back - 10, w, 1);
  sign(ctx, "#ffffff", text, x - w / 2 + 3, back - 22, 2);
}

/** Pier goes down, turns, and comes back up as Flipp. `sunk` is 1 at the
 *  bottom. */
export function boat(
  ctx: Ctx,
  x: number,
  sunk: number,
  turned: boolean,
  t: number,
) {
  const [hull, glass, roof, plate, ink, name] = turned
    ? ["#ffd23f", "#1d2860", "#ff7a2b", "#ffd23f", "#14131c", "FLIPP"]
    : ["#ffffff", "#4a7ac0", "#3f5fd0", "#1d2860", "#ffd23f", "PIER"];
  if (sunk < 1) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 60, 0, 130, Y);
    ctx.clip();
    const down = Math.round(sunk * sunk * 66) + Math.round(Math.sin(t * 2));
    // By the bow: every column a little lower than the last.
    const lean = turned ? -0.4 : 0.4;
    const tip = (at: number) => down + Math.round((at - x) * sunk * lean);
    for (let i = 0; i < 48; i++) {
      const at = x - 24 + i;
      const y = Y + tip(at);
      rect(ctx, hull, at, y - 26, 1, 26);
      if (i % 14 > 5 && i % 14 < 13) rect(ctx, glass, at, y - 19, 1, 8);
    }
    for (let i = 0; i < 56; i++)
      rect(ctx, roof, x - 28 + i, Y - 29 + tip(x - 28 + i), 1, 4);
    const top = Y - 47 + tip(x);
    const w = name.length * 8 + 6;
    rect(ctx, "#1d2860", x, top + 13, 1, 8);
    rect(ctx, plate, x - w / 2, top - 4, w, 18);
    sign(ctx, ink, name, x - w / 2 + 4, top, 2);
    ctx.restore();
  }
  if (sunk < 0.1) return;
  for (let i = 0; i < 9; i++) {
    const up = (t * 0.7 + i * 0.37) % 1;
    const size = i % 3 ? 2 : 3;
    rect(ctx, "#e8f4ff", x - 22 + ((i * 17) % 46), Y - 1 - up * 13, size, size);
  }
}

/** What happens to a client after signing. `since` is in seconds: the lights go
 *  on, then the tent goes up. */
export function camp(ctx: Ctx, x: number, since: number, t: number) {
  if (since > 0.95) {
    rect(ctx, "#0e0b30", x - 22, Y - 80, 46, 20);
    rect(ctx, "#7bd13c", x - 22, Y - 80, 46, 1);
    rect(ctx, "#7bd13c", x - 22, Y - 61, 46, 1);
    if (Math.floor(t * 3) % 3) disc(ctx, "#ff3b3b", x - 15, Y - 70, 3);
    sign(ctx, "#7bd13c", "LIVE", x - 8, Y - 75, 2);
  }
  const up = Math.min(1, Math.max(0, (since - 1.75) / 0.25));
  if (!up) return;
  const h = Math.round(34 * up);
  for (let j = 0; j < h; j++) {
    const half = 25 * (1 - j / h);
    rect(ctx, "#ff7a2b", x + 42 - half, Y - 1 - j, half * 2, 1);
    rect(ctx, "#b8501a", x + 42, Y - 1 - j, half, 1);
    if (j < h * 0.7)
      rect(ctx, "#2a1624", x + 36 - half * 0.25, Y - 1 - j, half * 0.5, 1);
  }
  for (const at of [-7, 1])
    limb(ctx, "#6b4a2f", x - 22 + at, Y - 2, x - 13 + at, Y - 4, 2);
  for (let i = -5; i <= 5; i += 2) {
    const tall = (13 - Math.abs(i) * 1.6) * (0.75 + ((t * 12 + i * 3) & 3) / 9);
    rect(ctx, "#e4560c", x - 17 + i, Y - 4 - tall, 2, tall);
    rect(ctx, "#ffd23f", x - 17 + i, Y - 4 - tall * 0.5, 2, tall * 0.5);
  }
}

/** Everything we've started here, one on top of the other, and whatever you
 *  add. The higher it gets, the more it leans. */
export function pile(ctx: Ctx, x: number, t: number, extra = 0) {
  const lean = 0.7 + extra * 0.35;
  const sway = (level: number) => Math.round(Math.sin(t * 1.8) * level * lean);
  rect(ctx, "#8a5638", x - 15, Y - 15, 30, 15);
  for (const j of [0, 5, 10]) rect(ctx, "#6b4030", x - 15, Y - 11 + j, 30, 1);
  rect(ctx, "#b57440", x - 15, Y - 15, 30, 1);
  sign(ctx, "#ffd23f", "CLUB", x - 7, Y - 9);
  // Two bags of granola, to begin with.
  const bags = ["#ff7a2b", "#19b5a5", "#e0457b", "#5b8cff", "#7a2a86"];
  for (const [i, colour] of bags.slice(0, 2 + extra).entries()) {
    const bx = x + sway(i + 1);
    const by = Y - 15 - i * 13;
    rect(ctx, colour, bx - 16, by - 12, 32, 12);
    rect(ctx, "#fff6e0", bx - 16, by - 12, 32, 2);
    rect(ctx, "#1a0d14", bx - 15, by - 9, 30, 7);
    sign(ctx, "#ffffff", "GRANOLA", bx - 13, by - 8);
  }
  // A board across the top, and the duck across the board.
  const bx = x + sway(3 + extra);
  const by = Y - 44 - extra * 13;
  for (let i = 0; i < 58; i++) {
    const half = 3 * Math.sin(((i + 2) / 62) * Math.PI) ** 0.5;
    rect(
      ctx,
      i > 38 && i < 44 ? "#e0457b" : "#fff6e0",
      bx - 29 + i,
      by - half,
      1,
      half * 2,
    );
  }
  const dx = x + sway(4.5 + extra);
  rect(ctx, "#ffd23f", dx - 7, by - 11, 14, 8);
  rect(ctx, "#ffd23f", dx - 9, by - 13, 3, 4);
  rect(ctx, "#ffd23f", dx + 1, by - 19, 9, 9);
  rect(ctx, "#ff7a2b", dx + 10, by - 15, 5, 3);
  rect(ctx, "#14131c", dx + 2, by - 17, 9, 3);
}

export function ball(ctx: Ctx, x: number, y: number, turn: number) {
  disc(ctx, "#1a0d14", x, y - 4, 5);
  disc(ctx, "#ffffff", x, y - 4, 4);
  const a = Math.round(turn * 2) * (Math.PI / 4);
  rect(ctx, "#1a0d14", x - 1, y - 5, 2, 2);
  for (const at of [a, a + Math.PI])
    rect(ctx, "#1a0d14", x + Math.cos(at) * 3, y - 5 + Math.sin(at) * 3, 1, 1);
}

/** Two posts, a bar and a net. */
export function goal(ctx: Ctx, x: number) {
  for (let i = 4; i < 30; i += 4) rect(ctx, "#b9a6cc", x + i, Y - 32, 1, 32);
  for (let j = 4; j < 32; j += 4) rect(ctx, "#b9a6cc", x, Y - j, 30, 1);
  rect(ctx, "#ffffff", x - 1, Y - 35, 3, 35);
  rect(ctx, "#ffffff", x - 1, Y - 35, 33, 3);
}

/** The controls for the robot downstairs. */
export function console(ctx: Ctx, x: number, on: boolean) {
  rect(ctx, "#1a0d14", x - 6, Y - 17, 13, 17);
  rect(ctx, "#5b6685", x - 5, Y - 16, 11, 16);
  rect(ctx, "#a9b4d4", x - 7, Y - 19, 15, 4);
  rect(ctx, on ? "#7bd13c" : "#ff3b3b", x - 3, Y - (on ? 20 : 22), 7, 3);
}

/** Over the table in Hungary. */
export function heart(ctx: Ctx, x: number, y: number, colour: string) {
  for (const [j, row] of [
    "0110110",
    "1111111",
    "1111111",
    "0111110",
    "0011100",
    "0001000",
  ].entries())
    [...row].forEach((dot, i) => {
      if (dot === "1") rect(ctx, colour, x - 3 + i, y + j, 1, 1);
    });
}
