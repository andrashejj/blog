// What the film says. The page draws these over it, so changing one is a text
// edit. Up to two lines of about 30 characters. The scenes they belong to are
// in scripts/film/scenes.ts.

/** When the page's own title takes over. */
export const TITLE = 67.2;

/** Whose music it is. The licence asks for the credit, so keep it on the page
 *  and in the film to share. */
export const music = {
  title: "Vice Police",
  by: "Tausdei",
  href: "https://opengameart.org/content/vice-police",
  licence: "https://creativecommons.org/licenses/by/3.0/",
};

export type Caption = {
  /** Seconds into the film. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  { from: 1.8, to: 4.5, lines: ["I grew up in Budapest."] },
  { from: 5.1, to: 9.3, lines: ["Then came Germany."] },
  { from: 9.9, to: 11.7, lines: ["Then Switzerland,"] },
  { from: 11.7, to: 14.1, lines: ["with my parents."] },
  { from: 14.7, to: 16.8, lines: ["I found friends there."] },
  { from: 16.8, to: 18.9, lines: ["They're like family."] },
  { from: 19.5, to: 23.7, lines: ["I studied robotics."] },
  { from: 24.3, to: 26.4, lines: ["Back in Budapest for my thesis,"] },
  { from: 26.4, to: 30.6, lines: ["I met Dori."] },
  { from: 31.5, to: 33, lines: ["Then the banks."] },
  { from: 33, to: 35.7, lines: ["Dinosaurs don't move."] },
  { from: 36.3, to: 38.7, lines: ["So I built my own ship."] },
  { from: 39, to: 41.4, lines: ["It sank."] },
  {
    from: 43.5,
    to: 47.7,
    lines: ["We built the next one", "with people everywhere."],
  },
  { from: 48.6, to: 51.9, lines: ["And the next, and the next."] },
  { from: 53.1, to: 57, lines: ["Home is an island now."] },
  { from: 60, to: 64.8, lines: ["Next stop: who knows."] },
];
