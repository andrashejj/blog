import type { RoomId } from "./chapters";
import { FLOOR } from "./grid";
import { type Ctx, rect } from "./pixels";

// One treasure in every chapter, well out of the way. Some are behind a cracked
// wall, some under the ground and some in thin air. All that gives them away is
// a glint when you're close.

export type Treasure = {
  room: RoomId;
  /** Behind a wall or under the ground: strike it. In the air: jump into it. */
  kind: "wall" | "dig" | "air";
  x: number;
  row: number;
  text: string;
};

export const TREASURES: Treasure[] = [
  {
    room: "budapest",
    kind: "air",
    x: 78,
    row: 1,
    text: "A marble. The big one.",
  },
  {
    room: "germany",
    kind: "dig",
    x: 96,
    row: 2,
    text: "A pretzel. Still warm.",
  },
  {
    room: "zug",
    kind: "wall",
    x: 344,
    row: 0,
    text: "A Swiss army knife. It has a tool for this.",
  },
  {
    room: "people",
    kind: "wall",
    x: 44,
    row: 2,
    text: "A mixtape. No name on it. Everybody knows whose.",
  },
  {
    room: "eth",
    kind: "wall",
    x: 236,
    row: 1,
    text: "A slide rule. Never needed an update.",
  },
  {
    room: "hungary",
    kind: "air",
    x: 48,
    row: 1,
    text: "A thesis draft. It's called final_final_2.",
  },
  {
    room: "brandis",
    kind: "dig",
    x: 52,
    row: 1,
    text: "A slide with one word on it. Very rare.",
  },
  {
    room: "creditsuisse",
    kind: "wall",
    x: 30,
    row: 1,
    text: "A fax. Somebody is still waiting for it.",
  },
  {
    room: "avaloq",
    kind: "air",
    x: 76,
    row: 1,
    text: "The missing semicolon.",
  },
  {
    room: "nbk",
    kind: "wall",
    x: 62,
    row: 1,
    text: "Pier's anchor. We don't need it any more.",
  },
  {
    room: "pythagoras",
    kind: "wall",
    x: 338,
    row: 1,
    text: "A perfect right angle. 3, 4, 5.",
  },
  {
    room: "mco",
    kind: "wall",
    x: 78,
    row: 1,
    text: "A four-leaf clover. Fully compliant.",
  },
  {
    room: "motif",
    kind: "dig",
    x: 38,
    row: 1,
    text: "A green build. On a Friday.",
  },
  {
    room: "baubiber",
    kind: "air",
    x: 26,
    row: 1,
    text: "The 10 mm socket. So that's where it went.",
  },
  {
    room: "wondr",
    kind: "wall",
    x: 98,
    row: 1,
    text: "A napkin with the whole plan on it.",
  },
  {
    room: "paddock",
    kind: "air",
    x: 28,
    row: 1,
    text: "A sugar lump. The horses already know.",
  },
  {
    room: "tamarin",
    kind: "dig",
    x: 58,
    row: 1,
    text: "A shell. Hold it to your ear and you hear Monday's swell.",
  },
];
/** Knocks before a wall or the ground gives way. */
export const KNOCKS = 3;

/** `ago` is how long it's been open, `close` how far away he is. */
export function drawTreasure(
  ctx: Ctx,
  { kind, x: at, row, room }: Treasure,
  left: number,
  t: number,
  knocks: number,
  ago: number | undefined,
  close: number,
) {
  const x = left + at;
  const floor = FLOOR[row];
  if (kind === "wall") {
    const y = floor - 24;
    if (ago !== undefined) {
      rect(ctx, "#1a0d14", x - 8, y - 9, 16, 17);
      rect(ctx, "#1a0d14", x - 10, y - 5, 20, 10);
      rect(ctx, "#ffd23f", x - 6, y + 5, 12, 2);
    } else {
      // Finer than you'd notice, until you've knocked.
      for (const [dx, dy, w, h] of [
        [0, -8, 1, 5],
        [1, -4, 1, 4],
        [-2, 0, 3, 1],
        [-3, 0, 1, 5],
        [2, 0, 1, 3],
        [3, 2, 3, 1],
      ])
        rect(ctx, "#1a0d14", x + dx, y + dy, w, h);
      for (let i = 0; i < knocks * 3; i++)
        rect(
          ctx,
          "#1a0d14",
          x - 7 + ((i * 5) % 14),
          y - 7 + ((i * 7) % 13),
          3,
          2,
        );
    }
  } else if (kind === "dig") {
    if (ago !== undefined) rect(ctx, "#1a0d14", x - 7, floor - 1, 14, 3);
    else {
      rect(ctx, "#1a0d14", x - 5, floor - 1, 11, 1);
      rect(ctx, "#8a5638", x - 4, floor - 2 - knocks, 9, 2 + knocks);
      rect(ctx, "#d9a066", x - 2, floor - 3 - knocks, 5, 1);
    }
  } else if (ago !== undefined) {
    const jolt = ago < 0.15 ? 3 : 0;
    const y = floor - 68 - jolt;
    rect(ctx, "#1a0d14", x - 7, y - 1, 14, 14);
    rect(ctx, "#8a5638", x - 6, y, 12, 12);
    rect(ctx, "#5a3626", x - 6, y + 10, 12, 2);
  }
  if (ago === undefined) {
    // A glint, now and then.
    const spark = (t + room.length * 0.7) % 2.4;
    if (close > 120 || spark > 0.4) return;
    const y = floor - (kind === "wall" ? 24 : kind === "dig" ? 5 : 62);
    const r = spark < 0.12 || spark > 0.3 ? 1 : 3;
    rect(ctx, "#ffffff", x - r, y, r * 2 + 1, 1);
    rect(ctx, "#ffffff", x, y - r, 1, r * 2 + 1);
    return;
  }
  if (ago > 3) return;
  // A gem, up and turning.
  const y = floor - 58 - Math.min(1, ago * 3) * 14 + (kind === "air" ? -10 : 0);
  const half = Math.max(1, Math.abs(Math.cos(ago * 5)) * 6);
  for (let j = -7; j <= 7; j++) {
    const w = half * (1 - Math.abs(j + (j < 0 ? 0 : 1)) / 9);
    rect(ctx, "#1a0d14", x - w - 1, y + j, w * 2 + 2, 1);
    rect(ctx, j < -2 ? "#b8fff0" : "#19b5a5", x - w, y + j, w * 2, 1);
    rect(ctx, "#ffffff", x - w, y + j, w * 0.6, 1);
  }
}

/** For whoever found them all. */
export function crown(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#1a0d14", x - 6, y - 6, 12, 7);
  rect(ctx, "#ffd23f", x - 5, y - 2, 10, 2);
  for (const dx of [-5, -1, 3]) rect(ctx, "#ffd23f", x + dx, y - 5, 2, 3);
  rect(ctx, "#d8344a", x - 1, y - 2, 2, 1);
}
