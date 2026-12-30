import type { Synth } from "../synth";
import type { RoomId } from "./chapters";
import { FLOOR } from "./grid";
import { type Ctx, limb, rect, sign } from "./pixels";

// Everything lying around that does something when you use it: walk up and
// press the button, or touch it from anywhere. None of it is needed to get
// through.

export type GadgetId = `use ${string}`;
type Sound =
  | "beep"
  | "click"
  | "bell"
  | "knock"
  | "pop"
  | "honk"
  | "splash"
  | "whirr"
  | "tune";

/** What a gadget needs to know to draw itself. */
type Shot = {
  ctx: Ctx;
  /** Left edge of its room. */
  l: number;
  /** How often it's been used, and how long ago that was. */
  n: number;
  ago: number;
  t: number;
};

export type Gadget = {
  id: GadgetId;
  room: RoomId;
  row: 1 | 2;
  /** Where you stand to use it, and how far off still counts. */
  x: number;
  reach?: number;
  /** Where a finger lands on it: left, top, right, bottom. */
  box: [number, number, number, number];
  /** Space to... */
  ask: string;
  /** One after the other, and round again. */
  lines: string[];
  sound: Sound;
  /** Bits flying off: from where, in which colours, how many. */
  puff?: [number, number, string[], number];
  draw?: (shot: Shot) => void;
};

const [, MID, LOW] = FLOOR;
const DARK = "#0a1420";
const GREEN = "#7bd13c";
const YELLOW = "#ffd23f";
const CREAM = "#fff6e0";
const RED = "#ff4f5a";
const LIT = "#ffe9a8";

/** Once it's been used at all, and every other time. */
const odd = ({ n }: Shot) => n % 2 === 1;

/** A lamp that goes off and on. */
const lamp = (x: number, y: number) => (s: Shot) => {
  if (!odd(s)) return;
  rect(s.ctx, "#2f2446", s.l + x - 3, y, 8, 7);
};

/** A door that opens on a lit hallway, and whoever is in it. */
const door =
  (
    x: number,
    floor: number,
    half: number,
    h: number,
    who?: (s: Shot, x: number, y: number) => void,
  ) =>
  (s: Shot) => {
    if (!s.n || s.ago > 1.8) return;
    const { ctx, l } = s;
    rect(ctx, LIT, l + x - half, floor - h, half * 2, h);
    rect(ctx, "#ffc86a", l + x - half, floor - 3, half * 2, 3);
    // The door itself, swung open.
    rect(ctx, "#4a2a24", l + x + half - 3, floor - h, 3, h);
    who?.(s, l + x - 1, floor);
  };
const cat = ({ ctx, t }: Shot, x: number, y: number) => {
  rect(ctx, "#2a1a24", x - 3, y - 8, 7, 8);
  rect(ctx, "#2a1a24", x - 3, y - 11, 2, 3);
  rect(ctx, "#2a1a24", x + 2, y - 11, 2, 3);
  if (Math.floor(t * 3) % 7) {
    rect(ctx, YELLOW, x - 2, y - 7, 2, 1);
    rect(ctx, YELLOW, x + 1, y - 7, 2, 1);
  }
};
const face = (
  ctx: Ctx,
  x: number,
  y: number,
  hair = "#6a4228",
  skin = "#f0b48a",
) => {
  rect(ctx, hair, x - 3, y - 8, 7, 4);
  rect(ctx, skin, x - 2, y - 6, 5, 5);
  rect(ctx, "#1a0d14", x - 1, y - 5, 1, 1);
  rect(ctx, "#1a0d14", x + 1, y - 5, 1, 1);
};
const neighbour = ({ ctx }: Shot, x: number, y: number) => {
  rect(ctx, "#5b8cff", x - 3, y - 12, 7, 12);
  face(ctx, x, y - 11);
};
/** Notes drifting up out of something. */
const notes = ({ ctx, ago }: Shot, x: number, y: number, last = 3) => {
  if (ago > last) return;
  for (let i = 0; i < 4; i++) {
    const up = (ago * 0.7 + i / 4) % 1;
    const nx = x + Math.sin(up * 6 + i * 2) * 6 + i * 3 - 4;
    const ny = y - up * 26;
    const colour = [YELLOW, "#ff8fc0", "#8fe3cf", CREAM][i];
    rect(ctx, colour, nx, ny, 3, 2);
    rect(ctx, colour, nx + 2, ny - 5, 1, 6);
  }
};
/** A few letters popping up over something. */
const shout =
  (text: string, x: number, y: number, colour = YELLOW) =>
  ({ ctx, l, n, ago }: Shot) => {
    if (!n || ago > 0.9) return;
    const at = l + x - text.length * 2;
    const up = Math.min(1, ago * 6) * 6;
    sign(ctx, "#1a0d14", text, at + 1, y - up + 1);
    sign(ctx, colour, text, at, y - up);
  };
/** A stream out of a barrel into a glass. */
const tap = (x: number, floor: number, colour: string) => (s: Shot) => {
  if (!s.n || s.ago > 2.4) return;
  const { ctx, l, ago } = s;
  const full = Math.min(1, ago / 1.4) * 5;
  if (ago < 1.4) rect(ctx, colour, l + x, floor - 11, 1, 7);
  rect(ctx, "#cfe4ff", l + x - 3, floor - 7, 1, 7);
  rect(ctx, "#cfe4ff", l + x + 3, floor - 7, 1, 7);
  rect(ctx, "#cfe4ff", l + x - 3, floor - 1, 7, 1);
  rect(ctx, colour, l + x - 2, floor - 1 - full, 5, full);
};
/** Lines of code scrolling by, with a verdict underneath. */
const code = (
  { ctx, l, t }: Shot,
  [x, y, w, h]: [number, number, number, number],
  colour = "#8fe3cf",
) => {
  rect(ctx, DARK, l + x, y, w, h);
  const off = Math.floor(t * 9);
  for (let j = 0; j * 2 + 1 < h; j++)
    rect(
      ctx,
      colour,
      l + x + 1 + ((j + off) % 3),
      y + 1 + j * 2,
      Math.min(w - 5, 3 + (((j + off) * 7) % (w - 4))),
      1,
    );
};

export const GADGETS: Gadget[] = [
  // ---- Budapest
  {
    id: "use streetlamp",
    room: "budapest",
    row: 1,
    x: 35,
    box: [29, 60, 41, MID],
    ask: "switch the lamp",
    lines: ["Lights out.", "And on again."],
    sound: "click",
    draw: lamp(34, MID - 57),
  },
  {
    id: "use posters",
    room: "budapest",
    row: 1,
    x: 218,
    reach: 15,
    box: [204, 50, 243, MID],
    ask: "change the poster",
    lines: ["Tonight: the circus.", "Tonight: football.", "Tonight: jazz."],
    sound: "knock",
    draw: (s) => {
      const { ctx, l, n, ago } = s;
      if (!n) return;
      const y = MID - 52;
      const x = l + 215;
      // It unrolls from the top.
      const h = Math.min(1, ago * 4) * 32;
      rect(ctx, [CREAM, "#ffb03a", "#e0457b"][n % 3], x, y, 22, h);
      if (h < 32) return;
      if (n % 3 === 1) {
        // A big top.
        for (let j = 0; j < 8; j++)
          rect(ctx, j % 2 ? RED : CREAM, x + 10 - j, y + 5 + j, 2 + j * 2, 1);
        for (let i = 0; i < 4; i++)
          rect(ctx, i % 2 ? CREAM : RED, x + 3 + i * 4, y + 13, 4, 9);
      } else if (n % 3 === 2) {
        rect(ctx, "#1a0d14", x + 7, y + 8, 8, 8);
        rect(ctx, "#ffffff", x + 8, y + 7, 6, 10);
        rect(ctx, "#ffffff", x + 6, y + 9, 10, 6);
        rect(ctx, "#1a0d14", x + 10, y + 11, 2, 2);
      } else {
        limb(ctx, "#b8860b", x + 6, y + 5, x + 12, y + 17, 3);
        rect(ctx, "#b8860b", x + 11, y + 16, 7, 4);
        rect(ctx, "#b8860b", x + 16, y + 12, 3, 5);
      }
      rect(ctx, "#1a0d14", x + 3, y + 26, 16, 1);
      rect(ctx, "#1a0d14", x + 6, y + 28, 10, 1);
    },
  },
  {
    id: "use metro",
    room: "budapest",
    row: 2,
    x: 206,
    reach: 34,
    box: [146, LOW - 40, 340, LOW],
    ask: "knock on the train",
    lines: [
      "The yellow line. Running since 1896.",
      "They're waving back.",
      "Mind the doors.",
    ],
    sound: "bell",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 4) return;
      for (let i = 0; i < 6; i++) {
        const hop = Math.abs(Math.sin(t * 5 + i)) * 2;
        const x = l + 162 + i * 29 - (i % 2) * 5;
        const y = LOW - 22;
        face(
          ctx,
          x,
          y - hop + 1,
          ["#6a4228", "#c9a05a", "#2b1a1f", "#c3c3cf"][i % 4],
        );
        rect(ctx, "#f0b48a", x + 4, y - 7 - hop, 1, 4);
      }
    },
  },
  // ---- Germany
  {
    id: "use doorbell",
    room: "germany",
    row: 1,
    x: 36,
    reach: 13,
    box: [12, 66, 60, MID],
    ask: "ring the bell",
    lines: ["“Guten Tag!”", "“Ja, bitte?”", "“It's quiet hours until three.”"],
    sound: "bell",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 2.4) return;
      rect(ctx, LIT, l + 32, MID - 48, 10, 10);
      face(ctx, l + 36, MID - 37 - Math.min(2, ago * 10), "#c3c3cf");
      if (n % 3 === 0 && Math.floor(t * 6) % 2)
        rect(ctx, "#f0b48a", l + 41, MID - 47, 1, 4);
    },
  },
  {
    id: "use bikes",
    room: "germany",
    row: 1,
    x: 232,
    reach: 16,
    box: [213, 100, 256, MID],
    ask: "ring the bicycle bell",
    lines: ["Ring ring.", "Locked, of course. Twice."],
    sound: "bell",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      shout("RING RING", 232, 72)(s);
      if (!n || ago > 1.5) return;
      for (const x of [216, 229, 236, 249]) {
        const a = Math.floor(t * 12) * 0.8;
        for (const r of [a, a + Math.PI / 2])
          limb(
            ctx,
            "#2a2438",
            l + x - Math.cos(r) * 2,
            MID - 5 - Math.sin(r) * 2,
            l + x + Math.cos(r) * 2,
            MID - 5 + Math.sin(r) * 2,
            1,
          );
      }
    },
  },
  {
    id: "use cuckoo",
    room: "germany",
    row: 1,
    x: 314,
    reach: 14,
    box: [292, 68, 336, MID],
    ask: "knock",
    lines: ["Cuckoo.", "Cuckoo. Cuckoo.", "It does this every hour."],
    sound: "knock",
    draw: (s) => {
      const { ctx, l, n, ago } = s;
      shout("CUCKOO", 316, 66, CREAM)(s);
      if (!n || ago > 1.6) return;
      const out = Math.abs(Math.sin(ago * 4)) * 8;
      const y = MID - 40;
      rect(ctx, "#3b2326", l + 311, y - 4, 9, 9);
      rect(ctx, "#8a5638", l + 315, y + 1, out, 1);
      rect(ctx, "#5b8cff", l + 313 + out, y - 3, 6, 5);
      rect(ctx, YELLOW, l + 319 + out, y - 1, 2, 1);
      rect(ctx, "#1a0d14", l + 317 + out, y - 2, 1, 1);
    },
  },
  {
    id: "use dark cellar",
    room: "germany",
    row: 2,
    x: 200,
    box: [180, LOW - 45, 221, LOW],
    ask: "look inside",
    lines: ["Something blinked.", "It's a cat.", "Definitely a cat."],
    sound: "click",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      if (!n || ago > 3) return;
      const x = l + 199;
      if (n % 3 === 1) {
        if (Math.floor(t * 3) % 6)
          for (const dx of [-4, 3]) rect(ctx, YELLOW, x + dx, LOW - 12, 3, 2);
        return;
      }
      rect(ctx, "#5a4a3c", x - 14, LOW - 30, 29, 30);
      cat(s, x, LOW);
    },
  },
  // ---- Zug
  {
    id: "use flag",
    room: "zug",
    row: 1,
    x: 24,
    reach: 12,
    box: [22, 62, 44, MID],
    ask: "salute the flag",
    lines: ["A square flag. Of course it is.", "Still square."],
    sound: "whirr",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 3) return;
      for (let i = 0; i < 17; i++) {
        const dip = Math.round(Math.sin(t * 9 - i * 0.6) * 2);
        rect(ctx, "#e02f3c", l + 26 + i, MID - 56 + dip, 1, 17);
        if (i > 2 && i < 14)
          rect(ctx, "#ffffff", l + 26 + i, MID - 49 + dip, 1, 3);
        if (i > 6 && i < 10)
          rect(ctx, "#ffffff", l + 26 + i, MID - 53 + dip, 1, 11);
      }
    },
  },
  {
    id: "use tower clock",
    room: "zug",
    row: 1,
    x: 316,
    reach: 13,
    box: [302, 50, 331, MID],
    ask: "wind the clock",
    lines: ["Now it's fast.", "Now it's right again. It checked."],
    sound: "whirr",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 2.2) return;
      const x = l + 315.5;
      const y = MID - 57.5;
      for (let j = -6; j <= 6; j++) {
        const half = Math.sqrt(42 - j * j);
        rect(ctx, "#1d2860", x - half, y + j, half * 2, 1);
      }
      const a = ago * 14;
      limb(ctx, YELLOW, x, y, x + Math.sin(a) * 6, y - Math.cos(a) * 6, 1);
      limb(
        ctx,
        CREAM,
        x,
        y,
        x + Math.sin(a / 12) * 4,
        y - Math.cos(a / 12) * 4,
        1,
      );
    },
  },
  // ---- My friends
  {
    id: "use boombox",
    room: "people",
    row: 2,
    x: 300,
    reach: 16,
    box: [286, LOW - 20, 315, LOW],
    ask: "press play",
    lines: ["Side A.", "Side B. Same three songs.", "Louder."],
    sound: "tune",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      const on = n > 0 && ago < 5;
      const thump = on && Math.floor(t * 8) % 2 ? 1 : 0;
      const y = LOW - 15 - thump;
      rect(ctx, "#1a0d14", l + 287, y - 1, 27, 16 + thump);
      rect(ctx, "#8f9cc0", l + 288, y, 25, 14);
      rect(ctx, "#1a0d14", l + 292, y - 4, 17, 1);
      for (const x of [291, 306]) {
        rect(ctx, "#1a0d14", l + x - 1, y + 5 - thump, 7, 7 + thump);
        rect(ctx, on ? "#ff8fc0" : "#5b6685", l + x + 1, y + 7, 3, 3);
      }
      rect(ctx, DARK, l + 298, y + 2, 6, 4);
      for (let i = 0; i < 3; i++)
        rect(
          ctx,
          on ? GREEN : "#2f6a4c",
          l + 298 + i * 2,
          y + 5 - (on ? Math.floor(t * 9 + i * 2) % 3 : 0),
          1,
          1,
        );
      if (on) notes(s, l + 300, y - 6, 5);
    },
  },
  {
    id: "use grill",
    room: "people",
    row: 1,
    x: 350,
    reach: 15,
    box: [338, MID - 24, 363, MID],
    ask: "turn the sausages",
    lines: ["Not yet.", "Perfect. Who's hungry?", "Now they're coal."],
    sound: "splash",
    draw: ({ ctx, l, n, ago, t }) => {
      const x = l + 350;
      const y = MID;
      limb(ctx, "#2a2438", x - 8, y - 9, x - 10, y - 1, 1);
      limb(ctx, "#2a2438", x + 8, y - 9, x + 10, y - 1, 1);
      rect(ctx, "#2a2438", x - 11, y - 14, 23, 3);
      rect(ctx, "#2a2438", x - 9, y - 11, 19, 3);
      const hot = n > 0 && ago < 1.4;
      for (let i = 0; i < 9; i++) {
        const h =
          (hot ? 6 : 2) * (0.5 + ((Math.floor(t * 12) + i * 3) % 5) / 6);
        rect(
          ctx,
          i % 2 ? "#ffb03a" : "#ff6a2b",
          x - 9 + i * 2,
          y - 14 - h,
          2,
          h,
        );
      }
      const done = ["#c4705a", "#c4705a", "#8a3f2c", "#2a1a1c"][
        n ? ((n - 1) % 3) + 1 : 0
      ];
      for (let i = 0; i < 3; i++)
        rect(
          ctx,
          done,
          x - 9 + i * 7,
          y - 17 - (hot ? Math.max(0, Math.sin(ago * 5)) * 9 : 0),
          5,
          2,
        );
      for (let i = 0; i < 3; i++) {
        const up = (t * 0.4 + i / 3) % 1;
        rect(
          ctx,
          "#8f86b8",
          x + Math.sin(up * 7 + i) * 4,
          y - 20 - up * 22,
          2,
          2,
        );
      }
    },
  },
  // ---- ETH
  {
    id: "use main door",
    room: "eth",
    row: 1,
    x: 139,
    reach: 12,
    box: [130, MID - 28, 148, MID],
    ask: "try the main door",
    lines: ["A lecture. Quietly, out again.", "Same lecture. Still going."],
    sound: "knock",
    draw: door(139, MID, 6, 20, ({ ctx }, x, y) => {
      rect(ctx, "#3f6a5c", x - 3, y - 17, 8, 6);
      rect(ctx, CREAM, x - 2, y - 15, 4, 1);
      face(ctx, x, y - 1, "#c3c3cf");
    }),
  },
  {
    id: "use lab computer",
    room: "eth",
    row: 2,
    x: 311,
    box: [296, LOW - 36, 327, LOW],
    ask: "run the build",
    lines: ["1 error.", "47 errors.", "0 errors. Suspicious."],
    sound: "beep",
    draw: (s) => {
      if (!s.n) return;
      const { ctx, l, n, ago } = s;
      code(s, [302, LOW - 34, 20, 14]);
      if (ago < 0.7) return;
      const ok = n % 3 === 0;
      rect(ctx, ok ? "#1f6a3c" : "#7a1f2c", l + 302, LOW - 34, 20, 14);
      sign(
        ctx,
        "#ffffff",
        ok ? "0" : n % 3 === 1 ? "1" : "47",
        l + (n % 3 === 2 ? 308 : 310),
        LOW - 30,
      );
    },
  },
  {
    id: "use pong",
    room: "eth",
    row: 2,
    x: 346,
    reach: 13,
    box: [336, LOW - 36, 362, LOW - 8],
    ask: "take over the other screen",
    lines: ["Pong. For research.", "The robot is winning."],
    sound: "beep",
    draw: ({ ctx, l, n, t }) => {
      if (!n) return;
      const [x, y] = [l + 342, LOW - 34];
      const tri = (v: number, m: number) => Math.abs((v % (m * 2)) - m);
      const by = tri(t * 13, 12);
      rect(ctx, DARK, x, y, 20, 14);
      rect(ctx, "#ffffff", x + 1, y + Math.max(0, Math.min(10, by - 1)), 1, 4);
      rect(ctx, "#ffffff", x + 18, y + Math.max(0, Math.min(10, by - 2)), 1, 4);
      rect(ctx, YELLOW, x + 2 + tri(t * 21, 15), y + by, 2, 2);
    },
  },
  {
    id: "use robot arms",
    room: "eth",
    row: 2,
    x: 256,
    reach: 22,
    box: [226, LOW - 40, 292, LOW],
    ask: "wave at the arms",
    lines: ["They wave back.", "One of them has rhythm."],
    sound: "whirr",
  },
  // ---- Budapest again
  {
    id: "use thesis",
    room: "hungary",
    row: 1,
    x: 41,
    reach: 14,
    box: [26, MID - 34, 66, MID],
    ask: "write one more page",
    lines: [
      "Page 12.",
      "Page 47. Save. Save again.",
      "It's printing. Stand back.",
    ],
    sound: "beep",
    draw: (s) => {
      if (!s.n) return;
      const { ctx, l, t, n, ago } = s;
      rect(ctx, "#ffffff", l + 34, MID - 29, 14, 8);
      const typed = Math.min(20, Math.floor(ago * 16));
      for (let i = 0; i < typed; i++)
        rect(
          ctx,
          "#3a4058",
          l + 35 + (i % 7) * 2 - (i % 7 > 5 ? 1 : 0),
          MID - 28 + Math.floor(i / 7) * 2,
          1,
          1,
        );
      if (Math.floor(t * 3) % 2) rect(ctx, RED, l + 46, MID - 23, 1, 1);
      if (n % 3 === 0 && ago < 1.2)
        rect(ctx, "#ffffff", l + 58 + ago * 16, MID - 34 + ago * 18, 6, 4);
    },
  },
  {
    id: "use café window",
    room: "hungary",
    row: 1,
    x: 247,
    reach: 9,
    box: [240, MID - 40, 267, MID - 9],
    ask: "knock on the window",
    lines: ["They're dancing.", "Still dancing.", "They'll be here till four."],
    sound: "tune",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      if (!n || ago > 4) return;
      for (const [i, x] of [245, 258].entries()) {
        const sway = Math.round(Math.sin(t * 7 + i * 3) * 2);
        const y = MID - 11;
        rect(ctx, "#6a2f4a", l + x + sway - 2, y - 11, 5, 11);
        rect(ctx, "#6a2f4a", l + x + sway - 1, y - 16, 4, 4);
        limb(
          ctx,
          "#6a2f4a",
          l + x + sway,
          y - 10,
          l + x + sway + (i ? -5 : 5),
          y - 15,
          1,
        );
      }
      notes(s, l + 253, MID - 40, 4);
    },
  },
  {
    id: "use old barrel",
    room: "hungary",
    row: 2,
    x: 284,
    box: [264, LOW - 45, 305, LOW],
    ask: "try the wine",
    lines: ["Bull's Blood, from Eger. It's only wine.", "Quality control."],
    sound: "splash",
    draw: tap(287, LOW, "#a01f3c"),
  },
  // ---- Consulting
  {
    id: "use office computer",
    room: "brandis",
    row: 1,
    x: 91,
    reach: 13,
    box: [74, MID - 36, 108, MID],
    ask: "open the deck",
    lines: [
      "Slide 1 of 120.",
      "Slide 2 of 120.",
      "Skipped to the end. Thank you.",
    ],
    sound: "beep",
    draw: ({ ctx, l, n }) => {
      if (!n) return;
      const [x, y] = [l + 82, MID - 32];
      rect(ctx, "#ffffff", x, y, 13, 10);
      rect(ctx, "#3f6fd0", x, y, 13, 2);
      if (n % 3 === 1) {
        for (let i = 0; i < 3; i++)
          rect(ctx, "#5b6685", x + 2, y + 4 + i * 2, 8 - i * 2, 1);
      } else if (n % 3 === 2) {
        for (let i = 0; i < 4; i++)
          rect(ctx, GREEN, x + 2 + i * 3, y + 8 - i * 2, 2, 1 + i * 2);
      } else {
        rect(ctx, RED, x + 4, y + 4, 2, 2);
        rect(ctx, RED, x + 7, y + 4, 2, 2);
        rect(ctx, RED, x + 4, y + 6, 5, 1);
        rect(ctx, RED, x + 5, y + 7, 3, 1);
      }
    },
  },
  {
    id: "use solitaire",
    room: "brandis",
    row: 1,
    x: 269,
    reach: 15,
    box: [252, MID - 36, 286, MID],
    ask: "see what's on this one",
    lines: ["Solitaire. Somebody's nearly done.", "They won."],
    sound: "beep",
    draw: ({ ctx, l, n, ago }) => {
      if (!n) return;
      const [x, y] = [l + 260, MID - 32];
      rect(ctx, "#1f7a4c", x, y, 13, 10);
      if (n % 2) {
        for (let i = 0; i < 4; i++) {
          rect(ctx, "#ffffff", x + 1 + i * 3, y + 1, 2, 3);
          rect(ctx, "#ffffff", x + 1 + i * 3, y + 5, 2, 2 + (i % 3));
        }
        return;
      }
      // The cards come bouncing out.
      for (let i = 0; i < 16; i++) {
        const k = ago - i * 0.05;
        if (k < 0 || k > 1.8) continue;
        const cy =
          MID - 30 + 26 * (1 - Math.abs(Math.cos(k * 4)) * (1 - k / 2));
        rect(ctx, "#1a0d14", x + 6 + k * 34, cy - 6, 6, 8);
        rect(ctx, "#ffffff", x + 7 + k * 34, cy - 5, 4, 6);
        rect(ctx, i % 2 ? RED : "#1a0d14", x + 8 + k * 34, cy - 3, 2, 2);
      }
    },
  },
  {
    id: "use whiteboard",
    room: "brandis",
    row: 1,
    x: 178,
    reach: 22,
    box: [124, 70, 228, 110],
    ask: "draw another box",
    lines: [
      "Another box. That should do it.",
      "And one for the budget.",
      "Now nobody understands it.",
      "Wiped clean. Best version yet.",
    ],
    sound: "click",
    draw: ({ ctx, l, n }) => {
      const k = n % 4;
      if (!n) return;
      if (k === 0) {
        rect(ctx, "#ffffff", l + 126, 72, 100, 36);
        rect(ctx, "#e8eaf4", l + 140, 84, 60, 1);
        return;
      }
      for (const [i, [x, y, colour]] of (
        [
          [200, 96, "#ff7a2b"],
          [132, 96, "#7a2a86"],
        ] as const
      ).entries()) {
        if (k <= i) continue;
        rect(ctx, colour, l + x, y, 19, 9);
        rect(ctx, "#ffffff", l + x + 1, y + 1, 17, 7);
        sign(ctx, colour, i ? "CHF" : "?", l + x + (i ? 4 : 8), y + 2);
      }
      rect(ctx, "#2a2d52", l + 185, 100, 15, 1);
      if (k > 1) rect(ctx, "#2a2d52", l + 151, 100, 15, 1);
      if (k > 2)
        for (const [a, b, c, d] of [
          [140, 87, 210, 96],
          [210, 87, 141, 96],
          [151, 80, 166, 98],
          [200, 84, 185, 98],
        ])
          limb(ctx, RED, l + a, b, l + c, d, 1);
    },
  },
  {
    id: "use plant",
    room: "brandis",
    row: 1,
    x: 366,
    reach: 11,
    box: [358, MID - 38, 384, MID],
    ask: "water the plant",
    lines: [
      "It noticed.",
      "A flower. In an office.",
      "It's thriving. Nobody knows how.",
    ],
    sound: "splash",
    puff: [372, MID - 22, ["#8fd0ff", "#cfe4ff"], 8],
    draw: ({ ctx, l, n }) => {
      for (let i = 0; i < Math.min(4, n); i++) {
        const x = l + 373 + [-9, 3, 9, -3][i];
        const y = MID - 35 - (i % 2) * 3;
        const colour = ["#ff8fc0", YELLOW, "#c79bff", CREAM][i];
        rect(ctx, colour, x - 2, y, 5, 1);
        rect(ctx, colour, x, y - 2, 1, 5);
        rect(ctx, "#ff8a2b", x, y, 1, 1);
      }
    },
  },
  // ---- Credit Suisse
  {
    id: "use trading screen",
    room: "creditsuisse",
    row: 1,
    x: 44,
    reach: 13,
    box: [18, 74, 84, MID],
    ask: "refresh the prices",
    lines: ["Up.", "Down.", "Sideways. Three meetings about it."],
    sound: "beep",
    draw: ({ ctx, l, n, t }) => {
      if (!n) return;
      const [x, y] = [l + 26, MID - 44];
      rect(ctx, "#0a1430", x, y, 24, 18);
      const way = [0, 1, -1][n % 3];
      const colour = [YELLOW, GREEN, RED][n % 3];
      let last = y + 9 + way * 5;
      for (let i = 0; i < 21; i++) {
        const now =
          y +
          9 +
          way * 5 -
          (way * i) / 2 +
          Math.sin(i * 1.7 + Math.floor(t * 5)) * 1.4;
        rect(
          ctx,
          colour,
          x + 2 + i,
          Math.min(last, now),
          1,
          Math.abs(now - last) + 1,
        );
        last = now;
      }
    },
  },
  {
    id: "use vault",
    room: "creditsuisse",
    row: 1,
    x: 352,
    reach: 20,
    box: [327, MID - 52, 378, MID],
    ask: "try the vault",
    lines: ["Left. Right. Left.", "Nearly.", "Somebody's lunch. That's all."],
    sound: "whirr",
    draw: ({ ctx, l, n, ago }) => {
      if (!n) return;
      const [x, y] = [l + 352, MID - 27];
      const open = n % 3 === 0 && ago < 3;
      for (let j = -16; j <= 16; j++) {
        const half = Math.sqrt(272 - j * j);
        rect(ctx, open ? "#141c34" : "#6a789f", x - half, y + j, half * 2, 1);
      }
      if (open) {
        rect(ctx, "#4a5c92", x - 14, y + 7, 28, 1);
        rect(ctx, RED, x - 6, y, 12, 7);
        rect(ctx, CREAM, x - 6, y + 2, 12, 1);
        rect(ctx, "#8f9cc0", x - 2, y - 2, 4, 2);
        return;
      }
      const turn = (n % 2 ? 1 : -1) * Math.min(1, ago) * 3;
      for (let a = 0; a < 6; a++) {
        const at = (a * Math.PI) / 3 + turn;
        limb(
          ctx,
          YELLOW,
          x,
          y,
          x + Math.cos(at) * 11,
          y + Math.sin(at) * 11,
          2,
        );
      }
    },
  },
  // ---- Avaloq
  {
    id: "use control panel",
    room: "avaloq",
    row: 1,
    x: 30,
    reach: 15,
    box: [16, MID - 72, 50, MID],
    ask: "press a button",
    lines: [
      "It beeped.",
      "It beeped twice.",
      "Don't press the red one. Again.",
    ],
    sound: "beep",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 2.5) return;
      const on = Math.floor(t * 8) % 3;
      for (let i = 0; i < 3; i++)
        rect(
          ctx,
          i === on ? "#ffffff" : ["#ff3b3b", YELLOW, GREEN][i],
          l + 23 + i * 8,
          MID - 44,
          4,
          4,
        );
      rect(ctx, "#04101a", l + 21, MID - 66, 24, 16);
      for (let i = 0; i < 6; i++) {
        const h = 2 + ((Math.floor(t * 10) + i * 5) % 11);
        rect(
          ctx,
          ["#8fe3cf", YELLOW, "#e0457b"][i % 3],
          l + 23 + i * 3.5,
          MID - 52 - h,
          2,
          h,
        );
      }
    },
  },
  {
    id: "use blocks",
    room: "avaloq",
    row: 1,
    x: 88,
    reach: 14,
    box: [80, MID - 62, 262, MID],
    ask: "rearrange the blocks",
    lines: [
      "The same five blocks, in a new order.",
      "A completely different bank.",
      "Back to the first one. Everybody's happy.",
    ],
    sound: "click",
    draw: ({ ctx, l, n, ago }) => {
      if (!n) return;
      const colours = [YELLOW, "#ff7a2b", "#19b5a5", "#c79bff", "#e0457b"];
      const hop = ago < 0.4 ? Math.sin((ago / 0.4) * Math.PI) * 6 : 0;
      for (const [i, stack] of [
        [0, 1],
        [2, 3, 0],
        [4, 1, 2, 3],
        [0, 4],
      ].entries())
        for (const [j, block] of stack.entries()) {
          const colour = colours[(block + (n % 3) * (j + 1)) % 5];
          const x = l + 84 + i * 50;
          const y = MID - 18 - j * 11 - (hop * j) / 2;
          rect(ctx, colour, x, y, 22, 10);
          rect(ctx, "#ffffff", x, y, 22, 1);
          for (const at of [4, 14]) rect(ctx, colour, x + at, y - 2, 4, 2);
        }
    },
  },
  // ---- NBK Labs
  {
    id: "use fishing rod",
    room: "nbk",
    row: 1,
    x: 172,
    reach: 13,
    box: [144, MID - 34, 182, MID + 44],
    ask: "pull in the line",
    lines: ["A boot.", "Another boot. A pair!", "A wallet. It's Pier."],
    sound: "splash",
    puff: [148, MID + 34, ["#cfe4ff", "#8fd0ff", "#ffffff"], 12],
    draw: ({ ctx, l, n, ago, t }) => {
      const x = l + 168;
      const pull = n && ago < 2.6 ? Math.min(1, ago * 2.5) : 0;
      const tip = [l + 148, MID - 28 + pull * 4] as const;
      limb(ctx, "#8a5638", x + 6, MID - 2, tip[0], tip[1], 1);
      rect(ctx, "#2f3558", x + 2, MID - 8, 3, 8);
      const end = MID + 36 - pull * 44 + Math.sin(t * 2);
      rect(ctx, "#e8e0ff", tip[0], tip[1], 1, end - tip[1]);
      if (!pull) {
        rect(ctx, RED, tip[0] - 1, end - 2, 3, 2);
        rect(ctx, "#ffffff", tip[0] - 1, end, 3, 1);
      } else if (n % 3) {
        rect(ctx, "#4a3a2c", tip[0] - 3, end, 4, 8);
        rect(ctx, "#4a3a2c", tip[0] - 3, end + 5, 9, 4);
        rect(ctx, "#8f7a6a", tip[0] - 3, end, 4, 1);
      } else {
        rect(ctx, "#8a4a2c", tip[0] - 6, end, 13, 9);
        rect(ctx, "#b06a3c", tip[0] - 6, end, 13, 2);
        rect(ctx, YELLOW, tip[0] + 3, end + 4, 3, 2);
      }
    },
  },
  {
    id: "use pier lamp",
    room: "nbk",
    row: 1,
    x: 240,
    reach: 11,
    box: [231, MID - 60, 244, MID],
    ask: "switch the lamp",
    lines: ["The stars are out.", "The moths are back."],
    sound: "click",
    draw: (s) => {
      lamp(236, MID - 58)(s);
      if (!s.n || odd(s)) return;
      for (let i = 0; i < 3; i++) {
        const a = s.t * (4 + i) + i * 2;
        rect(
          s.ctx,
          CREAM,
          s.l + 237 + Math.cos(a) * (8 + i * 2),
          MID - 55 + Math.sin(a * 1.3) * 6,
          2,
          1,
        );
      }
    },
  },
  {
    id: "use boathouse",
    room: "nbk",
    row: 1,
    x: 340,
    reach: 11,
    box: [329, MID - 32, 350, MID - 14],
    ask: "look through the window",
    lines: [
      "Somebody's still working. It's us.",
      "Lights off. Tomorrow, then.",
    ],
    sound: "knock",
    draw: (s) => {
      const { ctx, l, n, t } = s;
      if (!n) return;
      rect(ctx, odd(s) ? LIT : "#2a1a24", l + 331, MID - 29, 16, 11);
      if (odd(s)) {
        face(ctx, l + 336, MID - 17, "#2b1a1f");
        rect(ctx, "#8fe3cf", l + 341, MID - 23, 4, 3 + (Math.floor(t * 6) % 2));
      }
      rect(ctx, CREAM, l + 338, MID - 29, 2, 11);
    },
  },
  // ---- Pythagoras
  {
    id: "use crates",
    room: "pythagoras",
    row: 1,
    x: 232,
    reach: 26,
    box: [203, MID - 31, 271, MID],
    ask: "count the crates",
    lines: ["9 plus 16 is 25. Still true.", "Counted again. Still 25."],
    sound: "tune",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 3) return;
      let k = 0;
      for (const [side, x] of [
        [3, 204],
        [4, 222],
        [5, 245],
      ])
        for (let i = 0; i < side; i++)
          for (let j = 0; j < side; j++) {
            // They light up one by one.
            if (Math.abs(ago * 26 - k++) < 5)
              rect(ctx, "#ffffff", l + x + i * 5, MID - 5 - j * 5, 4, 4);
          }
      for (const [text, x, at] of [
        ["9", 210, 0.35],
        ["+16", 226, 0.95],
        ["=25", 252, 1.9],
      ] as const)
        if (ago > at) {
          const y = MID - (x < 220 ? 24 : x < 240 ? 29 : 34);
          sign(ctx, "#1a0d14", text, l + x + 1, y + 1);
          sign(ctx, CREAM, text, l + x, y);
        }
    },
  },
  {
    id: "use first door",
    room: "pythagoras",
    row: 2,
    x: 114,
    reach: 13,
    box: [105, LOW - 26, 123, LOW],
    ask: "knock",
    lines: ["“Grüezi!”", "“Grüezi. Again.”"],
    sound: "knock",
    draw: door(114, LOW, 6, 19, neighbour),
  },
  {
    id: "use blue door",
    room: "pythagoras",
    row: 2,
    x: 224,
    reach: 13,
    box: [215, LOW - 26, 233, LOW],
    ask: "knock",
    lines: ["A cat. It has questions.", "It's still thinking about it."],
    sound: "knock",
    draw: door(224, LOW, 6, 19, cat),
  },
  {
    id: "use yellow door",
    room: "pythagoras",
    row: 2,
    x: 300,
    reach: 13,
    box: [291, LOW - 26, 309, LOW],
    ask: "listen at the door",
    lines: ["Somebody's practising the piano.", "They're getting better."],
    sound: "tune",
    draw: (s) => {
      if (s.n) notes(s, s.l + 300, LOW - 22, 4);
    },
  },
  {
    id: "use office door",
    room: "pythagoras",
    row: 1,
    x: 326,
    reach: 11,
    box: [318, MID - 32, 336, MID],
    ask: "knock",
    lines: ["Pythagoras. The company, not the man.", "The man is downstairs."],
    sound: "knock",
    draw: door(327, MID, 7, 24, neighbour),
  },
  // ---- MCO
  {
    id: "use laptop",
    room: "mco",
    row: 1,
    x: 20,
    reach: 14,
    box: [5, MID - 40, 33, MID],
    ask: "use the laptop",
    lines: [
      "Still compiling.",
      "Tests are running.",
      "All green. Ship it.",
      "Shipped. From a roof.",
    ],
    sound: "beep",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      const y = MID;
      // Somebody left it on the chimney, still compiling.
      rect(ctx, "#cfc6ff", l + 8, y - 28, 16, 2);
      rect(ctx, "#8f86a8", l + 21, y - 40, 2, 12);
      if (!n) {
        if (Math.floor(t * 4) % 3) rect(ctx, GREEN, l + 20, y - 36, 1, 5);
        return;
      }
      // What's on it, held up where you can read it.
      const step = (n - 1) % 4;
      const [x, top] = [l + 2, y - 66];
      if (ago > 3.5) {
        rect(
          ctx,
          [GREEN, YELLOW, GREEN, "#ff8fc0"][step],
          l + 20,
          y - 38,
          1,
          8,
        );
        return;
      }
      rect(ctx, "#1a0d14", x - 1, top - 1, 36, 22);
      rect(ctx, "#8f86a8", x, top, 34, 20);
      rect(ctx, DARK, x + 1, top + 1, 32, 18);
      for (let i = 0; i < 3; i++)
        rect(ctx, "#8f86a8", x + 16 + i, top + 21 + i, 4 - i, 1);
      if (step === 0) {
        code(s, [3, top + 2, 30, 12]);
        rect(ctx, "#2f3f6a", x + 3, top + 15, 28, 2);
        rect(ctx, YELLOW, x + 3, top + 15, Math.min(27, ago * 9), 2);
      } else if (step === 1) {
        for (let i = 0; i < 24; i++)
          if (i < ago * 12)
            rect(
              ctx,
              GREEN,
              x + 4 + (i % 8) * 3.5,
              top + 4 + Math.floor(i / 8) * 4,
              2,
              2,
            );
      } else if (step === 2) {
        limb(ctx, GREEN, x + 10, top + 10, x + 14, top + 14, 2);
        limb(ctx, GREEN, x + 14, top + 14, x + 23, top + 5, 2);
      } else {
        const up = Math.min(14, ago * 14);
        rect(ctx, "#ffffff", x + 15, top + 14 - up, 4, 6);
        rect(ctx, RED, x + 16, top + 12 - up, 2, 2);
        rect(ctx, "#ffb03a", x + 16, top + 20 - up, 2, Math.min(3, up));
      }
    },
  },
  {
    id: "use chimney",
    room: "mco",
    row: 1,
    x: 178,
    reach: 13,
    box: [168, MID - 26, 194, MID],
    ask: "send a smoke signal",
    lines: ["Smoke signal sent.", "No reply. Try email."],
    sound: "splash",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 3) return;
      for (let i = 0; i < 6; i++) {
        const k = ago - i * 0.28;
        if (k < 0 || k > 1.8) continue;
        const r = 2 + k * 4;
        const x = l + 181 + Math.sin(k * 3 + i) * 4 + k * 5;
        const y = MID - 26 - k * 30;
        rect(ctx, "#ffffff", x - r, y - r / 2, r * 2, r);
        rect(ctx, "#e4e8f4", x - r / 2, y - r, r, r * 2);
      }
    },
  },
  {
    id: "use pub",
    room: "mco",
    row: 2,
    x: 182,
    reach: 16,
    box: [164, LOW - 36, 210, LOW],
    ask: "knock at the pub",
    lines: ["One pint, please.", "It has to settle.", "Sláinte."],
    sound: "knock",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 3) return;
      rect(ctx, "#fff0b8", l + 170, LOW - 19, 32, 14);
      const x = l + 182;
      const y = LOW - 6;
      rect(ctx, "#cfe4ff", x - 1, y - 11, 9, 11);
      const full = Math.min(1, ago) * 8;
      rect(ctx, "#1a0d0c", x, y - full, 7, full);
      if (ago > 0.8) rect(ctx, CREAM, x, y - 10, 7, 3);
    },
  },
  {
    id: "use bus",
    room: "mco",
    row: 2,
    x: 128,
    reach: 22,
    box: [100, LOW - 37, 156, LOW],
    ask: "stop the bus",
    lines: [
      "“Full, sorry.”",
      "“Still full.”",
      "“There's another one right behind.”",
    ],
    sound: "honk",
    draw: (s) => {
      const { ctx, l, n, ago, t } = s;
      shout("BEEP", 128, LOW - 50)(s);
      if (!n || ago > 3) return;
      for (let i = 0; i < 5; i++) {
        const y = LOW - 25 - Math.abs(Math.sin(t * 5 + i)) * 1.5;
        face(
          ctx,
          l + 108 + i * 10,
          y + 1,
          ["#a8552c", "#2b1a1f", "#c9a05a", "#6a4228", "#c3c3cf"][i],
        );
      }
    },
  },
  {
    id: "use red door",
    room: "mco",
    row: 2,
    x: 72,
    reach: 13,
    box: [63, LOW - 30, 81, LOW],
    ask: "knock",
    lines: ["“Try the pub.”", "“Did you try the pub?”"],
    sound: "knock",
    draw: door(72, LOW, 6, 21, neighbour),
  },
  {
    id: "use orange door",
    room: "mco",
    row: 2,
    x: 312,
    reach: 13,
    box: [303, LOW - 30, 321, LOW],
    ask: "knock",
    lines: ["“Wrong door. Grand day, though.”", "“Still the wrong door.”"],
    sound: "knock",
    draw: door(312, LOW, 6, 21, neighbour),
  },
  // ---- Motif
  {
    id: "use server",
    room: "motif",
    row: 1,
    x: 16,
    reach: 13,
    box: [3, MID - 72, 30, MID],
    ask: "check the server",
    lines: ["All green.", "All red. No, that's the party mode.", "All green."],
    sound: "beep",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 3) return;
      const party = n % 3 === 2;
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 6; i++) {
          const colour = party
            ? [RED, YELLOW, "#c79bff", GREEN][(i + j + Math.floor(t * 8)) % 4]
            : GREEN;
          if (ago * 30 > j * 6 + i)
            rect(ctx, colour, l + 7 + i * 3, MID - 65 + j * 7, 2, 1);
        }
    },
  },
  {
    id: "use restart",
    room: "motif",
    row: 1,
    x: 124,
    reach: 13,
    box: [111, MID - 54, 138, MID],
    ask: "turn it off and on again",
    lines: ["It worked. It always works.", "Worked again."],
    sound: "whirr",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 2.4) return;
      if (ago < 0.9) {
        rect(ctx, "#02060c", l + 112, MID - 52, 25, 52);
        return;
      }
      for (let j = 0; j < 7; j++)
        if ((ago - 0.9) * 8 > j)
          rect(ctx, "#8fe3cf", l + 115, MID - 6 - j * 7, 19, 1);
    },
  },
  // ---- Baubiber
  {
    id: "use grapes",
    room: "baubiber",
    row: 1,
    x: 188,
    reach: 14,
    box: [156, MID - 66, 230, MID - 46],
    ask: "steal a grape",
    lines: [
      "One grape. Nobody saw.",
      "Two. Christina saw.",
      "Three. They're counting.",
    ],
    sound: "pop",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 0.8) return;
      for (let i = 0; i < 3; i++)
        rect(
          ctx,
          i % 2 ? "#7a3a7c" : "#a85ab0",
          l + 187 + i * 5 - ago * 8,
          MID - 48 + 150 * ago * ago * (0.6 + i * 0.2),
          3,
          3,
        );
    },
  },
  {
    id: "use shutters",
    room: "baubiber",
    row: 1,
    x: 298,
    reach: 9,
    box: [284, MID - 27, 305, MID - 12],
    ask: "try the shutters",
    lines: ["Closed. One of them fits.", "Open. The other one doesn't."],
    sound: "knock",
    draw: (s) => {
      if (!odd(s)) return;
      const { ctx, l } = s;
      rect(ctx, "#5a7a5c", l + 289, MID - 26, 5, 13);
      rect(ctx, "#4a6a4c", l + 295, MID - 25, 5, 13);
      for (let j = 0; j < 5; j++)
        rect(ctx, "#3f5a42", l + 289, MID - 24 + j * 2.5, 11, 1);
    },
  },
  {
    id: "use cork",
    room: "baubiber",
    row: 1,
    x: 314,
    reach: 9,
    box: [305, MID - 21, 325, MID],
    ask: "pull the cork",
    lines: ["Pop.", "Arpi heard that."],
    sound: "pop",
    puff: [320, MID - 14, ["#ff9a4a", "#ffc86a", CREAM], 14],
    draw: tap(318, MID, "#ff9a4a"),
  },
  {
    id: "use cellar barrel",
    room: "baubiber",
    row: 2,
    x: 324,
    box: [304, LOW - 45, 345, LOW],
    ask: "try this one",
    lines: ["White. From the hill behind the house.", "Just checking."],
    sound: "splash",
    draw: tap(327, LOW, "#ffe07a"),
  },
  {
    id: "use last barrel",
    room: "baubiber",
    row: 2,
    x: 26,
    box: [3, LOW - 45, 45, LOW],
    ask: "try the last one",
    lines: ["The good one. Always at the very back.", "Don't tell Arpi."],
    sound: "splash",
    draw: tap(27, LOW, "#c02f5c"),
  },
  // ---- Wondr
  {
    id: "use chart",
    room: "wondr",
    row: 1,
    x: 61,
    reach: 20,
    box: [24, 28, 98, 74],
    ask: "change the slide",
    lines: [
      "The same chart, as a pie.",
      "The same chart, upside down.",
      "A duck. Everybody's awake now.",
    ],
    sound: "click",
    draw: ({ ctx, l, n, t }) => {
      if (!n) return;
      const x = l + 24;
      rect(ctx, "#07060f", x + 1, 40, 72, 33);
      if (n % 3 === 1) {
        for (let j = -14; j <= 14; j++)
          for (let i = -14; i <= 14; i++)
            if (i * i + j * j < 200) {
              const a = Math.atan2(j, i);
              rect(
                ctx,
                a < -1.2 ? YELLOW : a < 1 ? "#5b8cff" : "#e0457b",
                x + 37 + i,
                57 + j,
                1,
                1,
              );
            }
      } else if (n % 3 === 2) {
        for (let i = 0; i < 7; i++)
          rect(ctx, i === 6 ? RED : "#5b8cff", x + 7 + i * 9, 43, 6, i * 3 + 4);
      } else {
        const dy = Math.round(Math.sin(t * 4));
        rect(ctx, YELLOW, x + 26, 58 + dy, 20, 10);
        rect(ctx, YELLOW, x + 22, 55 + dy, 5, 5);
        rect(ctx, YELLOW, x + 38, 46 + dy, 12, 13);
        rect(ctx, "#ff7a2b", x + 50, 53 + dy, 7, 4);
        rect(ctx, "#ffffff", x + 39, 49 + dy, 12, 3);
        rect(ctx, "#ffffff", x + 46, 49 + dy, 3, 3);
        rect(ctx, "#1a0d14", x + 47, 50 + dy, 1, 1);
      }
    },
  },
  {
    id: "use phone",
    room: "wondr",
    row: 1,
    x: 126,
    reach: 14,
    box: [116, MID - 32, 138, MID - 14],
    ask: "answer the call",
    lines: [
      "“You're on mute.”",
      "“Can everybody see my screen?”",
      "“Sorry, go ahead.” “No, you go.”",
    ],
    sound: "bell",
    draw: ({ ctx, l, n, ago, t }) => {
      const x = l + 126;
      const y = MID - 19;
      const busy = n > 0 && ago < 2.5;
      const jolt = !n && t % 3 < 0.5 ? Math.floor(t * 20) % 2 : 0;
      rect(ctx, "#1a1626", x - 7 + jolt, y - 4, 15, 4);
      rect(ctx, "#3a3450", x - 4 + jolt, y - 6, 9, 2);
      rect(ctx, busy ? GREEN : RED, x + jolt, y - 5, 1, 1);
      if (busy)
        for (let i = 0; i < 3; i++)
          rect(
            ctx,
            "#8fe3cf",
            x - 5 + i * 5,
            y - 10 - (Math.floor(t * 9 + i) % 3) * 2,
            2,
            2,
          );
    },
  },
  // ---- Riding lesson
  {
    id: "use hungry horse",
    room: "paddock",
    row: 1,
    x: 34,
    reach: 12,
    box: [25, MID - 38, 43, MID],
    ask: "give it a carrot",
    lines: ["Gone.", "Also gone.", "It would like the whole bag."],
    sound: "pop",
    draw: ({ ctx, l, n, ago, t }) => {
      if (!n || ago > 1.6) return;
      const x = l + 42;
      const y = MID - 24;
      const left = Math.max(0, 9 - ago * 8);
      rect(ctx, "#ff8a2b", x, y, left, 3);
      rect(ctx, GREEN, x + left, y - 1, 3, 4);
      if (Math.floor(t * 9) % 2) rect(ctx, "#5f3a28", x - 3, y + 3, 5, 2);
    },
  },
  {
    id: "use empty stall",
    room: "paddock",
    row: 1,
    x: 62,
    reach: 13,
    box: [53, MID - 38, 71, MID],
    ask: "look over the door",
    lines: ["Hay. And a very round cat.", "The cat works here."],
    sound: "knock",
    draw: (s) => {
      const { ctx, l, n, ago } = s;
      if (!n || ago > 2.4) return;
      rect(ctx, "#5a4a3c", l + 54, MID - 36, 16, 18);
      rect(ctx, "#e0b04a", l + 54, MID - 23, 16, 5);
      cat(s, l + 61, MID - 21);
    },
  },
  // ---- Tamarin
  {
    id: "use palm",
    room: "tamarin",
    row: 1,
    x: 30,
    reach: 13,
    box: [8, MID - 74, 52, MID],
    ask: "shake the palm",
    lines: ["A coconut.", "Another one.", "Bald now. Sorry."],
    sound: "whirr",
    draw: ({ ctx, l, n, ago }) => {
      if (!n) return;
      const nuts = Math.min(3, n);
      for (let i = 0; i < nuts; i++) {
        const now = i === nuts - 1 && n <= 3;
        const y = now ? Math.min(MID, MID - 56 + 190 * ago * ago) : MID;
        const x = l + [40, 18, 47][i];
        rect(ctx, "#3a2018", x - 3, y - 5, 6, 5);
        rect(ctx, "#5a3626", x - 2, y - 6, 4, 6);
        rect(ctx, "#1a0d14", x, y - 4, 1, 1);
      }
      if (ago < 1)
        for (let i = 0; i < 4; i++)
          rect(
            ctx,
            "#4a2a5a",
            l + 20 + i * 9 + Math.sin(ago * 9 + i) * 4,
            MID - 58 + ago * (30 + i * 8),
            4,
            1,
          );
    },
  },
  {
    id: "use surfboard",
    room: "tamarin",
    row: 1,
    x: 84,
    reach: 11,
    box: [80, MID - 40, 92, MID],
    ask: "wax the board",
    lines: ["Waxed.", "Waxed twice. You can't have too much."],
    sound: "splash",
    draw: ({ ctx, l, n, ago }) => {
      if (!n || ago > 1.4) return;
      for (let i = 0; i < 5; i++) {
        const k = (ago * 2 + i * 0.23) % 1;
        const y = MID - 34 + i * 7;
        rect(
          ctx,
          "#ffffff",
          l + 84 + ((i * 3) % 5),
          y - 2 * (1 - k),
          1,
          5 * (1 - k),
        );
        rect(ctx, "#ffffff", l + 82 + ((i * 3) % 5), y, 5 * (1 - k), 1);
      }
    },
  },
];

export function hear(synth: Synth, sound: Sound) {
  if (sound === "beep") synth.jingle([86, 91], 0.06);
  if (sound === "click") synth.hiss(0.03, 0.3, 3000);
  if (sound === "bell") synth.jingle([88, 84, 88, 84], 0.08);
  if (sound === "knock") {
    synth.sweep(170, 80, 0.07, 0.35);
    synth.hiss(0.03, 0.12, 1200);
  }
  if (sound === "pop") synth.sweep(280, 900, 0.07, 0.3);
  if (sound === "honk") synth.sweep(230, 205, 0.35, 0.3);
  if (sound === "splash") synth.hiss(0.35, 0.16, 1100);
  if (sound === "whirr") synth.sweep(90, 420, 0.5, 0.16);
  if (sound === "tune") synth.jingle([74, 78, 81, 78, 83, 81, 78, 74], 0.13);
}
