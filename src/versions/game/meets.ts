import type { RoomId } from "./chapters";
import { people } from "./figure";

// Everything you can do on the way that isn't a fight, a drink or a link. All
// of it is optional: running straight past works too.

/** Somebody to high-five, at `x` in their room. */
export type Five = { room: RoomId; x: number; name: string };

const line = (room: RoomId, names: string[], from: number, gap: number) =>
  names.map((name, i): Five => ({ room, x: from + i * gap, name }));

export const FIVES: Five[] = [
  ...line("zug", ["Nikos", "Tamas"], 278, 19),
  ...line(
    "people",
    people.map(({ name }) => name[0] + name.slice(1).toLowerCase()),
    30,
    40,
  ),
  ...line("nbk", ["Mario"], 304, 0),
  ...line("mco", ["", "", ""], 316, 21),
  ...line("motif", ["Mario"], 214, 0),
  ...line("wondr", [""], 242, 0),
  ...line("baubiber", [""], 247, 0),
];
export const FRIENDS = FIVES.filter(({ room }) => room === "people").length;

/** Things to do at one place in a room. */
export type SpotId = "hug" | "robot" | "table" | "wake" | "pile";
export const SPOTS: {
  id: SpotId;
  room: RoomId;
  x: number;
  reach: number;
  text: string;
}[] = [
  {
    id: "hug",
    room: "zug",
    x: 40,
    reach: 16,
    text: "Space to hug Apuja and Édesanya.",
  },
  {
    id: "robot",
    room: "eth",
    x: 98,
    reach: 14,
    text: "Space to start the robot.",
  },
  {
    id: "table",
    room: "hungary",
    x: 192,
    reach: 22,
    text: "Space to sit down.",
  },
  {
    id: "wake",
    room: "creditsuisse",
    x: 82,
    reach: 16,
    text: "Space to wake it.",
  },
  {
    id: "pile",
    room: "tamarin",
    x: 138,
    reach: 18,
    text: "Space to pile on one more.",
  },
];

/** Where a finger or a click lands on each of them: from, to, and how high. */
export const TOUCH: Record<SpotId, [number, number, number]> = {
  hug: [44, 120, 44],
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
