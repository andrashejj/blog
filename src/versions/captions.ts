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
  // Zug
  {
    from: 2.5,
    to: 4,
    lines: ["Apuja, Édesanya, Nikos", "and Tamas in Switzerland."],
  },
  { from: 4, to: 5, lines: ["Robotics at ETH."] },
  // Marc Brandis Consulting, Credit Suisse and Avaloq, half a second each
  { from: 5, to: 6.5, lines: ["I built new things", "in banking."] },
  // NBK Labs
  { from: 6.5, to: 7.5, lines: ["Then my own company,", "with Mario."] },
  // MCO
  { from: 7.5, to: 8.5, lines: ["Awesome people", "around the globe."] },
  // Motif
  {
    from: 8.5,
    to: 10,
    lines: ["I build products with AI", "and fight off the bugs."],
  },
  // Wondr
  { from: 10, to: 10.8, lines: ["I talk to clients. A lot."] },
  { from: 10.83, to: 11.5, lines: ["Signed."] },
  // Baubiber
  {
    from: 11.5,
    to: 12.5,
    lines: ["Our cottage in Hungary,", "and Arpi's natural wine."],
  },
  { from: 12.5, to: 13.5, lines: ["Good people", "all along the way."] },
  {
    from: 13.5,
    to: 14.5,
    lines: ["My daughter rides.", "I'm her biggest fan."],
  },
  {
    from: 14.5,
    to: 16.5,
    lines: ["My wife and our three kids,", "in Mauritius for now."],
  },
  { from: 16.6, to: 18, lines: ["This is just the beginning."] },
];
