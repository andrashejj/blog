// What the teaser says, scene by scene. The page draws these over the film, so
// changing one is a text edit. Up to two lines of about 27 characters.

export type Caption = {
  /** Seconds into the film. The cuts are on whole beats, half a second each. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  { from: 0.3, to: 1.5, lines: ["I grew up in Budapest."] },
  { from: 1.5, to: 2.5, lines: ["Then Germany."] },
  {
    from: 2.5,
    to: 4,
    lines: ["Then Switzerland,", "with Apuja and Édesanya."],
  },
  {
    from: 4,
    to: 5.25,
    lines: ["Mario, Pascal, Louis,", "later Nikos and Tamas."],
  },
  { from: 5.3, to: 6.5, lines: ["They're like family."] },
  { from: 6.5, to: 7.5, lines: ["Robotics at ETH Zurich."] },
  { from: 7.5, to: 8.4, lines: ["My thesis in Budapest."] },
  { from: 8.4, to: 9.5, lines: ["I met Dori there,", "the love of my life."] },
  {
    from: 9.5,
    to: 10.8,
    lines: ["I tried to build new things", "at Credit Suisse."],
  },
  {
    from: 10.8,
    to: 12,
    lines: ["Dinosaurs don't move,", "but they do pay well."],
  },
  { from: 12.05, to: 13, lines: ["Then they go extinct."] },
  {
    from: 13,
    to: 14.5,
    lines: ["So I joined a fintech", "and its deal team."],
  },
  { from: 14.5, to: 15.5, lines: ["Then NBK Labs, with Mario."] },
  { from: 15.5, to: 16.85, lines: ["Our wallet, Pier, sank."] },
  {
    from: 16.9,
    to: 18.5,
    lines: ["But we turned the ship", "and created Flipp."],
  },
  { from: 18.5, to: 19.5, lines: ["Then Motif, with Mario."] },
  { from: 19.5, to: 21, lines: ["Alive and kicking."] },
  { from: 21, to: 22.5, lines: ["I help others win too,", "like MCO."] },
  { from: 22.5, to: 23.3, lines: ["I talk to clients. A lot."] },
  { from: 23.33, to: 24.3, lines: ["Get them signed,"] },
  { from: 24.3, to: 25.1, lines: ["get them live"] },
  { from: 25.1, to: 26, lines: ["and keep them", "happy campers."] },
  {
    from: 26,
    to: 27.5,
    lines: ["Our cottage in Hungary,", "and Arpi's natural wine."],
  },
  { from: 27.5, to: 29, lines: ["My daughter rides.", "I'm her biggest fan."] },
  {
    from: 29,
    to: 30.5,
    lines: ["I love piling things up:", "surf club, boards, granola."],
  },
  { from: 30.5, to: 31.3, lines: ["Sunset Duckies,", "with my son."] },
  {
    from: 31.3,
    to: 32.5,
    lines: ["We surf every morning", "and train a lot."],
  },
  {
    from: 32.5,
    to: 34.5,
    lines: ["Dori and our three kids,", "one of them a newborn."],
  },
  { from: 34.5, to: 36, lines: ["Next stop: Portugal."] },
];
