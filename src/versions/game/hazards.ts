import type { RoomId } from "./chapters";
import { FLOOR } from "./grid";
import { type Ctx, rect } from "./pixels";
import { paint } from "./secrets";

// Everything that gets in the way. The first chapters have next to nothing,
// and it builds from there. All of it runs on one clock per room, so what you
// learn on the first try still holds on the second.

type Look =
  | "hedgehog"
  | "skateboard"
  | "vacuum"
  | "barrel"
  | "slides"
  | "triangle"
  | "bug"
  | "mail"
  | "hen"
  | "candle"
  | "tile"
  | "coconut";

type Hazard = { row: number; text: string } & (
  | {
      /** Goes from one place to another along a floor. */
      kind: "walk";
      look: Look;
      from: number;
      to: number;
      speed: number;
      /** Seconds between two of them. Without it there's one, and it turns
       *  around at the end. */
      every?: number;
      lag?: number;
      /** Flies this high, or bounces up to this high. */
      up?: number;
      hop?: number;
      /** A strike gets rid of it. */
      soft?: boolean;
    }
  | { kind: "stamp"; x: number; every: number; lag?: number }
  | { kind: "beam"; x: number; on: number; off: number; lag?: number }
  | {
      /** Comes down at one of these, wherever you're closest to if it aims. */
      kind: "drop";
      look: Look;
      xs: number[];
      every: number;
      aims?: boolean;
    }
);

const HAZARDS: Partial<Record<RoomId, Hazard[]>> = {
  germany: [
    {
      kind: "walk",
      look: "hedgehog",
      row: 1,
      from: 236,
      to: 336,
      speed: 22,
      text: "A hedgehog. It was here first. Jump over.",
    },
  ],
  people: [
    {
      kind: "walk",
      look: "skateboard",
      row: 2,
      from: 84,
      to: 270,
      speed: 46,
      text: "Somebody left a skateboard. Jump it.",
    },
  ],
  eth: [
    {
      kind: "walk",
      look: "vacuum",
      row: 2,
      from: 186,
      to: 290,
      speed: 52,
      text: "The robot vacuum. It thinks you're dust.",
    },
  ],
  hungary: [
    {
      kind: "walk",
      look: "barrel",
      row: 2,
      from: 58,
      to: 262,
      speed: 64,
      every: 2.5,
      text: "Barrels. Jump them.",
    },
  ],
  brandis: [
    {
      kind: "walk",
      look: "slides",
      row: 0,
      from: 246,
      to: 44,
      speed: 74,
      every: 2.6,
      up: 3,
      text: "Slide 84 of 120. Jump the decks.",
    },
    {
      kind: "walk",
      look: "slides",
      row: 1,
      from: 366,
      to: 110,
      speed: 78,
      every: 2.3,
      lag: 0.8,
      up: 3,
      text: "Slide 84 of 120. Jump the decks.",
    },
  ],
  creditsuisse: [
    {
      kind: "stamp",
      row: 1,
      x: 208,
      every: 2.6,
      text: "Approved. In triplicate.",
    },
    {
      kind: "stamp",
      row: 0,
      x: 128,
      every: 2.2,
      lag: 0.9,
      text: "Approved. In triplicate.",
    },
  ],
  avaloq: [
    {
      kind: "stamp",
      row: 1,
      x: 148,
      every: 2.2,
      text: "A deadline. They shake before they drop.",
    },
    {
      kind: "stamp",
      row: 1,
      x: 206,
      every: 2.2,
      lag: 0.7,
      text: "A deadline. They shake before they drop.",
    },
    {
      kind: "stamp",
      row: 1,
      x: 264,
      every: 2.2,
      lag: 1.4,
      text: "A deadline. They shake before they drop.",
    },
  ],
  nbk: [
    {
      kind: "drop",
      look: "candle",
      row: 1,
      xs: [104, 172, 240, 208],
      every: 1.35,
      aims: true,
      text: "A red candle. The market fell on you.",
    },
  ],
  pythagoras: [
    {
      kind: "walk",
      look: "triangle",
      row: 2,
      from: 96,
      to: 304,
      speed: 76,
      every: 2.1,
      hop: 9,
      text: "Hit by geometry. Jump when it's low.",
    },
    {
      kind: "walk",
      look: "triangle",
      row: 1,
      from: 318,
      to: 124,
      speed: 82,
      every: 2.2,
      hop: 9,
      text: "Hit by geometry. Jump when it's low.",
    },
  ],
  mco: [
    {
      kind: "beam",
      row: 2,
      x: 268,
      on: 1,
      off: 1.1,
      text: "Red tape. Wait for the gap.",
    },
    {
      kind: "beam",
      row: 2,
      x: 214,
      on: 1,
      off: 1.1,
      lag: 1.05,
      text: "Red tape. Wait for the gap.",
    },
    {
      kind: "beam",
      row: 0,
      x: 240,
      on: 0.9,
      off: 0.95,
      text: "Red tape, even up here.",
    },
  ],
  motif: [
    {
      kind: "walk",
      look: "bug",
      row: 1,
      from: 236,
      to: 66,
      speed: 92,
      every: 1.9,
      soft: true,
      text: "A bug. Strike it, or jump.",
    },
  ],
  baubiber: [
    {
      kind: "drop",
      look: "tile",
      row: 2,
      xs: [300, 256, 212, 168],
      every: 1.1,
      aims: true,
      text: "A roof tile. We're still working on it.",
    },
    {
      kind: "stamp",
      row: 2,
      x: 234,
      every: 1.9,
      text: "The builders don't look down.",
    },
  ],
  wondr: [
    {
      kind: "walk",
      look: "mail",
      row: 1,
      from: 196,
      to: 40,
      speed: 116,
      every: 2.4,
      up: 3,
      text: "“Per my last email.” Jump the low ones.",
    },
    {
      kind: "walk",
      look: "mail",
      row: 1,
      from: 196,
      to: 40,
      speed: 116,
      every: 2.4,
      lag: 1.2,
      up: 51,
      text: "“Per my last email.” Stay under the high ones.",
    },
  ],
  paddock: [
    {
      kind: "walk",
      look: "hen",
      row: 1,
      from: 366,
      to: 138,
      speed: 104,
      every: 2,
      text: "Hens have right of way.",
    },
  ],
  tamarin: [
    {
      kind: "drop",
      look: "coconut",
      row: 1,
      xs: [140],
      every: 3,
      text: "A coconut. Look up.",
    },
  ],
};

const ART: Record<Look, string[]> = {
  hedgehog: [
    "...m.m.m....",
    "..mnmnmnm...",
    ".mnmnmnmnm..",
    "mnmnmnmnmff.",
    "nmnmnmnmfkff",
    "mnmnmnmnffff",
    ".ff.ff.ff...",
  ],
  skateboard: [
    "p............p",
    ".pppppppppppp.",
    "...ss....ss...",
    "..swws..swws..",
    "...ss....ss...",
  ],
  vacuum: [
    "....rr......",
    "..ssssssss..",
    ".wwwwwwwwww.",
    "wwwwwwwwwwww",
    "kkkkkkkkkkkk",
    ".kk......kk.",
  ],
  barrel: [
    "...mnnnm...",
    ".mnntnntnm.",
    ".nntnnntnn.",
    "mnntkkktnnm",
    "nntkknkktnn",
    "nntknnnktnn",
    "nntkknkktnn",
    "mnntkkktnnm",
    ".nntnnntnn.",
    ".mnntnntnm.",
    "...mnnnm...",
  ],
  slides: [
    "wwwwwwwwwwwww",
    "wbbbbbbbbbbbw",
    "wwwwwwwwwwwww",
    "wrwwwwwwwkkkw",
    "wrrwgwwwwwwww",
    "wrrwggwowkkww",
    "wrrwggwowwwww",
    "wrrwggwowkkkw",
    "wwwwwwwwwwwww",
  ],
  triangle: [
    "......y......",
    ".....yyy.....",
    ".....yyy.....",
    "....yykyy....",
    "....ykkyy....",
    "...yykkkyy...",
    "...yykkkkyy..",
    "..yykkkkkyy..",
    ".yyykkkkkkyy.",
    ".yyyyyyyyyyy.",
    "yyyyyyyyyyyyy",
  ],
  bug: [
    ".k........",
    "..k..rrr..",
    ".kkkrrkrr.",
    "kwkkrrrrkr",
    "kkkkrkrrrr",
    ".kkkrrrkrr",
    ".k..k..k..",
  ],
  mail: [
    "wwwwwwwwwwww",
    "wrwwwwwwwwrw",
    "wwrwwwwwwrww",
    "wwwrwwwwrwww",
    "wwwwrwwrwwww",
    "wwwwwrrwwwww",
    "wwwwwwwwwwww",
    "ssssssssssss",
  ],
  hen: [
    "...r.......",
    "..rrw......",
    ".wwww.....w",
    "owkww....ww",
    ".wwww...www",
    "..rwwwwwwww",
    "...wwswswww",
    "...wwwswww.",
    "....wwwww..",
    ".....o.o...",
    "....oo.oo..",
  ],
  candle: [
    "...s...",
    "...s...",
    "...s...",
    "rrrrrrr",
    "rrrrrrr",
    "rprrrrr",
    "rprrrrr",
    "rprrrrr",
    "rrrrrrr",
    "rrrrrrr",
    "rrrrrrr",
    "...s...",
    "...s...",
  ],
  tile: [
    ".ooooooooo.",
    "orrrrrrrrro",
    "orrrrrrrrro",
    ".rmmmmmmmr.",
    "..m.....m..",
  ],
  coconut: [
    "..mmmm..",
    ".mnnnnm.",
    "mnnknknm",
    "mnnnnnnm",
    "mnnnknnm",
    ".mnnnnm.",
    "..mmmm..",
  ],
};
/** Which way they face in the pictures up there. */
const LEFTWARDS: Look[] = ["bug", "hen"];

/** From the floor to what's over it. */
const HIGH = 57;
/** A stamp: it shakes, comes down, stays a moment and goes up again. */
const SHAKES = 0.45;
const SLAMS = 0.09;
const STAYS = 0.26;
const LIFTS = 0.45;
/** A flicker before the tape goes up. */
const FLICKER = 0.35;
/** How long something hangs there before it falls, and how long that takes. */
const HANGS = 0.55;
const FALLS = 0.42;

type Body = { x: number; y: number; tall: number };
export type Bump = { text: string; x: number };

export function createHazards() {
  let id: RoomId | undefined;
  let t = 0;
  /** What's been dealt with, and until when. */
  const out = new Map<string, number>();
  /** Where the current one falls, for each that drops things. */
  const aimed = new Map<Hazard, { n: number; x: number }>();
  const list = () => (id && HAZARDS[id]) || [];

  type At = { x: number; up: number; flip: boolean; n: number; faint: boolean };
  /** Everything of this kind that's on its way, and where. */
  function walkers(h: Hazard & { kind: "walk" }): At[] {
    const way = Math.sign(h.to - h.from);
    const long = Math.abs(h.to - h.from);
    const lift = (s: number) =>
      (h.up ?? 0) +
      (h.hop ? Math.abs(Math.sin((s / 34) * (Math.PI / 2))) * h.hop : 0);
    if (!h.every) {
      const s = (t * h.speed) % (long * 2);
      const back = s > long;
      return [
        {
          x: h.from + way * (back ? long * 2 - s : s),
          up: lift(s),
          flip: way > 0 === back,
          n: 0,
          faint: false,
        },
      ];
    }
    const all: At[] = [];
    const now = t - (h.lag ?? 0);
    const newest = Math.floor(now / h.every);
    for (let n = newest; n >= 0; n--) {
      const s = (now - n * h.every) * h.speed;
      if (s > long) break;
      all.push({
        x: h.from + way * s,
        up: lift(s),
        flip: way < 0,
        n,
        faint: s < h.speed * 0.25 || s > long - 8,
      });
    }
    return all;
  }
  /** How far down a stamp is, 0 to 1, and whether it hurts. */
  function stamp(h: Hazard & { kind: "stamp" }) {
    const u = (t + (h.lag ?? 0)) % h.every;
    const rest = h.every - SHAKES - SLAMS - STAYS - LIFTS;
    let k = u - rest;
    if (k < 0) return { down: 0, live: false, shakes: false };
    if (k < SHAKES) return { down: 0.06, live: false, shakes: true };
    k -= SHAKES;
    if (k < SLAMS) return { down: k / SLAMS, live: true, shakes: false };
    k -= SLAMS;
    if (k < STAYS) return { down: 1, live: true, shakes: false };
    return { down: 1 - (k - STAYS) / LIFTS, live: false, shakes: false };
  }
  function beam(h: Hazard & { kind: "beam" }) {
    const u = (t + (h.lag ?? 0)) % (h.on + h.off);
    return { live: u > h.off, soon: u > h.off - FLICKER };
  }
  function drop(h: Hazard & { kind: "drop" }) {
    const n = Math.floor(t / h.every);
    const u = t % h.every;
    const x = aimed.get(h)?.x ?? h.xs[0];
    const k = Math.max(0, Math.min(1, (u - HANGS) / FALLS));
    return {
      x,
      n,
      up: (HIGH - 14) * (1 - k * k),
      live: u > HANGS && k < 1,
      gone: k >= 1,
      since: u - HANGS - FALLS,
    };
  }
  const key = (h: Hazard, n = 0) => `${list().indexOf(h)} ${n}`;
  const isOut = (h: Hazard, n = 0) => (out.get(key(h, n)) ?? -1) > t;

  return {
    /** From the top, with nothing on its way yet. */
    enter(room: RoomId) {
      id = room;
      t = 0;
      out.clear();
      aimed.clear();
    },
    step(dt: number, x: number) {
      t += dt;
      for (const h of list()) {
        if (h.kind !== "drop") continue;
        const n = Math.floor(t / h.every);
        if (aimed.get(h)?.n === n) continue;
        const to = h.aims
          ? [...h.xs].sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]
          : h.xs[n % h.xs.length];
        aimed.set(h, { n, x: to });
      }
    },
    /** What he'd run into at this moment from now, for the play-through. */
    foresee(body: Body, ahead: number) {
      t += ahead;
      const bump = this.hit(body);
      t -= ahead;
      return bump;
    },
    /** What he has just run into, if anything. Room coordinates. */
    hit({ x, y, tall }: Body): Bump | undefined {
      const over = (h: Hazard, up: number, high: number) => {
        const foot = FLOOR[h.row] - up;
        return y > foot - high && y - tall < foot;
      };
      for (const h of list()) {
        if (Math.abs(FLOOR[h.row] - y) > 60) continue;
        if (h.kind === "walk") {
          const art = ART[h.look];
          const near = walkers(h).find(
            (at) =>
              !at.faint &&
              !isOut(h, at.n) &&
              Math.abs(at.x - x) < art[0].length / 2 + 1 &&
              over(h, at.up, art.length - 4),
          );
          if (near) return { text: h.text, x: near.x };
        } else if (h.kind === "stamp") {
          const { down, live } = stamp(h);
          if (!live || isOut(h) || Math.abs(h.x - x) > 15) continue;
          if (over(h, (HIGH - 14) * (1 - down), 60))
            return { text: h.text, x: h.x };
        } else if (h.kind === "beam") {
          if (!beam(h).live || isOut(h) || Math.abs(h.x - x) > 6) continue;
          if (over(h, 0, HIGH)) return { text: h.text, x: h.x };
        } else {
          const at = drop(h);
          if (!at.live || isOut(h, at.n) || Math.abs(at.x - x) > 10) continue;
          if (over(h, at.up, ART[h.look].length))
            return { text: h.text, x: at.x };
        }
      }
    },
    /** Gets rid of whatever is in reach: only what's soft, unless he's
     *  breathing fire. Says where it was. */
    strike(x: number, y: number, dir: number, reach: number, fire: boolean) {
      const gone: { x: number; y: number }[] = [];
      const inReach = (at: number) =>
        (at - x) * dir > -10 && (at - x) * dir < reach;
      for (const h of list()) {
        if (Math.abs(FLOOR[h.row] - y) > 30) continue;
        if (!fire && !(h.kind === "walk" && h.soft)) continue;
        const spots =
          h.kind === "walk"
            ? walkers(h)
            : h.kind === "drop"
              ? [drop(h)]
              : [{ x: h.x, n: 0 }];
        for (const at of spots) {
          if (isOut(h, at.n) || !inReach(at.x)) continue;
          // One that comes back leaves you a while to get past.
          out.set(key(h, at.n), t + 8);
          gone.push({ x: at.x, y: FLOOR[h.row] - 8 });
        }
      }
      return gone;
    },
    draw(ctx: Ctx, left: number) {
      const beat = Math.floor(t * 12);
      for (const h of list()) {
        const floor = FLOOR[h.row];
        if (h.kind === "walk") {
          const art = ART[h.look];
          for (const at of walkers(h)) {
            if (isOut(h, at.n) || (at.faint && beat % 2)) continue;
            const facing = LEFTWARDS.includes(h.look) ? !at.flip : at.flip;
            const jog =
              h.look === "hen" || h.look === "bug" || h.look === "hedgehog"
                ? beat % 2
                : 0;
            paint(ctx, art, left + at.x, floor - at.up - jog, facing);
            // A barrel that rolls has a stave going round.
            if (h.look === "barrel") {
              const a = at.x / 6;
              rect(
                ctx,
                "#ffd23f",
                left + at.x + Math.cos(a) * 3.5,
                floor - 6 + Math.sin(a) * 3.5,
                2,
                2,
              );
            }
          }
        } else if (h.kind === "stamp") {
          const { down, shakes } = stamp(h);
          const x = left + h.x + (shakes ? (beat % 2 ? 1 : -1) : 0);
          const top = floor - HIGH;
          const y = top + down * (HIGH - 14);
          // Where it lands.
          rect(ctx, "#ffd23f", left + h.x - 13, floor, 4, 1);
          rect(ctx, "#ffd23f", left + h.x + 9, floor, 4, 1);
          if (isOut(h)) continue;
          rect(ctx, "#5b6685", x - 3, top, 6, y - top);
          rect(ctx, "#a9b4d4", x - 3, top, 1, y - top);
          rect(ctx, "#1a0d14", x - 14, y - 1, 28, 15);
          rect(ctx, "#8a4a2c", x - 13, y, 26, 9);
          rect(ctx, "#b9743f", x - 13, y, 26, 2);
          rect(ctx, shakes ? "#ff5a5a" : "#d8344a", x - 13, y + 9, 26, 4);
        } else if (h.kind === "beam") {
          const { live, soon } = beam(h);
          const x = left + h.x;
          for (const y of [floor - HIGH, floor - 4]) {
            rect(ctx, "#1a0d14", x - 5, y, 10, 5);
            rect(ctx, soon ? "#ff5a5a" : "#7bd13c", x - 1, y + 1, 3, 2);
          }
          if (isOut(h) || !(live || (soon && beat % 2))) continue;
          if (!live) {
            rect(ctx, "#8a2436", x, floor - HIGH + 5, 1, HIGH - 9);
            continue;
          }
          // Tape, wound round and round.
          rect(ctx, "#d8344a", x - 3, floor - HIGH + 5, 7, HIGH - 9);
          for (let j = 0; j < 12; j++)
            rect(
              ctx,
              "#ff8a9a",
              x - 3 + ((j + beat) % 4) * 2,
              floor - HIGH + 5 + j * 4,
              2,
              3,
            );
        } else {
          const at = drop(h);
          if (isOut(h, at.n)) continue;
          const x = left + at.x;
          const wide = 4 + (1 - at.up / HIGH) * 12;
          if (!at.gone) {
            ctx.globalAlpha = 0.45;
            rect(ctx, "#000000", x - wide / 2, floor - 1, wide, 2);
            ctx.globalAlpha = 1;
            const shiver = at.live ? 0 : beat % 2 ? 1 : -1;
            paint(ctx, ART[h.look], x + shiver, floor - at.up);
          } else if (at.since < 0.25) {
            const far = at.since * 60;
            const colour = h.look === "coconut" ? "#fff6e0" : "#d8344a";
            for (const [dx, dy] of [
              [-1, -0.4],
              [1, -0.4],
              [-0.6, -1],
              [0.6, -1],
            ])
              rect(ctx, colour, x + dx * far, floor - 3 + dy * far, 3, 2);
          }
        }
      }
    },
  };
}
