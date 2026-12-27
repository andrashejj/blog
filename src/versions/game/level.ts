import { BAYER, type Ctx, dither, limb, rect, seeded, sign } from "./pixels";

export const TILE = 32;
export const WIDE = 12;
export const ROOM = TILE * WIDE;
export const STOREY = 63;
export const VIEW_H = 200;
export const FLOOR = [58, 121, 184];
export const SLAB = 6;
/** How far the distance slides behind you as you cross a room. */
export const DRIFT = 34;

export type Thing = {
  kind: "door" | "potion" | "foe" | "sign" | "end";
  x: number;
  row: number;
  text: string;
  /** Potions: what you learn by drinking. */
  after?: string;
  lie?: boolean;
  href?: string;
  link?: string;
  icon?: string[];
  colour?: string;
  foe?: Foe;
};

export type Foe = {
  look: "shade" | "prospect";
  /** One line per hit. The last one finishes it. */
  hits: string[];
  taunt: string;
  link: { href: string; label: string };
};

type Theme = {
  face: string;
  top: string;
  wall: string;
  dark: string;
  light: string;
};

type Room = {
  title: string;
  text: string;
  /** Three storeys of twelve tiles.
   *  = floor   l loose   s spikes   b plate   g gate   m moving walkway
   *  # solid   . nothing */
  map: [string, string, string];
  things: (Omit<Thing, "x"> & { col: number })[];
  theme: Theme;
};

const stone: Theme = {
  face: "#6d4a78",
  top: "#d99a6c",
  wall: "#3a2450",
  dark: "#291838",
  light: "#4d3266",
};
const steel: Theme = {
  face: "#1d5c66",
  top: "#8fe3cf",
  wall: "#0f3440",
  dark: "#0a2430",
  light: "#16495a",
};

export const ROOMS: Room[] = [
  {
    title: "The cellar",
    text: "Surf's up in Mauritius. Run.",
    map: ["=====.......", "=====l==..==", "============"],
    theme: stone,
    things: [
      {
        kind: "potion",
        col: 2,
        row: 2,
        text: "Space to drink.",
        after: "I fixed my pitch with a 1948 paper about telegraphs.",
        href: "/blog/shannon-for-founders",
        link: "Read",
        colour: "#19b5a5",
      },
    ],
  },
  {
    title: "A hundred agents",
    text: "One light per agent. Mind the spikes.",
    map: ["............", "=======s====", "############"],
    theme: steel,
    things: [
      {
        kind: "door",
        col: 2,
        row: 1,
        text: "Motif Wealth.",
        href: "https://chatwithmotif.com/",
        link: "Visit",
        colour: "#ffd23f",
        icon: [
          "......#",
          ".....##",
          "#...##.",
          "##.##..",
          ".###...",
          "..#....",
        ],
      },
      {
        kind: "door",
        col: 5,
        row: 1,
        text: "Baubiber.",
        href: "https://baubiber.com/",
        link: "Visit",
        colour: "#ff7a2b",
        icon: [
          "...#...",
          "..###..",
          ".#####.",
          "#######",
          ".#.#.#.",
          ".#####.",
        ],
      },
      {
        kind: "door",
        col: 8,
        row: 1,
        text: "Wondr Wealth.",
        href: "https://wondrwealth.com/",
        link: "Visit",
        colour: "#c79bff",
        icon: [
          "#.....#",
          "#.....#",
          "#..#..#",
          "#.###.#",
          "###.###",
          ".#...#.",
        ],
      },
      {
        kind: "door",
        col: 10,
        row: 1,
        text: "Flipp.",
        href: "https://flippapp.ai/",
        link: "Visit",
        colour: "#e0457b",
        icon: [
          ".#####.",
          "#...###",
          "#...###",
          "#...###",
          ".#####.",
          ".......",
        ],
      },
    ],
  },
  {
    title: "Code review",
    text: "Something large is coming.",
    map: ["............", "========..==", "#####======="],
    theme: steel,
    things: [
      {
        kind: "door",
        col: 2,
        row: 1,
        text: "MyComplianceOffice.",
        href: "https://mycomplianceoffice.com/",
        link: "Visit",
        colour: "#5b8cff",
        icon: [
          "#######",
          "#.....#",
          "#.#.#.#",
          ".#...#.",
          "..#.#..",
          "...#...",
        ],
      },
      {
        kind: "foe",
        col: 6,
        row: 1,
        text: "A 200,000-line pull request. Space to review.",
        foe: {
          look: "shade",
          hits: [
            "Tests?",
            "Permissions?",
            "Can the author explain it? No. Rejected.",
          ],
          taunt: "“Looks good to me.”",
          link: {
            href: "/blog/red-teaming-the-agent",
            label: "How I review",
          },
        },
      },
    ],
  },
  {
    title: "Departures",
    text: "Something's stuck at a customer. I get on a plane.",
    map: ["............", "===mmmmmmm==", "############"],
    theme: {
      face: "#4a4f7a",
      top: "#cfd6ff",
      wall: "#2a2d52",
      dark: "#1b1d3a",
      light: "#3a3e6b",
    },
    things: [
      {
        kind: "potion",
        col: 10,
        row: 1,
        text: "Espresso. Space to drink.",
        after: "I have ADHD. My brain needs a certain RPM.",
        href: "/blog/the-duck-is-charging",
        link: "Read",
        colour: "#8a4a2c",
      },
    ],
  },
  {
    title: "Hyderabad",
    text: "One of the teams is here. Take the rooftops.",
    map: ["......==....", "===..===.===", "============"],
    theme: {
      face: "#a8485a",
      top: "#ffc07a",
      wall: "#7a2f4b",
      dark: "#571f3a",
      light: "#98405c",
    },
    things: [
      {
        kind: "potion",
        col: 6,
        row: 0,
        text: "Well climbed. Space to drink.",
        after: "When I interview engineers, I change the brief halfway.",
        href: "/blog/interview-project-update",
        link: "Read",
        colour: "#ffd23f",
      },
    ],
  },
  {
    title: "The boardroom",
    text: "Sales meeting. I put a jacket on.",
    map: ["............", "============", "############"],
    theme: {
      face: "#5a3a2c",
      top: "#e0a05a",
      wall: "#2f1f2c",
      dark: "#20141f",
      light: "#432c3a",
    },
    things: [
      {
        kind: "foe",
        col: 7,
        row: 1,
        text: "“Very interesting.” Space to close.",
        foe: {
          look: "prospect",
          hits: [
            "Security documents sent.",
            "Procurement introduced.",
            "Price and rollout date agreed.",
            "Signed.",
          ],
          taunt: "“Let's touch base next quarter.”",
          link: {
            href: "/blog/go-to-market-struggles",
            label: "How I sell",
          },
        },
      },
    ],
  },
  {
    title: "Tamarin",
    text: "Made it.",
    map: ["............", "============", "############"],
    theme: {
      face: "#e8a95a",
      top: "#ffe0a0",
      wall: "#b57440",
      dark: "#94582f",
      light: "#d69c5c",
    },
    things: [{ kind: "end", col: 7, row: 1, text: "" }],
  },
];

export const COLS = ROOMS.length * WIDE;
export const WORLD_W = COLS * TILE;

export const THINGS: Thing[] = ROOMS.flatMap((room, r) =>
  room.things.map(({ col, ...thing }) => ({
    ...thing,
    x: (r * WIDE + col) * TILE + TILE / 2,
  })),
);

export const isFloor = (tile: string) => "=lsbgm".includes(tile);
export const tileAt = (row: number, col: number) =>
  row < 0 || row > 2 || col < 0 || col >= COLS
    ? "."
    : ROOMS[Math.floor(col / WIDE)].map[row][col % WIDE];
export const themeAt = (col: number) =>
  ROOMS[Math.max(0, Math.min(ROOMS.length - 1, Math.floor(col / WIDE)))].theme;

/** Torches, by room, in room coordinates. */
export const TORCHES = [
  { room: 0, x: 48, y: FLOOR[1] - 36 },
  { room: 0, x: 214, y: FLOOR[1] - 36 },
  { room: 0, x: 120, y: FLOOR[2] - 36 },
  { room: 0, x: 300, y: FLOOR[2] - 36 },
];

export type Led = {
  room: number;
  x: number;
  y: number;
  colour: string;
  rate: number;
};
export const LEDS: Led[] = [];

const layer = (width: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = VIEW_H;
  return [canvas, canvas.getContext("2d") as Ctx] as const;
};
const FAR_W = ROOM + DRIFT;

function bricks(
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

function arch(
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

function barrel(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#3b1a1f", x - 1, y - 21, 20, 21);
  rect(ctx, "#8a4a2c", x, y - 20, 18, 19);
  rect(ctx, "#b06a3c", x + 3, y - 20, 4, 19);
  for (const band of [17, 5]) rect(ctx, "#4d5575", x, y - band, 18, 2);
  rect(ctx, "#1a0d14", x + 11, y - 12, 3, 3);
}

/** Torchlight on the wall: a round glow, thinned out by dithering. */
function glow(ctx: Ctx, x: number, y: number, r = 46) {
  for (let j = -r; j < r; j++) {
    for (let i = -r; i < r; i++) {
      const near = 1 - Math.hypot(i, j) / r;
      if (near <= 0) continue;
      const px = x + i;
      const py = y + j;
      const cell = BAYER[(((py % 4) + 4) % 4) * 4 + (((px % 4) + 4) % 4)] / 16;
      if (near * 0.95 > cell) rect(ctx, "rgb(255 138 42 / 0.2)", px, py, 1, 1);
      if (near * 1.3 - 0.75 > cell)
        rect(ctx, "rgb(255 190 80 / 0.2)", px, py, 1, 1);
    }
  }
}

type Rand = () => number;
type Painter = {
  far: (ctx: Ctx, rand: Rand) => void;
  near: (ctx: Ctx, rand: Rand) => void;
};

const cellarFar = (ctx: Ctx, rand: Rand) =>
  bricks(
    ctx,
    0,
    0,
    FAR_W,
    VIEW_H,
    { wall: "#1f1230", dark: "#150b22", light: "#2b1a40" },
    rand,
  );
const cellarNear = (room: number, spots: [number, number][]) => (ctx: Ctx) => {
  for (const [x, row] of spots) {
    arch(ctx, "#4d3266", "#0c0616", x, FLOOR[row], 19, 46);
    barrel(ctx, x - 9, FLOOR[row]);
  }
  for (const torch of TORCHES)
    if (torch.room === room) glow(ctx, torch.x, torch.y - 4);
};

function racksFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, VIEW_H, ["#030a14", "#06182a", "#0b3140"]);
  for (let x = 0; x < FAR_W; x += 17) {
    const h = 88 + Math.floor(rand() * 4) * 6;
    rect(ctx, "#08202c", x, FLOOR[1] - h, 14, h);
    for (let y = FLOOR[1] - h + 3; y < FLOOR[1]; y += 6) {
      rect(ctx, "#0c2c38", x + 2, y, 10, 1);
      if (rand() < 0.16) rect(ctx, "#1f6f78", x + 3 + rand() * 7, y + 2, 1, 1);
    }
  }
}
function racksNear(ctx: Ctx, rand: Rand) {
  for (let i = 0; i < ROOM; i++) {
    rect(
      ctx,
      "#1d5c66",
      i,
      10 + Math.abs(Math.sin((i / 72) * Math.PI)) * 12,
      1,
      1,
    );
    rect(
      ctx,
      "#123d49",
      i,
      6 + Math.abs(Math.sin((i / 58) * Math.PI)) * 9,
      1,
      1,
    );
  }
  for (let x = 4; x < ROOM - 20; x += 54) {
    const h = 72 + Math.floor(rand() * 3) * 7;
    rect(ctx, "#030a12", x - 1, FLOOR[1] - h - 1, 27, h + 1);
    rect(ctx, "#14424f", x, FLOOR[1] - h, 25, h);
    rect(ctx, "#1d5c66", x, FLOOR[1] - h, 25, 2);
    for (let y = FLOOR[1] - h + 5; y < FLOOR[1] - 4; y += 7) {
      rect(ctx, "#0a2430", x + 2, y, 21, 5);
      rect(ctx, "#1d5c66", x + 2, y, 21, 1);
    }
  }
}

function placeLeds(rand: Rand) {
  if (LEDS.length) return;
  const colours = ["#8fe3cf", "#8fe3cf", "#ffd23f", "#e0457b"];
  // Exactly a hundred, one for each agent.
  while (LEDS.length < 100) {
    const x = 6 + Math.floor(rand() * 7) * 54 + Math.floor(rand() * 7) * 3;
    const y = FLOOR[1] - 72 + Math.floor(rand() * 10) * 7 + 2;
    const nearDoor = ROOMS[1].things.some(
      (thing) =>
        thing.kind === "door" &&
        y > FLOOR[1] - 54 &&
        Math.abs((thing.col + 0.5) * TILE - x) < 19,
    );
    if (nearDoor || LEDS.some((led) => led.x === x && led.y === y)) continue;
    LEDS.push({
      room: 1,
      x,
      y,
      colour: colours[Math.floor(rand() * 4)],
      rate: 0.6 + rand() * 3,
    });
  }
}

function apronFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 104, [
    "#1a1450",
    "#3b2a8c",
    "#8a4aa8",
    "#e0708a",
    "#ffb878",
  ]);
  for (let i = 0; i < 30; i++)
    rect(ctx, "#cfc6ff", rand() * FAR_W, rand() * 34, 1, 1);
  for (let i = 0; i < FAR_W; i++) {
    const ridge =
      84 - Math.abs(((i * 0.8 + 30) % 96) - 48) * 0.5 + Math.sin(i * 0.4) * 1.6;
    rect(ctx, "#4b3a86", i, ridge, 1, 104 - ridge);
    if (ridge < 70)
      rect(ctx, "#ffd9e0", i, ridge, 1, Math.max(0, 70 - ridge - (i % 4)));
  }
  dither(ctx, 0, 103, FAR_W, 20, ["#39305f", "#231c44"]);
  for (let x = 4; x < FAR_W; x += 15) {
    rect(ctx, x % 2 ? "#ffd23f" : "#8fe3ef", x, 108, 2, 1);
    rect(ctx, "#ffd23f", x + 6, 115, 3, 1);
  }
  rect(ctx, "#2a2352", 306, 48, 7, 56);
  rect(ctx, "#2a2352", 298, 38, 23, 11);
  rect(ctx, "#ffe0a0", 300, 41, 19, 4);
}
function apronNear(ctx: Ctx) {
  rect(ctx, "#1b1d3a", 0, 0, ROOM, 13);
  rect(ctx, "#3a3e6b", 0, 13, ROOM, 2);
  for (let x = 0; x <= ROOM; x += 96) {
    rect(ctx, "#1b1d3a", x - 3, 13, 6, FLOOR[1] - 13);
    rect(ctx, "#4a4f7a", x - 3, 13, 1, FLOOR[1] - 13);
  }
  rect(ctx, "#1b1d3a", 0, 66, ROOM, 2);
  // Departures.
  rect(ctx, "#07060f", 134, 19, 116, 44);
  rect(ctx, "#4a4f7a", 134, 19, 116, 1);
  sign(ctx, "#ffd23f", "DEPARTURES", 138, 23);
  for (const [i, [to, state]] of [
    ["DUBLIN", "GONE"],
    ["ZURICH", "GONE"],
    ["HYDERABAD", "NOW"],
    ["BUDAPEST", "NEXT"],
    ["MAURITIUS", "LAST"],
  ].entries()) {
    sign(ctx, "#ffffff", to, 138, 31 + i * 6);
    sign(ctx, state === "NOW" ? "#7bd13c" : "#ff9a5a", state, 228, 31 + i * 6);
  }
  for (const x of [206, 230]) {
    rect(ctx, "#2f3f8f", x, FLOOR[1] - 12, 18, 3);
    rect(ctx, "#2f3f8f", x, FLOOR[1] - 24, 3, 13);
    rect(ctx, "#7f8bb8", x + 8, FLOOR[1] - 9, 2, 9);
  }
}

function hyderabadFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, VIEW_H, [
    "#ff8a4a",
    "#ffb060",
    "#ffd08a",
    "#ffe3b0",
    "#ffb878",
    "#e8805a",
    "#b8506a",
  ]);
  for (let j = -19; j <= 19; j++) {
    const half = Math.sqrt(361 - j * j);
    rect(ctx, "#fff6d8", 92 - half, 44 + j, half * 2, 1);
  }
  for (let x = 0; x < FAR_W; x += 13) {
    const h = 24 + rand() * 46;
    rect(ctx, "#e89a72", x, 128 - h, 12, h + 72);
    for (let y = 130 - h; y < 124; y += 6)
      if (rand() < 0.5) rect(ctx, "#ffd9a0", x + 2 + rand() * 6, y, 2, 2);
  }
  // Charminar: four minarets, one arch.
  const cx = 246;
  const ground = 150;
  const c = "#a8506a";
  rect(ctx, c, cx - 30, ground - 66, 60, 66);
  rect(ctx, "#c4687a", cx - 30, ground - 66, 60, 2);
  rect(ctx, "#c4687a", cx - 32, ground - 50, 64, 2);
  for (let i = -26; i <= 26; i += 8)
    arch(ctx, "#c4687a", "#7a3350", cx + i, ground - 51, 2, 11);
  arch(ctx, "#c4687a", "#ffcf90", cx, ground, 15, 40);
  for (const side of [-1, 1]) {
    const x = cx + side * 32;
    rect(ctx, c, x - 4, ground - 98, 8, 98);
    for (const y of [98, 84, 66, 44])
      rect(ctx, "#c4687a", x - 6, ground - y, 12, 2);
    for (let j = 0; j < 9; j++) {
      const half = 4.5 * Math.sin(((j + 1) / 10) * Math.PI) ** 0.6;
      rect(ctx, c, x - half, ground - 108 + j, half * 2, 1);
    }
    rect(ctx, "#c4687a", x, ground - 113, 1, 6);
  }
}
function hyderabadNear(ctx: Ctx) {
  const y = FLOOR[1];
  // A water tank, a dish, and the washing.
  rect(ctx, "#2a1838", 8, y - 26, 22, 18);
  rect(ctx, "#43285a", 10, y - 26, 5, 18);
  rect(ctx, "#2a1838", 10, y - 8, 2, 8);
  rect(ctx, "#2a1838", 26, y - 8, 2, 8);
  rect(ctx, "#571f3a", 176, y - 42, 1, 42);
  rect(ctx, "#571f3a", 250, y - 42, 1, 42);
  rect(ctx, "#571f3a", 176, y - 42, 75, 1);
  for (const [i, colour] of [
    "#ff4f7b",
    "#ffd23f",
    "#19b5a5",
    "#ffffff",
    "#7a2a86",
  ].entries()) {
    rect(ctx, colour, 182 + i * 13, y - 41, 10, 14 + (i % 3) * 3);
  }
  // An auto rickshaw, parked in the street.
  const g = FLOOR[2];
  rect(ctx, "#ffd23f", 196, g - 24, 34, 9);
  rect(ctx, "#1f7a3c", 196, g - 15, 40, 10);
  rect(ctx, "#2a1838", 202, g - 21, 11, 8);
  rect(ctx, "#cfeaff", 224, g - 22, 7, 8);
  for (const x of [199, 226]) {
    rect(ctx, "#14131c", x, g - 7, 7, 7);
    rect(ctx, "#8f86a8", x + 2, g - 5, 3, 3);
  }
}

function cityFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, VIEW_H, [
    "#070620",
    "#140f45",
    "#32207a",
    "#7a3a8c",
  ]);
  for (const [step, colour, lit] of [
    [19, "#1c1650", "#6a5ac0"],
    [27, "#0e0b30", "#ffcf70"],
  ] as const) {
    for (let x = -4; x < FAR_W; x += step) {
      const h = (step === 19 ? 62 : 34) + rand() * 48;
      rect(ctx, colour, x, 128 - h, step - 2, h);
      for (let y = 132 - h; y < 126; y += 5) {
        for (let i = 3; i < step - 5; i += 4)
          if (rand() < 0.36) rect(ctx, lit, x + i, y, 2, 2);
      }
    }
  }
}
function cityNear(ctx: Ctx) {
  const y = FLOOR[1];
  rect(ctx, "#20141f", 0, 0, ROOM, 12);
  rect(ctx, "#e0a05a", 0, 12, ROOM, 1);
  for (let x = 0; x <= ROOM; x += 64)
    rect(ctx, "#20141f", x - 2, 12, 4, y - 12);
  rect(ctx, "#20141f", 0, y - 14, ROOM, 14);
  // A chart that only goes one way, because it's their deck.
  rect(ctx, "#07060f", 24, 28, 74, 46);
  rect(ctx, "#8f86a8", 24, 28, 74, 1);
  sign(ctx, "#8fe3cf", "VERY", 29, 33);
  sign(ctx, "#8fe3cf", "INTERESTING", 48, 33);
  for (let i = 0; i < 7; i++)
    rect(
      ctx,
      i === 6 ? "#ffd23f" : "#5b8cff",
      31 + i * 9,
      68 - i * 3 - 4,
      6,
      i * 3 + 4,
    );
  // Chairs, then the long table.
  for (let x = 120; x < 340; x += 44) {
    rect(ctx, "#3a2740", x, y - 30, 13, 18);
    rect(ctx, "#57395c", x, y - 30, 13, 2);
    rect(ctx, "#14101a", x + 6, y - 12, 2, 12);
  }
}

export function sunset(ctx: Ctx, width: number, height: number) {
  dither(ctx, 0, 0, width, height, [
    "#1c0f5a",
    "#5a2286",
    "#a82e8a",
    "#f0507a",
    "#ff8a4a",
    "#ffcf6a",
  ]);
}
function tamarinFar(ctx: Ctx) {
  sunset(ctx, FAR_W, 84);
  for (let j = -19; j <= 9; j++) {
    const half = Math.sqrt(361 - j * j);
    rect(ctx, "#fff0a8", 112 - half, 74 + j, half * 2, 1);
  }
  mountain(ctx, 226, 84, 1.1);
  dither(ctx, 0, 84, FAR_W, 40, ["#c04a86", "#6a3aa0", "#2f4fb0", "#1f8fb0"]);
}
/** Tamarin mountain, more or less. */
export function mountain(ctx: Ctx, x: number, base: number, k: number) {
  for (let i = 0; i < 130 * k; i++) {
    const n = i / k;
    const h =
      n < 52 ? n * 0.95 : n < 62 ? 50 - (n - 52) * 0.4 : 46 - (n - 62) * 0.7;
    const top = base - Math.max(0, h * k) + Math.sin(i * 0.7);
    rect(ctx, "#4b1f5e", x + i, top, 1, base - top + 1);
    if (n > 40 && n < 62) rect(ctx, "#7a2f72", x + i, top, 1, 4 + (i % 5));
  }
}
function tamarinNear(ctx: Ctx, rand: Rand) {
  for (const [px0, tall] of [
    [26, 58],
    [356, 44],
  ]) {
    for (let i = 0; i < tall; i++)
      rect(ctx, "#2a1230", px0 + Math.sin(i / 26) * 7, FLOOR[1] - i, 3, 1);
    for (const a of [-2.7, -2.1, -1.2, -0.5, 0.1, 3.1]) {
      let px = px0 + 7;
      let py = FLOOR[1] - tall;
      for (let i = 0; i < 24; i++) {
        px += Math.cos(a);
        py += Math.sin(a) + i * 0.055;
        rect(ctx, "#2a1230", px, py, 2, i < 20 ? 3 : 1);
      }
    }
  }
  dither(ctx, 0, FLOOR[1] + 2, ROOM, 68, [
    "#ffd98c",
    "#e8a95a",
    "#b8743c",
    "#7a4630",
  ]);
  for (let i = 0; i < 70; i++)
    rect(ctx, "#fff0c0", rand() * ROOM, FLOOR[1] + 4 + rand() * 50, 2, 1);
}

const painters: Painter[] = [
  {
    far: cellarFar,
    near: cellarNear(0, [
      [112, 1],
      [28, 2],
      [262, 2],
    ]),
  },
  { far: racksFar, near: racksNear },
  { far: racksFar, near: racksNear },
  { far: apronFar, near: apronNear },
  { far: hyderabadFar, near: hyderabadNear },
  { far: cityFar, near: cityNear },
  { far: tamarinFar, near: tamarinNear },
];

export type Scenery = { far: HTMLCanvasElement; near: HTMLCanvasElement };

/** Everything that never moves, painted once per room. */
export function paintRooms(): Scenery[] {
  return ROOMS.map((room, r) => {
    const rand = seeded(20260530 + r * 97);
    const [far, farCtx] = layer(FAR_W);
    const [near, ctx] = layer(ROOM);
    painters[r].far(farCtx, rand);
    if (r === 1) placeLeds(rand);
    // The beach and the walls sit on top of whatever's behind them.
    if (r !== 6) painters[r].near(ctx, rand);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < WIDE; col++) {
        const tile = room.map[row][col];
        const x = col * TILE;
        if (tile === "#") {
          bricks(
            ctx,
            x,
            FLOOR[row] - STOREY + SLAB,
            TILE,
            STOREY,
            room.theme,
            rand,
          );
        } else if (tile !== "." && tile !== "l") {
          slab(ctx, x, FLOOR[row], room.theme);
        }
      }
    }
    if (r === 6) painters[r].near(ctx, rand);
    if (r === 5) {
      // The table goes in front of the chairs, behind the people.
      rect(ctx, "#8a5638", 108, FLOOR[1] - 19, 250, 3);
      rect(ctx, "#5a3626", 108, FLOOR[1] - 16, 250, 2);
      for (const x of [118, 342]) rect(ctx, "#5a3626", x, FLOOR[1] - 14, 4, 14);
    }
    for (const thing of room.things) {
      if (thing.kind === "door") door(ctx, thing, (thing.col + 0.5) * TILE);
    }
    rect(ctx, "#000000", 0, 190, ROOM, 10);
    return { far, near };
  });
}

export function slab(ctx: Ctx, x: number, y: number, theme: Theme) {
  rect(ctx, theme.face, x, y, TILE, SLAB);
  rect(ctx, theme.top, x, y, TILE, 2);
  rect(ctx, theme.dark, x, y + SLAB - 1, TILE, 1);
  rect(ctx, theme.dark, x + TILE - 1, y + 2, 1, SLAB - 2);
}

function door(
  ctx: Ctx,
  thing: Pick<Thing, "row" | "colour" | "icon">,
  x: number,
) {
  const y = FLOOR[thing.row];
  const colour = thing.colour ?? "#ffffff";
  arch(ctx, "#8fe3cf", "#0a1420", x, y, 14, 50);
  limb(ctx, "#16495a", x, y - 46, x, y - 1, 1);
  thing.icon?.forEach((line, j) => {
    [...line].forEach((dot, i) => {
      if (dot === "#") rect(ctx, colour, x - 7 + i * 2, y - 37 + j * 2, 2, 2);
    });
  });
  rect(ctx, colour, x + 5, y - 17, 2, 3);
}
