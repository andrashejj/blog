// What the film says. The page draws these over it, so changing one is a text
// edit. Up to two lines of about 30 characters. The scenes they belong to are
// in scripts/film/scenes.ts.

/** When the page's own title takes over. */
export const TITLE = 66;

export type Caption = {
  /** Seconds into the film. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  {
    from: 3.5,
    to: 6.9,
    lines: ["It always starts with", "a good conversation."],
  },
  { from: 9, to: 13.5, lines: ["Then it goes around the world."] },
  { from: 17, to: 21.5, lines: ["Someone in India", "gives it wings."] },
  {
    from: 25,
    to: 29.75,
    lines: ["Everyone adds something", "I'd never have thought of."],
  },
  { from: 32, to: 36, lines: ["We build it together,", "robots included."] },
  { from: 41.5, to: 45.5, lines: ["And I get to see this face."] },
  { from: 47, to: 49.5, lines: ["Banks, bathrooms, a surf club."] },
  { from: 49.5, to: 52, lines: ["All at the same time."] },
  { from: 54.25, to: 57, lines: ["Unless the waves are good."] },
  { from: 62, to: 65.75, lines: ["So, what's your idea?"] },
];
