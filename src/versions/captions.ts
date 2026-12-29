// What the teaser says, scene by scene. The page draws these over the film, so
// changing one is a text edit. Up to two lines of about 27 characters.

export type Caption = {
  /** Seconds into the film. The cuts are on whole beats, half a second each. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  { from: 0.6, to: 3, lines: ["I grew up in Budapest."] },
  { from: 3, to: 5, lines: ["Then Germany."] },
  {
    from: 5,
    to: 8,
    lines: ["Then Switzerland,", "with Apuja and Édesanya."],
  },
  {
    from: 8,
    to: 10.5,
    lines: ["Mario, Pascal, Louis,", "later Nikos and Tamas."],
  },
  { from: 10.6, to: 13, lines: ["They're like family."] },
  { from: 13, to: 15, lines: ["Robotics at ETH Zurich."] },
  { from: 15, to: 16.8, lines: ["My thesis in Budapest."] },
  { from: 16.8, to: 19, lines: ["I met Dori there,", "the love of my life."] },
  {
    from: 19,
    to: 21.6,
    lines: ["I tried to build new things", "at Credit Suisse."],
  },
  {
    from: 21.6,
    to: 24,
    lines: ["Dinosaurs don't move,", "but they do pay well."],
  },
  { from: 24.1, to: 26, lines: ["Then they go extinct."] },
  {
    from: 26,
    to: 29,
    lines: ["So I joined a fintech", "and its deal team."],
  },
  { from: 29, to: 31, lines: ["Then NBK Labs, with Mario."] },
  { from: 31, to: 33.7, lines: ["Our wallet, Pier, sank."] },
  {
    from: 33.8,
    to: 37,
    lines: ["But we turned the ship", "and created Flipp."],
  },
  { from: 37, to: 39, lines: ["Then Motif, with Mario."] },
  { from: 39, to: 42, lines: ["Alive and kicking."] },
  { from: 42, to: 45, lines: ["I help others win too,", "like MCO."] },
  { from: 45, to: 46.6, lines: ["I talk to clients. A lot."] },
  { from: 46.67, to: 48, lines: ["Get them signed,"] },
  { from: 48.05, to: 49.1, lines: ["get them live"] },
  { from: 49.1, to: 52, lines: ["and keep them", "happy campers."] },
  {
    from: 52,
    to: 55,
    lines: ["Our cottage in Hungary,", "and Arpi's natural wine."],
  },
  { from: 55, to: 58, lines: ["My daughter rides.", "I'm her biggest fan."] },
  {
    from: 58,
    to: 61,
    lines: ["I love piling things up:", "surf club, boards, granola."],
  },
  { from: 61, to: 62.6, lines: ["Sunset Duckies,", "with my son."] },
  {
    from: 62.6,
    to: 65,
    lines: ["We surf every morning", "and train a lot."],
  },
  {
    from: 65,
    to: 69,
    lines: ["Dori and our three kids,", "one of them a newborn."],
  },
  {
    from: 69,
    to: 72,
    lines: ["Next stop: who knows, but", "it's gonna be awesome!"],
  },
];
