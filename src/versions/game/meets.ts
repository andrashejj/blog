import type { RoomId } from "./chapters";
import { people } from "./figure";

// Everything you can do on the way that isn't a fight, a drink or a link. All
// of it is optional: running straight past works too.

/** Somebody to high-five, at `x` in their room. */
export type Five = { room: RoomId; x: number; name: string };

const line = (room: RoomId, names: string[], from: number, gap: number) =>
  names.map((name, i): Five => ({ room, x: from + i * gap, name }));

/** Where the line of friends starts. */
export const LINE = 46;
export const LINE_GAP = 33;

/** The team at MCO, on the last roof. */
export const MCO = ["CONNOR", "ROB", "PAUL", "SRINI", "PHIL"];
export const CREW = 299;
export const CREW_GAP = 18;

const proper = (name: string) => name[0] + name.slice(1).toLowerCase();

export const FIVES: Five[] = [
  ...line(
    "people",
    people.map(({ name }) => proper(name)),
    LINE,
    LINE_GAP,
  ),
  ...line("nbk", ["Mario"], 304, 0),
  ...line("mco", MCO.map(proper), CREW, CREW_GAP),
  ...line("motif", ["Mario"], 214, 0),
  ...line("wondr", [""], 242, 0),
  ...line("baubiber", ["Dori"], 258, 0),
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
  { room: "tamarin", x: 212 },
  { room: "tamarin", x: 229 },
  { room: "tamarin", x: 266 },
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
  ...FIVES.filter(({ room }) => room !== "wondr" && room !== "baubiber").map(
    (what, i): Voice => ({
      room: what.room,
      x: what.x,
      up: what.room === "mco" ? 74 : 60,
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
    x: 229,
    up: 38,
    lines: ["COME SURF WITH US!", "THE WAVES ARE GOOD!"],
  },
];
