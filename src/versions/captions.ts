// What the teaser says, scene by scene. The page draws these over the film, so
// changing one is a text edit. Up to two lines of about 27 characters.

export type Caption = {
  /** Seconds into the film. The cuts are on whole beats, half a second each. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  // The cellar
  { from: 0.4, to: 2, lines: ["It gets intense.", "I like it that way."] },
  // The doors to the companies
  { from: 2.1, to: 3.5, lines: ["I build products", "with my friends."] },
  // The fight
  {
    from: 3.6,
    to: 5,
    lines: ["I fight off the bugs", "before clients see them."],
  },
  // The airport
  { from: 5, to: 6, lines: ["A client needs me?", "I get on a plane."] },
  // India
  {
    from: 6.1,
    to: 8,
    lines: ["I work with awesome people", "around the globe."],
  },
  // The boardroom
  { from: 8, to: 8.9, lines: ["I talk to clients. A lot."] },
  { from: 9, to: 9.5, lines: ["Signed."] },
  {
    from: 9.6,
    to: 11,
    lines: ["Apuja, Édesanya, Nikos", "and Tamas in Switzerland."],
  },
  {
    from: 11.1,
    to: 12.5,
    lines: ["My daughter rides.", "I'm her biggest fan."],
  },
  {
    from: 12.6,
    to: 14.5,
    lines: ["Friends, family and Arpi's", "natural wine, in Hungary."],
  },
  {
    from: 14.6,
    to: 16.5,
    lines: ["My wife and our three kids,", "at home in Mauritius."],
  },
  { from: 16.6, to: 18, lines: ["Then I go surfing."] },
];
