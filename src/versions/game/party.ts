import * as pose from "./figure";
import { type Head, dog } from "./pets";
import { type Ctx, limb, rect, sign } from "./pixels";

const ink = "#211338";
const gold = "#ffd23f";
const white = "#fff6e0";
const mint = "#75ffdd";

/** Far side of the break, behind the moving lip. Gives back
 *  Mark's head. */
export function pier(
  ctx: Ctx,
  x: number,
  time: number,
  cheering: boolean,
): Head {
  const t = Math.floor(time * 15) / 15;
  const deck = 71;
  for (let i = 0; i < 4; i++) {
    rect(ctx, ink, x - 23 + i * 15, deck, 3, 14);
    rect(ctx, "#974755", x - 23 + i * 15, deck + 1, 1, 11);
    for (let j = 0; j < 4; j++)
      rect(
        ctx,
        j % 2 ? "#b9779b" : ink,
        x - 24 + i * 15 + Math.sin(j * 3 + t * 4 + i) * 3,
        deck + 14 + j * 3,
        5 - j,
        1,
      );
  }
  rect(ctx, ink, x - 26, deck, 61, 4);
  rect(ctx, "#fdb673", x - 26, deck, 61, 1);
  // A windblown flag with the duck in sunglasses.
  rect(ctx, ink, x - 21, deck - 29, 1, 29);
  const y = deck - 27 + Math.round(Math.sin(time * 5));
  rect(ctx, ink, x - 37, y - 1, 17, 13);
  rect(ctx, gold, x - 36, y, 15, 11);
  rect(ctx, white, x - 32, y + 2, 7, 7);
  rect(ctx, ink, x - 33, y + 4, 7, 2);
  rect(ctx, "#f45325", x - 35, y + 6, 4, 2);
  const mark = cheering ? pose.cheer(t + 0.38) : pose.wave(t + 0.3);
  const his = pose.figure(
    ctx,
    { ...pose.mark.look, scale: 0.61 },
    mark,
    x + 19,
    deck,
    -1,
  );
  const hop = (mark.lift ?? 0) * 0.6;
  dog(ctx, 0, x + 8, deck, -1, t, { hop, small: true });
  dog(ctx, 1, x + 29, deck, -1, t, { hop: hop / 2, small: true });
  rect(ctx, ink, x + 9, deck - 39, 20, 9);
  sign(ctx, white, pose.mark.name, x + 11, deck - 37);
  rect(ctx, ink, x - 38, deck - 39, 46, 9);
  sign(ctx, white, "DORI + MILI", x - 36, deck - 37);
  const mum = pose.carry(t);
  mum.arms[1] = -2.35;
  mum.hands[1] = -2.8 + Math.sin(t * (cheering ? 12 : 5)) * 0.6;
  const hand = pose.figure(
    ctx,
    { ...pose.wife, scale: 0.59 },
    mum,
    x - 6,
    deck,
    -1,
  );
  pose.baby(ctx, hand[0] - 1, hand[1] - 1);
  if (cheering) {
    for (let i = 0; i < 3; i++) {
      const phase = (time * 1.35 + i / 3) % 1;
      const hx = x - 16 + i * 10 + Math.sin(time * 5 + i) * 2;
      const hy = deck - 21 - phase * 9;
      const color = i === 1 ? gold : "#ff5485";
      rect(ctx, color, hx - 2, hy, 2, 2);
      rect(ctx, color, hx + 1, hy, 2, 2);
      rect(ctx, color, hx - 1, hy + 1, 3, 2);
      rect(ctx, color, hx, hy + 3, 1, 1);
    }
  }
  return { look: pose.mark.look, x: his[2], y: his[3] };
}

export const WIPEOUT = 1.6;
const PADDLE = 3.2;
const STAND = 0.65;

// Two queues keep turning over. The next set starts while the last splash
// is still settling, without resetting the camera or the player's board.
export const SET_SECONDS = 48;
const slots = [0, 1].flatMap((lane) => {
  const people = pose.duckies.flatMap((group) =>
    group[lane] ? [group[lane]] : [],
  );
  return people.map((person, i) => {
    const previous = people[(i + people.length - 1) % people.length];
    const start = previous.fallAt + WIPEOUT - (i ? 0 : SET_SECONDS);
    return { person, lane, start, first: i ? start : lane ? -0.95 : -1.6 };
  });
});

export function lineup(t: number, released: Map<pose.Duckie, number>) {
  return slots.flatMap(({ person, lane, start, first }) => {
    const cycle = Math.max(0, Math.floor((t - start) / SET_SECONDS));
    const delayed = released.get(person);
    const age =
      delayed === undefined
        ? t - (cycle ? cycle * SET_SECONDS + start : first)
        : PADDLE + STAND;
    const fallAt = delayed ?? cycle * SET_SECONDS + person.fallAt;
    if (age < 0 || t >= fallAt + WIPEOUT) return [];
    const fall = Math.max(0, t - fallAt);
    const approach = Math.max(0, 1 - age / PADDLE);
    const rise = Math.min(1, Math.max(0, (age - PADDLE) / STAND));
    const mode =
      t >= fallAt
        ? "wipeout"
        : approach > 0
          ? "paddle"
          : rise < 1
            ? "stand"
            : "ride";
    return [{ person, lane, age, fall, approach, rise, mode }];
  });
}

/** The board kicks back. The rider pitches over the nose and disappears under the foam. */
function wipeout(ctx: Ctx, look: pose.Look, fall: number, board: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-45, -50, 90, 53);
  ctx.clip();
  const launch = Math.min(1, fall / 1.08);
  ctx.save();
  ctx.translate(-launch * 13, 123 * launch * launch - 97 * launch);
  ctx.rotate(-launch * 4.5);
  board();
  ctx.restore();
  const tilt = Math.min(1, fall / 0.73);
  ctx.translate(tilt * 6, 19 * tilt * tilt - 14 * tilt);
  ctx.rotate(tilt * 2.1);
  pose.figure(ctx, look, pose.fall, 0, 0, 1);
  ctx.restore();

  // An arc of whitewater lands in two expanding ripples.
  if (fall < 0.48) return;
  const splash = (fall - 0.48) / (WIPEOUT - 0.48);
  for (let i = 0; i < 17; i++) {
    const a = (splash - (i % 4) * 0.055) * 1.55;
    if (a < 0 || a >= 1) continue;
    const h = 9 + ((i * 13) % 16);
    rect(
      ctx,
      i % 3 ? white : mint,
      12 + (i - 8) * 3 * a,
      -4 * h * a * (1 - a),
      3,
      3,
    );
  }
  for (const dir of [-1, 1]) {
    const w = 17 * (1 - splash);
    rect(ctx, white, 10 + dir * 18 * splash - w / 2, 1, w, 2);
    rect(ctx, mint, 10 + dir * 13 * splash - w / 2, 4, w, 1);
  }
}

/** A second line of boards rides the shoulder, behind the family. Gives back
 *  the head of whoever is standing up. */
export function guest(
  ctx: Ctx,
  surfer: ReturnType<typeof lineup>[number],
  x: number,
  y: number,
  t: number,
  party: boolean,
  depth: number,
  hand?: 1 | -1,
  pidgy = false,
): Head | undefined {
  let head: Head | undefined;
  const { person, lane, age, fall, rise, mode } = surfer;
  const beat = Math.floor(t * 15) / 15;
  const angle = beat * 3 + lane * Math.PI;
  const lean = Math.sin(angle);
  const k = person.look.scale ?? 1;
  const look = { ...person.look, scale: k * (0.63 + 0.37 * depth) };
  const tip = Math.round((13 + 4 * depth) * k);
  const dy = lean * rise * 2 + (1 - rise);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  // Come over the back of the wave, showing the head and then the board.
  if (age < 0.65) {
    ctx.beginPath();
    ctx.rect(-40, -42, 80, 28 + age * 32);
    ctx.clip();
  }
  const board = () => {
    limb(ctx, ink, -tip, dy + 2, tip, -dy + 2, 2);
    limb(ctx, look.shirt, -tip, dy + 1, tip, -dy + 1, 2);
    limb(ctx, white, -tip, dy, tip, -dy - 1, 1);
  };
  if (mode === "wipeout") {
    wipeout(ctx, look, fall, board);
  } else {
    for (let i = 1; i < 6 + rise * 7; i++)
      rect(
        ctx,
        i % 2 ? mint : white,
        -tip - i * 1.5,
        dy + Math.sin(angle - i * 0.32) * i * 0.45,
        3,
        1,
      );
    board();
    ctx.save();
    if (rise < 0.65) {
      const prone = 1 - rise / 0.65;
      const stroke = Math.sin(beat * 6 + lane) * prone;
      ctx.translate(-tip * 0.88 * prone, -1);
      ctx.rotate(1.45 * prone);
      pose.figure(
        ctx,
        look,
        {
          lean: 0.65 * (1 - prone),
          thighs: [1.32 * (1 - prone), -0.98 * (1 - prone)],
          shins: [-0.6 * (1 - prone), 0.6 * (1 - prone)],
          arms: [1.35 + prone + stroke, -1.5 + 3.8 * prone - stroke],
          hands: [1.65 + prone + stroke, -1.9 + 4.5 * prone - stroke],
        },
        0,
        0,
        1,
      );
    } else {
      const stance = pose.surfing(
        mode === "stand" ? 1 : (lean + 1) * 0.4,
        beat,
      );
      if (!hand && party && mode === "ride") {
        stance.arms = [2.5, -2.5];
        stance.hands = [2.9, -2.9];
      }
      const [, , hx, hy] = pose.figure(
        ctx,
        look,
        hand ? pose.five(pose.surfing(0.35, beat)) : stance,
        0,
        0,
        hand ?? 1,
      );
      if (mode === "ride")
        head = {
          look: person.look,
          x: Math.round(x) + hx,
          y: Math.round(y) + hy,
        };
    }
    ctx.restore();
  }
  if (!hand && depth < 0.9 && age > 0.55 && fall < 0.48) {
    const width = person.name.length * 4 + 3;
    const top =
      -11 -
      k * (10 + 16 * Math.min(1, rise / 0.5) + 16 * depth) -
      (pidgy ? 5 : 0);
    rect(ctx, ink, -width / 2, top, width, 9);
    sign(ctx, party ? gold : white, person.name, -width / 2 + 2, top + 2);
  }
  ctx.restore();
  return head;
}

/** A speech bubble at the raised hand and a burst at the point of contact. */
export function palm(
  ctx: Ctx,
  x: number,
  y: number,
  age: number,
  name: string,
) {
  if (age < 0) {
    const half = Math.max(13, name.length * 2 + 2);
    rect(ctx, ink, x - half, y - 30, half * 2 + 1, 20);
    sign(ctx, white, name, x - name.length * 2 + 1, y - 28);
    rect(ctx, gold, x - 12, y - 21, 25, 10);
    sign(ctx, ink, "FIVE!", x - 9, y - 19);
    for (let i = 0; i < 4; i++)
      rect(ctx, gold, x - 3 + i, y - 11 + i, 7 - i * 2, 1);
    return;
  }
  const radius = 4 + age * 38;
  for (let i = 0; i < 10; i++) {
    const dx = Math.cos((i * Math.PI) / 5);
    const dy = Math.sin((i * Math.PI) / 5);
    limb(
      ctx,
      i % 2 ? gold : white,
      x + dx * radius,
      y + dy * radius,
      x + dx * (radius + 5),
      y + dy * (radius + 5),
      2,
    );
  }
}

export type ExitBoard = {
  look: pose.Look;
  colour: string;
  // Fraction of the visible width, so turning a phone won't strand a rider.
  from: number;
  y: number;
  scale: number;
};

export const RIDE_OUT = 5.6;
const smooth = (n: number) => {
  const p = Math.min(1, Math.max(0, n));
  return p * p * (3 - 2 * p);
};

/** Two rows assemble on the face. The controlled board is last over the lip. */
export function rideOut(
  ctx: Ctx,
  boards: ExitBoard[],
  t: number,
  left: number,
  view: number,
): Head[] {
  const close = view < 210;
  const heads: Head[] = [];
  for (const [i, board] of boards.entries()) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    const gather = smooth((t - (i % 3) * 0.1) / 1.65);
    const launch = t - 2.1 - (4 - col) * 0.23 - row * 0.55;
    const run = Math.max(0, launch);
    const x0 = 0.84 - (4 - col) * 0.17 + row * 0.04;
    const x =
      left +
      view *
        (board.from + (x0 - board.from) * gather + run * (0.25 + 0.24 * run));
    if (x > left + view + 30 || x < left - 30) continue;
    const air = Math.max(0, Math.min(1, (run - 0.24) / 1.05));
    const jump = 4 * air * (1 - air);
    const wave = 100 + row * 53 + col * 4 + Math.sin(t * 4 + col) * 4;
    const y =
      board.y +
      (wave - board.y) * gather -
      jump * (48 + row * 28) +
      10 * Math.sin(run * 5);
    const k =
      (board.look.scale ?? 1) *
      (board.scale + ((close ? 0.56 : 0.88) - board.scale) * gather);
    const tip = 17 * k;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (jump < 0.1) {
      for (let j = 0; j < 12; j++)
        rect(
          ctx,
          j % 3 ? white : mint,
          -tip - j * 1.6,
          Math.sin(j + t * 19) * j * 0.45,
          3,
          2,
        );
    }
    ctx.rotate(jump * (air - 0.55) * 1.9 - 0.09);
    limb(ctx, ink, -tip, 2, tip, 2, 3);
    limb(ctx, board.colour, -tip, 1, tip, 1, 2);
    limb(ctx, white, -tip, 0, tip + 1, -1, 1);
    const poseOnBoard = pose.surfing(run > 0 && !jump ? 1 : 0.3, t + i);
    if (jump || (gather === 1 && run === 0)) {
      poseOnBoard.arms = [2.4, -2.5];
      poseOnBoard.hands = [2.9, -2.9];
    }
    const [, , hx, hy] = pose.figure(
      ctx,
      { ...board.look, scale: k },
      poseOnBoard,
      0,
      0,
      1,
    );
    ctx.restore();
    if (jump < 0.1)
      heads.push({
        look: board.look,
        x: Math.round(x) + hx,
        y: Math.round(y) + hy,
      });
  }
  if (t > 0.9 && t < 3.2) {
    const label = "SUNSET DUCKIES!";
    const k = close ? 1 : 2;
    const x = left + view / 2 - label.length * 2 * k;
    const y =
      12 - 25 * (1 - smooth((t - 0.9) / 0.38)) - 25 * smooth((t - 2.85) / 0.35);
    sign(ctx, ink, label, x + 1, y + 2, k);
    sign(ctx, gold, label, x, y, k);
  }
  return heads;
}

/** Whitewater washes across the last board into the fireworks. */
export function washOut(ctx: Ctx, t: number, left: number, view: number) {
  const wash = smooth((t - (RIDE_OUT - 0.62)) / 0.62);
  if (wash > 0)
    for (let x = 0; x < view; x += 2) {
      const h =
        wash * (224 + 9 * Math.sin(x * 0.07 + t * 8) + 6 * Math.sin(x * 0.23));
      rect(ctx, mint, left + x, 200 - h - 4, 2, h + 4);
      rect(ctx, white, left + x, 200 - h, 2, h);
    }
}
