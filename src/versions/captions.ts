// The page draws these over the film. The share copy burns in the same lines.
// Keep each line under 31 characters for a phone held upright.
// The scene clock is in storyboard seconds. Final cuts run one third faster.
export const SPEED = 4 / 3;
export const TITLE = 67.2 / SPEED;

export type Caption = {
  from: number;
  to: number;
  lines: [string, string?];
};

const script: Caption[] = [
  { from: 0.6, to: 4.5, lines: ["I grew up in Budapest."] },
  { from: 5, to: 9.4, lines: ["My parents and I", "moved to Germany."] },
  { from: 9.9, to: 14.1, lines: ["Then to Zug, Switzerland."] },
  {
    from: 14.7,
    to: 18.9,
    lines: ["The friends I made there", "are family now."],
  },
  { from: 19.5, to: 23.7, lines: ["I studied robotics at ETH."] },
  { from: 24.3, to: 27.3, lines: ["Back in Budapest", "to write my thesis."] },
  { from: 27.6, to: 30.9, lines: ["That's where I met Dori."] },
  { from: 31.5, to: 33.6, lines: ["I went into banking."] },
  { from: 33.6, to: 35.9, lines: ["Try moving a dinosaur."] },
  { from: 36.1, to: 38.5, lines: ["Mario and I built Pier."] },
  { from: 38.6, to: 40.3, lines: ["It sank."] },
  { from: 40.4, to: 43.1, lines: ["So we built Flipp."] },
  {
    from: 43.5,
    to: 47.7,
    lines: ["Today I work with teams", "all over the world."],
  },
  { from: 48.3, to: 51.2, lines: ["Six projects on the go."] },
  { from: 51.3, to: 54, lines: ["Then my son spots a wave."] },
  { from: 54, to: 57.6, lines: ["Home is Mauritius. For now."] },
  { from: 57.6, to: 60.4, lines: ["But who knows what's next?"] },
  {
    from: 60.4,
    to: 64.2,
    lines: ["The only thing certain with me", "is change."],
  },
  { from: 64.2, to: 67, lines: ["And it's going to be awesome."] },
];

export const captions = script.map(({ from, to, lines }) => ({
  from: from / SPEED,
  to: to / SPEED,
  lines,
}));
