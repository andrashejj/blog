import type { RoomId } from "./chapters";
import { bankers, fintech, islanders, onodys, people } from "./figure";

// Everything you can do on the way that isn't a fight, a drink or a link. All
// of it is optional: running straight past works too.

/** Somebody to high-five, at `x` in their room. */
export type Five = { room: RoomId; x: number; name: string };

const line = (room: RoomId, names: string[], from: number, gap: number) =>
  names.map((name, i): Five => ({ room, x: from + i * gap, name }));

// Where people stand, and how far apart. The rooms below grow with these
// lists: add a name and there's more floor.

/** The line of friends in Switzerland. */
export const LINE = 46;
export const LINE_GAP = 33;
/** The team at MCO, on the last roof. */
export const MCO = ["CONNOR", "ROB", "PAUL", "SRINI", "PHIL", "ANGEL", "BRIAN"];
export const CREW = 304;
export const CREW_GAP = 34;
/** Credit Suisse, past the vault. */
export const VAULT = 400;
export const VAULT_GAP = 38;
/** Avaloq, past the last deadline. */
export const RACK = 306;
export const RACK_GAP = 34;
/** Dori's family at the press house, past the wine. */
export const VINES = 412;
export const VINES_GAP = 34;
/** Mauritius, between the granola and my family. */
export const SAND = 208;
export const SAND_GAP = 34;
/** Where my family waits on the beach. */
export const SHORE = SAND + islanders.length * SAND_GAP + 4;

const TILE = 32;
/** How many tiles wide a room has to be to reach this far. */
const tiles = (to: number) => Math.max(12, Math.ceil(to / TILE));
export const WIDTHS = {
  people: tiles(LINE + people.length * LINE_GAP + 8),
  creditsuisse: tiles(VAULT + bankers.length * VAULT_GAP),
  // Here the climb out comes after the last of them.
  avaloq: tiles(RACK + (fintech.length - 1) * RACK_GAP + 14 + TILE * 2),
  mco: tiles(CREW + MCO.length * CREW_GAP),
  baubiber: tiles(VINES + onodys.length * VINES_GAP),
  tamarin: tiles(SHORE + 124),
};

const proper = (name: string) => name[0] + name.slice(1).toLowerCase();

export const FIVES: Five[] = [
  ...line(
    "people",
    people.map(({ name }) => proper(name)),
    LINE,
    LINE_GAP,
  ),
  ...line(
    "creditsuisse",
    bankers.map(({ name }) => proper(name)),
    VAULT,
    VAULT_GAP,
  ),
  ...line(
    "avaloq",
    fintech.map(({ name }) => proper(name)),
    RACK,
    RACK_GAP,
  ),
  ...line("nbk", ["Mario"], 304, 0),
  ...line("mco", MCO.map(proper), CREW, CREW_GAP),
  ...line("motif", ["Mario"], 214, 0),
  ...line("wondr", [""], 242, 0),
  ...line("baubiber", ["Dori"], 258, 0),
  ...line(
    "baubiber",
    onodys.map(({ name }) => proper(name)),
    VINES,
    VINES_GAP,
  ),
  ...line(
    "tamarin",
    islanders.map(({ name }) => proper(name)),
    SAND,
    SAND_GAP,
  ),
];
export const FRIENDS = FIVES.filter(({ room }) => room === "people").length;

/** Things to do at one place in a room. */
export type SpotId = "apuja" | "edesanya" | "robot" | "table" | "wake" | "pile";
export const SPOTS: {
  id: SpotId;
  room: RoomId;
  x: number;
  reach: number;
  text: string;
}[] = [
  {
    id: "apuja",
    room: "zug",
    x: 40,
    reach: 34,
    text: "Space to hug Apuja.",
  },
  {
    id: "edesanya",
    room: "zug",
    x: 258,
    reach: 28,
    text: "Space to hug Édesanya.",
  },
  {
    id: "robot",
    room: "eth",
    x: 98,
    reach: 28,
    text: "Space to start the robot.",
  },
  {
    id: "table",
    room: "hungary",
    x: 192,
    reach: 38,
    text: "Space to sit down.",
  },
  {
    id: "wake",
    room: "creditsuisse",
    x: 82,
    reach: 30,
    text: "Space to wake it.",
  },
  {
    id: "pile",
    room: "tamarin",
    x: 138,
    reach: 30,
    text: "Space to pile on one more.",
  },
];

/** Where a finger or a click lands on each of them: from, to, and how high. */
export const TOUCH: Record<SpotId, [number, number, number]> = {
  apuja: [44, 120, 58],
  edesanya: [256, 350, 62],
  robot: [106, 124, 26],
  table: [142, 212, 48],
  wake: [96, 224, 48],
  pile: [158, 194, 108],
};
/** Who else says hello when you touch them. */
export const OTHERS: { room: RoomId; x: number }[] = [
  { room: "baubiber", x: 170 },
  { room: "baubiber", x: 216 },
  { room: "baubiber", x: 366 },
  { room: "tamarin", x: SHORE + 20 },
  { room: "tamarin", x: SHORE + 37 },
  { room: "tamarin", x: SHORE + 74 },
];

/** Where I sit at the café, across the table from her. */
export const SEAT = 198;
/** Glasses to clink before the hearts really get going. */
export const CLINKS = 3;
export const CLINKED = ["Cheers.", "And another.", "We have three kids now."];
export const WOKEN = [
  "It opened one eye.",
  "It went back to sleep.",
  "Still not moving. Still paying well.",
];
export const ROBOT = ["It flips.", "It dances.", "It flips. Again."];
export const PILED = ["One more.", "And another.", "It'll hold."];

/** Budapest: the ball, and where the goal starts. */
export const BALL = 104;
export const GOAL = 344;

/** How far away you can be and still be good for a high five. */
export const REACH = 36;

/** What people call out, over their own heads, as soon as you're in earshot. */
export type Voice = {
  room: RoomId;
  x: number;
  /** Top of the head, above the floor. */
  up: number;
  /** One after the other while you're on your way. */
  lines: string[];
  /** Once you've done it. They're always up for another. */
  after?: string[];
  /** What doing it means. Without one they're only talking. */
  what?: Five | SpotId | "cheer";
};
export const EARSHOT = 170;

const HELLO = [
  ["HI ANDRAS!", "GIVE ME FIVE!"],
  ["ANDRAS! OVER HERE!", "HIGH FIVE!"],
  ["COME ON, HIGH FIVE!", "DON'T LEAVE ME HANGING!"],
  ["THERE YOU ARE!", "HIGH FIVE!"],
];
const AGAIN = ["YEAH! AGAIN!", "ONE MORE!", "HA! AGAIN!"];

export const VOICES: Voice[] = [
  ...FIVES.filter(({ name }) => name && name !== "Dori").map(
    (what, i): Voice => ({
      room: what.room,
      x: what.x,
      up: 60,
      lines: HELLO[i % HELLO.length],
      after: AGAIN,
      what,
    }),
  ),
  {
    room: "zug",
    x: 58,
    up: 54,
    lines: ["SZIA ANDRAS!", "COME HERE, HUG!"],
    after: ["ONE MORE HUG!"],
    what: "apuja",
  },
  {
    room: "zug",
    x: 272,
    up: 60,
    lines: ["ANDRAS! SZIA!", "GIVE ME A HUG!"],
    after: ["ONE MORE HUG!"],
    what: "edesanya",
  },
  {
    room: "hungary",
    x: 156,
    up: 54,
    lines: ["HI, I'M DORI!", "SIT WITH ME?"],
    after: ["CHEERS!"],
    what: "table",
  },
  {
    room: "baubiber",
    x: 258,
    up: 64,
    lines: ["THERE YOU ARE!", "COME HERE, HUG!"],
    after: ["ONE MORE HUG!"],
    what: FIVES.find(({ room }) => room === "baubiber"),
  },
  { room: "baubiber", x: 366, up: 48, lines: ["TRY MY WINE!"] },
  {
    room: "wondr",
    x: 242,
    up: 48,
    lines: ["WE'RE LIVE!", "HIGH FIVE!"],
    after: AGAIN,
    what: FIVES.find(({ room }) => room === "wondr"),
  },
  {
    room: "tamarin",
    x: SHORE + 37,
    up: 38,
    lines: ["COME SURF WITH US!", "THE WAVES ARE GOOD!"],
  },
];
