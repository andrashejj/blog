import type { Board } from "./billboards";
import type { Theme } from "./grid";
import { SHORE, WIDTHS } from "./meets";

// My life so far, one room at a time. The game runs through these in order.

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
  /** A door with the Duckies' badge over it. */
  badge?: boolean;
  /** What a potion comes in. A bottle, unless it says otherwise. */
  shape?: "coffee" | "cheese" | "wine" | "cake";
  foe?: Foe;
};

export type Foe = {
  look: "shade" | "prospect";
  /** One line per hit. The last one finishes it. */
  hits: string[];
  taunt: string;
};

export type RoomId =
  | "budapest"
  | "germany"
  | "zug"
  | "people"
  | "eth"
  | "hungary"
  | "brandis"
  | "creditsuisse"
  | "avaloq"
  | "nbk"
  | "pythagoras"
  | "mco"
  | "motif"
  | "wondr"
  | "baubiber"
  | "paddock"
  | "tamarin";

export type Way = "left" | "right" | "up" | "down";

type Room = {
  id: RoomId;
  title: string;
  /** Where it plays, for the line under the picture. */
  place: string;
  text: string;
  /** Three storeys of twelve tiles, or more where there are people to meet:
   *  see `wider`. The way through is never one straight
   *  line: up, back, and down again.
   *  = floor   l loose   s spikes   b plate   g gate   m moving walkway
   *  f fence   # solid   . nothing */
  map: [string, string, string];
  /** Where it leads on to the next one: off the side on one storey, or through
   *  the ceiling or the floor. */
  exit?: { way: "right"; row: number } | { way: "up" | "down" };
  /** The way through, for the arrow: column, storey, and where to from there. */
  route: [number, number, Way][];
  things: (Omit<Thing, "x"> & { col: number })[];
  theme: Theme;
};

const steel: Theme = {
  face: "#1d5c66",
  top: "#8fe3cf",
  wall: "#0f3440",
  dark: "#0a2430",
  light: "#16495a",
};

/** The same room at another width, with the new columns put in at `at`: one
 *  tile each for the three storeys. */
const wider = (
  map: Room["map"],
  width: number,
  fill: [string, string, string] = [".", "=", "#"],
  at = map[0].length,
) =>
  map.map(
    (row, i) =>
      row.slice(0, at) + fill[i].repeat(width - row.length) + row.slice(at),
  ) as Room["map"];

export const ROOMS: Room[] = [
  {
    id: "budapest",
    title: "Budapest",
    place: "Budapest, Hungary",
    text: "Jump into the parcel. Bounce on the crab to reach the roof.",
    map: ["........====", "=====l==..==", "===========#"],
    exit: { way: "right", row: 0 },
    route: [
      [7, 1, "up"],
      [11, 0, "right"],
    ],
    theme: {
      face: "#7d6a86",
      top: "#e8c9a0",
      wall: "#4a3a62",
      dark: "#2f2446",
      light: "#64507c",
    },
    things: [
      {
        kind: "potion",
        col: 2,
        row: 2,
        text: "Space to drink.",
        after: "Faster now.",
        colour: "#19b5a5",
      },
    ],
  },
  {
    id: "germany",
    title: "Germany",
    place: "Germany",
    text: "We moved to Germany. Drop down, then bounce back up.",
    map: ["=====.......", "====..======", "============"],
    exit: { way: "right", row: 1 },
    route: [
      [4.5, 0, "down"],
      [5, 2, "up"],
      [11, 1, "right"],
    ],
    theme: {
      face: "#7a6a4a",
      top: "#a9c25a",
      wall: "#5a4636",
      dark: "#3b2d2a",
      light: "#74604a",
    },
    things: [],
  },
  {
    id: "zug",
    title: "Zug",
    place: "Zug, Switzerland",
    text: "I moved here with my parents, Apuja and Édesanya.",
    map: ["....==....==", "====..=.===#", "............"],
    exit: { way: "up" },
    route: [
      [9, 1, "up"],
      [11, 0, "up"],
    ],
    theme: {
      face: "#7f8aa3",
      top: "#f4f7ff",
      wall: "#5b6685",
      dark: "#3c4563",
      light: "#93a0bd",
    },
    things: [
      {
        kind: "potion",
        col: 4,
        row: 0,
        text: "Cheese. Space to eat.",
        after: "Zug is still one of our homes.",
        colour: "#ffd23f",
        shape: "cheese",
      },
    ],
  },
  {
    id: "people",
    title: "My friends",
    place: "Switzerland",
    text: "My friends. They're like family.",
    map: wider(["............", ".===========", "===========."], WIDTHS.people),
    exit: { way: "right", row: 1 },
    route: [
      [6, 2, "left"],
      [0, 2, "up"],
      [WIDTHS.people - 1, 1, "right"],
    ],
    theme: {
      face: "#7a5638",
      top: "#ffcf8a",
      wall: "#4a3040",
      dark: "#2f1f33",
      light: "#644458",
    },
    things: [],
  },
  {
    id: "eth",
    title: "ETH Zurich",
    place: "Zurich, Switzerland",
    text: "I studied robotics here. Try the console.",
    map: ["............", "=====..=#.==", "============"],
    exit: { way: "right", row: 1 },
    route: [
      [4.4, 1, "down"],
      [9, 2, "up"],
      [11, 1, "right"],
    ],
    theme: {
      face: "#6f7590",
      top: "#e6dfd0",
      wall: "#3d4468",
      dark: "#272c4a",
      light: "#525a84",
    },
    things: [],
  },
  {
    id: "hungary",
    title: "Budapest again",
    place: "Budapest, Hungary",
    text: "I wrote my master's thesis here, and met Dori, the love of my life.",
    map: ["............", "========.==#", ".==========#"],
    exit: { way: "down" },
    route: [
      [7.5, 1, "down"],
      [4, 2, "left"],
      [1, 2, "down"],
    ],
    theme: {
      face: "#8a6a58",
      top: "#f0d2a0",
      wall: "#6a4450",
      dark: "#432b3c",
      light: "#8a5c60",
    },
    things: [],
  },
  {
    id: "brandis",
    title: "Marc Brandis Consulting",
    place: "Switzerland",
    text: "Then I went into consulting.",
    map: ["===.====....", "============", "############"],
    exit: { way: "right", row: 1 },
    route: [
      [7.4, 0, "down"],
      [11, 1, "right"],
    ],
    theme: {
      face: "#6b5648",
      top: "#d8b48a",
      wall: "#3f3a52",
      dark: "#2a273b",
      light: "#55506c",
    },
    things: [
      {
        kind: "potion",
        col: 6,
        row: 0,
        text: "Espresso. Space to drink.",
        after: "I have ADHD. My brain needs a certain RPM.",
        colour: "#8a4a2c",
        shape: "coffee",
      },
    ],
  },
  {
    id: "creditsuisse",
    title: "Credit Suisse",
    place: "Zurich, Switzerland",
    text: "Dinosaurs don't move. They do pay well.",
    map: wider(
      [".b=====.....", "=========g==", "############"],
      WIDTHS.creditsuisse,
    ),
    exit: { way: "right", row: 1 },
    route: [
      [7, 1, "up"],
      [1, 0, "down"],
      [WIDTHS.creditsuisse - 1, 1, "right"],
    ],
    theme: {
      face: "#5f6f92",
      top: "#dfe6f5",
      wall: "#2c3a5e",
      dark: "#1b2543",
      light: "#40517c",
    },
    things: [],
  },
  {
    id: "avaloq",
    title: "Avaloq",
    place: "Switzerland",
    text: "A fintech, and its deal team. Catch what you can.",
    map: wider(
      ["...........=", "===mmmmmm==#", "############"],
      WIDTHS.avaloq,
      [".", "=", "#"],
      9,
    ),
    exit: { way: "right", row: 0 },
    route: [
      [WIDTHS.avaloq - 2, 1, "up"],
      [WIDTHS.avaloq - 1, 0, "right"],
    ],
    theme: steel,
    things: [],
  },
  {
    id: "nbk",
    title: "NBK Labs",
    place: "Zug, Switzerland",
    text: "Mario and I built a wallet called Pier. Watch the water.",
    map: ["==........==", "====.===.==#", "............"],
    exit: { way: "up" },
    route: [
      [1.4, 0, "down"],
      [9, 1, "up"],
      [11, 0, "up"],
    ],
    theme: {
      face: "#8a5a3c",
      top: "#e0b27a",
      wall: "#5f3c30",
      dark: "#3c2526",
      light: "#7c5040",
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
    ],
  },
  {
    id: "pythagoras",
    title: "Pythagoras",
    place: "Zug, Switzerland",
    text: "Still by the lake, now for Pythagoras. The short way is the diagonal.",
    map: [".........===", "...========.", "===========."],
    exit: { way: "up" },
    route: [
      [6, 2, "left"],
      [2, 2, "up"],
      [8, 1, "up"],
      [11, 0, "up"],
    ],
    theme: {
      face: "#a8543c",
      top: "#e8906a",
      wall: "#8f4534",
      dark: "#5f2c2c",
      light: "#b86a50",
    },
    things: [
      {
        kind: "potion",
        col: 5,
        row: 1,
        text: "Zuger Kirschtorte. Space to eat.",
        after: "A cake full of cherry brandy. That's Zug.",
        colour: "#ff8fc0",
        shape: "cake",
      },
    ],
  },
  {
    id: "mco",
    title: "MCO",
    place: "Ireland",
    text: "The MCO team is upstairs. Take the rooftops.",
    map: wider(["......===...", "===..===#===", "===========."], WIDTHS.mco),
    exit: { way: "right", row: 1 },
    route: [
      [7, 2, "left"],
      [4, 2, "up"],
      [5.3, 1, "up"],
      [8.4, 0, "down"],
      [WIDTHS.mco - 1, 1, "right"],
    ],
    theme: {
      face: "#a8485a",
      top: "#ffc07a",
      wall: "#7a2f4b",
      dark: "#571f3a",
      light: "#98405c",
    },
    things: [
      {
        kind: "door",
        col: 1.4,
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
        kind: "potion",
        col: 6,
        row: 0,
        text: "Well climbed. Space to drink.",
        after: "When I interview engineers, I change the brief halfway.",
        colour: "#ffd23f",
      },
    ],
  },
  {
    id: "motif",
    title: "Motif",
    place: "Singapore",
    text: "Motif, with Mario again. And a bug on its way to a client.",
    map: ["...........=", "=====s=====#", "############"],
    exit: { way: "up" },
    route: [
      [10, 1, "up"],
      [11, 0, "up"],
    ],
    theme: steel,
    things: [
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
        kind: "foe",
        col: 9.6,
        row: 1,
        text: "It fights back. Space to parry its swing, then strike.",
        foe: {
          look: "shade",
          hits: ["Found it.", "Fixed it.", "Gone before the client saw it."],
          taunt: "“It works on my machine.”",
        },
      },
    ],
  },
  {
    id: "baubiber",
    title: "Baubiber",
    place: "Aszófő, Hungary",
    text: "Our cottage needed a builder. That became Baubiber, with Fabian and Christina.",
    map: wider(
      ["............", "===..=======", "===========."],
      WIDTHS.baubiber,
    ),
    exit: { way: "right", row: 1 },
    route: [
      [4, 2, "up"],
      [WIDTHS.baubiber - 1, 1, "right"],
    ],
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
        text: "Baubiber. It started here, after weeks of messages nobody answered.",
        href: "https://baubiber.com/",
        link: "Visit",
        board: {
          look: "site",
          y: 70,
          lines: [["BAUBIBER", 2]],
        },
      },
      {
        kind: "potion",
        col: 10,
        row: 1,
        text: "My friend Arpi's natural wine. Space to drink.",
        after: "We're doing up this old press house above Lake Balaton.",
        colour: "#ff9a4a",
        shape: "wine",
      },
    ],
  },
  {
    id: "wondr",
    title: "Wondr",
    place: "Singapore",
    text: "A client meeting. I put a jacket on.",
    map: ["..........==", "============", "##=========="],
    exit: { way: "right", row: 0 },
    route: [
      [9, 1, "up"],
      [11, 0, "right"],
    ],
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
        col: 9.5,
        row: 1,
        text: "Wondr Wealth. An adviser's whole day in one place.",
        href: "https://wondrwealth.com/",
        link: "Visit",
        board: {
          look: "neon",
          y: 22,
          lines: [
            ["WONDR", 2],
            ["WEALTH", 2],
          ],
        },
      },
      {
        kind: "foe",
        col: 7,
        row: 1,
        text: "“Very interesting.” Space to pitch as they push back.",
        foe: {
          look: "prospect",
          hits: [
            "I asked what's really stuck.",
            "I showed them the product.",
            "Price and rollout date agreed.",
            "Signed. Now get them live, and keep them happy campers.",
          ],
          taunt: "“Let's touch base next quarter.”",
        },
      },
    ],
  },
  {
    id: "paddock",
    title: "Riding lesson",
    place: "Mauritius",
    text: "My daughter rides. I'm her biggest fan. The other horse is free.",
    map: ["==..........", "====f===f===", "############"],
    exit: { way: "right", row: 1 },
    route: [
      [1.4, 0, "down"],
      [11, 1, "right"],
    ],
    theme: {
      face: "#b98a52",
      top: "#f0cf94",
      wall: "#8a5f38",
      dark: "#5f3f2a",
      light: "#a87848",
    },
    things: [],
  },
  {
    id: "tamarin",
    title: "Tamarin",
    place: "Tamarin, Mauritius",
    text: "High-five the Sunset Duckies on the way to the water.",
    map: wider(
      ["............", "============", "############"],
      WIDTHS.tamarin,
    ),
    route: [],
    theme: {
      face: "#e8a95a",
      top: "#ffe0a0",
      wall: "#b57440",
      dark: "#94582f",
      light: "#d69c5c",
    },
    things: [
      {
        kind: "door",
        col: 3,
        row: 1,
        text: "Sunset Duckies. The surf club, the boards and the granola.",
        href: "https://sunsetduckies.com",
        badge: true,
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
        col: SHORE / 32 - 0.5,
        row: 1,
        text: "Dori and Mili watch us paddle out. Race you, Noah and Lara!",
      },
    ],
  },
];
