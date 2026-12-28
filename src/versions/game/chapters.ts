import type { Board } from "./billboards";
import type { Theme } from "./grid";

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
  | "mco"
  | "motif"
  | "wondr"
  | "baubiber"
  | "paddock"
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

const steel: Theme = {
  face: "#1d5c66",
  top: "#8fe3cf",
  wall: "#0f3440",
  dark: "#0a2430",
  light: "#16495a",
};

export const ROOMS: Room[] = [
  {
    id: "budapest",
    title: "Budapest",
    text: "I grew up here. Run.",
    map: ["............", "=====l==..==", "============"],
    theme: {
      face: "#7d6a86",
      top: "#e8c9a0",
      wall: "#4a3a62",
      dark: "#2f2446",
      light: "#64507c",
    },
    things: [
      {
        kind: "sign",
        col: 6.5,
        row: 1,
        text: "Boring work or fancy work? I like both. Space to read.",
        href: "/blog/boring-or-fancy",
        link: "Read",
        board: {
          look: "paper",
          y: 62,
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
    id: "germany",
    title: "Germany",
    text: "Then came Germany.",
    map: ["............", "====..======", "============"],
    theme: {
      face: "#7a6a4a",
      top: "#a9c25a",
      wall: "#5a4636",
      dark: "#3b2d2a",
      light: "#74604a",
    },
    things: [
      {
        kind: "sign",
        col: 6.6,
        row: 1,
        text: "Germany again: Baubiber is live in Mönchengladbach now.",
        href: "https://baubiber.com/",
        link: "Visit",
        board: {
          look: "site",
          y: 52,
          lines: [
            ["BAUBIBER", 2],
            ["MÖNCHENGLADBACH", 1],
          ],
        },
      },
    ],
  },
  {
    id: "zug",
    title: "Zug",
    text: "Then Zug. Apuja and Édesanya are here, and so are Nikos and Tamas.",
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
        text: "Where should we spend next year? I wrote the options down.",
        href: "/blog/planning-the-ultimate-year-of-life-and-work",
        link: "Read",
        board: { look: "trail", y: 52, lines: [["NEXT YEAR?", 1]] },
      },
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
    text: "My friends. They're like family.",
    map: ["............", "============", "############"],
    theme: {
      face: "#7a5638",
      top: "#ffcf8a",
      wall: "#4a3040",
      dark: "#2f1f33",
      light: "#644458",
    },
    things: [
      {
        kind: "sign",
        col: 10.9,
        row: 1,
        text: "I'm trying to get better at being there for the people I love.",
        href: "/blog/the-duck-is-charging",
        link: "Read",
        board: {
          look: "banner",
          y: 50,
          lines: [
            ["BEING", 1],
            ["THERE", 1],
          ],
        },
      },
    ],
  },
  {
    id: "eth",
    title: "ETH Zurich",
    text: "I studied robotics here.",
    map: ["............", "=====..=====", "============"],
    theme: {
      face: "#6f7590",
      top: "#e6dfd0",
      wall: "#3d4468",
      dark: "#272c4a",
      light: "#525a84",
    },
    things: [
      {
        kind: "sign",
        col: 9.8,
        row: 1,
        text: "These days it's kitchens: scan one, and walk around it in 3D.",
        href: "/blog/gaussian-splatting-in-baubiber",
        link: "Read",
        board: {
          look: "banner",
          y: 40,
          lines: [
            ["3D", 3],
            ["KITCHEN", 1],
          ],
        },
      },
    ],
  },
  {
    id: "hungary",
    title: "Hungary",
    text: "I wrote my master's thesis here, and met my wife.",
    map: ["............", "========.===", "============"],
    theme: {
      face: "#8a6a58",
      top: "#f0d2a0",
      wall: "#6a4450",
      dark: "#432b3c",
      light: "#8a5c60",
    },
    things: [
      {
        kind: "sign",
        col: 10,
        row: 1,
        text: "My wife and I took two quiet days, and came back with a list.",
        href: "/blog/new-year-resolutions",
        link: "Read",
        board: {
          look: "paper",
          y: 50,
          lines: [
            ["TWO", 1],
            ["HANGOVERS", 1],
          ],
        },
      },
    ],
  },
  {
    id: "brandis",
    title: "Marc Brandis Consulting",
    text: "Then I went into consulting.",
    map: ["....====....", "============", "############"],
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
        href: "/blog/the-duck-is-charging",
        link: "Read",
        colour: "#8a4a2c",
        shape: "coffee",
      },
      {
        kind: "sign",
        col: 9.7,
        row: 1,
        text: "AI slop looks fine. That's why teams ship it.",
        href: "/blog/take-anything-seriously",
        link: "Read",
        board: {
          look: "paper",
          y: 44,
          lines: [
            ["LOOKS", 2],
            ["FINE?", 2],
          ],
        },
      },
    ],
  },
  {
    id: "creditsuisse",
    title: "Credit Suisse",
    text: "Dinosaurs don't move. They do pay well.",
    map: ["............", "===b===g====", "############"],
    theme: {
      face: "#5f6f92",
      top: "#dfe6f5",
      wall: "#2c3a5e",
      dark: "#1b2543",
      light: "#40517c",
    },
    things: [
      {
        kind: "sign",
        col: 9.7,
        row: 1,
        text: "Good notes need a date. I learned that the hard way.",
        href: "/blog/knowledge-is-power-or",
        link: "Read",
        board: {
          look: "screen",
          y: 50,
          lines: [
            ["STILL", 2],
            ["TRUE?", 2],
          ],
        },
      },
    ],
  },
  {
    id: "avaloq",
    title: "Avaloq",
    text: "A fintech, and its deal team. Catch what you can.",
    map: ["............", "===mmmmmm===", "############"],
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
          y: 48,
          lines: [
            ["TRUNK", 2],
            ["AND TRAINS", 1],
          ],
        },
      },
    ],
  },
  {
    id: "nbk",
    title: "NBK Labs",
    text: "I start NBK Labs with Mario. Our wallet, Pier, sinks.",
    map: ["............", "====.===.===", "............"],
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
      {
        kind: "sign",
        col: 10.4,
        row: 1,
        text: "The regulator told us to change our name.",
        href: "/blog/full-on-business",
        link: "Read",
        board: {
          look: "roof",
          y: 36,
          lines: [
            ["THE LETTER", 1],
            ["FROM FINMA", 1],
          ],
        },
      },
    ],
  },
  {
    id: "mco",
    title: "Pythagoras, then MCO",
    text: "Helping MCO win, with awesome people. Take the rooftops.",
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
    id: "motif",
    title: "Motif",
    text: "Motif, with Mario again. And a bug on its way to a client.",
    map: ["............", "=====s======", "############"],
    theme: steel,
    things: [
      {
        kind: "sign",
        col: 4,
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
        kind: "foe",
        col: 9.6,
        row: 1,
        text: "It fights back. Space to parry its swing, then strike.",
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
    id: "wondr",
    title: "Wondr",
    text: "A client meeting. I put a jacket on.",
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
          link: {
            href: "/blog/go-to-market-struggles",
            label: "How I sell",
          },
        },
      },
    ],
  },
  {
    id: "baubiber",
    title: "Baubiber",
    text: "Aszófő, Hungary. Our cottage needed a builder, so I started Baubiber.",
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
    id: "tamarin",
    title: "Tamarin",
    text: "Mauritius, our home for now. We keep piling things up.",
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
        col: 6,
        row: 1,
        text: "My wife, our three kids and a board. One wave first.",
      },
    ],
  },
];
