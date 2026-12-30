import type { RoomId } from "./chapters";
import { WIDTHS } from "./meets";
import { type Ctx, arcRow, rect, sign } from "./pixels";

// Things hidden in the rooms. Nobody mentions them on the way. You find one by
// bumping into it, or by touching it.

export type SecretId =
  | "cube"
  | "gnome"
  | "cow"
  | "moon"
  | "einstein"
  | "vizsla"
  | "duck"
  | "mouse"
  | "floppy"
  | "bottle"
  | "bust"
  | "gold"
  | "durian"
  | "merlion"
  | "bobo"
  | "horseshoe"
  | "dodo"
  | "rudi"
  | "gameboy"
  | "antigravity"
  | "paprika"
  | "bluescreen"
  | "rocket"
  | "redpill"
  | "drake"
  | "code";

export type Secret = {
  id: SecretId;
  room: RoomId;
  /** Where it stands: the middle, and the bottom. */
  x: number;
  y: number;
  /** Too far to walk to, so it takes a finger or a click. */
  far?: boolean;
  text: string;
};

export const SECRETS: Secret[] = [
  {
    id: "cube",
    room: "budapest",
    x: 58,
    y: 184,
    text: "A Rubik's Cube. Also made in Budapest.",
  },
  {
    id: "gnome",
    room: "germany",
    x: 356,
    y: 184,
    text: "A garden gnome. It saw everything.",
  },
  {
    id: "cow",
    room: "zug",
    x: 214,
    y: 82,
    far: true,
    text: "A cow, on her own mountain. Moo.",
  },
  {
    id: "moon",
    room: "people",
    x: 324,
    y: 40,
    far: true,
    text: "The moon was a disco ball all along.",
  },
  {
    id: "einstein",
    room: "eth",
    x: 26,
    y: 184,
    text: "Einstein studied here too.",
  },
  {
    id: "vizsla",
    room: "hungary",
    x: 322,
    y: 184,
    text: "A vizsla in the wine cellar. Good dog.",
  },
  {
    id: "duck",
    room: "brandis",
    x: 18,
    y: 58,
    text: "The rubber duck. It has listened to every bug.",
  },
  {
    id: "mouse",
    room: "creditsuisse",
    x: 270,
    y: 121,
    text: "The mouse from Prince of Persia. It still opens gates.",
  },
  {
    id: "floppy",
    room: "avaloq",
    x: 44,
    y: 72,
    text: "A floppy disk. The original save button.",
  },
  {
    id: "bottle",
    room: "nbk",
    x: 144,
    y: 162,
    far: true,
    text: "Twelve words in a bottle. Pier never needed them.",
  },
  {
    id: "bust",
    room: "pythagoras",
    x: 24,
    y: 184,
    text: "Pythagoras himself. He never touched beans.",
  },
  {
    id: "gold",
    room: "mco",
    x: 18,
    y: 184,
    text: "The pot of gold. It's never where the rainbow ends.",
  },
  {
    id: "durian",
    room: "motif",
    x: 124,
    y: 66,
    text: "A durian. That's what the smell was.",
  },
  {
    id: "merlion",
    room: "wondr",
    x: 18,
    y: 121,
    text: "The Merlion. Half lion, half fish, all fountain.",
  },
  {
    id: "bobo",
    room: "baubiber",
    x: 352,
    y: 184,
    text: "Bobo the beaver, on his break.",
  },
  {
    id: "horseshoe",
    room: "paddock",
    x: 226,
    y: 64,
    text: "A lucky horseshoe. For a moment, she rides a unicorn.",
  },
  {
    id: "dodo",
    room: "tamarin",
    x: WIDTHS.tamarin * 32 - 12,
    y: 121,
    far: true,
    text: "A dodo. Mauritius kept one back.",
  },
  // These do something for a while. See POWERS.
  {
    id: "rudi",
    room: "budapest",
    x: 262,
    y: 184,
    text: "A Túró Rudi. Every Hungarian runs on these.",
  },
  {
    id: "gameboy",
    room: "germany",
    x: 32,
    y: 184,
    text: "A Game Boy. Four shades of green were plenty.",
  },
  {
    id: "antigravity",
    room: "eth",
    x: 366,
    y: 184,
    text: "An experiment. It said do not touch.",
  },
  {
    id: "paprika",
    room: "hungary",
    x: 98,
    y: 121,
    text: "Hot paprika. Strike to breathe fire.",
  },
  {
    id: "bluescreen",
    room: "creditsuisse",
    x: 200,
    y: 58,
    text: "Have you tried turning it off and on again?",
  },
  {
    id: "rocket",
    room: "nbk",
    x: 22,
    y: 121,
    text: "To the moon! Jump while it lasts.",
  },
  {
    id: "redpill",
    room: "motif",
    x: 196,
    y: 66,
    text: "The red pill. Everything slows down but you.",
  },
  {
    id: "drake",
    room: "tamarin",
    x: 84,
    y: 62,
    text: "The Duckies are here. All of them.",
  },
  // Not in a room: it's a certain old row of keys.
  {
    id: "code",
    room: "budapest",
    x: -999,
    y: 0,
    text: "Up, up, down, down. Seven hearts, for old times' sake.",
  },
];

/** Seconds that what they do to you lasts. */
export const POWERS: Partial<Record<SecretId, number>> = {
  rudi: 10,
  gameboy: 10,
  antigravity: 8,
  paprika: 14,
  bluescreen: 2.2,
  rocket: 12,
  redpill: 12,
  drake: 8,
};

/** How long the disco and the unicorn last. */
export const PARTY_TIME = 9;

const INK: Record<string, string> = {
  k: "#1a0d14",
  w: "#fff6e0",
  y: "#ffd23f",
  o: "#ff8a2b",
  r: "#d8344a",
  g: "#4f9a4a",
  d: "#2f6a3c",
  b: "#3f6fd0",
  n: "#8a5638",
  m: "#5a3626",
  s: "#a9a6c8",
  p: "#ff8fc0",
  t: "#d9a066",
  f: "#ffcfa8",
};
const ART = {
  gnome: [
    "....r....",
    "...rrr...",
    "...rrr...",
    "..rrrrr..",
    "..fffff..",
    "..fkfkf..",
    "..wfffw..",
    "..wwwww..",
    ".bbwwwbb.",
    ".fbbwbbf.",
    "..bbbbb..",
    "..kkykk..",
    "..nn.nn..",
    ".mmm.mmm.",
  ],
  cow: [
    "k.k.........",
    "ffk.kkwwwwk.",
    "fkwwwkkwwwwk",
    "ppwwwwwwkkwk",
    "..yw.wwwww.k",
    "...w.w.w.w..",
    "...k.k.k.k..",
  ],
  einstein: [
    ".wwwwwwwwwww.",
    ".wsswwwwwssw.",
    ".wssfffffssw.",
    ".wsffffffsww.",
    ".wfkkfffkkfw.",
    ".wffkfffkffw.",
    ".wfffftfffFw.",
    ".wfsssssssfw.",
    ".wffkkkkkffw.",
    ".wwfffffffww.",
    ".wwwwwwwwwww.",
  ],
  vizsla: [
    ".tt...........",
    "tttt.........t",
    "ktnt........t.",
    "tttnt......tt.",
    "..tttttttttt..",
    "..tttttttttt..",
    "...ttttttttt..",
    "...tt....ttt..",
    "...t.t...t.t..",
    "...t.t...t.t..",
    "...n.n...n.n..",
  ],
  duck: [
    "...yyy..",
    "..yykyy.",
    "..yyyyoo",
    "y..yyy..",
    "yyyyyyy.",
    "yyoyyyy.",
    ".yyyyy..",
  ],
  mouse: [".....k.", ".wwwwww", "wwwwwkp", ".w.ww.."],
  floppy: [
    "bbsssssbb",
    "bbsskssbb",
    "bbsskssbb",
    "bbbbbbbbb",
    "bwwwwwwwb",
    "bwkkkkwwb",
    "bwwwwwwwb",
    "bwkkkwwwb",
    "bbbbbbbbb",
  ],
  bottle: [
    "..........nn",
    ".ggggggg.gnn",
    "gwwwwwwwgg..",
    "gwkwkkwwgg..",
    ".ggggggg.g..",
  ],
  bust: [
    "...wwwww..",
    "..wwwwwww.",
    "..wwwwwww.",
    "..wkwwkww.",
    "..wwswwww.",
    "..swsswss.",
    "..sssssss.",
    "...sssss..",
    "....sss...",
    ".wwwwwwww.",
    "wwwswwswww",
    ".ssssssss.",
    "...wwww...",
    "...swws...",
    "...swws...",
    "...swws...",
    "...swws...",
    "..wwwwww..",
    ".ssssssss.",
  ],
  gold: [
    "...yy.yy...",
    "..yyyyyyy..",
    ".yywyyyyyy.",
    "kkkkkkkkkkk",
    ".kkkkkkkkk.",
    "kksskkkkkkk",
    "kkskkkkkkkk",
    "kkkkkkkkkkk",
    ".kkkkkkkkk.",
    "..kk...kk..",
  ],
  durian: [
    ".....n.....",
    "..g.gng.g..",
    ".gdgggggdg.",
    "ggggdgdgggg",
    ".gdgggggdg.",
    "ggggdgdgggg",
    ".gdgggggdg.",
    "..g.gdg.g..",
  ],
  merlion: [
    "..www.....",
    ".wwwwww...",
    "wkwwwsww..",
    "wwwwswsww.",
    "kwwwwswsw.",
    ".wwwswsww.",
    "..wwwswsw.",
    "..wswswww.",
    "..wwswsww.",
    "..wswswsw.",
    "...wswsww.",
    "...wwswsw.",
    "..wwswsww.",
    ".wwswsww.w",
    ".wswswwwww",
    "..wwwww.ww",
    ".bbbbbbbb.",
    "bbwbbbwbbb",
  ],
  bobo: [
    "...yyyy.....",
    "..yyyyyy....",
    ".yyyyyyyy...",
    "..nnnnnn....",
    "..knnknn....",
    "..nnkknn....",
    "...wwnn.....",
    "..onnnno....",
    ".nottttonn..",
    ".nottttonm..",
    "..nttttnnmm.",
    "..nnnnnnmmmm",
    "..mm..mm.mmm",
  ],
  horseshoe: [
    ".ss...ss.",
    ".ss...ss.",
    ".sk...ks.",
    ".ss...ss.",
    ".sk...ks.",
    ".sss.sss.",
    "..sssss..",
    "...sss...",
  ],
  rudi: ["rrwwwwwwwwrr", "rwwrwrwrwwwr", "rwwrrwwrwwwr", "rrwwwwwwwwrr"],
  gameboy: [
    "sssssssss",
    "skkkkkkks",
    "skgggggks",
    "skgdggdks",
    "skgggggks",
    "skkkkkkks",
    "sssssssss",
    "sskssssrs",
    "skkkssrss",
    "sskssssss",
    "sssskksss",
    "sssssssss",
  ],
  antigravity: [
    "...wwww...",
    "....ww....",
    "...w..w...",
    "...w..w...",
    "..w.pp.w..",
    "..wppppw..",
    ".wpppwppw.",
    ".wppppppw.",
    "wppwppppww",
    "wwwwwwwwww",
  ],
  paprika: [
    "....gg...",
    ".....g...",
    "...rggr..",
    "..rrrrrr.",
    "..rwrrrr.",
    "..rwrrr..",
    "..rrrrr..",
    "...rrr...",
    "...rr....",
    "..rr.....",
    ".rr......",
  ],
  bluescreen: [
    "ttttttttttttt",
    "tkkkkkkkkkkkt",
    "tkbbbbbbbbbkt",
    "tkbwwbbbbbbkt",
    "tkbbbbbbbbbkt",
    "tkbwwwwwwbbkt",
    "tkbwwwwbbbbkt",
    "tkbbbbbbbbbkt",
    "tkkkkkkkkkkkt",
    "ttttttttttgtt",
    "...ttttttt...",
    "..ttttttttt..",
  ],
  rocket: [
    "....w....",
    "...www...",
    "...www...",
    "..wwwww..",
    "..wbbww..",
    "..wbbww..",
    "..wwwww..",
    "..wwwww..",
    ".rwwwwwr.",
    "rrwwwwwrr",
    "rr.sss.rr",
    "r..ooo..r",
    "....y....",
  ],
  redpill: [".rrrrwww.", "rrwrrwwww", "rrrrrwwww", ".rrrrwww."],
  drake: [
    "...yyy..",
    "..yyyyy.",
    "..kkkkoo",
    "y..yyy..",
    "yyyyyyy.",
    "yyoyyyy.",
    ".yyyyy..",
  ],
  dodo: [
    "...sss.......",
    "..sskss......",
    "yyyssss......",
    "y.yssss...w..",
    "....sss..www.",
    "....ssssssww.",
    "...sssssssss.",
    "...ssswwssss.",
    "...sswwwwsss.",
    "....ssssssss.",
    ".....ssssss..",
    "......y.y....",
    "......y.y....",
    ".....yy.yy...",
  ],
} satisfies Partial<Record<SecretId, string[]>>;

export function paint(
  ctx: Ctx,
  art: string[],
  x: number,
  y: number,
  flip = false,
) {
  const w = art[0].length;
  const left = Math.round(x - w / 2);
  const top = Math.round(y) - art.length;
  art.forEach((line, j) => {
    [...line].forEach((dot, i) => {
      const ink = INK[dot];
      if (ink) rect(ctx, ink, left + (flip ? w - 1 - i : i), top + j, 1, 1);
    });
  });
}

/** How big it is, for a finger or a head. */
export const sizeOf = ({ id }: Secret) => {
  if (id === "moon") return [28, 28];
  if (id === "cube") return [12, 12];
  const art = (ART as Partial<Record<SecretId, string[]>>)[id];
  return art ? [art[0].length, art.length] : [0, 0];
};

const FACES = [
  "#d8344a",
  "#4f9a4a",
  "#ffd23f",
  "#3f6fd0",
  "#ff8a2b",
  "#fff6e0",
];

/** `ago` is how long since it was found, or undefined if it's still hidden. */
export function drawSecret(
  ctx: Ctx,
  { id, x: at, y }: Secret,
  left: number,
  t: number,
  ago: number | undefined,
) {
  const x = left + at;
  const fresh = ago !== undefined && ago < 2;
  const hop = fresh ? Math.abs(Math.sin(ago * 9)) * 5 * (1 - ago / 2) : 0;
  if (id === "code") return;
  if (id === "cube") {
    rect(ctx, "#1a0d14", x - 6, y - 12 - hop, 13, 12);
    for (let i = 0; i < 9; i++) {
      // Turning until it comes out.
      const turn = fresh ? Math.floor(ago * 12) : 0;
      const colour =
        ago !== undefined && !fresh
          ? FACES[0]
          : FACES[(i * 5 + (i % 4) + turn * (1 + (i % 3))) % FACES.length];
      rect(
        ctx,
        colour,
        x - 5 + (i % 3) * 4,
        y - 11 + Math.floor(i / 3) * 4 - hop,
        3,
        3,
      );
    }
    return;
  }
  if (id === "moon") {
    // Before that it's just the moon, which is painted already.
    if (ago === undefined || ago > PARTY_TIME) return;
    const r = 11;
    const cy = y - 12;
    rect(ctx, "#8f86a8", x, 0, 1, cy - r);
    for (let j = -r; j <= r; j++)
      for (let i = -Math.floor(arcRow(r, j)); i <= arcRow(r, j); i++) {
        const tile = Math.floor((i + 40) / 3) + Math.floor((j + 40) / 3) * 7;
        rect(
          ctx,
          ["#ffffff", "#cfc6ff", "#8f86a8", "#ff8fc0", "#8fe3cf"][
            (tile + Math.floor(t * 8)) % 5
          ],
          x + i,
          cy + j,
          1,
          1,
        );
      }
    return;
  }
  if (id === "mouse") {
    // It comes in when you've been stuck for a while. See the game.
    if (ago === undefined) return;
    const mx = x - 60 + Math.min(ago, 4) * 60;
    if (ago < 2.4) paint(ctx, ART.mouse, mx, y - (Math.floor(t * 15) % 2));
    return;
  }
  const bob = ["bottle", "redpill", "drake"].includes(id)
    ? Math.sin(t * 2) * 2
    : 0;
  paint(ctx, ART[id], x, y - hop + bob);
  if (id === "einstein") {
    // You know the photo.
    if (ago !== undefined) rect(ctx, "#e0457b", x - 1, y - 3 - hop, 3, 3);
  }
  if (id === "vizsla" && ago !== undefined && Math.floor(t * 8) % 2)
    rect(ctx, INK.t, x + 5, y - 12, 2, 2);
  if (id === "durian" && ago !== undefined)
    for (let i = 0; i < 3; i++)
      rect(
        ctx,
        "#a4d48a",
        x - 5 + i * 5 + Math.sin(t * 5 + i) * 2,
        y - 11 - ((t * 9 + i * 4) % 9),
        2,
        2,
      );
  if (id === "merlion" && ago !== undefined)
    for (let i = 0; i < 16; i++) {
      const k = ((i + t * 20) % 16) / 16;
      rect(ctx, "#8fd0ff", x + 5 + k * 20, y - 14 - k * 6 + k * k * 20, 2, 2);
    }
  if (id === "cow" && fresh) {
    rect(ctx, "#fff6e0", x - 26, y - 17, 19, 9);
    sign(ctx, "#1a0d14", "MOO!", x - 24, y - 15);
  }
}

/** Coloured lights over the whole party. */
export function disco(ctx: Ctx, left: number, t: number, floor: number) {
  ctx.globalAlpha = 0.28;
  for (let i = 0; i < 7; i++) {
    const to = left + 192 + Math.sin(t * 1.4 + i * 1.7) * 190;
    const colour = ["#ff4f7b", "#ffd23f", "#19b5a5", "#5b8cff"][i % 4];
    for (let y = 40; y < floor; y += 2) {
      const k = (y - 28) / (floor - 28);
      const x = left + 324 + (to - left - 324) * k;
      rect(ctx, colour, x - k * 11, y, 1 + k * 22, 2);
    }
  }
  ctx.globalAlpha = 1;
}

/** It's raining ducks. */
export function ducks(ctx: Ctx, left: number, t: number) {
  for (let i = 0; i < 34; i++) {
    const fall = (t * (90 + (i % 5) * 16) + i * 57) % 240;
    paint(ctx, ART.drake, left + ((i * 71) % 380), fall - 12, i % 2 > 0);
  }
}

/** What the red pill lets you see. */
export function code(ctx: Ctx, left: number, t: number) {
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 48; i++) {
    const head = (t * (50 + (i % 7) * 12) + i * 43) % 260;
    for (let j = 0; j < 6; j++)
      rect(
        ctx,
        j ? "#3fae5a" : "#c8ffd0",
        left + i * 8,
        head - j * 7,
        ((i + j) % 3) + 1,
        ((i * j) % 4) + 1,
      );
  }
  ctx.globalAlpha = 1;
}

/** You know this one too. */
export function crash(ctx: Ctx, view: number) {
  rect(ctx, "#0a1fae", 0, 0, view, 204);
  const middle = (text: string, y: number, k = 1) =>
    sign(ctx, "#ffffff", text, (view - text.length * 4 * k) / 2, y, k);
  rect(ctx, "#c9c9d6", view / 2 - 34, 54, 68, 11);
  sign(ctx, "#0a1fae", "ANDRAS.EXE", view / 2 - 20, 57);
  middle("SOMETHING WENT WRONG IN", 78);
  middle("CHAPTER 8.", 87);
  middle("IT USUALLY FIXES ITSELF.", 104);
  middle("DON'T PRESS ANY KEY.", 121);
}
