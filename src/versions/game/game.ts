import type { Synth } from "../synth";
import { thing as box, flying } from "./box";
import { ROOMS, type RoomId, type Thing } from "./chapters";
import * as pose from "./figure";
import { FINALE, createFinale } from "./finale";
import { GADGETS, type Gadget, type GadgetId, hear } from "./gadgets";
import { DRIFT, FAR_W, FLOOR, ROOM, STOREY, TILE, VIEW_H } from "./grid";
import { type Bump, createHazards } from "./hazards";
import {
  COLS,
  LEDS,
  THINGS,
  WORLD_W,
  areaOf,
  firstOf,
  isFloor,
  leftOf,
  lunchTable,
  paintRooms,
  roomAt,
  roomOf,
  slab,
  themeAt,
  tileAt,
  widthOf,
} from "./level";
import {
  BALL,
  CLINKED,
  CLINKS,
  CREW,
  CREW_GAP,
  EARSHOT,
  FIVES,
  FRIENDS,
  type Five,
  GOAL,
  LINE,
  LINE_GAP,
  MCO,
  OTHERS,
  PILED,
  RACK,
  RACK_GAP,
  REACH,
  ROBOT,
  SAND,
  SAND_GAP,
  SEAT,
  SPOTS,
  type SpotId,
  TOUCH,
  VAULT,
  VAULT_GAP,
  VINES,
  VINES_GAP,
  VOICES,
  type Voice,
  WOKEN,
} from "./meets";
import { type Head, createPidgy, dog } from "./pets";
import { type Ctx, limb, rect, sign } from "./pixels";
import * as props from "./props";
import { createRide } from "./ride";
import {
  PARTY_TIME,
  POWERS,
  SECRETS,
  type Secret,
  type SecretId,
  code,
  crash,
  disco,
  drawSecret,
  ducks,
  sizeOf,
} from "./secrets";
import { crab, magneticField, parcel, toys } from "./springs";
import { createSurf } from "./surf";
import {
  KNOCKS,
  TREASURES,
  type Treasure,
  crown,
  drawTreasure,
} from "./treasures";

export type Key = "left" | "right" | "up" | "act";
/** What a hand can do in front of the camera, besides steering. */
export type Move = "punch" | "five";
export type Link = { href: string; label: string };

type Mode =
  | "ground"
  | "air"
  | "climb"
  | "drink"
  | "strike"
  | "sit"
  | "hurt"
  | "land"
  | "won";
/** Anything with an action to it. */
type Take = `take ${SecretId}`;
type Doable = Five | SpotId | GadgetId | Take | "ball" | "cheer" | "mount";
const EATEN: SecretId[] = ["rudi", "paprika", "redpill"];
const gadgetOf = (what: unknown): Gadget | undefined =>
  GADGETS.find(({ id }) => id === what);
type Debris = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  colour: string;
  /** Dust hangs, rubble falls. */
  weight: number;
  life: number;
};

const RUN = 98;
const LEAP = 116;
const JUMP = -178;
const GRAVITY = 520;
const STEP = 1 / 60;
/** Seconds the wave behind the title keeps moving. */
const TITLE_RUNS = 40;
/** How long everyone gets to wave before the cut to the water. */
const WON = 3;
/** Seconds of fireworks behind the offer before the picture holds still. */
const PARTY = 30;
const BEACH = ROOMS.length - 1;
const PADDOCK = roomAt("paddock");
/** Where the other horse waits, and where hers starts. */
const MOUNT = 104;
const HERS = 186;
const WATER: RoomId[] = ["zug", "nbk"];
const BANK = roomAt("creditsuisse");
const PIER = roomAt("nbk");
/** Seconds after Pier starts to sink that it comes back as Flipp. */
const TURNS = 1.9;
/** Coins to pick up: column, storey and height above it. They tend to hang
 *  where the jump is worth it. */
const MONEY: Partial<Record<RoomId, [number, number, number][]>> = {
  budapest: [
    [6.2, 1, 26],
    [7.2, 1, 26],
    [9, 0, 24],
    [10, 0, 24],
  ],
  germany: [
    [1.5, 0, 24],
    [2.5, 0, 24],
    [7.6, 1, 66],
    [8.6, 1, 70],
    [9.6, 1, 66],
  ],
  zug: [
    [4.4, 1, 64],
    [5.3, 1, 66],
    [7.4, 1, 64],
  ],
  people: [
    [8, 2, 64],
    [6.4, 2, 68],
    [4.8, 2, 68],
    [3.2, 2, 64],
  ],
  eth: [
    [6, 2, 64],
    [7.2, 2, 68],
    [8.4, 2, 64],
    [5.6, 1, 64],
    [6.4, 1, 64],
  ],
  hungary: [
    [7, 2, 64],
    [5.6, 2, 70],
    [4.2, 2, 64],
    [2.8, 2, 70],
  ],
  brandis: [
    [4.4, 0, 48],
    [3, 0, 54],
    [1.6, 0, 40],
    [9, 1, 66],
    [10.2, 1, 66],
  ],
  creditsuisse: [
    [6, 0, 24],
    [5, 0, 24],
    [3.5, 0, 24],
    [2.5, 0, 24],
    [10.5, 1, 26],
  ],
  avaloq: [3.4, 4.2, 5, 5.8, 6.6, 7.4, 8.2].map((col, i) => [
    col,
    1,
    24 + (i % 3) * 9,
  ]),
  nbk: [
    [4, 1, 64],
    [5.6, 1, 26],
    [7.6, 1, 64],
    [6.5, 1, 26],
  ],
  pythagoras: [
    [8, 2, 66],
    [6.4, 2, 70],
    [4.8, 2, 66],
    [4.6, 1, 66],
    [6, 1, 66],
    [9.6, 0, 26],
  ],
  mco: [
    [9.2, 2, 26],
    [7.3, 2, 26],
    [6, 2, 64],
    [3.4, 1, 64],
    [6.6, 0, 26],
    [7.8, 0, 26],
  ],
  motif: [
    [3.4, 1, 64],
    [5, 1, 72],
    [6.8, 1, 64],
  ],
  baubiber: [
    [9, 2, 26],
    [7.8, 2, 26],
    [6.2, 2, 26],
    [5, 2, 26],
  ],
  wondr: [
    [2, 1, 64],
    [3.4, 1, 64],
    [4.8, 1, 64],
  ],
  paddock: [
    [4, 1, 72],
    [6, 1, 64],
    [8, 1, 72],
    [10, 1, 64],
  ],
};
const COINS = Object.entries(MONEY).flatMap(([id, places]) =>
  places.map(([col, row, up], i) => ({
    box: i === places.length - 1,
    room: id as RoomId,
    x: leftOf(roomAt(id as RoomId)) + (col + 0.5) * TILE,
    y: FLOOR[row] - up,
  })),
);
/** Seconds the gate at the bank stays up. */
const GATE = 8;

/** How I look on the way: a kid in Budapest, a beard by the first job, and a
 *  jacket for the bank and for clients. */
const LOOKS: Partial<Record<RoomId, pose.Look>> = {
  budapest: { ...pose.andras, beard: false, scale: 0.68 },
  germany: { ...pose.andras, beard: false, scale: 0.78 },
  zug: { ...pose.andras, beard: false, scale: 0.88 },
  people: { ...pose.andras, beard: false, scale: 0.94 },
  eth: { ...pose.andras, beard: false },
  hungary: { ...pose.andras, beard: false },
  creditsuisse: pose.suited,
  wondr: pose.suited,
};
/** From one screen to the one above it. The storeys line up. */
const SCREEN = STOREY * 3;
/** Pictures that a chapter can be opened with. */
export type Stop = RoomId | "surf";
/** How far a fighter comes out to meet you. */
const CHARGE = 40;

export type Result = {
  seconds: number;
  surf: number;
  /** From everything on the way there, and for being quick about it. */
  points: number;
  bonus: number;
  secrets: number;
  of: number;
  treasures: number;
  /** Started somewhere along the way, so it doesn't count for the table. */
  jumped: boolean;
};
const FOUND = "andras-game-found";
/** Everybody's fingers still know this one. */
const CODE: Key[] = [
  "up",
  "up",
  "act",
  "act",
  "left",
  "right",
  "left",
  "right",
];

export function createGame({
  canvas,
  say,
  synth,
  button,
  onRoom,
  onWin,
}: {
  canvas: HTMLCanvasElement;
  say: (text: string, link?: Link) => void;
  synth: Synth;
  /** What the player presses to do something, in capitals. */
  button: () => string;
  onRoom: (title: string, place: string, chapter?: number) => void;
  onWin: (result: Result) => void;
}) {
  const ctx = canvas.getContext("2d", { alpha: false }) as Ctx;
  const scenery = paintRooms();
  const surf = createSurf(synth, say);
  const pidgy = createPidgy();
  const ride = createRide(synth, say);
  const finale = createFinale(synth, scenery[BEACH]);
  const keys: Record<Key, boolean> = {
    left: false,
    right: false,
    up: false,
    act: false,
  };
  const pressed: Record<"up" | "act", boolean> = { up: false, act: false };
  const hazards = createHazards();

  let jumpUntil = 0;
  let leftEdge = -1;
  let chainUntil = 0;
  const gifts = new Set<RoomId>();
  let magnetUntil = 0;
  let springReady = 0;
  let chain = 0;
  function releaseKeys() {
    for (const key of Object.keys(keys) as Key[]) keys[key] = false;
    pressed.up = pressed.act = false;
    jumpUntil = 0;
  }

  const start = { x: TILE * 1.6, y: FLOOR[1] };
  const p = {
    ...start,
    vx: 0,
    vy: 0,
    dir: 1 as 1 | -1,
    mode: "ground" as Mode,
    t: 0,
    phase: 0,
    hp: 3,
    fell: FLOOR[1],
    /** In the air because he jumped, not because he ran off the edge. */
    leapt: false,
    from: { x: 0, y: 0 },
    to: { x: 0, y: 0 },
  };
  const foes = THINGS.filter((thing) => thing.foe).map((thing) => ({
    thing,
    foe: thing.foe as NonNullable<Thing["foe"]>,
    x: thing.x,
    blocks: 0,
    hp: thing.foe?.hits.length ?? 0,
    t: 0,
    /** It blocks while it's on guard, and is wide open once you parry. */
    mode: "wait" as
      | "wait"
      | "wind"
      | "hit"
      | "hurt"
      | "guard"
      | "open"
      | "gone",
  }));
  const drunk = new Set<Thing>();
  const gone = new Set<number>();
  const shaking = new Map<number, number>();
  const falling: { col: number; y: number; vy: number }[] = [];
  const ghosts: {
    x: number;
    y: number;
    dir: 1 | -1;
    stance: pose.Pose;
    t: number;
  }[] = [];
  let debris: Debris[] = [];
  const horse = { x: 0, up: 0, vy: 0, speed: 0, phase: 0 };
  let gate = 0;
  let gateOpen = false;
  /** Credit Suisse, once you're past the dinosaur. */
  let extinct = false;
  /** When the client signed. */
  let signed = 0;
  /** How far along the room's own route you are. */
  let leg = 0;
  /** When he last went anywhere. */
  let moved = 0;
  /** When he was last told that a side is shut. */
  let told = -99;
  /** Asked for a little early: it lands when the two of you are close. */
  let raised: { five: Five; until: number } | null = null;
  const caught = new Set<(typeof COINS)[number]>();
  /** When each high five landed last, and how many there were. */
  const fives = new Map<Five, number>();
  const fived = new Map<Five, number>();
  /** How often each thing in a room has been done, and when last. */
  const done: Partial<
    Record<SpotId | GadgetId, { times: number; at: number }>
  > = {};
  const ball = { x: BALL, y: FLOOR[1], vx: 0, vy: 0, turn: 0, lost: 0 };
  /** What's within reach right now. */
  let spot: Doable | null = null;
  let gesture: { kind: "five" | "hug" | "kick" | "cheer"; until: number } = {
    kind: "five",
    until: 0,
  };
  /** Where he steps to, to make room for what he just used. */
  let aside: number | null = null;
  /** When he last used something. */
  let tried = -99;
  /** Somebody you touched: he walks over and says hello. */
  let errand: { what: Doable; x: number } | null = null;
  /** People who were waved at from too far away. */
  const waved = new Map<Five, number>();
  const hearts: { x: number; y: number; t: number }[] = [];
  let points = 0;
  /** How often each thing has been done, for its points. */
  const counted = new Map<unknown, number>();
  const floats: { text: string; x: number; y: number; t: number }[] = [];
  /** A life in under five minutes earns something for every second left. */
  const hurry = () => Math.max(0, Math.round(300 - elapsed)) * 10;
  /** When each secret was found. They stay found when you play again. */
  const secrets = new Map<Secret, number>();
  /** The ones this run has had already. */
  const used = new Set<Secret>();
  /** What they're doing to you, and until when. */
  const powers = new Map<SecretId, number>();
  const has = (id: SecretId) => (powers.get(id) ?? -1) > clock;
  /** Treasures, and when they were opened. These stay found as well. */
  const treasures = new Map<Treasure, number>();
  const opened = new Set<Treasure>();
  const knocks = new Map<Treasure, number>();
  // What was found on an earlier visit.
  try {
    const { secrets: ids = [], treasures: rooms = [] } = JSON.parse(
      localStorage.getItem(FOUND) ?? "{}",
    ) as { secrets?: string[]; treasures?: string[] };
    for (const secret of SECRETS)
      if (ids.includes(secret.id)) secrets.set(secret, -99);
    for (const treasure of TREASURES)
      if (rooms.includes(treasure.room)) treasures.set(treasure, -99);
  } catch {}
  function remember() {
    try {
      localStorage.setItem(
        FOUND,
        JSON.stringify({
          secrets: [...secrets.keys()].map(({ id }) => id),
          treasures: [...treasures.keys()].map(({ room }) => room),
        }),
      );
    } catch {}
  }
  /** Nothing hurts before this. */
  let safe = 0;
  /** He blinks until then, after a knock. */
  let dazed = 0;
  /** Lives lost in this room. It gets a little easier after a few. */
  let lost = 0;
  /** Times through so far. Every one is faster than the last. */
  let lap = 0;
  /** Steering with a hand in the air takes longer. */
  let gentle = false;
  let jumped = false;
  /** When the gate comes down again. */
  let shuts = 0;
  /** How long you've been looking at a shut gate. */
  let stuck = 0;
  let typed: Key[] = [];
  let clock = 0;
  let elapsed = 0;
  let entered = 0;
  let room = -1;
  let near: Thing | null = null;
  /** A sign that had to wait its turn behind something to do. */
  let unread: Thing | null = null;
  let checkpoint = { ...start };
  let flash = 0;
  let flashColour = "#ffffff";
  let shake = 0;
  let freeze = 0;
  let wipe = 0;
  /** Revs, 0 to 1. Moving builds them, standing still loses them. */
  let rpm = 0;
  let view = ROOM;
  /** Shown very small, so the lettering and the bar below double in size. */
  let small = false;
  let high = VIEW_H;
  let camera = 0;
  /** How far the camera looks ahead of him. It takes a moment to turn. */
  let pan = 14;
  let phase: "title" | "run" | "ride" | "surf" | "finale" | "done" = "title";
  let running = false;
  let last = 0;
  let spare = 0;
  let lastFoot = 0;
  let struck = 0;
  /** This strike was one on purpose, not the tenth in a row. */
  let fresh = false;
  /** Thrown back off a block, and open to the answer. */
  let exposed = false;

  const solid = (row: number, col: number) =>
    isFloor(tileAt(row, col)) && !(tileAt(row, col) === "l" && gone.has(col));
  const wall = (row: number, col: number) =>
    tileAt(row, col) === "#" || (tileAt(row, col) === "g" && gate < 0.75);
  const colOf = (x: number) => Math.floor(x / TILE);
  const rowOf = (y: number) =>
    Math.max(0, Math.min(2, Math.ceil((y - FLOOR[0]) / 63 - 0.001)));
  /** What's there, including the storey above the ceiling and the one below the
   *  floor, where a room has a way through. */
  function storey(row: number, col: number) {
    if (row >= 0 && row <= 2) return tileAt(row, col);
    const to = beyond(roomOf(col), row < 0 ? "up" : "down");
    return to === undefined
      ? "."
      : tileAt(
          row < 0 ? row + 3 : row - 3,
          col - firstOf(roomOf(col)) + firstOf(roomOf(col) + to),
        );
  }
  /** Which way along the list of rooms that is: on, or back where you came
   *  from. */
  function beyond(from: number, way: "up" | "down") {
    if (ROOMS[from]?.exit?.way === way) return 1;
    const back = way === "up" ? "down" : "up";
    if (ROOMS[from - 1]?.exit?.way === back) return -1;
    return undefined;
  }
  /** Whether the right side of a room is open on this storey. The left never
   *  is: a life only goes on. */
  function open(from: number, row: number) {
    const exit = ROOMS[from]?.exit;
    return exit?.way === "right" && exit.row === row;
  }
  /** Through the ceiling or the floor, into the next picture. */
  function flip(way: "up" | "down") {
    const to = beyond(roomOf(colOf(p.x)), way);
    if (to === undefined) return false;
    const dy = way === "up" ? SCREEN : -SCREEN;
    const from = roomOf(colOf(p.x));
    p.x += leftOf(from + to) - leftOf(from);
    p.y += dy;
    p.fell += dy;
    ghosts.length = 0;
    debris = [];
    return true;
  }
  const redline = () => rpm > 0.82;

  const enter = (mode: Mode) => {
    p.mode = mode;
    p.t = 0;
  };
  const linkOf = (thing: Thing) =>
    thing.href
      ? { href: thing.href, label: thing.link ?? "Read it" }
      : undefined;

  const opens = (thing: Thing | null) =>
    thing?.kind === "door" || thing?.kind === "sign";

  function hurt(text: string, push: number) {
    p.hp--;
    safe = clock + 1.3;
    dazed = safe;
    exposed = false;
    rpm *= 0.4;
    flash = 0.16;
    shake = 0.3;
    freeze = 0.07;
    flashColour = "#ff3b3b";
    synth.sweep(320, 70, 0.28, 0.3);
    say(text);
    if (p.hp <= 0) {
      p.hp = 3;
      p.x = checkpoint.x;
      p.y = checkpoint.y;
      p.vx = 0;
      p.vy = 0;
      enter("ground");
      say(`${text} Again.`);
      leg = 0;
      lost++;
      safe = clock + 1.6;
      if (room >= 0) hazards.enter(ROOMS[room].id);
      return;
    }
    // In the air he keeps falling, only the other way.
    if (p.mode === "air") {
      p.vx = push * 90;
      p.vy = Math.max(p.vy, -40);
      p.leapt = false;
      return;
    }
    p.vx = push * 105;
    enter("hurt");
  }

  function climbTo(row: number, col: number, dir: 1 | -1) {
    const edge = dir > 0 ? col * TILE : (col + 1) * TILE;
    p.dir = dir;
    p.vx = 0;
    p.vy = 0;
    p.from = { x: p.x, y: p.y };
    p.to = { x: edge + dir * 9, y: FLOOR[0] + row * STOREY };
    enter("climb");
    synth.hiss(0.08, 0.06, 2500);
  }

  /** Pulls himself up onto the storey above, if there's an edge to grab.
   *  Running, only what's straight ahead counts. */
  function ledge(ahead = false): boolean {
    const row = rowOf(p.y);
    const col = colOf(p.x);
    // The way out through the ceiling is never where you'd want to leap.
    const ways = ahead && row > 0 ? [p.dir] : [p.dir, -p.dir as 1 | -1];
    for (const dir of ways) {
      const target = col + dir;
      if (roomOf(target) !== roomOf(col)) continue;
      const above = storey(row - 1, target);
      const over = storey(row - 1, col);
      if (isFloor(above) && above !== "g" && !isFloor(over) && over !== "#") {
        climbTo(row - 1, target, dir);
        return true;
      }
    }
    return false;
  }

  function shut(x: number) {
    const to = step()?.[2];
    if (clock - told < 4) return;
    const edge = leftOf(room + 1) - TILE - 12;
    if (x < edge && tileAt(rowOf(p.y), colOf(x + 9)) !== "#") return;
    if (to !== "up" && to !== "left" && to !== "down") return;
    told = clock;
    say(
      {
        up: "No way through here. Climb up at the arrow.",
        left: "No way through here. The arrow points back left.",
        down: "No way through here. Drop down at the arrow.",
      }[to],
    );
  }

  function moveX(extra = 0) {
    let next = p.x + (p.vx + extra) * STEP;
    const row = rowOf(p.y);
    const side = Math.sign(p.vx + extra);
    if (side && wall(row, colOf(next + side * 7))) {
      next = p.x;
      p.vx = 0;
    }
    const here = roomOf(colOf(p.x));
    if (next < leftOf(here) + 6)
      next = Math.max(next, Math.min(p.x, leftOf(here) + 6));
    if (next > leftOf(here + 1) - 6 && !open(here, row))
      next = Math.min(next, Math.max(p.x, leftOf(here + 1) - 6));
    for (const { mode, thing, x } of foes) {
      const stop = x - 24;
      if (mode !== "gone" && row === thing.row && p.x < x && next > stop) {
        next = Math.min(p.x, stop);
      }
    }
    // Pushing where there's no way on: say where there is one.
    if (side > 0 && next === p.x && p.mode === "ground") shut(next);
    if (next === p.x) p.vx = 0;
    p.x = Math.max(10, Math.min(WORLD_W - 12, next));
  }

  function dust(count: number, colour: string) {
    for (let i = 0; i < count; i++) {
      debris.push({
        x: p.x - p.dir * 5 + (Math.random() - 0.5) * 8,
        y: p.y - 1,
        vx: -p.dir * Math.random() * 40 + (Math.random() - 0.5) * 30,
        vy: -Math.random() * 34,
        colour,
        weight: 0.12,
        life: 0.25 + Math.random() * 0.25,
      });
    }
  }

  function land(row: number) {
    const drop = FLOOR[row] - p.fell;
    p.y = FLOOR[row];
    p.vy = 0;
    synth.sweep(120, 50, 0.08, 0.22);
    dust(8, themeAt(colOf(p.x)).top);
    if (drop > 40) {
      p.vx = 0;
      shake = 0.14;
      enter("land");
    } else enter("ground");
  }

  function ground() {
    let way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (way || pressed.up || pressed.act) errand = null;
    if (errand) {
      const to = errand.what === "ball" ? leftOf(room) + ball.x - 12 : errand.x;
      if (Math.abs(to - p.x) < 5) {
        const { what } = errand;
        errand = null;
        p.vx = 0;
        if (what !== "ball" || Math.abs(ball.x - (p.x - leftOf(room))) < 22)
          meet(what);
        return;
      }
      way = Math.sign(to - p.x);
    }
    const goal = way * RUN * (1 + rpm * 0.5);
    p.vx += Math.max(-10, Math.min(10, goal - p.vx));
    if (way) p.dir = way as 1 | -1;
    const moving = Math.abs(p.vx) > 60;
    const before = redline();
    rpm = Math.max(0, Math.min(1, rpm + (moving ? 0.24 : -0.4) * STEP));
    if (!before && redline()) synth.sweep(180, 900, 0.35, 0.12);

    const tileHere = tileAt(rowOf(p.y), colOf(p.x));
    moveX(tileHere === "m" ? 58 : 0);
    p.phase += (Math.abs(p.vx) / RUN) * STEP * 1.85;
    const foot = Math.floor(p.phase * 2);
    if (foot !== lastFoot && Math.abs(p.vx) > 30) {
      synth.hiss(0.025, 0.05, 3200);
      dust(
        redline() ? 4 : 1,
        redline() ? "#ffd23f" : themeAt(colOf(p.x)).light,
      );
    }
    lastFoot = foot;

    const row = rowOf(p.y);
    const col = colOf(p.x);
    if (!solid(row, col)) {
      leftEdge = clock;
      p.fell = p.y;
      // Over water he always reaches for the other side. Elsewhere, running
      // off an edge is how you go down.
      p.leapt = WATER.includes(ROOMS[room]?.id);
      enter("air");
      return;
    }
    const tile = tileAt(row, col);
    if (tile === "l" && !shaking.has(col)) {
      shaking.set(col, 0.42);
      synth.hiss(0.2, 0.12, 900);
    }
    if (tile === "b" && !gateOpen) {
      gateOpen = true;
      shuts = clock + GATE / pace();
      synth.sweep(60, 160, 0.8, 0.2);
      say("A pressure plate. The gate is up, but not for long. Run!");
    }
    if (tile === "s" && Math.abs(p.x - (col + 0.5) * TILE) < 11) {
      hurt("Spikes. Jump them.", -p.dir);
      return;
    }
    if (tile === "f" && Math.abs(p.x - (col + 0.5) * TILE) < 7) {
      hurt("She cleared that one.", -p.dir);
      return;
    }
    if (pressed.up) {
      p.fell = p.y;
      p.leapt = true;
      if (Math.abs(p.vx) > 50 && ledge(true)) return;
      if (Math.abs(p.vx) > 50) {
        p.vx = p.dir * LEAP * (1 + rpm * 0.3);
        p.vy = JUMP;
        enter("air");
        dust(6, themeAt(col).top);
        synth.sweep(180, 360, 0.12, 0.12);
      } else if (!ledge()) {
        p.vy = JUMP * 0.8;
        enter("air");
      }
      return;
    }
    if (aside !== null) {
      if (keys.left || keys.right || Math.abs(aside - p.x) < 0.5) aside = null;
      else p.x += (aside - p.x) * 0.2;
    }
    if (raised) {
      const { five, until } = raised;
      const gap = Math.abs(five.x + leftOf(room) - p.x);
      if (gap < 17 || clock > until) {
        raised = null;
        meet(five);
        return;
      }
    }
    // With his hand already out, pressing again doesn't make it a punch.
    if (pressed.act && !raised) {
      if (spot) reach(spot);
      else act();
    }
  }

  /** Does it, or gets close enough first: he walks up if he's standing, and
   *  holds his hand out for a moment if he's running. */
  function reach(what: Doable) {
    if (typeof what !== "object") {
      meet(what);
      return;
    }
    const x = what.x + leftOf(room);
    if (Math.abs(x - p.x) < 20) meet(what);
    else if (Math.abs(p.vx) < 30) errand = { what, x: beside(x, p.x > x) };
    else raised = { five: what, until: clock + 0.3 };
  }

  const times = (id: SpotId | GadgetId) => done[id]?.times ?? 0;
  const since = (id: SpotId | GadgetId) => clock - (done[id]?.at ?? -99);

  function love(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++)
      hearts.push({
        x: x + (Math.random() - 0.5) * count * 5,
        y: y + (Math.random() - 0.5) * count * 2,
        t: -i * 0.07,
      });
  }

  /** Where to stand for a high five: right or left of them, but never in a
   *  wall, over the edge or in the next room. */
  function beside(x: number, right: boolean) {
    const row = rowOf(p.y);
    const spots = right ? [x + 14, x - 14] : [x - 14, x + 14];
    const stands = (at: number) =>
      [-6, 0, 6].every((dx) => {
        const col = colOf(at + dx);
        const here = roomOf(col) === room;
        return here && solid(row, col) && !wall(row, col);
      });
    return spots.find(stands) ?? p.x;
  }

  /** Does whatever there is to do here. He keeps running unless it takes two
   *  to sit down. */
  function meet(what: Doable) {
    const show = (kind: typeof gesture.kind, length: number) => {
      gesture = { kind, until: clock + length };
    };
    if (typeof what === "object") {
      fived.set(what, clock);
      fives.set(what, (fives.get(what) ?? 0) + 1);
      show("five", 0.3);
      const x = what.x + leftOf(roomAt(what.room));
      // Standing still, face each other. Mid-run, just slap it.
      if (Math.abs(p.vx) < 30) {
        p.x = beside(x, p.x > x + 6);
        p.dir = p.x > x ? -1 : 1;
      }
      burst((p.x + x) / 2, p.y - 40, ["#ffffff", "#ffd23f"], 12);
      synth.hiss(0.05, 0.3, 1800);
      award(what, 100);
      const met = [...fived.keys()].filter(({ room }) => room === what.room);
      synth.jingle([74 + met.length, 81 + met.length], 0.05);
      if (what.name === "Dori") {
        show("hug", 0.8);
        p.vx = 0;
        love((p.x + x) / 2, p.y - 44, 7);
        say("Dori, the love of my life.");
        return;
      }
      if (
        what.room === "people" &&
        met.length === FRIENDS &&
        fives.get(what) === 1
      ) {
        for (const five of met)
          burst(
            five.x + leftOf(roomAt("people")),
            p.y - 50,
            ["#ffd23f", "#e0457b", "#19b5a5", "#ffffff"],
            22,
          );
        synth.jingle([62, 66, 69, 74, 78, 81, 86], 0.07);
        say(`All ${FRIENDS}. They're like family.`);
      } else if (what.room === "tamarin") {
        const all = pose.islanders.length;
        say(`High five, ${what.name}! ${met.length} of ${all} Sunset Duckies.`);
        if (met.length === all && fives.get(what) === 1) {
          award("duckies", 800);
          burst(x, p.y - 40, ["#ffbd38", "#fff6e0", "#f86856"], 40);
          say("All the Sunset Duckies! See you on the wave.");
        }
      } else if (what.room === "baubiber") {
        const family = met.filter(({ name }) => name !== "Dori").length;
        const all = pose.onodys.length;
        say(
          family === all
            ? "The whole Onody family. Dori's side."
            : `High five, ${what.name}. ${family} of ${all} Onodys.`,
        );
      } else if (what.room === "people")
        say(`High five, ${what.name}. ${met.length} of ${FRIENDS}.`);
      else say(what.name ? `High five, ${what.name}.` : "High five.");
      return;
    }
    if (what === "ball") {
      show("kick", 0.22);
      const way = ball.x < p.x - 5 ? -1 : 1;
      p.dir = way;
      // Two reach the goal: a high one to the gap, then a low one across it.
      const shot = way > 0 && ball.x > 205;
      ball.vx = way * (shot ? 205 : 135);
      ball.vy = shot ? -150 : -215;
      synth.sweep(190, 70, 0.1, 0.3);
      return;
    }
    if (what === "mount") {
      phase = "ride";
      wipe = 0.5;
      p.vx = 0;
      ride.begin();
      return;
    }
    if (what === "cheer") {
      show("cheer", 0.7);
      if (horse.up === 0) horse.vy = 112;
      award(what, 100);
      love(horse.x, FLOOR[1] - 62, 3);
      synth.jingle([74, 78, 81], 0.06);
      say("She heard me.");
      return;
    }
    const gadget = gadgetOf(what);
    if (gadget) {
      use(gadget);
      return;
    }
    const prize = SECRETS.find(({ id }) => what === `take ${id}`);
    if (prize) {
      tried = clock;
      find(prize);
      if (p.y - prize.y < 30) return;
      // Up there, so he jumps for it.
      p.fell = p.y;
      p.vy = JUMP * 0.8;
      enter("air");
      return;
    }
    const n = times(what as SpotId);
    done[what as SpotId] = { times: n + 1, at: clock };
    if (what !== "table") award(what, what === "pile" ? 50 : 150);
    if (what === "apuja" || what === "edesanya") {
      const [at, name] =
        what === "apuja"
          ? ([46, "Apuja"] as const)
          : ([262, "Édesanya"] as const);
      show("hug", 0.8);
      p.vx = 0;
      p.x = leftOf(roomAt("zug")) + at;
      p.dir = 1;
      love(p.x + 10, FLOOR[1] - 48, 7);
      synth.jingle([69, 74, 78], 0.1);
      say(`Szia, ${name}.`);
    } else if (what === "robot") {
      synth.jingle([93, 86, 98], 0.05);
      say(ROBOT[n % ROBOT.length]);
    } else if (what === "wake") {
      synth.sweep(90, 45, 0.5, 0.3);
      shake = 0.12;
      say(WOKEN[Math.min(n, WOKEN.length - 1)]);
    } else if (what === "pile") {
      const x = leftOf(BEACH) + 176;
      if (n < PILED.length) {
        synth.jingle([69 + n * 4, 74 + n * 4], 0.05);
        say(PILED[n]);
      } else {
        done.pile = { times: 0, at: clock };
        shake = 0.4;
        for (let i = 0; i < 5; i++)
          burst(
            x + (Math.random() - 0.5) * 30,
            FLOOR[1] - 20 - i * 16,
            ["#ff7a2b", "#19b5a5", "#e0457b", "#ffd23f", "#fff6e0"],
            24,
          );
        synth.hiss(0.4, 0.3, 700);
        say("It didn't hold. We start again.");
      }
    } else {
      // The table: the first press sits down, the rest clink.
      done.table = { times: n, at: -99 };
      p.x = leftOf(roomAt("hungary")) + SEAT;
      p.vx = 0;
      p.dir = -1;
      enter("sit");
      say("Space to clink glasses.");
    }
  }

  /** Next to it instead of in front of it, so you can see what it does. */
  function stepAside({ box: [from, , to] }: Gadget, x: number) {
    if (to - from > 52) return null;
    const left = leftOf(room);
    const row = rowOf(p.y);
    const sides = [left + from - 7, left + to + 7];
    if (p.x > x) sides.reverse();
    const stands = (at: number) =>
      [-6, 0, 6].every((dx) => {
        const col = colOf(at + dx);
        return roomOf(col) === room && "=m".includes(tileAt(row, col));
      });
    return sides.find(stands) ?? null;
  }

  /** Whatever it is, it does its thing. */
  function use(gadget: Gadget) {
    const { id, lines, puff } = gadget;
    const left = leftOf(room);
    const n = times(id);
    done[id] = { times: n + 1, at: clock };
    tried = clock;
    const x = left + (gadget.box[0] + gadget.box[2]) / 2;
    if (Math.abs(p.vx) < 30 && Math.abs(x - p.x) < 40) {
      gesture = { kind: "five", until: clock + 0.22 };
      aside = stepAside(gadget, x);
      const from = aside ?? p.x;
      if (Math.abs(x - from) > 4) p.dir = x > from ? 1 : -1;
    }
    hear(synth, gadget.sound);
    if (puff) burst(left + puff[0], puff[1], puff[2], puff[3]);
    award(id, 30);
    const line = lines[n % lines.length];
    const rest = GADGETS.filter(({ room }) => room === gadget.room);
    if (n || rest.some((one) => !times(one.id))) {
      say(line);
      return;
    }
    // The last one in this room.
    award(`${gadget.room} gadgets`, 200);
    synth.jingle([74, 78, 81, 86], 0.08);
    say(`${line} That's everything in here.`);
  }

  /** Level ground all the way there. */
  function clear(x: number) {
    const [from, to] = [colOf(p.x), colOf(x)].sort((a, b) => a - b);
    for (let col = from; col <= to; col++)
      if (!solid(1, col) || wall(1, col) || "sf".includes(tileAt(1, col)))
        return false;
    return rowOf(p.y) === 1;
  }

  const foundAt = (id: SecretId) => {
    const at = secrets.get(SECRETS.find((s) => s.id === id) as Secret);
    return at === undefined ? undefined : clock - at;
  };
  const party = (id: SecretId) => (foundAt(id) ?? 99) < PARTY_TIME;
  /** Points, floating up from where you got them. Doing the same thing again
   *  is worth a little, a few times over. */
  function award(what: unknown, worth: number, x = p.x, y = p.y - 50) {
    const n = (counted.get(what) ?? 0) + 1;
    counted.set(what, n);
    const got = n === 1 ? worth : n < 7 ? 10 : 0;
    if (!got) return;
    points += got;
    // Several at once don't lie on top of each other.
    const busy = floats.filter((f) => f.t < 0.4).length;
    floats.push({ text: `+${got}`, x, y: y - busy * 8, t: 0 });
  }

  function find(secret: Secret) {
    award(secret, 250);
    used.add(secret);
    tried = clock;
    const lasts = POWERS[secret.id];
    if (lasts) {
      powers.set(secret.id, clock + lasts);
      if (secret.id === "bluescreen") {
        freeze = lasts;
        synth.sweep(90, 88, 0.6, 0.3);
      }
    }
    if (!secrets.has(secret)) {
      secrets.set(secret, clock);
      remember();
      synth.jingle([81, 86, 90, 93, 98], 0.06);
    } else {
      // Found before. Once more for the fun of it.
      if (clock - (secrets.get(secret) ?? 0) < 1) return;
      secrets.set(secret, clock);
      synth.jingle([86, 93], 0.06);
    }
    if (secret.x > 0)
      burst(
        leftOf(room) + secret.x,
        secret.y - 8,
        ["#ffd23f", "#ffffff", "#ff8fc0"],
        20,
      );
    say(`${secret.text} Secret ${secrets.size} of ${SECRETS.length}.`);
  }
  /** Bumping into one is enough, the first time. */
  function stumble() {
    const x = p.x - leftOf(room);
    for (const secret of SECRETS) {
      if (secret.room !== ROOMS[room]?.id || secret.far) continue;
      if (secret.id === "mouse" || used.has(secret)) continue;
      const [w, h] = sizeOf(secret);
      if (Math.abs(x - secret.x) > w / 2 + 10) continue;
      if (p.y - 48 < secret.y && p.y > secret.y - h) find(secret);
    }
    // Stand in front of the gate for long enough and help arrives.
    if (room !== BANK || gateOpen) return;
    stuck = rowOf(p.y) === 1 && x > 236 ? stuck + STEP : 0;
    if (stuck < 5) return;
    find(SECRETS.find(({ id }) => id === "mouse") as Secret);
    gateOpen = true;
    shuts = Number.POSITIVE_INFINITY;
    synth.sweep(60, 160, 0.8, 0.2);
  }

  /** How fast everything comes at you. */
  function pace() {
    const mercy = lost > 3 ? 0.6 : lost > 1 ? 0.8 : 1;
    return Math.min(1.6, 1 + lap * 0.2) * mercy * (gentle ? 0.7 : 1);
  }

  /** The gate comes down again, with a few ticks to warn you. */
  function timeGate() {
    if (!gateOpen) {
      gate = Math.max(0, gate - STEP * 0.8);
      return;
    }
    gate = Math.min(1, gate + STEP * 1.3);
    const left = shuts - clock;
    if (left > 0) {
      if (left < 3 && Math.floor(left * 2) !== Math.floor((left + STEP) * 2))
        synth.hiss(0.03, 0.16, 5200);
      return;
    }
    // Not on his head.
    if (Math.abs(p.x - leftOf(BANK) - 9.5 * TILE) < TILE) return;
    gateOpen = false;
    if (room !== BANK || p.x > leftOf(BANK) + 9.5 * TILE) return;
    leg = 0;
    synth.sweep(160, 50, 0.6, 0.25);
    say("The gate is down again. Back to the plate.");
  }

  /** Runs whatever is in the way here, and into it. */
  function face() {
    const x = p.x - leftOf(room);
    hazards.step(STEP * pace() * (has("redpill") ? 0.35 : 1), x);
    if (clock < safe || !["ground", "air", "land", "strike"].includes(p.mode))
      return;
    const tall = 44 * (LOOKS[ROOMS[room].id]?.scale ?? 1);
    const bump: Bump | undefined = hazards.hit({ x, y: p.y, tall });
    if (bump) hurt(bump.text, Math.sign(x - bump.x) || -p.dir);
  }

  function unlock(treasure: Treasure) {
    tried = clock;
    const first = !treasures.has(treasure);
    opened.add(treasure);
    treasures.set(treasure, clock);
    remember();
    award(treasure, 500);
    shake = 0.2;
    synth.jingle([74, 78, 81, 86, 90, 93], 0.07);
    burst(
      leftOf(room) + treasure.x,
      FLOOR[treasure.row] - 30,
      ["#19b5a5", "#b8fff0", "#ffd23f", "#ffffff"],
      40,
    );
    const all = treasures.size === TREASURES.length;
    say(
      first && all
        ? `${treasure.text} That's all ${TREASURES.length} treasures. The crown is yours.`
        : `${treasure.text} Treasure ${treasures.size} of ${TREASURES.length}.`,
    );
  }
  const hoard = () =>
    TREASURES.find((one) => one.room === ROOMS[room]?.id && !opened.has(one));
  /** A knock on the wall, or a dig in the ground, if there's anything there. */
  function knock(near = 20) {
    const one = hoard();
    if (!one || one.kind === "air" || rowOf(p.y) !== one.row) return false;
    if (Math.abs(p.x - leftOf(room) - one.x) > near) return false;
    const n = (knocks.get(one) ?? 0) + 1;
    knocks.set(one, n);
    if (n >= KNOCKS) {
      unlock(one);
      return true;
    }
    shake = 0.12;
    burst(
      leftOf(room) + one.x,
      FLOOR[one.row] - (one.kind === "wall" ? 24 : 4),
      ["#8a5638", "#d9a066", "#5a3626"],
      8,
    );
    synth.sweep(150, 60, 0.12, 0.25);
    say(
      one.kind === "wall"
        ? ["That sounded hollow.", "Nearly through."][n - 1]
        : ["Something's under here.", "Nearly there."][n - 1],
    );
    return true;
  }

  type Touched =
    | Doable
    | { hello: number }
    | { secret: Secret }
    | { knock: true };
  /** Who or what is at this point in the room. */
  function under(x: number, y: number): Touched | null {
    const first = someone(x, y);
    if (first) return first;
    // On a phone a tap on the run is a jump, whatever is behind it.
    if (button() === "TAP" && Math.abs(p.vx) > 30) return null;
    const gadget = GADGETS.find(({ room: where, box }) => {
      const [from, top, to, bottom] = box;
      return (
        where === ROOMS[room]?.id && x > from && x < to && y > top && y < bottom
      );
    });
    return gadget?.id ?? null;
  }
  function someone(x: number, y: number): Touched | null {
    const id = ROOMS[room]?.id;
    const up = FLOOR[1] - y;
    if (id === "eth") {
      const dog = 150 + Math.sin(clock * 0.35) * 70;
      if (Math.abs(x - dog) < 24 && Math.abs(y - FLOOR[2] + 14) < 18)
        return "robot";
    }
    const secret = SECRETS.find((s) => {
      if (s.room !== id || s.id === "mouse") return false;
      const [w, h] = sizeOf(s);
      // A finger is bigger than a pill.
      const pad = button() === "TAP" ? 9 : 5;
      return (
        Math.abs(x - s.x) < w / 2 + pad && y > s.y - h - pad && y < s.y + pad
      );
    });
    if (secret) return { secret };
    const one = hoard();
    if (one && one.kind !== "air" && rowOf(p.y) === one.row) {
      const over = FLOOR[one.row] - y;
      if (Math.abs(x - one.x) < 16 && over > -8 && over < 44)
        if (Math.abs(p.x - leftOf(room) - one.x) < 40) return { knock: true };
    }
    if (up < -4 || up > 110) return null;
    if (id === "budapest" && ball.lost <= 0)
      if (Math.abs(x - ball.x) < 10 && Math.abs(y - ball.y + 4) < 12)
        return "ball";
    if (id === "paddock")
      if (Math.abs(x - horse.x + leftOf(room)) < 26 && up < horse.up + 62)
        return "cheer";
    if (id === "paddock" && Math.abs(x - MOUNT) < 24 && up < 44) return "mount";
    const at = SPOTS.find((s) => {
      const [from, to, high] = TOUCH[s.id];
      return s.room === id && x > from && x < to && up < high;
    });
    if (at && !(at.id === "wake" && extinct)) return at.id;
    if (up > 54) return null;
    const by = <T extends { room: RoomId; x: number }>(list: T[]) =>
      list
        .filter((one) => one.room === id && Math.abs(one.x - x) < 18)
        .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    const five = by(FIVES);
    if (five && (id !== "wondr" || (signed && clock - signed > 1.75)))
      return five;
    const other = by(OTHERS);
    return other ? { hello: other.x } : null;
  }

  /** A finger on somebody. True if there was somebody there. */
  function touch(x: number, y: number) {
    const what = under(x, y);
    if (!what) return false;
    if (typeof what === "object" && "secret" in what) {
      find(what.secret);
      return true;
    }
    if (typeof what === "object" && "knock" in what) {
      if (p.mode === "ground") {
        p.vx = 0;
        enter("strike");
        knock(40);
        // This was the knock already.
        p.t = 0.11;
      }
      return true;
    }
    if (typeof what === "object" && "hello" in what) {
      love(leftOf(room) + what.hello, FLOOR[1] - 46, 3);
      synth.jingle([74, 81], 0.06);
      return true;
    }
    if (p.mode === "sit") {
      if (what === "table") pressed.act = true;
      return true;
    }
    if (p.mode !== "ground") return true;
    const gadget = gadgetOf(what);
    if (gadget) {
      if (since(gadget.id) > 0.3) use(gadget);
      return true;
    }
    if (what === "robot" || what === "wake" || what === "pile") {
      if (since(what) > 0.5) meet(what);
      return true;
    }
    if (what === "cheer" || what === spot) {
      meet(what);
      return true;
    }
    const left = leftOf(room);
    const goal =
      typeof what === "object"
        ? beside(left + what.x, p.x - left > what.x + 8) - left
        : what === "ball"
          ? ball.x - 12
          : what === "table"
            ? SEAT
            : what === "mount"
              ? MOUNT
              : (SPOTS.find(({ id }) => id === what)?.x ?? p.x - left);
    if (!keys.left && !keys.right && clear(left + goal)) {
      errand = { what, x: left + goal };
      return true;
    }
    // Too far to walk over, so it's a wave.
    if (typeof what === "object") {
      waved.set(what, clock);
      love(left + what.x, FLOOR[1] - 50, 3);
    } else if (what !== "ball") love(left + x, FLOOR[1] - 46, 3);
    synth.jingle([74, 81], 0.06);
    return true;
  }

  function sitting() {
    if (keys.left || keys.right || pressed.up) {
      enter("ground");
      return;
    }
    if (!pressed.act || since("table") < 0.45) return;
    const n = times("table");
    done.table = { times: n + 1, at: clock };
    award("table", 150);
    const x = leftOf(roomAt("hungary")) + 177;
    burst(x, p.y - 32, ["#ffffff", "#ffd23f"], 6);
    synth.jingle([98, 103], 0.04);
    love(x, p.y - 48, n + 1 >= CLINKS ? 16 : 2 + n * 2);
    if (n + 1 === CLINKS) synth.jingle([62, 66, 69, 74, 78, 81, 86], 0.09);
    if (n < CLINKS) say(CLINKED[n]);
  }

  function roll() {
    if (ball.lost > 0) {
      ball.lost -= STEP;
      if (ball.lost <= 0)
        Object.assign(ball, { x: BALL, y: FLOOR[1] - 60, vx: 0, vy: 0 });
      return;
    }
    const before = ball.y;
    ball.vy += GRAVITY * STEP;
    ball.x += ball.vx * STEP;
    ball.y += ball.vy * STEP;
    ball.turn += (ball.vx * STEP) / 5;
    if (ball.x < 8) {
      ball.x = 8;
      ball.vx = Math.abs(ball.vx) * 0.6;
    }
    const floor = FLOOR[1];
    if (before <= floor && ball.y >= floor && solid(1, colOf(ball.x))) {
      ball.y = floor;
      ball.vy = ball.vy > 60 ? -ball.vy * 0.5 : 0;
      ball.vx *= ball.vy ? 0.45 : 0.9;
    }
    if (ball.x > GOAL + 6) {
      const scored = ball.y > floor - 32;
      ball.lost = 1.2;
      if (!scored) return;
      award("goal", 200, ball.x, floor - 40);
      burst(ball.x, floor - 20, ["#ffffff", "#ffd23f", "#7bd13c"], 60);
      shake = 0.2;
      synth.jingle([74, 78, 81, 86], 0.07);
      say("Goal!");
    } else if (ball.y > FLOOR[2]) {
      // Down the hole. Somebody throws it back up.
      ball.lost = 0.8;
    }
  }

  /** The nearest thing to do from here. People come before things, until
   *  you've said hello. */
  function seek(): Doable | null {
    const prize = within();
    // A secret you haven't had yet beats everything else around it.
    if (prize && !used.has(prize)) return `take ${prize.id}`;
    const who = company();
    const gadget = tool();
    if (!gadget || !who)
      return who ?? gadget?.id ?? (prize ? `take ${prize.id}` : null);
    if (who === "cheer") return gadget.id;
    const x = p.x - leftOf(room);
    const [at, met] =
      typeof who === "object"
        ? [who.x, fived.has(who)]
        : who === "ball" || who === "mount"
          ? [x, false]
          : [
              SPOTS.find(({ id }) => id === who)?.x ?? x,
              times(who as SpotId) > 0,
            ];
    if (!met) return who;
    // Once both have been done, whichever is closer.
    const fresh = !times(gadget.id);
    return fresh || Math.abs(gadget.x - x) < Math.abs(at - x) ? gadget.id : who;
  }

  /** A secret he can reach from here, on the floor or with a jump. The ones
   *  that do something can be had again once they've worn off. */
  function within(): Secret | undefined {
    if (near?.kind === "potion" || raised) return undefined;
    if (foes.some((f) => f.thing === near && f.x - p.x < 60)) return undefined;
    if (button() === "TAP" && Math.abs(p.vx) > 30) return undefined;
    const x = p.x - leftOf(room);
    return SECRETS.find((secret) => {
      if (secret.room !== ROOMS[room]?.id || secret.far) return false;
      if (secret.id === "mouse" || has(secret.id)) return false;
      if (used.has(secret) && !POWERS[secret.id]) return false;
      const up = p.y - secret.y;
      return (
        up > -4 &&
        up < 66 &&
        Math.abs(x - secret.x) < sizeOf(secret)[0] / 2 + 13
      );
    });
  }

  /** Something to use, if he's standing at it. */
  function tool(): Gadget | undefined {
    if (near?.kind === "potion" || raised) return undefined;
    if (foes.some((f) => f.thing === near && f.x - p.x < 60)) return undefined;
    const x = p.x - leftOf(room);
    const row = rowOf(p.y);
    const id = ROOMS[room]?.id;
    // A wall that sounds hollow wants a knock, not a button pressed next to it.
    const one = hoard();
    if (one && one.kind !== "air" && one.row === row)
      if (Math.abs(x - one.x) < 12) return undefined;
    const gadget = GADGETS.filter(
      (g) =>
        g.room === id &&
        g.row === row &&
        Math.abs(g.x - x) <
          Math.max(g.reach ?? 14, Math.min(34, (g.box[2] - g.box[0]) / 2 + 10)),
    ).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (!gadget || since(gadget.id) < 0.4) return undefined;
    // On a phone the same tap jumps and climbs, so it only counts standing
    // still, and only once at the foot of a climb.
    if (button() === "TAP") {
      if (Math.abs(p.vx) > 30) return undefined;
      const climbs = ROOMS[room].route.some(
        ([col, at, way]) =>
          way === "up" && at === row && Math.abs((col + 0.5) * TILE - x) < 20,
      );
      if (climbs && times(gadget.id)) return undefined;
    }
    return gadget;
  }

  /** Whoever is here, and what they're up for. */
  function company(): Doable | null {
    if (rowOf(p.y) !== 1 || near?.kind === "potion" || raised) return null;
    const rival = foes.find((f) => f.thing === near);
    if (rival && rival.x - p.x < 60) return null;
    const id = ROOMS[room]?.id;
    const x = p.x - leftOf(room);
    if (id === "budapest" && !ball.lost && ball.y > FLOOR[1] - 14)
      if (Math.abs(ball.x - x) < 22) return "ball";
    if (id === "paddock" && Math.abs(x - MOUNT) < 24) return "mount";
    if (id === "paddock" && !(near && opens(near))) {
      // Leave the button alone in front of a fence: on a phone it's the jump.
      const col = colOf(p.x);
      if (![0, 1, 2].some((i) => tileAt(1, col + i) === "f")) return "cheer";
    }
    const climbs =
      button() === "TAP" &&
      ROOMS[room]?.route.some(
        ([col, row, way]) =>
          way === "up" && row === 1 && Math.abs((col + 0.5) * TILE - x) < 20,
      );
    // Whoever hasn't had one yet goes first.
    const far = (f: Five) => Math.abs(f.x - x) + (fived.has(f) ? REACH : 0);
    const five = FIVES.filter(
      (f) =>
        f.room === id &&
        Math.abs(f.x - x) < REACH &&
        clock - (fived.get(f) ?? -99) > 0.4 &&
        // Where a tap also means up, once is enough at the foot of a climb.
        !(fived.has(f) && climbs),
    ).sort((a, b) => far(a) - far(b))[0];
    if (five && (id !== "wondr" || (signed && clock - signed > 1.75)))
      return five;
    const at = SPOTS.find((s) => s.room === id && Math.abs(s.x - x) < s.reach);
    if (!at || (at.id === "wake" && extinct)) return null;
    if (since(at.id) < 0.5) return null;
    return at.id;
  }

  function act() {
    const potion = near?.kind === "potion" && !drunk.has(near) ? near : null;
    if (potion) {
      p.vx = 0;
      enter("drink");
      synth.jingle([62, 60, 57], 0.12);
      return;
    }
    p.vx = 0;
    fresh = clock - struck > 0.55;
    struck = clock;
    enter("strike");
    synth.hiss(0.09, 0.14, 4200);
  }

  function air() {
    const way = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    // Give a late swipe six frames after leaving an edge.
    if (pressed.up && clock - leftEdge <= 0.1) {
      leftEdge = -1;
      jumpUntil = 0;
      p.vy = JUMP;
      p.leapt = true;
      synth.sweep(180, 360, 0.12, 0.12);
    }
    const top = LEAP * (1 + rpm * 0.3);
    if (way) p.vx += way * 260 * STEP;
    p.vx = Math.max(-top, Math.min(top, p.vx));
    moveX();
    const before = p.y;
    p.vy = Math.min(330, p.vy + GRAVITY * (has("rocket") ? 0.5 : 1) * STEP);
    p.y += p.vy * STEP;
    const col = colOf(p.x);
    const id = ROOMS[room]?.id;
    const local = p.x - leftOf(room);
    const gift = parcel(id);
    if (
      gift &&
      !gifts.has(id) &&
      p.vy < 0 &&
      p.fell === gift.floor &&
      Math.abs(gift.x - local) < 14 &&
      p.y <= gift.floor - 14
    ) {
      gifts.add(id);
      const x = leftOf(room) + gift.x;
      const y = gift.floor - 56;
      magnetUntil = clock + 6;
      burst(x, y, ["#ff758a", "#ffda42", "#fff"], 30);
      award(`parcel ${id}`, 100, x, y);
      synth.jingle([62, 69, 76], 0.07);
      say("Coin magnet! Six seconds. Go!");
    }
    const spring = crab(id, clock);
    if (
      spring &&
      clock >= springReady &&
      Math.abs(local - spring.x) < 17 &&
      before <= spring.floor - 13 &&
      p.y >= spring.floor - 13
    ) {
      p.y = spring.floor - 13;
      p.fell = spring.floor;
      p.vy = -260;
      p.leapt = true;
      leftEdge = -1;
      jumpUntil = 0;
      springReady = clock + 1.25;
      burst(p.x, p.y, ["#7bffdd", "#fff"], 16);
      award(`spring ${id}`, 150);
      synth.sweep(165, 580, 0.2, 0.15);
      return;
    }
    const one = p.vy < 0 ? hoard() : undefined;
    if (one?.kind === "air" && Math.abs(p.x - leftOf(room) - one.x) < 13) {
      const up = FLOOR[one.row] - p.y;
      if (up > 11 && up < 50) {
        p.vy = 30;
        unlock(one);
      }
    }
    if (p.vy <= 0) return;
    for (let row = 0; row < 3; row++) {
      const floor = FLOOR[row];
      if (before <= floor && p.y >= floor && solid(row, col)) {
        land(row);
        return;
      }
      // Short of the far side? Catch the edge.
      const ahead = colOf(p.x + p.dir * 13);
      if (
        (keys.up || (p.leapt && way === p.dir)) &&
        p.y > floor + 3 &&
        p.y < floor + 44 &&
        ahead !== col &&
        roomOf(ahead) === roomOf(col) &&
        solid(row, ahead) &&
        !solid(row, col) &&
        !wall(row, ahead)
      ) {
        climbTo(row, ahead, p.dir);
        return;
      }
    }
    if (p.y > FLOOR[2] + 12 && flip("down")) return;
    if (p.y > VIEW_H + 40) {
      if (WATER.includes(ROOMS[room]?.id)) {
        synth.hiss(0.4, 0.25, 900);
        say("Lake Zug. It's cold. Again.");
      }
      p.x = checkpoint.x;
      p.y = checkpoint.y;
      p.vy = 0;
      leg = 0;
      safe = clock + 0.8;
      enter("ground");
    }
  }

  function climb() {
    const t = Math.min(1, p.t / (0.95 - rpm * 0.25));
    const hangY = p.to.y + 45;
    const edge = p.to.x - p.dir * 14;
    if (t < 0.25) {
      const k = t / 0.25;
      p.x = p.from.x + (edge - p.from.x) * k;
      p.y = p.from.y + (Math.min(hangY, p.from.y) - p.from.y) * k;
    } else {
      const k = (t - 0.25) / 0.75;
      const from = Math.min(hangY, p.from.y);
      p.y = from + (p.to.y - from) * Math.min(1, k * 1.25);
      p.x = edge + (p.to.x - edge) * Math.max(0, (k - 0.45) / 0.55);
    }
    if (t >= 1) {
      p.x = p.to.x;
      p.y = p.to.y;
      if (p.y < 0) flip("up");
      enter("ground");
    }
  }

  function finishDrink() {
    const potion = near;
    enter("ground");
    if (!potion) return;
    drunk.add(potion);
    award(potion, 100);
    if (potion.lie) {
      hurt(potion.after ?? "", 0);
      if (p.mode === "hurt") say(potion.after ?? "", linkOf(potion));
      return;
    }
    p.hp = Math.min(8, p.hp + 1);
    rpm = 1;
    flash = 0.12;
    flashColour = potion.colour ?? "#ffffff";
    burst(p.x, p.y - 24, [potion.colour ?? "#ffffff", "#ffffff"], 24);
    synth.jingle([74, 78, 81, 86]);
    say(potion.after ?? "", linkOf(potion));
  }

  function strike() {
    // A step into it, unless the swing has already landed.
    if (p.t < 0.12 && near?.kind === "foe") {
      p.vx = p.dir * 75;
      moveX();
      p.vx = 0;
    }
    if (p.t > 0.1 && p.t - STEP <= 0.1) {
      if (near?.kind !== "foe") knock();
      const fire = has("paprika");
      const x = p.x - leftOf(room);
      for (const at of hazards.strike(x, p.y, p.dir, fire ? 90 : 40, fire)) {
        award(`cleared ${room} ${Math.round(clock)}`, 25);
        burst(leftOf(room) + at.x, at.y, ["#ffffff", "#ff5a5a", "#ffd23f"], 14);
        synth.jingle([86, 91], 0.03);
      }
      if (fire) {
        synth.hiss(0.4, 0.3, 700);
        for (let i = 0; i < 46; i++)
          debris.push({
            x: p.x + p.dir * 10,
            y: p.y - 34,
            vx: p.dir * (60 + Math.random() * 190),
            vy: (Math.random() - 0.5) * 60,
            colour: ["#ff3b3b", "#ff8a2b", "#ffd23f", "#fff6c8"][i % 4],
            weight: 0.05,
            life: 0.2 + Math.random() * 0.3,
          });
      }
      for (const f of foes) {
        const reach = f.x - p.x;
        if (f.mode === "gone" || f.mode === "hurt") continue;
        if (reach <= 0 || reach > 46 || p.dir < 0) continue;
        // Swinging at someone who's ready for it gets you nowhere.
        if (f.mode === "wind") continue;
        // A third knock gets through, so stubbornness works too.
        if (f.mode === "guard" && f.blocks < 2) {
          f.blocks++;
          burst(f.x - 14, FLOOR[1] - 26, ["#ffffff", "#ffd23f"], 8);
          synth.jingle([98, 91], 0.03);
          say("Blocked. Wait for the swing.");
          shake = 0.1;
          p.vx = -70;
          exposed = true;
          enter("hurt");
          return;
        }
        const line = f.foe.hits[f.foe.hits.length - f.hp];
        f.hp--;
        award(line, f.hp ? 100 : 500, f.x);
        f.blocks = 0;
        f.mode = "hurt";
        f.t = 0;
        shake = 0.16;
        freeze = 0.08;
        rpm = Math.min(1, rpm + 0.2);
        synth.jingle([86, 91], 0.03);
        const paper = f.foe.look === "prospect";
        burst(
          f.x,
          FLOOR[1] - 24,
          paper ? ["#ffffff", "#ffd23f"] : ["#5b6bc0", "#8f9cf0"],
          14,
        );
        if (f.hp > 0) {
          say(line);
          continue;
        }
        f.mode = "gone";
        if (f.foe.look === "prospect") signed = clock;
        shake = 0.5;
        freeze = 0.18;
        flash = 0.14;
        flashColour = "#ffffff";
        burst(
          f.x,
          FLOOR[1] - 20,
          paper
            ? ["#ffffff", "#ffffff", "#ffd23f", "#7bd13c"]
            : ["#5b6bc0", "#4a58a3", "#dfe4ff", "#ff3b3b"],
          paper ? 130 : 90,
        );
        synth.jingle([62, 66, 69, 74, 78, 81]);
        say(line);
      }
    }
    if (p.t > 0.26) enter("ground");
  }

  /** They come at you, block after every hit they take, then swing back.
   *  Strike as they swing and they're wide open. */
  function updateFoes() {
    for (const f of foes) {
      if (f.mode === "gone") continue;
      f.t += STEP * (has("redpill") ? 0.5 : 1);
      // Every hit it takes makes it quicker, and the client is quicker still.
      const worn =
        (f.foe.hits.length - f.hp) * 0.05 +
        (f.foe.look === "prospect" ? 0.08 : 0);
      const quick = (1 + worn * 2) * Math.max(0.7, pace());
      const gap = f.x - p.x;
      const level = rowOf(p.y) === f.thing.row;
      const close = gap > 0 && gap < 48 && level;
      const next = (mode: typeof f.mode) => {
        f.mode = mode;
        f.t = 0;
      };
      if (f.mode === "wait") {
        const goal =
          level && gap > 0 && gap < 150
            ? Math.max(f.thing.x - CHARGE, p.x + 32)
            : f.thing.x;
        const step = Math.max(-1, Math.min(0.7, goal - f.x));
        f.x += step;
        if (!close) f.t = Math.min(f.t, 0.25);
        else if (f.t > 0.6 / quick) next("wind");
      } else if (f.mode === "wind" && f.t > 0.42 / quick) {
        next("hit");
        synth.hiss(0.09, 0.14, 2600);
        // A jump clears it too.
        if (!close || p.y < FLOOR[f.thing.row] - 14) continue;
        if (p.mode === "strike" && p.t < 0.24 && fresh) {
          next("open");
          freeze = 0.08;
          shake = 0.12;
          burst(f.x - 16, p.y - 28, ["#ffffff", "#ffd23f"], 14);
          synth.jingle([91, 98, 103], 0.03);
          award(`parry ${f.thing.x}`, 100);
          say("Parried. Now.");
        } else if (p.mode !== "hurt" || exposed) hurt(f.foe.taunt, -1);
      } else if (f.mode === "hit" && f.t > 0.3) next("wait");
      else if (f.mode === "hurt" && f.t > 0.3) next("guard");
      else if (f.mode === "guard" && f.t > 0.4) next(close ? "wind" : "wait");
      else if (f.mode === "open" && f.t > 0.9 / quick) next("wait");
    }
  }

  /** She stays a length ahead and takes the fences as they come. */
  function canter() {
    const left = leftOf(PADDOCK);
    const goal = Math.min(left + ROOM - 34, Math.max(left + HERS, p.x + 80));
    const speed = Math.max(0, Math.min(240, (goal - horse.x) * 7));
    horse.speed += (speed - horse.speed) * Math.min(1, STEP * 8);
    horse.x += horse.speed * STEP;
    horse.phase += (horse.speed / 70) * STEP;
    const ahead = colOf(horse.x + 26);
    if (horse.up === 0 && horse.speed > 30 && tileAt(1, ahead) === "f")
      horse.vy = 128;
    horse.vy -= 330 * STEP;
    horse.up = Math.max(0, horse.up + horse.vy * STEP);
    if (horse.up === 0) horse.vy = 0;
  }

  function burst(x: number, y: number, colours: string[], count: number) {
    for (let i = 0; i < count; i++) {
      debris.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 190,
        vy: -Math.random() * 170,
        colour: colours[i % colours.length],
        weight: 1,
        life: 3,
      });
    }
  }

  function look() {
    let found: Thing | null = null;
    let board: Thing | null = null;
    for (const thing of THINGS) {
      if (thing.row !== rowOf(p.y)) continue;
      const reach = { foe: 90, end: 14, sign: 20, door: 13, potion: 13 }[
        thing.kind
      ];
      if (thing.kind === "potion" && drunk.has(thing)) continue;
      if (foes.some((f) => f.thing === thing && f.mode === "gone")) continue;
      const at = foes.find((f) => f.thing === thing)?.x ?? thing.x;
      if (Math.abs(at - p.x) >= reach) continue;
      if (thing.kind === "foe" && p.x > at) continue;
      if (thing.kind === "sign") board = thing;
      else found = thing;
    }
    // Anything you can touch comes before something to read.
    // Running in, let the room's own line stand for a moment first.
    if (clock - entered > 1.4 || Math.abs(p.vx) < 30) found ??= board;
    const was = spot;
    if (found === near) {
      spot = seek();
      if (spot && spot !== was) invite();
      if (unread && !spot && clock > Math.max(gesture.until + 1.2, tried + 2)) {
        say(unread.text, linkOf(unread));
        unread = null;
      }
      return;
    }
    unread = null;
    near = found;
    spot = seek();
    if (spot && spot !== was) invite();
    if (!found) return;
    if (opens(found) && (spot || clock - tried < 2)) {
      unread = found;
      return;
    }
    if (found.kind === "end") {
      p.vx = 0;
      enter("won");
      synth.jingle([62, 66, 69, 74, 78, 81, 86], 0.09);
      say(found.text);
      wipe = WON;
      return;
    }
    say(found.text, opens(found) ? linkOf(found) : undefined);
  }

  /** Says what the button does here, once the room's own line has had its
   *  moment. High fives explain themselves after the first. */
  function invite() {
    // Let what just happened stand for a moment.
    if (clock - tried < 2) return;
    if (clock - entered < 1.4 && Math.abs(p.vx) > 30) return;
    if (typeof spot === "object" && spot) {
      if ("name" in spot && spot.name === "Dori") say("Space to hug Dori.");
      else if (!fived.size) say("Space to high-five.");
    } else if (spot === "ball") say("Space to kick it.");
    else if (spot === "mount") say("Space to get on and ride with her.");
    else if (spot === "cheer") {
      if (gesture.kind !== "cheer") say("Space to cheer her on.");
    } else {
      if (`${spot}`.startsWith("take ")) say("Space to grab it.");
      const gadget = gadgetOf(spot);
      // On the way past, the key over his head is enough.
      if (gadget && !times(gadget.id) && Math.abs(p.vx) < 60)
        say(`Space to ${gadget.ask}.`);
      const at = SPOTS.find(({ id }) => id === spot);
      if (at && !times(at.id)) say(at.text);
    }
  }

  function surfs() {
    phase = "surf";
    wipe = 0.5;
    synth.score("surf");
    surf.begin();
    onRoom("One more wave", "Tamarin, Mauritius");
  }

  function enterRoom(next: number) {
    if (next && room >= 0) award(`room ${next}`, 100);
    room = next;
    synth.score(ROOMS[room].id);
    entered = clock;
    lost = 0;
    // Every chapter starts with three hearts, or more if you've saved some.
    p.hp = Math.max(3, p.hp);
    safe = clock + 0.6;
    hazards.enter(ROOMS[room].id);
    leg = 0;
    raised = null;
    aside = null;
    checkpoint = {
      x: Math.max(leftOf(room) + 14, Math.min(leftOf(room + 1) - 14, p.x)),
      y: p.y,
    };
    ghosts.length = 0;
    onRoom(ROOMS[room].title, ROOMS[room].place, room + 1);
    say(ROOMS[room].text);
  }

  function update() {
    clock += STEP;
    for (const float of floats) float.t += STEP;
    while (floats.length && floats[0].t > 1.1) floats.shift();
    if (phase === "title") {
      surf.step(STEP, keys);
      return;
    }
    if (freeze > 0) {
      freeze -= STEP;
      return;
    }
    if (phase === "ride") {
      elapsed += STEP;
      wipe = Math.max(0, wipe - STEP);
      const up = keys.up || pressed.up;
      const act = keys.act || pressed.act;
      pressed.up = false;
      pressed.act = false;
      if (ride.step(STEP, { ...keys, up, act })) {
        // The beach they end up on is the next chapter.
        points += Math.floor(ride.state.score);
        Object.assign(p, { x: leftOf(BEACH) + 16, y: FLOOR[1], vx: 0, dir: 1 });
        enter("ground");
        phase = "run";
        wipe = 0.5;
      }
      return;
    }
    if (phase === "surf") {
      // The time bonus measures the journey to the beach. The surf is endless.
      wipe = Math.max(0, wipe - STEP);
      if (pressed.act) surf.interact();
      const up = keys.up || pressed.up;
      pressed.up = false;
      pressed.act = false;
      if (surf.step(STEP, { ...keys, up })) {
        phase = "finale";
        wipe = 0.5;
        finale.begin();
        releaseKeys();
        onRoom("Not the end", "Everyone, everywhere");
        say("One more wave, Coach?");
      }
      return;
    }
    if (phase === "finale" || phase === "done") {
      wipe = Math.max(0, wipe - STEP);
      finale.step(STEP);
      // Seen it before? Any key moves on.
      const over =
        finale.t > FINALE || (finale.t > 2 && (pressed.up || pressed.act));
      pressed.up = false;
      pressed.act = false;
      if (phase === "finale" && over) {
        phase = "done";
        onWin({
          seconds: elapsed,
          surf: Math.floor(surf.state.score),
          points,
          bonus: hurry(),
          secrets: secrets.size,
          of: SECRETS.length,
          treasures: treasures.size,
          jumped,
        });
        lap++;
      }
      return;
    }

    p.t += STEP;
    if (p.mode !== "won") wipe = Math.max(0, wipe - STEP);
    if (Math.abs(p.vx) > 10 || p.mode !== "ground") moved = clock;
    flash = Math.max(0, flash - STEP);
    shake = Math.max(0, shake - STEP);
    timeGate();
    if (has("rudi")) rpm = 1;
    elapsed += STEP;

    if (p.mode === "ground") {
      if (jumpUntil > clock) pressed.up = true;
      jumpUntil = 0;
      ground();
    } else if (p.mode === "air") air();
    else if (p.mode === "climb") climb();
    else if (p.mode === "drink" && p.t > 0.7) finishDrink();
    else if (p.mode === "strike") strike();
    else if (p.mode === "sit") sitting();
    else if (p.mode === "land" && p.t > 0.2) enter("ground");
    else if (p.mode === "hurt") {
      p.vx *= 0.92;
      moveX();
      if (p.t > 0.4) {
        exposed = false;
        enter("ground");
      }
    } else if (p.mode === "won" && p.t > WON) {
      surfs();
      return;
    }
    if ((p.mode as Mode) === "ground") {
      const now = roomOf(colOf(p.x));
      if (now !== room) enterRoom(now);
      look();
    }
    ROOMS[room]?.route.forEach(([col, row], i) => {
      const x = leftOf(room) + (col + 0.5) * TILE;
      if (rowOf(p.y) === row && Math.abs(p.x - x) < 20)
        leg = Math.max(leg, i + 1);
    });
    if (!extinct && room === BANK && p.x > leftOf(BANK) + 5.8 * TILE) {
      extinct = true;
      shake = 0.3;
      flash = 0.12;
      flashColour = "#ffffff";
      burst(leftOf(BANK) + 160, FLOOR[1] - 20, ["#fff6e0", "#cdb8a8"], 60);
      synth.sweep(120, 34, 0.7, 0.3);
      say("Then they go extinct.");
    }
    const under = clock - entered - 0.5;
    if (room === PIER && under >= TURNS && under - STEP < TURNS) {
      synth.jingle([62, 69, 74, 81], 0.07);
      say("We turned the ship and created Flipp.");
    }
    for (const coin of COINS) {
      if (caught.has(coin)) continue;
      const close =
        Math.abs(coin.x - p.x) <= 11 && p.y - coin.y <= 54 && p.y >= coin.y;
      // The box still needs a direct catch, even with a magnet.
      if (
        !close &&
        (clock >= magnetUntil ||
          coin.box ||
          coin.room !== ROOMS[room]?.id ||
          Math.hypot(coin.x - p.x, coin.y - p.y + 24) > 84)
      )
        continue;
      caught.add(coin);
      chain = clock < chainUntil ? Math.min(5, chain + 1) : 1;
      chainUntil = clock + 1.65;
      award(coin, coin.box ? 100 * chain : 50, coin.x, coin.y - 6);
      if (coin.box) {
        burst(coin.x, coin.y, ["#ff758a", "#ffd23f", "#fff"], 30);
        synth.jingle([74, 78, 81, 86], 0.065);
        continue;
      }
      burst(coin.x, coin.y, ["#ffd23f", "#fff6c8"], 9);
      const note = [74, 78, 81, 83, 86][chain - 1];
      synth.jingle([note, note + 7], 0.05);
    }
    updateFoes();
    pan += (p.dir * 14 - pan) * STEP * 5;
    if (room >= 0 && room === roomOf(colOf(p.x))) face();
    stumble();
    if (room === PADDOCK) canter();
    if (room === 0) roll();
    for (const heart of hearts) heart.t += STEP;
    while (hearts.length && hearts[0].t > 1.6) hearts.shift();

    if (redline() && Math.abs(p.vx) > 60 && Math.floor(clock * 60) % 4 === 0) {
      ghosts.push({
        x: p.x,
        y: p.y,
        dir: p.dir,
        stance: pickPose(clock),
        t: 0.26,
      });
    }
    for (const ghost of ghosts) ghost.t -= STEP;
    while (ghosts.length && ghosts[0].t <= 0) ghosts.shift();

    for (const [col, left] of shaking) {
      if (left - STEP <= 0) {
        shaking.delete(col);
        gone.add(col);
        falling.push({ col, y: FLOOR[1], vy: 20 });
      } else shaking.set(col, left - STEP);
    }
    for (const piece of falling) {
      piece.vy += GRAVITY * STEP;
      piece.y += piece.vy * STEP;
      if (piece.y >= FLOOR[2] - 4) {
        shake = 0.25;
        burst(
          (piece.col + 0.5) * TILE,
          FLOOR[2] - 6,
          ["#d99a6c", "#6d4a78", "#4d3266"],
          34,
        );
        synth.hiss(0.3, 0.3, 500);
      }
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      if (falling[i].y >= FLOOR[2] - 4) falling.splice(i, 1);
    }
    for (const bit of debris) {
      bit.life -= STEP;
      bit.vy += GRAVITY * bit.weight * STEP;
      bit.x += bit.vx * STEP;
      bit.y += bit.vy * STEP;
    }
    debris = debris.filter((bit) => bit.life > 0 && bit.y < VIEW_H);
    pressed.up = false;
    pressed.act = false;
  }

  function pickPose(t: number): pose.Pose {
    if (p.mode === "sit") return pose.seated(t, since("table") < 0.3);
    if (clock < gesture.until && p.mode === "ground") {
      if (gesture.kind === "hug") return pose.hug;
      if (gesture.kind === "kick") return pose.kick;
      if (gesture.kind === "cheer") return pose.cheer(t);
      return pose.five(Math.abs(p.vx) > 18 ? pose.run(p.phase) : pose.idle(t));
    }
    if (p.mode === "air")
      return p.vy < 90 && Math.abs(p.vx) > 40 ? pose.leap : pose.fall;
    if (p.mode === "climb") return p.t < 0.4 ? pose.hang : pose.crouch;
    if (p.mode === "drink") return p.t < 0.16 ? pose.crouch : pose.drink;
    if (p.mode === "strike") return p.t < 0.07 ? pose.guard : pose.lunge;
    if (p.mode === "land") return pose.crouch;
    if (p.mode === "hurt") return { ...pose.fall, lean: -0.4 };
    if (p.mode === "won") return pose.wave(t);
    if (Math.abs(p.vx) > 18) return pose.run(Math.floor(p.phase * 12) / 12);
    if (near?.kind === "foe") return pose.guard;
    return pose.idle(t);
  }

  /** Where the picture starts on the wave, if it's narrower than that. */
  function surfLeft() {
    const focus = surf.focus(view);
    return Math.round(Math.max(0, Math.min(ROOM - view, focus - view / 2)));
  }

  function draw() {
    // Animation runs at 15 frames a second, whatever the monitor does.
    const t = Math.floor(clock * 15) / 15;
    const beat = Math.floor(clock * 15);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, view, high);
    trick();

    if (phase === "finale" || phase === "done") {
      // Not everyone fits on a phone, so the camera walks along the line.
      const spare = ROOM - view;
      camera =
        spare *
        (0.5 - 0.5 * Math.sin(Math.min(1, finale.t / 7) * Math.PI * 2) * 0.7);
      ctx.setTransform(1, 0, 0, 1, -Math.round(camera), 0);
      finale.draw(ctx, clock, camera + view / 2);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      iris();
      return;
    }
    if (phase === "ride") {
      ride.draw(ctx, view);
      ride.hud(ctx, view);
      iris();
      return;
    }
    if (phase !== "run") {
      const left = surfLeft();
      ctx.setTransform(1, 0, 0, 1, -left, 0);
      surf.draw(ctx, left, view);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      surf.hud(ctx, view);
      iris();
      return;
    }

    const here = Math.max(0, Math.min(BEACH, roomOf(colOf(p.x))));
    const id = ROOMS[here].id;
    const left = leftOf(here);
    const wide = widthOf(here);
    const across = (p.x - left) / wide;
    // On a phone, step aside so the whole family fits.
    const step = p.mode === "won" ? Math.min(1, p.t / 0.6) * 26 : 0;
    camera =
      view >= wide
        ? left
        : Math.max(
            left,
            Math.min(left + wide - view, p.x - view / 2 + pan + step),
          );
    const jx =
      shake > 0
        ? Math.round((Math.random() - 0.5) * 7 * Math.min(1, shake * 4))
        : 0;
    const jy =
      shake > 0
        ? Math.round((Math.random() - 0.5) * 5 * Math.min(1, shake * 4))
        : 0;
    ctx.setTransform(1, 0, 0, 1, -Math.round(camera) + jx, jy);

    // In a wide room the distance comes along with the camera.
    const back =
      wide > ROOM
        ? Math.round(camera) - Math.round(across * (FAR_W - view))
        : left - Math.round(across * DRIFT);
    ctx.drawImage(scenery[here].far, back, 0);
    behind(id, back, t);
    ctx.drawImage(scenery[here].near, left, 0);

    for (const led of LEDS) {
      if (led.room === id && Math.sin(t * led.rate * 4 + led.x * 3) > -0.2) {
        rect(ctx, led.colour, left + led.x, led.y, 2, 1);
      }
    }
    // Eaten, until it wears off.
    for (const secret of SECRETS)
      if (secret.room === id && !(EATEN.includes(secret.id) && has(secret.id)))
        drawSecret(
          ctx,
          secret,
          left,
          t,
          secrets.has(secret) ? foundAt(secret.id) : undefined,
        );
    for (const one of TREASURES)
      if (one.room === id)
        drawTreasure(
          ctx,
          one,
          left,
          clock,
          knocks.get(one) ?? 0,
          opened.has(one) ? clock - (treasures.get(one) ?? 0) : undefined,
          rowOf(p.y) === one.row ? Math.abs(p.x - left - one.x) : 999,
        );
    for (const gadget of GADGETS)
      if (gadget.room === id)
        gadget.draw?.({
          ctx,
          l: left,
          n: times(gadget.id),
          ago: since(gadget.id),
          t,
        });
    if (id === "people" && party("moon")) disco(ctx, left, t, FLOOR[1]);
    tiles(here, beat);
    toys(ctx, id, left, clock, clock >= springReady, gifts.has(id));
    for (const piece of falling)
      slab(ctx, piece.col * TILE, piece.y, themeAt(piece.col));
    if (id === "budapest") {
      props.goal(ctx, left + GOAL);
      if (ball.lost <= 0) props.ball(ctx, left + ball.x, ball.y, ball.turn);
    }
    if (id === "eth") {
      props.console(ctx, left + 114, since("robot") < 0.25);
      robots(left, t);
    }
    if (id === "creditsuisse") {
      ticker(left, t);
      if (extinct) props.fossil(ctx, left + 160);
      else props.dinosaur(ctx, left + 160, t, since("wake") < 1.3);
    }
    if (id === "hungary") terrace(left, t);
    if (id === "tamarin") props.pile(ctx, left + 176, t, times("pile"));
    if (id === "avaloq") {
      rail(left, t);
    }
    for (const coin of COINS)
      if (coin.room === id && !caught.has(coin)) {
        if (coin.box) {
          const parts = {
            ...flying(t),
            wheels: here > 0 ? 1 : 0,
            lamp: here >= roomAt("eth") ? 1 : 0,
            wings: here > PIER ? 2 : 0,
            tie: here === BANK,
          };
          box(ctx, coin.x, coin.y + 7 + Math.sin(t * 5) * 2, 0.68, parts);
        } else props.coin(ctx, coin.x, coin.y, t + coin.x);
      }
    if (id === "nbk")
      named(pose.mario, left + 304, greet("nbk", 0, pose.wave(t)));
    if (id === "motif")
      named(pose.mario, left + 214, greet("motif", 0, pose.wave(t)));
    if (id === "people")
      pose.people.forEach((person, i) => {
        const x = left + LINE + i * LINE_GAP;
        const greets = Math.abs(p.x - x) < 80;
        const stance = greets ? pose.wave(t + i) : pose.idle(t + i * 1.3);
        named(person, x, greet("people", i, stance));
      });
    if (id === "creditsuisse")
      pose.bankers.forEach((person, i) => {
        const stance = greet("creditsuisse", i, pose.idle(t + i * 1.3));
        named(person, left + VAULT + i * VAULT_GAP, stance);
      });
    if (id === "avaloq")
      pose.fintech.forEach((person, i) => {
        const stance = greet("avaloq", i, pose.wave(t + i));
        named(person, left + RACK + i * RACK_GAP, stance);
      });
    const heads: Head[] = [];
    if (id === "tamarin")
      pose.islanders.forEach((person, i) => {
        const stance = greet("tamarin", i, pose.idle(t + i * 1.3));
        const x = left + SAND + i * SAND_GAP;
        if (person === pose.mark) {
          const hop = (stance.lift ?? 0) * 0.8;
          const dir = p.x < x ? -1 : 1;
          dog(ctx, 0, x - 17, FLOOR[1], dir, t, { hop });
          dog(ctx, 1, x + 15, FLOOR[1], dir, t, { hop: hop / 2 });
        }
        const up = pidgy.host === person.look ? 64 : 59;
        const [, , hx, hy] = named(person, x, stance, up);
        heads.push({ look: person.look, x: hx, y: hy });
      });
    if (id === "mco") crew(left, t);
    if (id === "zug") zug(left, t);
    if (id === "baubiber") hosts(left, t);
    if (id === "paddock")
      pose.pony(ctx, null, left + MOUNT, FLOOR[1], 0, false, t, pose.GREY);
    if (id === "paddock")
      pose.pony(
        ctx,
        pose.daughter,
        horse.x,
        FLOOR[1] - horse.up,
        Math.floor(horse.phase * 12) / 12,
        horse.speed > 12,
        t,
      );
    if (id === "paddock" && party("horseshoe")) unicorn(t);

    for (const thing of THINGS) {
      if (roomOf(colOf(thing.x)) !== here) continue;
      if (thing.kind === "potion") bottle(thing, beat);
      if (thing.kind === "end") family(thing.x, FLOOR[1], t);
    }
    for (const f of foes) if (f.mode !== "gone") foe(f, t);
    hazards.draw(ctx, left);
    if (id === "wondr" && signed) {
      const since = clock - signed;
      const x = left + 236;
      props.camp(ctx, x, since, t);
      if (since > 1.75)
        pose.figure(
          ctx,
          pose.prospect,
          greet("wondr", 0, pose.cheer(t)),
          x + 6,
          FLOOR[1],
          -1,
        );
    }

    for (const ghost of ghosts) {
      ctx.globalAlpha = ghost.t * 1.7;
      const c = ghost.t > 0.14 ? "#ff4f7b" : "#5b8cff";
      const flat = {
        skin: c,
        skinFar: c,
        hair: c,
        shirt: c,
        shirtFar: c,
        shorts: c,
        shortsFar: c,
      };
      Object.assign(flat, { scale: LOOKS[id]?.scale });
      pose.figure(ctx, flat, ghost.stance, ghost.x, ghost.y, ghost.dir);
    }
    ctx.globalAlpha = 1;

    const armed =
      p.mode === "strike" || (near?.kind === "foe" && p.mode === "ground");
    const shaken = p.mode === "hurt" || clock < dazed;
    if (!(shaken && beat % 2)) {
      const outfit = LOOKS[id] ?? pose.andras;
      const hand = pose.figure(
        ctx,
        outfit,
        pickPose(t),
        p.x,
        p.y,
        p.dir,
        // A red pen for the code, a contract for the prospect.
        armed ? (id === "wondr" ? "#ffd23f" : "#ff3b3b") : undefined,
      );
      heads.push({ look: outfit, x: hand[2], y: hand[3] });
      if (p.mode === "sit") glass(hand[0] - 2, hand[1] - 6);
      if (treasures.size === TREASURES.length && p.mode !== "sit") {
        const tall = p.mode === "climb" || p.mode === "land" ? 34 : 46;
        crown(ctx, p.x + p.dir, p.y - tall * (outfit.scale ?? 1));
      }
      if (armed && id === "wondr") {
        rect(ctx, "#ffffff", hand[0] + p.dir * 5 - 4, hand[1] - 6, 8, 10);
        for (let i = 0; i < 3; i++)
          rect(
            ctx,
            "#8f86a8",
            hand[0] + p.dir * 5 - 3,
            hand[1] - 4 + i * 2,
            5,
            1,
          );
      }
    }
    if (id === "tamarin") pidgy.draw(ctx, heads, clock);
    if (clock < magnetUntil)
      magneticField(ctx, p.x, p.y, t, magnetUntil - clock);
    for (const bit of debris) rect(ctx, bit.colour, bit.x, bit.y, 2, 2);
    for (const { text, x, y, t: age } of floats) {
      const px = Math.round(x) - text.length * 2;
      const py = Math.round(y - 14 * Math.min(1, age * 2));
      sign(ctx, "#1d1236", text, px + 1, py + 1);
      sign(ctx, "#ffd23f", text, px, py);
    }
    for (const { x, y, t: age } of hearts)
      if (age > 0)
        props.heart(
          ctx,
          x + Math.sin(age * 5 + x) * 4,
          y - age * 32,
          Math.floor(x) % 2 ? "#ffd1dc" : "#ff4f7b",
        );
    if (has("redpill")) code(ctx, left, t);
    if (has("drake")) ducks(ctx, left, t);
    arrow(left, t);
    prompt(voices(id));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    hud();
    if (flash > 0) {
      ctx.fillStyle = flashColour;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(0, 0, view, 190);
      ctx.globalAlpha = 1;
    }
    if (has("bluescreen")) crash(ctx, view);
    iris();
  }

  /** Two of the secrets do something to the picture itself. */
  function trick() {
    const run = phase === "run";
    const turned = run && has("antigravity") ? "scaleY(-1)" : "";
    const green =
      run && has("gameboy")
        ? "grayscale(1) sepia(1) hue-rotate(45deg) saturate(2.6)"
        : "";
    if (canvas.style.transform !== turned) canvas.style.transform = turned;
    if (canvas.style.filter !== green) canvas.style.filter = green;
  }
  /** Where that is once the picture is the right way up. */
  const upright = (down: number) =>
    phase === "run" && has("antigravity") ? 1 - down : down;

  /** Where to go from here. A climb or a drop stays the answer until he's
   *  off this storey, also when he has fallen back down to it. */
  function step() {
    const route = ROOMS[room]?.route ?? [];
    const row = rowOf(p.y);
    const next = route[leg];
    if (next?.[1] === row) return next;
    const here = route.slice(0, leg).filter((r) => r[1] === row);
    const last = here[here.length - 1];
    return last && last[2] !== "right" && last[2] !== "left" ? last : next;
  }

  /** Points at the next place to go. Not during a fight. */
  function arrow(left: number, t: number) {
    const next = step();
    if (!next || near?.kind === "foe" || p.mode === "sit") return;
    const [col, row, way] = next;
    const k = small ? 3 : 2;
    const goal = left + (col + 0.5) * TILE;
    const off = goal - p.x;
    const side = Math.sign(off) || 1;
    // Out of the picture on a phone: wait at the edge and point that way.
    const edge = 8 * k;
    const seen = goal > camera + 6 && goal < camera + view - 6;
    const to = seen ? way : side > 0 ? "right" : "left";
    const bob = Math.round(Math.abs(Math.sin(t * 4)) * 4);
    const [dx, dy] = {
      left: [-1, 0],
      right: [1, 0],
      up: [0, -1],
      down: [0, 1],
    }[to];
    const x =
      Math.round(
        Math.max(camera + edge, Math.min(camera + view - edge, goal)),
      ) -
      dx * (4 - bob);
    const y = Math.max(10 * k, FLOOR[row] - (to === "up" ? 56 : 28)) + dy * bob;
    block(x, y, dx, dy, k);

    const level = rowOf(p.y) === row;
    if (level && way === "up" && Math.abs(off) < 40 && p.mode === "ground") {
      // Right below the climb: say which button.
      const word = button() === "TAP" ? "SWIPE" : "UP";
      const z = small ? 2 : 1;
      const w = word.length * 4 * z + 5;
      const flip = x + 7 * k + w > camera + view - 2;
      key(word, flip ? x - 7 * k - w : x + 7 * k, y - 4 * z, z);
      return;
    }
    // Standing around, going the wrong way or new here: marks beside him.
    const lost = clock - moved > 0.8 || p.dir !== side || clock - entered < 2.5;
    if (!lost || Math.abs(off) < 40 || clock < gesture.until) return;
    const z = small ? 2 : 1;
    const beat = Math.floor(t * 6) % 4;
    for (let i = 0; i < 3; i++) {
      const cx = Math.round(p.x) + side * (16 + i * 7 * z);
      const cy = Math.round(p.y) - 20;
      for (const [ink, fat] of [
        ["#1a0d14", 1],
        [i === beat ? "#fff6e0" : "#ffd23f", 0],
      ] as const)
        for (let j = -3; j <= 3; j++)
          rect(
            ctx,
            ink,
            cx + side * (3 - Math.abs(j)) * z - fat,
            cy + j * z - fat,
            2 * z + fat * 2,
            z + fat * 2,
          );
    }
  }

  function block(x: number, y: number, dx: number, dy: number, k: number) {
    // A block arrow: a head in five rows and a short shaft.
    for (const [ink, fat] of [
      ["#1a0d14", 1],
      ["#ffd23f", 0],
    ] as const) {
      for (let i = 0; i < 5; i++) {
        const half = i + fat;
        const at = (3 - i) * k;
        if (dx)
          rect(
            ctx,
            ink,
            x + dx * at - fat,
            y - half * k,
            k + fat * 2,
            half * 2 * k + k,
          );
        else
          rect(
            ctx,
            ink,
            x - half * k,
            y + dy * at - fat,
            half * 2 * k + k,
            k + fat * 2,
          );
      }
      const [w, h] = dx ? [5, 3] : [3, 5];
      rect(
        ctx,
        ink,
        x - dx * 4 * k - ((w - 1) / 2) * k - fat,
        y - dy * 4 * k - ((h - 1) / 2) * k - fat,
        w * k + fat * 2,
        h * k + fat * 2,
      );
    }
  }

  /** Whoever's nearest calls out, in a bubble over their head. Gives back the
   *  top of it, so the button can sit above. */
  function voices(id: RoomId) {
    if (near?.kind === "foe" || p.mode === "won") return undefined;
    const x = p.x - leftOf(room);
    const said = (voice: Voice) => {
      const { what } = voice;
      if (typeof what === "object") return fived.get(what);
      if (what === "cheer" || !what) return undefined;
      return times(what) ? done[what]?.at : undefined;
    };
    const voice = VOICES.filter(
      (v) =>
        v.room === id &&
        Math.abs(v.x - x) < EARSHOT &&
        !(id === "wondr" && !(signed && clock - signed > 1.75)) &&
        !(v.what === "table" && p.mode === "sit" && !times("table")) &&
        // Said hello already: let the next one along have a go.
        (said(v) === undefined || Math.abs(v.x - x) < 44),
    ).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (!voice) return undefined;
    const at = said(voice);
    const n = typeof voice.what === "object" ? (fives.get(voice.what) ?? 0) : 0;
    const lines = at === undefined ? voice.lines : (voice.after ?? []);
    if (!lines.length) return undefined;
    const text =
      at === undefined
        ? lines[Math.floor((clock - entered) / 1.8) % lines.length]
        : lines[Math.max(0, n - 1) % lines.length];
    return bubble(text, leftOf(room) + voice.x, FLOOR[1] - voice.up);
  }

  /** `foot` is where the tail ends. */
  function bubble(text: string, x: number, foot: number) {
    const k = small ? 2 : 1;
    const w = text.length * 4 * k + 7;
    const h = 5 * k + 6;
    const bx = Math.round(
      Math.max(camera + 3, Math.min(camera + view - w - 3, x - w / 2)),
    );
    const y = foot - 5 - h;
    rect(ctx, "#1a0d14", bx - 1, y, w + 2, h);
    rect(ctx, "#1a0d14", bx, y - 1, w, h + 2);
    rect(ctx, "#fff6e0", bx, y, w, h);
    for (let i = 0; i < 4; i++) {
      rect(ctx, "#1a0d14", x - 4 + i, y + h + i, 9 - i * 2, 1);
      rect(ctx, "#fff6e0", x - 3 + i, y + h + i, 7 - i * 2, 1);
    }
    sign(ctx, "#1a0d14", text, bx + 4, y + 3, k);
    return { left: bx, right: bx + w, top: y };
  }

  /** The button to press, over his head and clear of what's being said. */
  function prompt(said: ReturnType<typeof bubble> | undefined) {
    const seated = p.mode === "sit" && times("table") < CLINKS;
    if (!seated && !(spot && p.mode === "ground")) return;
    const next = step();
    if (
      next?.[2] === "up" &&
      rowOf(p.y) === next[1] &&
      Math.abs(leftOf(room) + (next[0] + 0.5) * TILE - p.x) < 40
    )
      return;
    if (clock < Math.max(gesture.until, tried + 1.6)) return;
    const label = button();
    const k = small ? 2 : 1;
    const w = label.length * 4 * k + 5;
    const x = Math.round(
      Math.max(camera + 2, Math.min(camera + view - w - 2, p.x - w / 2)),
    );
    let y = p.y - 62 - (k - 1) * 5;
    if (said && x < said.right + 2 && x + w > said.left - 2)
      y = said.top - 9 - 5 * k;
    key(label, x, y, k);
  }

  /** A key cap with a word on it. */
  function key(label: string, x: number, y: number, k: number) {
    const w = label.length * 4 * k + 5;
    rect(ctx, "#1a0d14", x - 1, y - 1, w + 2, 8 + 5 * k);
    rect(ctx, "#ffffff", x, y, w, 4 + 5 * k);
    rect(ctx, "#b9b3d0", x, y + 4 + 5 * k, w, 2);
    sign(ctx, "#1a0d14", label, x + 3, y + 2, k);
  }

  /** What somebody does right after a high five. */
  function greet(where: RoomId, i: number, otherwise: pose.Pose) {
    const five = FIVES.filter(({ room }) => room === where)[i];
    const ago = clock - (fived.get(five) ?? -99);
    if (ago < 0.3) {
      const stance = pose.five(pose.idle(clock));
      // The younger Duckies jump up to meet the raised hand on the beach.
      if (where === "tamarin")
        stance.lift =
          40 *
          (1 - (pose.islanders[i].look.scale ?? 1)) *
          Math.sin((ago * Math.PI) / 0.3);
      return stance;
    }
    const seen = clock - (waved.get(five) ?? -99);
    return Math.min(ago, seen) < 1.6 ? pose.cheer(clock + i) : otherwise;
  }

  /** The same bar at twice the size, for a phone held upright. */
  function bigHud() {
    rect(ctx, "#000000", 0, 190, view, 14);
    ctx.setTransform(2, 0, 0, 2, 0, -190);
    for (let i = 0; i < p.hp; i++) triangle("#ff3b3b", 2 + i * 9, 190.5);
    const rival = foes.find((f) => f.thing === near);
    for (let i = 0; i < (rival?.hp ?? 0); i++)
      triangle("#5b8cff", view / 2 - 9 - i * 9, 190.5);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const hot = redline() && Math.floor(clock * 10) % 2;
    sign(ctx, hot ? "#ffffff" : "#a9a6c8", "RPM", 150, 192, 2);
    for (let i = 0; i < 20; i++) {
      const colour = i > 15 ? "#ff3b3b" : i > 10 ? "#ffd23f" : "#19b5a5";
      const tall = 5 + Math.floor(i / 4);
      const on = i < Math.round(rpm * 20);
      rect(ctx, on ? colour : "#22203a", 178 + i * 5, 202 - tall, 4, tall);
    }
    if (rival) return;
    const at = String(points).padStart(5, "0");
    sign(ctx, "#ffd23f", at, view - at.length * 8 - 3, 192, 2);
  }

  function hud() {
    if (small) return bigHud();
    rect(ctx, "#000000", 0, 190, view, 10);
    for (let i = 0; i < p.hp; i++) triangle("#ff3b3b", 5 + i * 9, 191);
    if (chain > 0 && clock < chainUntil) {
      const w = Math.round((36 * (chainUntil - clock)) / 1.65);
      rect(ctx, "#100932", 2, 180, 39, 9);
      sign(ctx, "#ffd23f", `X${chain}`, 4, 182);
      rect(ctx, "#6fe3d0", 14, 183, w * 0.68, 3);
    }
    if (view < 170) {
      const foe = foes.find((f) => f.thing === near);
      const n = String(points).padStart(5, "0");
      const left = 6 + Math.max(3, p.hp) * 9;
      const end = view - 5 - (foe ? foe.hp * 8 : n.length * 4);
      rect(ctx, "#22203a", left, 193, end - left, 4);
      rect(
        ctx,
        redline() ? "#ff7042" : "#19b5a5",
        left,
        193,
        (end - left) * rpm,
        4,
      );
      if (foe)
        for (let i = 0; i < foe.hp; i++)
          triangle("#5b8cff", view - 11 - i * 8, 191);
      else sign(ctx, "#ffd23f", n, end + 2, 193);
      return;
    }
    const narrow = view < 240;
    const x = narrow ? 6 + Math.max(3, p.hp) * 9 : view / 2 - 50;
    const gap = narrow ? 3 : 4;
    sign(
      ctx,
      redline() && Math.floor(clock * 10) % 2 ? "#ffffff" : "#a9a6c8",
      "RPM",
      x,
      193,
    );
    for (let i = 0; i < 20; i++) {
      const on = i < Math.round(rpm * 20);
      const colour = i > 15 ? "#ff3b3b" : i > 10 ? "#ffd23f" : "#19b5a5";
      rect(
        ctx,
        on ? colour : "#22203a",
        x + 14 + i * gap,
        197 - 2 - i * 0.2,
        gap - 1,
        3 + i * 0.2,
      );
    }
    const rival = foes.find((f) => f.thing === near);
    if (!rival) {
      const at = `SCORE ${String(points).padStart(5, "0")}`;
      sign(ctx, "#ffd23f", at, view - at.length * 4 - 4, 193);
    } else
      for (let i = 0; i < rival.hp; i++)
        triangle("#5b8cff", view - 11 - i * (narrow ? 8 : 9), 191);
  }

  /** The old closing-circle trick, for the cut to the water. */
  function iris() {
    if (wipe <= 0) return;
    const open =
      phase !== "run" || p.mode !== "won"
        ? 1 - wipe / 0.5
        : 1 - Math.max(0, (p.t - WON + 0.7) / 0.7);
    const r = Math.max(0, open) * 230;
    const cx = phase !== "run" ? view / 2 : p.x - camera;
    const cy = phase !== "run" ? 100 : p.y - 22;
    ctx.fillStyle = "#000";
    for (let y = 0; y < high; y += 2) {
      const d = Math.abs(y - cy);
      const half = d < r ? Math.sqrt(r * r - d * d) : 0;
      ctx.fillRect(0, y, Math.max(0, Math.round(cx - half)), 2);
      ctx.fillRect(Math.round(cx + half), y, view, 2);
    }
  }

  const triangle = (colour: string, x: number, y: number) => {
    for (let i = 0; i < 4; i++)
      rect(ctx, colour, x + i, y + 2 + i / 2, 7 - i * 2, 1.5);
  };

  /** Things that move in the distance, behind the windows and railings. */
  function behind(id: RoomId, x: number, t: number) {
    if (id === "mco") {
      for (let i = 0; i < 5; i++) {
        const bx = x + ((t * 20 + i * 17) % 420);
        const by = 58 + (i % 3) * 6;
        const up = Math.floor(t * 7 + i) % 2;
        // Gulls.
        rect(ctx, "#ffffff", bx - 3, by - up, 3, 1);
        rect(ctx, "#8f9cc0", bx, by, 1, 1);
        rect(ctx, "#ffffff", bx + 1, by - up, 3, 1);
      }
    }
    if (id === "hungary") {
      // The yellow tram.
      const tx = x - 90 + ((t * 34) % 620);
      for (let i = 0; i < 3; i++) {
        rect(ctx, "#ffd23f", tx + i * 27, 104, 26, 12);
        rect(ctx, "#fff6e0", tx + i * 27, 104, 26, 2);
        for (let j = 0; j < 4; j++)
          rect(ctx, "#4a2438", tx + i * 27 + 2 + j * 6, 107, 4, 4);
      }
      rect(ctx, "#4a2438", x, 116, ROOM + DRIFT, 1);
    }
    if (id === "zug" || id === "nbk" || id === "pythagoras") {
      // The red train, along the far shore and on time.
      const tx = x + 430 - ((t * 46) % 620);
      for (let i = 0; i < 4; i++) {
        rect(ctx, "#e02f3c", tx + i * 25, 109, 24, 7);
        rect(ctx, "#ffffff", tx + i * 25, 114, 24, 1);
        for (let j = 0; j < 4; j++)
          rect(ctx, "#2a2d52", tx + i * 25 + 2 + j * 6, 110, 4, 3);
      }
      rect(ctx, "#5d679f", x, 116, ROOM + DRIFT, 1);
      const boat = x + ((t * 7) % 500) - 60;
      rect(ctx, "#ffffff", boat, 134, 34, 5);
      rect(ctx, "#ffffff", boat + 6, 129, 20, 5);
      rect(ctx, "#4a5388", boat + 8, 130, 16, 2);
      rect(ctx, "#e02f3c", boat + 14, 124, 4, 5);
    }
    if (id === "nbk") {
      // Down in a second and a half, a moment under, and up again.
      const since = clock - entered - 0.5;
      const turned = since > TURNS;
      const sunk = turned ? 1 - (since - TURNS) : since / 1.5;
      props.boat(
        ctx,
        leftOf(room) + 98,
        Math.min(1, Math.max(0, sunk)),
        turned,
        t,
      );
    }
    if (id === "baubiber") {
      // Sails on the lake.
      for (let i = 0; i < 3; i++) {
        const sx = x + ((40 + i * 120 + t * (3 + i)) % 420);
        for (let j = 0; j < 9; j++)
          rect(
            ctx,
            i % 2 ? "#ffd23f" : "#ffffff",
            sx,
            92 + i * 5 + j,
            j * 0.6,
            1,
          );
        rect(ctx, "#6a3a5c", sx - 2, 101 + i * 5, 9, 1);
      }
    }
    if (id === "wondr") {
      const hx = x + 400 - ((t * 24) % 520);
      rect(ctx, "#8f86a8", hx, 40, 9, 3);
      rect(ctx, "#8f86a8", hx + 9, 40, 7, 1);
      rect(ctx, "#cfc6ff", hx - 3 + (Math.floor(t * 15) % 2) * 2, 38, 12, 1);
      if (Math.floor(t * 3) % 2) rect(ctx, "#ff3b3b", hx + 4, 43, 1, 1);
    }
    if (id === "creditsuisse" || id === "brandis") {
      // A blue and white tram, past the windows.
      const tx = x + 440 - ((t * 38) % 640);
      for (let i = 0; i < 3; i++) {
        rect(ctx, "#ffffff", tx + i * 42, 78, 40, 8);
        rect(ctx, "#2f5fc8", tx + i * 42, 85, 40, 7);
        for (let j = 0; j < 5; j++)
          rect(ctx, "#1d2860", tx + i * 42 + 3 + j * 7, 80, 5, 4);
      }
      rect(ctx, "#1d2860", x, 92, ROOM + DRIFT, 1);
    }
    if (id === "tamarin") {
      for (let j = 0; j < 7; j++) {
        for (let i = 0; i < 11; i++) {
          const sx = x + ((i * 41 + j * 23 + t * (5 + j * 2)) % (ROOM + DRIFT));
          rect(ctx, j < 3 ? "#ffc65a" : "#8fe3ef", sx, 88 + j * 5, 4 + j, 1);
        }
      }
      const head = x + 232 - ((t * 9) % 90);
      for (let i = 0; i < 90; i++) {
        const h = Math.max(1, 13 * Math.sin((i / 90) * Math.PI) ** 0.7);
        rect(
          ctx,
          i < 30 ? "#1f8fb0" : "#ffffff",
          head + i,
          111 - h,
          1,
          i < 30 ? h : h * 0.8,
        );
        if (i < 30) rect(ctx, "#ffffff", head + i, 111 - h, 1, 1);
      }
    }
  }

  function tiles(here: number, beat: number) {
    for (let row = 0; row < 3; row++) storeyTiles(here, row, beat);
  }
  function storeyTiles(here: number, row: number, beat: number) {
    const floor = FLOOR[row];
    for (
      let col = firstOf(here);
      col < Math.min(COLS, firstOf(here + 1));
      col++
    ) {
      const tile = tileAt(row, col);
      const x = col * TILE;
      if (tile === "l" && !gone.has(col)) {
        const jolt = shaking.has(col) ? (beat % 2 ? 1 : -1) : 0;
        slab(ctx, x, floor + jolt, themeAt(col));
        rect(ctx, "#291838", x + 9, floor + 2 + jolt, 1, 4);
        rect(ctx, "#291838", x + 21, floor + 2 + jolt, 1, 4);
      }
      if (tile === "m") {
        rect(ctx, "#14131c", x, floor, TILE, 4);
        for (let i = 0; i < 4; i++) {
          rect(
            ctx,
            "#ffd23f",
            x + ((i * 8 + Math.floor(clock * 58)) % TILE),
            floor + 1,
            3,
            1,
          );
        }
      }
      if (tile === "b")
        rect(ctx, "#ffd23f", x + 8, floor - (gateOpen ? 0 : 1), 16, 2);
      if (tile === "s") {
        const up = Math.max(0, Math.min(1, 2.2 - Math.abs(p.x - x - 16) / 30));
        const h = Math.round(13 * up) + 2;
        for (let i = 0; i < 5; i++) {
          rect(ctx, "#dfe4ff", x + 4 + i * 6, floor - h, 1, h);
          rect(
            ctx,
            "#7f8bb8",
            x + 5 + i * 6,
            floor - h + 3,
            1,
            Math.max(0, h - 3),
          );
        }
      }
      if (tile === "f") {
        for (const side of [6, 24])
          rect(ctx, "#ffffff", x + side, floor - 19, 3, 19);
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 5; i++)
            rect(
              ctx,
              (i + j) % 2 ? "#ffffff" : "#e0457b",
              x + 8 + i * 3.4,
              floor - 16 + j * 5,
              3.4,
              2,
            );
        }
      }
      if (tile === "g") {
        const h = 56 * (1 - gate) + 5;
        for (let i = 0; i < 5; i++)
          rect(ctx, "#8f86a8", x + 3 + i * 6, floor - 57, 2, h);
        for (let j = 5; j < h; j += 11)
          rect(ctx, "#5d5478", x + 3, floor - 57 + j, 26, 2);
      }
    }
  }

  /** The evening I met Dori. */
  function terrace(left: number, t: number) {
    const y = FLOOR[1];
    rect(ctx, "#6b4a2f", left + 151, y - 11, 12, 2);
    rect(ctx, "#6b4a2f", left + 191, y - 11, 12, 2);
    const together = p.mode === "sit";
    const close = Math.abs(p.x - left - 177) < 90;
    const [gx, gy] = pose.figure(
      ctx,
      pose.wife,
      together
        ? pose.seated(t, since("table") < 0.3)
        : close
          ? {
              ...pose.sit(t),
              arms: pose.wave(t).arms,
              hands: pose.wave(t).hands,
            }
          : pose.sit(t),
      left + 156,
      y,
      1,
    );
    if (together) glass(gx - 2, gy - 6);
    tag("DORI", left + 156, 53, pose.wife.shirt);
    rect(ctx, "#fff6e0", left + 166, y - 18, 22, 3);
    rect(ctx, "#4a2438", left + 176, y - 15, 2, 15);
    if (!together) for (const x of [167, 182]) glass(left + x, y - 27);
    // Nothing yet. It takes two.
    for (let i = 0; i < Math.min(CLINKS, times("table")); i++) {
      const up = (t * 0.35 + i / 3) % 1;
      props.heart(
        ctx,
        left + 172 + Math.sin(up * 7 + i) * 5,
        y - 36 - up * 34,
        i % 2 ? "#ffd1dc" : "#ff4f7b",
      );
    }
  }

  /** Somebody with their name over their head. */
  function named(
    { name, look }: pose.Person,
    x: number,
    stance: pose.Pose,
    up = 59,
  ) {
    const y = FLOOR[1];
    const drawn = pose.figure(ctx, look, stance, x, y, p.x < x ? -1 : 1);
    tag(name, x, up, look.shirt);
    return drawn;
  }
  function tag(name: string, x: number, up: number, colour = "#ffd23f") {
    const w = name.length * 4 + 3;
    const y = FLOOR[1] - up;
    rect(ctx, "#1d1236", x - w / 2, y, w, 9);
    rect(ctx, colour, x - w / 2, y + 9, w, 1);
    sign(ctx, "#ffffff", name, x - w / 2 + 2, y + 2);
  }

  /** What we built at ETH, more or less: one that walks, two that lift. */
  function robots(left: number, t: number) {
    const ago = since("robot");
    const busy = ago < 1.6;
    // Odd runs flip, even ones dance.
    const flips = times("robot") % 3 !== 2;
    const k = busy && flips ? Math.min(1, ago / 0.8) : 0;
    const dance = busy && !flips;
    const hop = dance ? Math.abs(Math.sin(ago * 14)) * 5 : 0;
    const g = FLOOR[2] - Math.round(Math.sin(k * Math.PI) * 22 + hop);
    const way = Math.sin(t * 0.35) * 70;
    const x = left + 150 + way;
    const dir =
      Math.cos(t * 0.35) > 0 !== (dance && Math.floor(ago * 5) % 2 > 0)
        ? 1
        : -1;
    ctx.save();
    // In quarter turns, which keeps the pixels square.
    ctx.translate(Math.round(x), g - 14);
    ctx.rotate((Math.floor(k * 4) % 4) * (Math.PI / 2));
    ctx.translate(-Math.round(x), 14 - g);
    for (const [i, at] of [-10, 9, -7, 12].entries()) {
      const a = Math.sin(t * 7 + (i % 2 ? Math.PI : 0) + i) * 0.5;
      const kx = x + at + Math.sin(a) * 6;
      limb(ctx, i < 2 ? "#5b6685" : "#a9b4d4", x + at, g - 15, kx, g - 8, 2);
      limb(
        ctx,
        i < 2 ? "#5b6685" : "#a9b4d4",
        kx,
        g - 8,
        kx - dir * 2,
        g - 1,
        2,
      );
    }
    rect(ctx, "#dfe4ff", x - 13, g - 21, 27, 8);
    rect(ctx, "#ffd23f", x - 13, g - 15, 27, 1);
    rect(ctx, "#dfe4ff", x + dir * 15 - 4, g - 27, 9, 8);
    rect(ctx, busy ? "#7bd13c" : "#ff3b3b", x + dir * 18 - 1, g - 24, 3, 2);
    ctx.restore();
    const ground = FLOOR[2];
    const quick = busy || since("use robot arms") < 1.6 ? 4 : 1;
    for (const [bx, lag] of [
      [236, 0],
      [276, 2],
    ]) {
      const a = -1.9 + Math.sin(t * 1.3 * quick + lag) * 0.6;
      const b = a + 1.5 + Math.cos(t * 1.7 * quick + lag) * 0.5;
      const [sx, sy] = [left + bx, ground - 10];
      const [ex, ey] = [sx + Math.cos(a) * 18, sy + Math.sin(a) * 18];
      const [hx, hy] = [ex + Math.cos(b) * 15, ey + Math.sin(b) * 15];
      rect(ctx, "#5b6685", sx - 7, ground - 8, 14, 8);
      limb(ctx, "#ff7a2b", sx, sy, ex, ey, 4);
      limb(ctx, "#ffb03a", ex, ey, hx, hy, 3);
      rect(ctx, "#dfe4ff", hx - 3, hy, 2, 4);
      rect(ctx, "#dfe4ff", hx + 2, hy, 2, 4);
    }
  }

  /** A horn, and what comes out of the back. */
  function unicorn(t: number) {
    const y = FLOOR[1] - horse.up;
    for (const [i, colour] of [
      "#ff4f7b",
      "#ff9a4a",
      "#ffd23f",
      "#7bd13c",
      "#5b8cff",
      "#c79bff",
    ].entries())
      for (let j = 0; j < 14; j++)
        rect(
          ctx,
          colour,
          horse.x - 22 - j * 4,
          y - 30 + i * 2 + Math.sin(t * 9 - j * 0.7) * 2,
          4,
          2,
        );
    limb(ctx, "#fff6e0", horse.x + 21, y - 36, horse.x + 27, y - 47, 2);
  }

  /** Prices along the top of the banking hall. */
  function ticker(left: number, t: number) {
    const text = [
      "MYSOLUTIONS +1.8",
      "WONDR WEALTH +4.2",
      "SMI +0.4",
      "MOTIF +6.1",
      "FLIPP +3.7",
      "CHF 1.00",
      "BAUBIBER +5.5",
      "SUNSET DUCKIES +9.9",
      "GOLD -0.2",
      "",
    ].join("   ");
    const long = text.length * 4;
    const y = 6;
    const wide = widthOf(BANK);
    rect(ctx, "#0a1430", left, y - 2, wide, 9);
    for (let i = 0; i < 2 + wide / long; i++)
      sign(
        ctx,
        i % 2 ? "#ffd23f" : "#7bd13c",
        text,
        left + i * long - (Math.floor(t * 30) % long),
        y,
      );
  }

  /** Building blocks on their way to the next configuration. */
  function rail(left: number, t: number) {
    const colours = ["#ffd23f", "#ff7a2b", "#19b5a5", "#c79bff", "#e0457b"];
    const count = Math.ceil((widthOf(roomAt("avaloq")) + 30) / 46);
    for (let i = 0; i < count; i++) {
      const x = left + ((i * 46 + t * 24) % (count * 46)) - 24;
      rect(ctx, "#8f9cc0", x + 7, 26, 2, 6);
      rect(ctx, colours[i % 5], x, 32, 16, 9);
      rect(ctx, "#ffffff", x, 32, 16, 1);
    }
  }

  function crew(left: number, t: number) {
    const y = FLOOR[1];
    pose.teammates.forEach((look, i) => {
      const wave =
        near?.kind === "sign" && i === Math.floor(t * 0.7) % MCO.length;
      const stance = greet(
        "mco",
        i,
        wave ? pose.wave(t) : pose.idle(t + i * 1.3),
      );
      named({ name: MCO[i], look }, left + CREW + i * CREW_GAP, stance);
    });
  }

  /** Two people having lunch. */
  function lunch(x: number, a: pose.Look, b: pose.Look, t: number) {
    const y = FLOOR[1];
    rect(ctx, "#6b4a2f", x - 5, y - 11, 12, 2);
    rect(ctx, "#6b4a2f", x + 39, y - 11, 12, 2);
    pose.figure(ctx, a, pose.sit(t), x, y, 1);
    pose.figure(ctx, b, pose.sit(t + 1), x + 46, y, -1);
    lunchTable(ctx, x + 8);
  }

  /** Apuja and Andrea by the lake, Édesanya and Burkhard in the old town. */
  function zug(left: number, t: number) {
    lunch(left + 58, pose.apuja, pose.andrea, t);
    for (const [name, x] of [
      ["APUJA", 58],
      ["ANDREA", 104],
    ] as const)
      tag(name, left + x, 53);
    named({ name: "ÉDESANYA", look: pose.edesanya }, left + 272, pose.wave(t));
    named(
      { name: "BURKHARD", look: pose.burkhard },
      left + 335,
      pose.wave(t + 0.5),
    );
  }

  /** Fabian and Christina at the table, Dori at the door, and the man with the wine. */
  function hosts(left: number, t: number) {
    const y = FLOOR[1];
    lunch(left + 170, pose.fabian, pose.christina, t);
    tag("FABIAN", left + 170, 53);
    tag("CHRISTINA", left + 216, 53);
    pose.figure(
      ctx,
      pose.wife,
      greet("baubiber", 0, pose.wave(t)),
      left + 258,
      y,
      -1,
    );
    tag("DORI", left + 258, 53, pose.wife.shirt);
    const [hx, hy] = pose.figure(
      ctx,
      pose.arpi,
      pose.toast(t),
      left + 366,
      y,
      -1,
    );
    glass(hx - 2, hy - 7);
    // Dori is the first in this room, so her family starts at one.
    pose.onodys.forEach((person, i) => {
      const stance = greet("baubiber", i + 1, pose.idle(t + i * 1.3));
      named(person, left + VINES + i * VINES_GAP, stance);
    });
  }

  function glass(x: number, y: number) {
    rect(ctx, "#fff6e0", x, y, 5, 5);
    rect(ctx, "#ff9a4a", x + 1, y + 2, 3, 3);
    rect(ctx, "#fff6e0", x + 2, y + 5, 1, 3);
    rect(ctx, "#fff6e0", x + 1, y + 8, 3, 1);
  }

  function foe(f: (typeof foes)[number], t: number) {
    const stance =
      f.mode === "hit"
        ? pose.lunge
        : f.mode === "wind"
          ? {
              ...pose.guard,
              arms: [2.6, -0.7] as [number, number],
              hands: [2.9, -0.2] as [number, number],
            }
          : f.mode === "hurt" || f.mode === "open"
            ? { ...pose.fall, lean: -0.4 }
            : f.foe.look === "prospect"
              ? pose.idle(t)
              : pose.guard;
    const paper = f.foe.look === "prospect";
    const y = FLOOR[f.thing.row];
    pose.figure(
      ctx,
      paper ? pose.prospect : pose.shade,
      stance,
      f.x,
      y,
      -1,
      paper ? undefined : "#dfe4ff",
    );
    if (paper) {
      rect(ctx, "#e0457b", f.x - 3, y - 32, 2, 8);
      if (near === f.thing && f.mode !== "hurt") {
        const text = f.mode === "wind" ? "NEXT QUARTER" : "VERY INTERESTING";
        const w = text.length * 4 + 7;
        const bubble = Math.min(f.x + 8, camera + view - w - 2);
        rect(ctx, "#ffffff", bubble, y - 66, w, 12);
        rect(ctx, "#ffffff", f.x + 11, y - 54, 4, 4);
        sign(
          ctx,
          f.mode === "wind" ? "#c41e3c" : "#14131c",
          text,
          bubble + 4,
          y - 63,
        );
      }
    } else {
      // Two hundred thousand lines, streaming off it.
      for (let i = 0; i < 18; i++) {
        const up = (t * 26 + i * 9) % 52;
        rect(
          ctx,
          i % 3 ? "#3fae5a" : "#ff5a5a",
          f.x + 12 + ((i * 13) % 40),
          y - up,
          3 + (i % 4) * 2,
          1,
        );
      }
    }
    // Here it comes, or here's your chance.
    if (f.mode === "wind" || f.mode === "open")
      sign(
        ctx,
        f.mode === "wind" ? "#ff3b3b" : "#7bd13c",
        "!",
        f.x - 5,
        y - (paper ? 84 : 58),
        3,
      );
  }

  function bottle(thing: Thing, beat: number) {
    const x = thing.x - 4;
    const y = FLOOR[thing.row];
    const full = !drunk.has(thing);
    if (thing.shape === "wine") {
      if (full) glass(x + 2, y - 9);
      rect(ctx, "#2f4a34", x - 6, y - 12, 5, 12);
      rect(ctx, "#2f4a34", x - 5, y - 17, 3, 5);
      rect(ctx, "#fff6e0", x - 6, y - 8, 5, 4);
    } else if (thing.shape === "cheese") {
      if (full) {
        for (let j = 0; j < 5; j++)
          rect(ctx, "#fff0a8", x + 6 - j * 2, y - 9 + j, 4 + j * 2, 1);
        rect(ctx, "#ffd23f", x - 3, y - 5, 13, 5);
        rect(ctx, "#d98f1c", x, y - 3, 2, 2);
        rect(ctx, "#d98f1c", x + 5, y - 4, 2, 2);
      }
    } else if (thing.shape === "cake") {
      rect(ctx, "#ffffff", x - 5, y - 1, 18, 1);
      if (full) {
        rect(ctx, "#e8b070", x - 3, y - 7, 14, 6);
        rect(ctx, "#ff8fc0", x - 3, y - 5, 14, 2);
        rect(ctx, "#fff6e0", x - 3, y - 9, 14, 2);
        rect(ctx, "#d8344a", x + 3, y - 11, 2, 2);
      }
    } else if (thing.shape === "coffee") {
      // Room for a decent coffee.
      rect(ctx, "#ffffff", x, y - 8, 8, 8);
      rect(ctx, "#ffffff", x + 8, y - 6, 2, 3);
      rect(ctx, full ? "#8a4a2c" : "#cfc6ff", x + 1, y - 8, 6, 2);
    } else {
      rect(ctx, "#dfe4ff", x + 2, y - 13, 4, 5);
      rect(ctx, "#dfe4ff", x, y - 9, 8, 9);
      rect(
        ctx,
        full ? (thing.colour ?? "#fff") : "#1f1230",
        x + 1,
        y - 8,
        6,
        7,
      );
      rect(ctx, "#ffffff", x + 2, y - 7, 1, 3);
    }
    if (!full) return;
    for (let i = 0; i < 3; i++) {
      const up = (beat + i * 5 + thing.x) % 16;
      rect(
        ctx,
        thing.colour ?? "#fff",
        x + 2 + ((i * 3 + up) % 4),
        y - 15 - up,
        1,
        1,
      );
    }
  }

  /** Everyone at the end of the run: both kids, the board, my wife and the
   *  baby. */
  function family(x: number, y: number, t: number) {
    const won = p.mode === "won";
    if (won) {
      tag("COACH", p.x, 61);
      tag("LARA", x + 16, 57);
      tag("NOAH", x + 39, 47);
      tag("DORI + MILI", x + 59, 65);
    }
    pose.figure(
      ctx,
      pose.daughter,
      won ? pose.wave(t) : pose.idle(t + 0.8),
      x + 20,
      y,
      -1,
    );
    pose.figure(
      ctx,
      pose.kid,
      won ? pose.wave(t + 0.4) : pose.idle(t),
      x + 37,
      y,
      -1,
    );
    // The board, stuck in the sand, duck side out.
    const bx = x + 53;
    for (let j = 0; j < 46; j++) {
      const half = 6.5 * Math.sin(((j + 3) / 54) * Math.PI) ** 0.6;
      const band =
        j > 34
          ? j % 6 < 3
            ? "#19b5a5"
            : "#ffffff"
          : j > 29
            ? "#ff7a2b"
            : "#fff6e0";
      rect(ctx, band, bx - half, y - 46 + j, half * 2, 1);
    }
    rect(ctx, "#ffd23f", bx - 2, y - 33, 5, 5);
    rect(ctx, "#14131c", bx - 3, y - 32, 6, 2);
    rect(ctx, "#ff7a2b", bx - 5, y - 30, 3, 1);
    const [hx, hy] = pose.figure(ctx, pose.wife, pose.carry(t), x + 74, y, -1);
    pose.baby(ctx, hx + 3, hy - 1);
  }

  function frame(now: number) {
    if (!running) return;
    // A 120 Hz screen asks twice as often as there's anything new to show.
    const fps = phase === "title" ? 30 : 60;
    if (now - last < 1000 / fps - 3) {
      requestAnimationFrame(frame);
      return;
    }
    spare += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (spare >= STEP) {
      update();
      spare -= STEP;
    }
    draw();
    // Nobody's playing: hold the picture and let the machine cool down.
    if (
      (phase === "done" && finale.t > PARTY) ||
      (phase === "title" && clock > TITLE_RUNS)
    ) {
      running = false;
      return;
    }
    requestAnimationFrame(frame);
  }

  function begin() {
    releaseKeys();
    leftEdge = -1;
    gifts.clear();
    springReady = magnetUntil = 0;
    chain = chainUntil = 0;
    Object.assign(p, start, { vx: 0, vy: 0, dir: 1, hp: 3, phase: 0 });
    enter("ground");
    for (const f of foes)
      Object.assign(f, {
        x: f.thing.x,
        blocks: 0,
        hp: f.foe.hits.length,
        mode: "wait",
        t: 0,
      });
    drunk.clear();
    gone.clear();
    shaking.clear();
    falling.length = 0;
    ghosts.length = 0;
    debris = [];
    Object.assign(horse, {
      x: leftOf(PADDOCK) + HERS,
      up: 0,
      vy: 0,
      speed: 0,
    });
    gate = 0;
    gateOpen = false;
    stuck = 0;
    extinct = false;
    signed = 0;
    caught.clear();
    counted.clear();
    floats.length = 0;
    points = 0;
    fived.clear();
    fives.clear();
    raised = null;
    leg = 0;
    waved.clear();
    errand = null;
    tried = -99;
    aside = null;
    for (const id of Object.keys(done) as (SpotId | GadgetId)[])
      delete done[id];
    Object.assign(ball, { x: BALL, y: FLOOR[1], vx: 0, vy: 0, lost: 0 });
    spot = null;
    hearts.length = 0;
    gesture.until = 0;
    elapsed = 0;
    room = -1;
    rpm = 0;
    wipe = 0;
    near = null;
    used.clear();
    powers.clear();
    opened.clear();
    knocks.clear();
    safe = 0;
    dazed = 0;
    lost = 0;
    jumped = false;
    freeze = 0;
    phase = "run";
  }

  return {
    releaseKeys,
    finishWave() {
      if (phase !== "surf") return;
      releaseKeys();
      surf.finish();
    },
    get playerFraction() {
      return (p.x - camera) / view;
    },
    get playing() {
      return phase !== "title" && phase !== "done";
    },
    /** The link of a door or sign at a point in the picture, 0 to 1. */
    linkAt(across: number, down: number) {
      if (phase !== "run") return undefined;
      const x = camera + across * view;
      const y = upright(down) * high;
      return THINGS.find((thing) => {
        if (!opens(thing) || roomOf(colOf(thing.x)) !== room) return false;
        const area = areaOf(thing);
        return (
          x >= area.x &&
          x < area.x + area.w &&
          y >= area.y &&
          y < area.y + area.h
        );
      })?.href;
    },
    /** Says hello to whoever is at a point in the picture, 0 to 1. */
    touch(across: number, down: number) {
      if (phase === "surf") {
        const other = surf.other(surfLeft() + across * view, down * high);
        if (other) surf.interact(other);
        return !!other;
      }
      if (phase !== "run") return false;
      return touch(camera + across * view - leftOf(room), upright(down) * high);
    },
    /** Whether there's somebody there to touch. */
    touches(across: number, down: number) {
      if (phase === "surf")
        return !!surf.other(surfLeft() + across * view, down * high);
      if (phase !== "run") return false;
      return !!under(
        camera + across * view - leftOf(room),
        upright(down) * high,
      );
    },
    /** For the automated play-through. */
    get state() {
      return {
        x: p.x,
        y: p.y,
        mode: p.mode,
        hp: p.hp,
        room,
        leg,
        at: ROOMS[room]?.id,
        magnet: clock < magnetUntil,
        coins: caught.size,
        phase,
        rpm,
        gate,
        elapsed,
        points,
        secrets: [...secrets.keys()].map(({ id }) => id),
        treasures: [...treasures.keys()].map(({ room }) => room),
        lost,
        foes: foes.map(({ hp, mode, x }) => ({ hp, mode, x })),
        ball: { ...ball },
        near: spot || p.mode === "sit" ? "meet" : near?.kind,
        surf: { ...surf.state },
        ride: ride.state,
      };
    },
    /** For the automated play-through: would he be hit there and then? */
    foresee(x: number, y: number, ahead: number) {
      const at = x - leftOf(room);
      const tall = 44 * (LOOKS[ROOMS[room].id]?.scale ?? 1);
      return !!hazards.foresee({ x: at, y, tall }, ahead * pace());
    },
    /** For looking at one room without running there first. */
    warp(id: RoomId, col = 1, row = 1) {
      Object.assign(p, {
        x: leftOf(roomAt(id)) + col * TILE,
        y: FLOOR[row],
        vx: 0,
      });
      enter("ground");
    },
    resize(width: number, tiny = false) {
      view = width;
      small = tiny;
      high = VIEW_H + (tiny ? 4 : 0);
      canvas.width = width;
      canvas.height = high;
      draw();
    },
    begin() {
      begin();
      synth.score("budapest");
    },
    /** Straight to one chapter, in through the way you'd have come. */
    jump(to: Stop) {
      begin();
      jumped = to !== ROOMS[0].id;
      if (to === "surf") {
        surfs();
        return;
      }
      synth.score(to);
      const at = roomAt(to);
      const from = ROOMS[at - 1]?.exit;
      if (!from) return;
      const [x, row] =
        from.way === "right"
          ? [14, from.row]
          : from.way === "up"
            ? [343, 2]
            : [14, 0];
      Object.assign(p, { x: leftOf(at) + x, y: FLOOR[row], fell: FLOOR[row] });
      wipe = 0.5;
    },
    /** Slower, for a hand in front of the camera. */
    ease(on: boolean) {
      gentle = on;
    },
    pause() {
      running = false;
      releaseKeys();
    },
    resume() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    },
    /** A punch or a high five in front of the camera. Whatever there is to do
     *  here takes either. Otherwise he copies what you did. */
    move(kind: Move) {
      if (phase === "run" && kind === "five" && !spot && !near) {
        gesture = { kind: "five", until: clock + 0.35 };
        synth.hiss(0.05, 0.2, 1800);
        return;
      }
      pressed.act = true;
    },
    press(key: Key, down: boolean) {
      if (down && !keys[key] && (key === "up" || key === "act"))
        pressed[key] = true;
      if (
        down &&
        !keys[key] &&
        phase === "run" &&
        key === "up" &&
        (p.mode === "land" || (p.mode === "air" && p.vy > 0))
      )
        jumpUntil = clock + 0.14;
      if (down && !keys[key] && phase === "run") {
        typed = [...typed, key].slice(-CODE.length);
        if (typed.join() === CODE.join()) {
          typed = [];
          p.hp = 7;
          find(SECRETS[SECRETS.length - 1]);
        }
      }
      keys[key] = down;
    },
  };
}
