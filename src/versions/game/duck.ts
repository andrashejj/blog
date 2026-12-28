import { type Ctx, rect } from "./pixels";

// The Sunset Duckies badge, redrawn by hand in 33 pixels.
const INK: Record<string, string> = {
  k: "#1a0d14",
  r: "#e8391c",
  e: "#f2602a",
  o: "#ff8a1f",
  t: "#1f8a9c",
  d: "#0b5570",
  w: "#fff0d4",
  y: "#ffbe1a",
  s: "#d98a0c",
  c: "#dcb98e",
};
const BADGE = [
  ".............kkkkkkk.............",
  "..........kkkkkkrkkkkkk..........",
  "........kkkrrrrrrrrrrrkkk........",
  ".......kkrrrrrrrrrrrrrrrkk.......",
  ".....kkrrwwwwwwwwrrrrrrrrkkk.....",
  "....kkrwwwwwwwwwwwwreeeeeekkk....",
  "....krwwwddddddwwwwweeeeeeekk....",
  "...kkwwdddtttddddwwwreeeeeeekk...",
  "..kkwwddttddddttddwweeeeeeeekkk..",
  "..kwwddtdddttddddeeweeeeeeeeekk..",
  ".kkwddtddttdddteekkkkkkeeeeeekkk.",
  ".kwwdtddtdddteeekcccccckkooooook.",
  ".kwddtdtdddteeekccccccccckoooook.",
  "kkddtddtdddteekkkkcccccccckooookk",
  "kkdtddtddddteekyykkcccccccckoookk",
  "kkdtdtddddddtkyyyykccccccccckookk",
  "kddtdtddddkkkkkkkkkkkccccccckoook",
  "kkdtdtddddkkwkkkkkwkkkkcccccckokk",
  "kktddtddddkkkkkykkkkkkykkkcccktkk",
  "kkdtdttdddskkkeykkkkkyyyykkkckdkk",
  ".kwddddddkeeeeeeekkyyyyyyyskkkdk.",
  ".kwwwdddkeeeeeeeeeyyyyyyyyskdkdk.",
  ".kkdwwwddkkkeeeekkyyyyyyyyskddkk.",
  "..kddddddddkkkkkyyyyyyyyysskttk..",
  "..kkdkkdddddkyyyyyyyyyyyssktdkk..",
  "...kkyykkkkkyyyyyyyyyyyyysskdk...",
  "....kyyyyyyyyyykkkkyyyyyyyskk....",
  "....kkyyyyyyyyyyyyyyyyyyyyskk....",
  ".....kksyyyyyyyyyyyyyyyyyykk.....",
  ".......kksyyyyyyyyyyyyyykk.......",
  "........kkksssyyyyyyyykkk........",
  "..........kkkkkkskkkkkk..........",
  ".............kkkkkkk.............",
];
export const BADGE_H = BADGE.length;

/** `x` is the middle. */
export function duckBadge(ctx: Ctx, x: number, y: number) {
  BADGE.forEach((line, j) => {
    [...line].forEach((dot, i) => {
      if (INK[dot]) rect(ctx, INK[dot], x - 16 + i, y + j, 1, 1);
    });
  });
}
