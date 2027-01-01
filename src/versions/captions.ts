// What the teaser says. The page draws these over the film, so changing one is
// a text edit. Up to two lines of about 27 characters. It says very little on
// purpose: a question is better than an answer.

/** When the page's own title takes over, with him still in the air. */
export const TITLE = 28;

export type Caption = {
  /** Seconds into the film. Every cut is on a whole second. */
  from: number;
  to: number;
  lines: [string, string?];
};

export const captions: Caption[] = [
  { from: 0.5, to: 2, lines: ["Dinosaurs don't move,"] },
  { from: 2, to: 4, lines: ["but they do pay well."] },
  { from: 4.25, to: 6, lines: ["Then they go extinct."] },
  { from: 6.5, to: 8, lines: ["Ships sink."] },
  { from: 8.5, to: 10, lines: ["So you build another."] },
  { from: 18.25, to: 20, lines: ["All at the same time."] },
  { from: 25, to: 27, lines: ["Next stop: who knows."] },
];
