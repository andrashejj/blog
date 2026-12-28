import { type Board, boardArea, paintBoard } from "./billboards";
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
  board?: Board;
  /** What a potion comes in. A bottle, unless it says otherwise. */
  shape?: "coffee" | "cheese" | "wine";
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

export type RoomId =
  | "cellar"
  | "agents"
  | "review"
  | "departures"
  | "india"
  | "boardroom"
  | "switzerland"
  | "paddock"
  | "aszofo"
  | "tamarin";

type Room = {
  id: RoomId;
  title: string;
  text: string;
  /** Three storeys of twelve tiles.
   *  = floor   l loose   s spikes   b plate   g gate   m moving walkway
   *  f fence   # solid   . nothing */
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
    id: "cellar",
    title: "The cellar",
    text: "It gets intense. I like it that way. Run.",
    map: ["=====.......", "=====l==..==", "============"],
    theme: stone,
    things: [
      {
        kind: "sign",
        col: 7,
        row: 1,
        text: "Boring work or fancy work? I like both. Space to read.",
        href: "/blog/boring-or-fancy",
        link: "Read",
        board: {
          look: "paper",
          y: 38,
          lines: [
            ["BORING", 1],
            ["OR", 1],
            ["FANCY?", 1],
          ],
        },
      },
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
    id: "agents",
    title: "What I build",
    text: "My companies are behind these doors. Mind the spikes.",
    map: ["............", "=======s====", "############"],
    theme: steel,
    things: [
      {
        kind: "sign",
        col: 3.5,
        row: 1,
        text: "How our AI connects the news to a client's portfolio.",
        href: "/blog/puzzle-pieces-falling-into-place",
        link: "Read",
        board: {
          look: "screen",
          y: 24,
          lines: [
            ["KNOWLEDGE", 1],
            ["GRAPH", 1],
          ],
        },
      },
      {
        kind: "door",
        col: 2,
        row: 1,
        text: "Motif Wealth.",
        href: "https://motifwealth.ai/",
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
    id: "review",
    title: "Release day",
    text: "A bug is on its way to a client.",
    map: ["............", "========..==", "#####======="],
    theme: steel,
    things: [
      {
        kind: "sign",
        col: 10.3,
        row: 1,
        text: "How we keep releases steady when code arrives this fast.",
        href: "/blog/trunk-and-trains",
        link: "Read",
        board: {
          look: "screen",
          y: 34,
          lines: [
            ["TRUNK", 2],
            ["AND TRAINS", 1],
          ],
        },
      },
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
        text: "Not on my watch. Space to fight it.",
        foe: {
          look: "shade",
          hits: ["Found it.", "Fixed it.", "Gone before the client saw it."],
          taunt: "“It works on my machine.”",
          link: {
            href: "/blog/red-teaming-the-agent",
            label: "How I test",
          },
        },
      },
    ],
  },
  {
    id: "departures",
    title: "Departures",
    text: "A client needs me. I get on a plane.",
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
        kind: "sign",
        col: 1.45,
        row: 1,
        text: "Visiting us in Mauritius? These are my favourite day trips.",
        href: "/blog/day-trips-from-tamarin",
        link: "Read",
        board: {
          look: "lightbox",
          y: 25,
          lines: [
            ["TAMARIN", 2],
            ["DAY TRIPS", 1],
          ],
        },
      },
      {
        kind: "potion",
        col: 10,
        row: 1,
        text: "Espresso. Space to drink.",
        after: "I have ADHD. My brain needs a certain RPM.",
        href: "/blog/the-duck-is-charging",
        link: "Read",
        colour: "#8a4a2c",
        shape: "coffee",
      },
    ],
  },
  {
    id: "india",
    title: "India",
    text: "I work with awesome people here. Take the rooftops.",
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
        kind: "sign",
        col: 10,
        row: 1,
        text: "What I ask in a frontend interview.",
        href: "/blog/frontend-interview",
        link: "Read",
        board: {
          look: "painted",
          y: 30,
          lines: [
            ["TELL ME", 2],
            ["ABOUT A BUG", 1],
          ],
        },
      },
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
    id: "boardroom",
    title: "The boardroom",
    text: "Client meeting. I put a jacket on.",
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
        kind: "sign",
        col: 8.5,
        row: 1,
        text: "Motif Wealth. Banks and brokers can put it in their own app.",
        href: "https://motifwealth.ai/",
        link: "Visit",
        board: {
          look: "neon",
          y: 22,
          lines: [
            ["MOTIF", 2],
            ["WEALTH", 2],
          ],
        },
      },
      {
        kind: "sign",
        col: 10.5,
        row: 1,
        text: "Good notes need a date. I learned that the hard way.",
        href: "/blog/knowledge-is-power-or",
        link: "Read",
        board: {
          look: "neon",
          y: 22,
          lines: [
            ["STILL", 2],
            ["TRUE?", 2],
          ],
        },
      },
      {
        kind: "foe",
        col: 7,
        row: 1,
        text: "“Very interesting.” Space to close.",
        foe: {
          look: "prospect",
          hits: [
            "I asked what's really stuck.",
            "I showed them the product.",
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
    id: "switzerland",
    title: "Switzerland",
    text: "Apuja and Édesanya are here, and so are Nikos and Tamas.",
    map: ["....==......", "====..=.====", "............"],
    theme: {
      face: "#7f8aa3",
      top: "#f4f7ff",
      wall: "#5b6685",
      dark: "#3c4563",
      light: "#93a0bd",
    },
    things: [
      {
        kind: "sign",
        col: 6,
        row: 1,
        text: "Flipp. Hiring, reviews and projects for Swiss companies.",
        href: "https://flippapp.ai/",
        link: "Visit",
        board: { look: "trail", y: 52, lines: [["FLIPP", 2]] },
      },
      {
        kind: "sign",
        col: 10.65,
        row: 1,
        text: "The regulator told us to change our name.",
        href: "/blog/full-on-business",
        link: "Read",
        board: {
          look: "roof",
          y: 32,
          lines: [
            ["THE LETTER", 1],
            ["FROM FINMA", 1],
          ],
        },
      },
      {
        kind: "potion",
        col: 4,
        row: 0,
        text: "Cheese. Space to eat.",
        after: "I studied robotics at ETH, then went to work for a bank.",
        colour: "#ffd23f",
        shape: "cheese",
      },
    ],
  },
  {
    id: "paddock",
    title: "Riding lesson",
    text: "My daughter rides. I'm her biggest fan. Jump the fences.",
    map: ["............", "====f===f===", "############"],
    theme: {
      face: "#b98a52",
      top: "#f0cf94",
      wall: "#8a5f38",
      dark: "#5f3f2a",
      light: "#a87848",
    },
    things: [
      {
        kind: "sign",
        col: 6.5,
        row: 1,
        text: "Wondr Wealth. An adviser's whole day in one place.",
        href: "https://wondrwealth.com/",
        link: "Visit",
        board: { look: "banner", y: 52, lines: [["WONDR WEALTH", 2]] },
      },
      {
        kind: "sign",
        col: 10.3,
        row: 1,
        text: "My son gets a fresh worksheet every morning.",
        href: "/blog/noahs-daily-exercises",
        link: "Read",
        board: {
          look: "banner",
          y: 50,
          lines: [
            ["BEFORE", 1],
            ["COFFEE", 1],
          ],
        },
      },
    ],
  },
  {
    id: "aszofo",
    title: "Aszófő",
    text: "Hungary. Friends and family got here first.",
    map: ["............", "===..=======", "============"],
    theme: {
      face: "#6b4a2f",
      top: "#a9c25a",
      wall: "#5a3b34",
      dark: "#3b2526",
      light: "#765044",
    },
    things: [
      {
        kind: "sign",
        col: 1.4,
        row: 1,
        text: "Baubiber started here, after weeks of messages nobody answered.",
        href: "/blog/baubiber-uber-for-construction",
        link: "Read",
        board: {
          look: "site",
          y: 44,
          lines: [
            ["BAUBIBER", 2],
            ["FINDS THE BUILDER", 1],
          ],
        },
      },
      {
        kind: "sign",
        col: 4,
        row: 2,
        text: "You found the plans our first architect drew.",
        href: "/blog/cottage-architect-round-one",
        link: "Read",
        board: {
          look: "paper",
          y: 130,
          lines: [
            ["EVERY PROJECT", 1],
            ["IS THE SAME", 1],
            ["PROJECT", 1],
          ],
        },
      },
      {
        kind: "potion",
        col: 10,
        row: 1,
        text: "My friend Arpi's natural wine. Space to drink.",
        after: "We're doing up this old press house above Lake Balaton.",
        href: "/blog/balaton-cottage-renovation",
        link: "Read",
        colour: "#ff9a4a",
        shape: "wine",
      },
    ],
  },
  {
    id: "tamarin",
    title: "Tamarin",
    text: "Mauritius. Everyone's on the beach.",
    map: ["............", "============", "############"],
    theme: {
      face: "#e8a95a",
      top: "#ffe0a0",
      wall: "#b57440",
      dark: "#94582f",
      light: "#d69c5c",
    },
    things: [
      {
        kind: "sign",
        col: 1.4,
        row: 1,
        text: "My son's first surf competition, on a board he helped shape.",
        href: "/blog/sunset-duckies-competition",
        link: "Read",
        board: {
          look: "driftwood",
          y: 46,
          lines: [
            ["THE", 1],
            ["FIRST HEAT", 1],
          ],
        },
      },
      {
        kind: "door",
        col: 3,
        row: 1,
        text: "Sunset Duckies. The surf club, the boards and the granola.",
        href: "https://sunsetduckies.com",
        link: "Visit",
        colour: "#ffd23f",
        icon: [
          "...##..",
          "...####",
          "#..##..",
          "######.",
          ".####..",
          "..#.#..",
        ],
      },
      {
        kind: "end",
        col: 6,
        row: 1,
        text: "My wife, our three kids and a board. Time for a wave.",
      },
    ],
  },
];

export const roomAt = (id: RoomId) => ROOMS.findIndex((room) => room.id === id);

export const COLS = ROOMS.length * WIDE;
export const WORLD_W = COLS * TILE;

export const THINGS: Thing[] = ROOMS.flatMap((room, r) =>
  room.things.map(({ col, ...thing }) => ({
    ...thing,
    x: (r * WIDE + col) * TILE + TILE / 2,
  })),
);

/** The part of the picture that opens a thing's link, in world coordinates. */
export function areaOf(thing: Thing) {
  if (thing.board) return boardArea(thing.board, thing.x);
  const w = Math.max(28, plate(thing.text).length * 4 + 5);
  return { x: thing.x - w / 2, y: FLOOR[thing.row] - 64, w, h: 64 };
}
/** What it says over a door: the name, up to the first full stop. */
const plate = (text: string) => text.split(".")[0].toUpperCase();

export const isFloor = (tile: string) => "=lsbgmf".includes(tile);
export const tileAt = (row: number, col: number) =>
  row < 0 || row > 2 || col < 0 || col >= COLS
    ? "."
    : ROOMS[Math.floor(col / WIDE)].map[row][col % WIDE];
export const themeAt = (col: number) =>
  ROOMS[Math.max(0, Math.min(ROOMS.length - 1, Math.floor(col / WIDE)))].theme;

/** Torches, by room, in room coordinates. */
export const TORCHES: { room: RoomId; x: number; y: number }[] = [
  { room: "cellar", x: 48, y: FLOOR[1] - 36 },
  { room: "cellar", x: 214, y: FLOOR[1] - 36 },
  { room: "cellar", x: 120, y: FLOOR[2] - 36 },
  { room: "cellar", x: 300, y: FLOOR[2] - 36 },
];

export type Led = {
  room: RoomId;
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
const cellarNear = (spots: [number, number][]) => (ctx: Ctx) => {
  for (const [x, row] of spots) {
    arch(ctx, "#4d3266", "#0c0616", x, FLOOR[row], 19, 46);
    barrel(ctx, x - 9, FLOOR[row]);
  }
  for (const torch of TORCHES)
    if (torch.room === "cellar") glow(ctx, torch.x, torch.y - 4);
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
    const nearDoor = ROOMS[roomAt("agents")].things.some(
      (thing) =>
        thing.kind === "door" &&
        ((y > FLOOR[1] - 54 && Math.abs((thing.col + 0.5) * TILE - x) < 19) ||
          (Math.abs(y - FLOOR[1] + 59) < 8 &&
            Math.abs((thing.col + 0.5) * TILE - x) < 30)),
    );
    const behind = ROOMS[roomAt("agents")].things.some((thing) => {
      if (!thing.board) return false;
      const area = boardArea(thing.board, (thing.col + 0.5) * TILE);
      return (
        x > area.x - 4 && x < area.x + area.w + 2 && y < area.y + area.h + 3
      );
    });
    if (nearDoor || behind || LEDS.some((led) => led.x === x && led.y === y))
      continue;
    LEDS.push({
      room: "agents",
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
    ["INDIA", "NOW"],
    ["ZURICH", "NEXT"],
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

function indiaFar(ctx: Ctx, rand: Rand) {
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
function indiaNear(ctx: Ctx) {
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
  // The Duckies' shack, with two boards against the wall.
  const shack = FLOOR[1];
  for (let x = 80; x < 144; x += 8) {
    rect(ctx, "#8a5638", x, shack - 54, 8, 54);
    rect(ctx, "#6b4030", x + 7, shack - 54, 1, 54);
  }
  for (let j = 0; j < 14; j++)
    rect(
      ctx,
      j % 4 ? "#d69c5c" : "#a86f3c",
      72 + j * 1.4,
      shack - 53 - j,
      80 - j * 2.8,
      1,
    );
  for (const [x, colour, stripe] of [
    [86, "#ff7f96", "#fff6e0"],
    [137, "#6fe3d0", "#ffd23f"],
  ] as const) {
    for (let j = 0; j < 38; j++) {
      const half = 4 * Math.sin(((j + 3) / 46) * Math.PI) ** 0.6;
      rect(
        ctx,
        j > 22 && j < 27 ? stripe : colour,
        x - half,
        shack - 38 + j,
        half * 2,
        1,
      );
    }
  }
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

function switzerlandFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 112, [
    "#4a5fc0",
    "#7f8fe0",
    "#c3b8ee",
    "#ffd9c4",
    "#ffe9c8",
  ]);
  // Two rows of Alps, snow on top, with the light coming from the left.
  for (const [base, high, step, rock, shade] of [
    [84, 62, 83, "#8d8fc9", "#7577b4"],
    [100, 44, 61, "#5d679f", "#4a5388"],
  ] as const) {
    let peak = 0;
    for (let i = 0; i < FAR_W; i++) {
      const at = (i + base) % step;
      if (at === 0 || i === 0) peak = high * (0.7 + rand() * 0.45);
      const slope = 1 - Math.abs(at - step / 2) / (step / 2);
      const top = base - 12 - peak * slope + Math.sin(i * 0.9) * 1.5;
      const lit = at < step / 2;
      rect(ctx, lit ? rock : shade, i, top, 1, 118 - top);
      const snow = Math.max(0, peak * slope - peak * 0.5) + (i % 4);
      if (slope > 0.5) rect(ctx, lit ? "#ffffff" : "#d5daf5", i, top, 1, snow);
    }
  }
  // Fir trees down to the lake.
  for (let x = -4; x < FAR_W; x += 7) {
    const h = 9 + rand() * 9;
    for (let j = 0; j < h; j++)
      rect(ctx, "#2f4a5c", x + 4 - j * 0.3, 118 - h + j, 1 + j * 0.6, 1);
  }
  dither(ctx, 0, 117, FAR_W, 83, ["#7f9fe0", "#4f7fc8", "#2f5fa8", "#24488c"]);
  for (let i = 0; i < 60; i++)
    rect(
      ctx,
      i % 3 ? "#a9c4f2" : "#ffe9c8",
      rand() * FAR_W,
      120 + rand() * 66,
      4 + rand() * 9,
      1,
    );
}
function switzerlandNear(ctx: Ctx) {
  const y = FLOOR[1];
  // Old town houses, then the clock tower with its blue and white roof.
  for (const [x, w, h, wall, roof] of [
    [266, 30, 42, "#f0d9b8", "#a8543c"],
    [338, 34, 48, "#e8b9a0", "#8f4534"],
  ] as const) {
    rect(ctx, wall, x, y - h, w, h);
    for (let j = 0; j < 15; j++)
      rect(ctx, roof, x - 2 + j, y - h - j, w + 4 - j * 2, 1);
    for (let i = 0; i < 3; i++) {
      for (const up of [34, 19]) {
        rect(ctx, "#4a5388", x + 4 + i * 9, y - up, 4, 6);
        rect(ctx, "#c4503c", x + 3 + i * 9, y - up, 1, 6);
      }
    }
  }
  rect(ctx, "#f4ead6", 302, y - 74, 28, 74);
  rect(ctx, "#cfc3b4", 325, y - 74, 5, 74);
  for (let j = 0; j < 26; j++) {
    const half = 16 - j * 0.42;
    for (let i = -half; i < half; i += 1)
      rect(
        ctx,
        Math.floor((i + j + 64) / 4) % 2 ? "#ffffff" : "#3f6fd0",
        316 + i,
        y - 74 - j,
        1,
        1,
      );
  }
  rect(ctx, "#8f4534", 313, y - 108, 6, 9);
  rect(ctx, "#ffd23f", 315, y - 114, 1, 6);
  for (let j = -8; j <= 8; j++) {
    const half = Math.sqrt(68 - j * j);
    rect(ctx, "#1d2860", 316 - half, y - 58 + j, half * 2, 1);
  }
  rect(ctx, "#ffd23f", 315, y - 64, 1, 7);
  rect(ctx, "#ffd23f", 315, y - 58, 5, 1);
  arch(ctx, "#cfc3b4", "#3c4563", 316, y, 7, 22);
  // The flag, on the promenade.
  rect(ctx, "#5b6685", 24, y - 56, 2, 56);
  rect(ctx, "#e02f3c", 26, y - 56, 17, 17);
  rect(ctx, "#ffffff", 33, y - 53, 3, 11);
  rect(ctx, "#ffffff", 29, y - 49, 11, 3);
}

function hills(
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

function paddockFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 124, [
    "#7a5fd0",
    "#c47fd8",
    "#ff9fb0",
    "#ffc98a",
    "#ffe6a8",
  ]);
  hills(ctx, 96, 30, 47, "#8f6fa8", "#b08cc0");
  hills(ctx, 108, 18, 31, "#5f8a6a", "#8fb87a");
  for (let i = 0; i < 22; i++) {
    const x = rand() * FAR_W;
    const r = 5 + rand() * 6;
    rect(ctx, "#4a3a44", x - 1, 110, 2, 10);
    for (let j = -r; j <= r; j++) {
      const half = Math.sqrt(r * r - j * j);
      rect(
        ctx,
        j < -r / 3 ? "#6fa86a" : "#477a5c",
        x - half,
        106 + j,
        half * 2,
        1,
      );
    }
  }
}
function paddockNear(ctx: Ctx, rand: Rand) {
  const y = FLOOR[1];
  // The stable, with somebody looking out.
  rect(ctx, "#8f3f3a", 16, y - 50, 92, 50);
  for (let x = 16; x < 108; x += 6) rect(ctx, "#7a322f", x, y - 50, 1, 50);
  for (let j = 0; j < 22; j++)
    rect(
      ctx,
      j % 5 ? "#5a3b4a" : "#6f4a5a",
      10 + j,
      y - 50 - j,
      104 - j * 2,
      1,
    );
  for (const [x, coat] of [
    [26, "#5f3a28"],
    [54, ""],
    [82, "#e8dccb"],
  ] as const) {
    rect(ctx, "#f4ead6", x - 1, y - 37, 18, 37);
    rect(ctx, "#2a1a24", x, y - 36, 16, 18);
    rect(ctx, "#a8543c", x, y - 18, 16, 18);
    if (!coat) continue;
    limb(ctx, coat, x + 4, y - 19, x + 8, y - 29, 5);
    limb(ctx, coat, x + 9, y - 29, x + 15, y - 25, 4);
    rect(ctx, coat, x + 6, y - 34, 2, 3);
    rect(ctx, "#14101a", x + 10, y - 30, 1, 1);
  }
  // The rail round the arena.
  for (let x = 116; x < ROOM; x += 38) rect(ctx, "#7a5a58", x, y - 22, 3, 22);
  for (const up of [20, 11]) {
    rect(ctx, "#7a5a58", 116, y - up, ROOM - 116, 3);
    rect(ctx, "#5a4048", 116, y - up + 2, ROOM - 116, 1);
  }
  dither(ctx, 0, y + 2, ROOM, 68, ["#f0cf94", "#d9ab6a", "#a87848", "#6f4a34"]);
  for (let i = 0; i < 90; i++)
    rect(
      ctx,
      i % 2 ? "#ffe6b8" : "#b98a52",
      rand() * ROOM,
      y + 4 + rand() * 56,
      3,
      1,
    );
}

function aszofoFar(ctx: Ctx, rand: Rand) {
  dither(ctx, 0, 0, FAR_W, 100, [
    "#5a4fc0",
    "#a06ad0",
    "#f08aa8",
    "#ffb87a",
    "#ffe09a",
  ]);
  for (let j = -13; j <= 13; j++) {
    const half = Math.sqrt(169 - j * j);
    rect(ctx, "#fff6d8", 66 - half, 60 + j, half * 2, 1);
  }
  hills(ctx, 84, 7, 60, "#a97fb8", "#c79fd0");
  // Tihany, out in the lake, with the abbey's two towers.
  for (let i = 0; i < 150; i++) {
    const h = 20 * Math.sin(((i + 4) / 158) * Math.PI) ** 0.7;
    rect(ctx, "#6f5a98", 92 + i, 88 - h, 1, h + 3);
  }
  rect(ctx, "#fff0d0", 158, 58, 17, 11);
  for (const x of [157, 171]) {
    rect(ctx, "#fff0d0", x, 52, 5, 17);
    rect(ctx, "#8a4a5c", x, 49, 5, 3);
    rect(ctx, "#8a4a5c", x + 2, 46, 1, 3);
  }
  dither(ctx, 0, 88, FAR_W, 34, ["#ffd9a8", "#9fd8c8", "#5fb8b8", "#4a9aa8"]);
  for (let i = 0; i < 40; i++)
    rect(ctx, "#e8fff0", rand() * FAR_W, 91 + rand() * 24, 5 + rand() * 9, 1);
  // Vines running down to the water.
  hills(ctx, 124, 12, 70, "#4f7a4a", "#8fb85a");
  for (let row = 0; row < 6; row++) {
    for (let x = row * 3; x < FAR_W; x += 8) {
      const y = 121 + row * 9 - Math.sin(x / 70) * 5;
      rect(ctx, "#7fa84a", x, y, 5, 3);
      rect(ctx, "#3a5a3c", x + 2, y + 3, 1, 3);
    }
  }
}
function aszofoNear(ctx: Ctx, rand: Rand) {
  const y = FLOOR[1];
  // The press house: white walls, a small window and a lot of thatch.
  rect(ctx, "#fff6e8", 226, y - 36, 112, 36);
  rect(ctx, "#d9c4c0", 226, y - 36, 112, 2);
  rect(ctx, "#b8a4a8", 226, y - 4, 112, 4);
  for (let j = 0; j < 42; j++) {
    const left = 214 + j * 0.62;
    const right = 350 - j * 0.62;
    rect(ctx, j % 6 ? "#8a6a4a" : "#745540", left, y - 34 - j, right - left, 1);
    for (let i = 0; i < 16; i++)
      rect(
        ctx,
        rand() < 0.5 ? "#a8865c" : "#6a4c3a",
        left + rand() * (right - left - 2),
        y - 34 - j,
        2,
        1,
      );
  }
  rect(ctx, "#5a4034", 238, y - 78, 88, 3);
  rect(ctx, "#fff6e8", 300, y - 86, 9, 12);
  rect(ctx, "#a8543c", 299, y - 88, 11, 2);
  arch(ctx, "#8a4a2c", "#4a2a24", 262, y, 8, 28);
  rect(ctx, "#8a4a2c", 262, y - 26, 1, 26);
  rect(ctx, "#5a7a5c", 285, y - 26, 4, 13);
  rect(ctx, "#ffd98a", 289, y - 26, 11, 13);
  rect(ctx, "#8a4a2c", 294, y - 26, 1, 13);
  rect(ctx, "#8a4a2c", 289, y - 20, 11, 1);
  rect(ctx, "#5a7a5c", 300, y - 26, 4, 13);
  barrel(ctx, 306, y);
  // Lunch, under the pergola.
  for (const x of [162, 222]) rect(ctx, "#6b4a2f", x, y - 54, 3, 54);
  rect(ctx, "#6b4a2f", 156, y - 56, 74, 3);
  for (let i = 0; i < 34; i++)
    rect(
      ctx,
      i % 4 ? "#6f9a48" : "#a9c25a",
      155 + rand() * 72,
      y - 59 + rand() * 9,
      4,
      3,
    );
  for (const x of [172, 187, 208]) {
    rect(ctx, "#7a3a7c", x, y - 50, 3, 4);
    rect(ctx, "#5a2a62", x + 1, y - 46, 1, 2);
  }
  // Below, the cellar it was built for.
  for (const x of [24, 200, 262, 324]) {
    arch(ctx, "#765044", "#1d1218", x, FLOOR[2], 21, 46);
    barrel(ctx, x - 9, FLOOR[2]);
  }
}
/** In front of whoever's sitting at it. */
export function lunchTable(ctx: Ctx, x: number) {
  const y = FLOOR[1];
  rect(ctx, "#fff6e0", x, y - 17, 30, 3);
  rect(ctx, "#e0457b", x, y - 14, 30, 1);
  for (const leg of [4, 24]) rect(ctx, "#6b4a2f", x + leg, y - 13, 2, 13);
  rect(ctx, "#e8a95a", x + 8, y - 20, 9, 3);
  rect(ctx, "#6fa86a", x + 20, y - 25, 3, 8);
}

/** `over` goes on top of the floor, for ground that isn't made of slabs. */
const painters: Record<RoomId, Painter & { over?: boolean }> = {
  cellar: {
    far: cellarFar,
    near: cellarNear([
      [112, 1],
      [28, 2],
      [262, 2],
    ]),
  },
  agents: { far: racksFar, near: racksNear },
  review: { far: racksFar, near: racksNear },
  departures: { far: apronFar, near: apronNear },
  india: { far: indiaFar, near: indiaNear },
  boardroom: { far: cityFar, near: cityNear },
  switzerland: { far: switzerlandFar, near: switzerlandNear },
  paddock: { far: paddockFar, near: paddockNear, over: true },
  aszofo: { far: aszofoFar, near: aszofoNear },
  tamarin: { far: tamarinFar, near: tamarinNear, over: true },
};

export type Scenery = {
  far: HTMLCanvasElement;
  near: HTMLCanvasElement;
};

/** Everything that never moves, painted once per room. */
export function paintRooms(): Scenery[] {
  return ROOMS.map((room, r) => {
    const rand = seeded(20260530 + r * 97);
    const [far, farCtx] = layer(FAR_W);
    const [near, ctx] = layer(ROOM);
    const painter = painters[room.id];
    painter.far(farCtx, rand);
    if (room.id === "agents") placeLeds(rand);
    if (!painter.over) painter.near(ctx, rand);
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
    if (painter.over) painter.near(ctx, rand);
    if (room.id === "boardroom") {
      // The table goes in front of the chairs, behind the people.
      rect(ctx, "#8a5638", 108, FLOOR[1] - 19, 250, 3);
      rect(ctx, "#5a3626", 108, FLOOR[1] - 16, 250, 2);
      for (const x of [118, 342]) rect(ctx, "#5a3626", x, FLOOR[1] - 14, 4, 14);
    }
    for (const thing of room.things) {
      const x = (thing.col + 0.5) * TILE;
      if (thing.kind === "door") door(ctx, thing, x);
      if (thing.board) paintBoard(ctx, thing.board, x, FLOOR[thing.row]);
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
  thing: Pick<Thing, "row" | "colour" | "icon" | "text">,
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
  const name = plate(thing.text);
  const w = name.length * 4 + 5;
  rect(ctx, "#0a1420", x - w / 2, y - 64, w, 11);
  rect(ctx, colour, x - w / 2, y - 54, w, 1);
  sign(ctx, "#ffffff", name, x - w / 2 + 3, y - 61);
}
