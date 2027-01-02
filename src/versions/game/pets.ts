import { type Look, bron, mark } from "./figure";
import { type Ctx, rect, sign } from "./pixels";

// Pidgy, who is Bron's pigeon and sits on anybody's head, and the two dogs
// Bron and Mark have.

type Inks = Record<string, string>;

/** Drawn facing right, with `x` in the middle and `y` under the feet. */
function paint(
  ctx: Ctx,
  art: string[],
  inks: Inks,
  x: number,
  y: number,
  dir: 1 | -1,
) {
  const w = art[0].length;
  const left = Math.round(x - w / 2);
  const top = Math.round(y) - art.length;
  art.forEach((line, j) => {
    [...line].forEach((dot, i) => {
      if (inks[dot])
        rect(ctx, inks[dot], left + (dir > 0 ? i : w - 1 - i), top + j, 1, 1);
    });
  });
}

const PIGEON: Inks = {
  g: "#c3cae2",
  d: "#6d7596",
  h: "#7d88b0",
  n: "#19b5a5",
  p: "#c79bff",
  e: "#ff7a2b",
  b: "#fff6e0",
  f: "#ff7f96",
};
const PERCHED = [
  "......hh..",
  ".....hheb.",
  ".....nnn..",
  "...ggppg..",
  ".gddggggg.",
  "ddgddggg..",
  "....f.f...",
];
const WINGS_UP = [
  "..dd........",
  "..ddd...hh..",
  "...ddd.hheb.",
  "...gddgnnn..",
  "ddgggggppg..",
  ".ddggggggg..",
  ".....ggg....",
  "............",
];
const WINGS_DOWN = [
  "............",
  "........hh..",
  ".......hheb.",
  "...ggggnnn..",
  "ddgggddppg..",
  ".dgggdddgg..",
  "....dddg....",
  "...ddd......",
];

/** The top of somebody's head. */
export type Head = { look: Look; x: number; y: number };

/** `tagged` shows her name while she flies. She goes home to Bron, or to Mark while Bron isn't around, and visits
 *  somebody else in between. */
export function createPidgy(tagged = true) {
  const homes = [bron, mark.look];
  let host: Look | undefined;
  let from = { x: 0, y: 0 };
  let at = { x: 0, y: 0 };
  let left = 0;
  let landed: number | undefined;
  let until = 0;
  let visits = 0;
  let last = 0;

  function leave(heads: Head[], t: number, far: number) {
    const home = homes.find((look) => heads.some((h) => h.look === look));
    const near = heads.filter(
      ({ look, x }) =>
        look !== host && look !== home && Math.abs(x - at.x) < far,
    );
    const visit = host === home || !home;
    host = visit && near.length ? near[visits++ % near.length].look : home;
    from = { ...at };
    left = t;
    landed = undefined;
  }

  return {
    /** Whose head she's on. */
    get host() {
      return landed === undefined ? undefined : host;
    },
    draw(ctx: Ctx, heads: Head[], t: number, far = 170) {
      const on = () => heads.find(({ look }) => look === host);
      // The first time, or after starting over.
      if (!host || t < last || t - last > 1) {
        host = homes.find((look) => heads.some((h) => h.look === look));
        landed = t;
        until = t + 2;
      }
      last = t;
      if (!on() || (landed !== undefined && t > until)) leave(heads, t, far);
      const head = on();
      if (!head) return;

      let dir: 1 | -1 = Math.sin(t * 0.9) > -0.3 ? 1 : -1;
      if (landed === undefined) {
        const way = Math.hypot(head.x - from.x, head.y - from.y);
        const k = Math.min(1, (t - left) / (0.5 + way / 120));
        const ease = k * k * (3 - 2 * k);
        const arc = Math.min(20, 9 + way / 9) * Math.sin(k * Math.PI);
        at = {
          x: from.x + (head.x - from.x) * ease,
          y: from.y + (head.y - from.y) * ease - arc,
        };
        dir = head.x < from.x ? -1 : 1;
        if (k === 1) {
          landed = t;
          until = t + (homes.includes(head.look) ? 3.5 : 2.5);
        }
      }
      if (landed === undefined) {
        const art = Math.floor(t * 12) % 2 ? WINGS_UP : WINGS_DOWN;
        paint(ctx, art, PIGEON, at.x, at.y, dir);
        if (!tagged) return;
        rect(ctx, "#1d1236", at.x - 11, at.y - 19, 23, 9);
        sign(ctx, "#ffffff", "PIDGY", at.x - 9, at.y - 17);
        return;
      }
      at = { x: head.x, y: head.y };
      paint(ctx, PERCHED, PIGEON, at.x, at.y + 1, dir);
    },
  };
}

type Dog = {
  inks: Inks;
  art: string[];
  small: string[];
  /** Where the tail starts, above the ground, and which way it goes. */
  tail: [number, number, 1 | -1];
};
/** A German shepherd, who always has a coconut, and a golden retriever. Both
 *  are getting on, so they're white around the nose. */
const DOGS: Dog[] = [
  {
    inks: {
      t: "#c98a4b",
      e: "#2d2430",
      g: "#8d8796",
      w: "#e9e2dc",
      k: "#1a0d14",
      h: "#7a4526",
      o: "#b9793f",
      c: "#2d2430",
    },
    art: [
      "...........ee.......",
      "...........ete......",
      "..........etttt.....",
      "..........ettktwwk..",
      "..........ettwwwhhh.",
      "..........ettttwhohh",
      "..eeegeeeeettt..hhkh",
      ".eeeeeeegeettt...hh.",
      ".teeeeeeeetttt......",
      ".tttteeetttttt......",
      ".tttttttttttt.......",
      ".ttt.tt..tt.t.......",
      ".tt..t...tt.t.......",
      ".t...t...t..t.......",
      ".tt..tt..tt.tt......",
    ],
    small: [
      "......e.....",
      "......ttwk..",
      "......etwhh.",
      ".eeeeettthh.",
      ".teeeett....",
      ".t.t.t.t....",
      ".t.t.t.t....",
    ],
    tail: [8, 3, -1],
  },
  {
    inks: {
      c: "#e0a64e",
      e: "#b87932",
      l: "#f6d79a",
      w: "#fff6e0",
      k: "#1a0d14",
      r: "#19b5a5",
    },
    art: [
      ".....cccc....",
      "....cccwwc...",
      "....eecckww..",
      "....eecwwwwk.",
      "....eecwwww..",
      "....eccwww...",
      "....crrrr....",
      "...ccclll....",
      "..ccccllll...",
      ".cccccllll...",
      ".ccccccllc...",
      ".cccccc.cc...",
      ".ccclcc.cc...",
      "..cclll.lll..",
    ],
    small: [
      "...ccc..",
      "...ecwk.",
      "...eww..",
      "..ccl...",
      ".cccl...",
      ".cccc...",
      ".cclcll.",
    ],
    tail: [3, 2, 1],
  },
];

/** Mark and Bron's dogs. `hop` lifts them off the ground when something's up,
 *  though not as high as it used to. */
export function dog(
  ctx: Ctx,
  which: 0 | 1,
  x: number,
  y: number,
  dir: 1 | -1,
  t: number,
  { hop = 0, small = false } = {},
) {
  const { inks, art, small: little, tail } = DOGS[which];
  const shape = small ? little : art;
  const ground = y - Math.round(hop / 2);
  paint(ctx, shape, inks, x, ground, dir);
  // The tail never stops, but it takes its time.
  const wag = Math.floor(t * 4 + which) % 2;
  const back = Math.round(x - (dir * shape[0].length) / 2) + dir;
  const high = ground - tail[small ? 1 : 0];
  for (let i = 0; i < (small ? 2 : 4); i++)
    rect(
      ctx,
      inks.c,
      back - dir * (i - wag * (i > 1 ? 1 : 0)),
      high - i * tail[2],
      1,
      2,
    );
}
