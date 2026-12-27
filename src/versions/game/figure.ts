import { type Ctx, limb, rect } from "./pixels";

// A jointed figure, posed by angle and drawn in whole pixels. Angles are in
// radians from straight down, positive towards the way the figure faces.
export type Pose = {
  lean: number;
  thighs: [number, number];
  shins: [number, number];
  arms: [number, number];
  hands: [number, number];
  /** Lift off the ground, on top of what the legs allow. */
  lift?: number;
};

export type Look = {
  skin: string;
  skinFar: string;
  hair: string;
  shirt: string;
  shirtFar: string;
  shorts: string;
  shortsFar: string;
  beard?: boolean;
  scale?: number;
};

export const andras: Look = {
  skin: "#e8a678",
  skinFar: "#b5744f",
  hair: "#2b1a1f",
  shirt: "#ffffff",
  shirtFar: "#b9c3dc",
  shorts: "#19b5a5",
  shortsFar: "#0f7f7c",
  beard: true,
};

export const kid: Look = {
  skin: "#f0b48a",
  skinFar: "#bd7f58",
  hair: "#a8713c",
  shirt: "#ffd23f",
  shirtFar: "#c99a1e",
  shorts: "#e0457b",
  shortsFar: "#a32a5b",
  scale: 0.68,
};

/** Boardroom rules: a jacket on top. The shorts stay. */
export const suited: Look = {
  ...andras,
  shirt: "#2f3f8f",
  shirtFar: "#1d2860",
};

export const teammates: Look[] = [
  {
    ...andras,
    skin: "#a86a42",
    skinFar: "#7a4a2c",
    hair: "#1a1016",
    shirt: "#ff7a2b",
    shirtFar: "#b8501a",
    shorts: "#2f3f8f",
    shortsFar: "#1d2860",
    beard: false,
  },
  {
    ...andras,
    skin: "#8f5836",
    skinFar: "#653c22",
    hair: "#1a1016",
    shirt: "#19b5a5",
    shirtFar: "#0f7f7c",
    shorts: "#4b2440",
    shortsFar: "#351a35",
    beard: true,
  },
  {
    ...andras,
    skin: "#b57a50",
    skinFar: "#855433",
    hair: "#1a1016",
    shirt: "#ffd23f",
    shirtFar: "#c99a1e",
    shorts: "#7a2a86",
    shortsFar: "#531a5c",
    beard: false,
  },
];

/** The prospect who finds everything very interesting. */
export const prospect: Look = {
  skin: "#d8b9a0",
  skinFar: "#a88a74",
  hair: "#8f8f9f",
  shirt: "#5a5a72",
  shirtFar: "#3c3c50",
  shorts: "#5a5a72",
  shortsFar: "#3c3c50",
};

export const shade: Look = {
  skin: "#3d4a8a",
  skinFar: "#262f63",
  hair: "#5b6bc0",
  shirt: "#4a58a3",
  shirtFar: "#2c3570",
  shorts: "#323d7d",
  shortsFar: "#1f2650",
};

export function run(phase: number): Pose {
  const f = phase * Math.PI * 2;
  const leg = (a: number): [number, number] => {
    const thigh = Math.sin(a) * 0.85 + 0.15;
    return [thigh, thigh - 0.2 - 1.25 * Math.max(0, Math.cos(a))];
  };
  const [ta, sa] = leg(f);
  const [tb, sb] = leg(f + Math.PI);
  const swing = Math.sin(f) * 0.95;
  return {
    lean: 0.24,
    thighs: [ta, tb],
    shins: [sa, sb],
    arms: [-swing, swing],
    hands: [-swing + 1.2, swing + 1.2],
    lift: Math.abs(Math.sin(f)) * 1.5,
  };
}

export const idle = (t: number): Pose => ({
  lean: 0.03,
  thighs: [0.1, -0.12],
  shins: [0.02, -0.16],
  arms: [-0.12 + Math.sin(t * 2) * 0.05, 0.12],
  hands: [0.1 + Math.sin(t * 2) * 0.05, 0.3],
});

export const leap: Pose = {
  lean: 0.32,
  thighs: [1.25, -0.85],
  shins: [0.55, -1.5],
  arms: [2.1, -0.9],
  hands: [2.4, -0.4],
};

export const fall: Pose = {
  lean: -0.08,
  thighs: [0.5, 0.05],
  shins: [-0.35, -0.6],
  arms: [2.5, 2.0],
  hands: [2.9, 2.5],
};

export const crouch: Pose = {
  lean: 0.55,
  thighs: [1.5, 1.2],
  shins: [-0.75, -0.95],
  arms: [0.4, 0.7],
  hands: [0.8, 1.1],
};

export const hang: Pose = {
  lean: 0,
  thighs: [0.12, -0.1],
  shins: [-0.1, -0.35],
  arms: [3.0, 3.0],
  hands: [3.1, 3.1],
};

export const drink: Pose = {
  lean: -0.16,
  thighs: [0.14, -0.14],
  shins: [0.04, -0.2],
  arms: [1.35, 0.1],
  hands: [2.75, 0.3],
};

export const guard: Pose = {
  lean: 0.08,
  thighs: [0.5, -0.45],
  shins: [0.05, -0.65],
  arms: [0.75, -0.7],
  hands: [1.7, -0.2],
};

export const lunge: Pose = {
  lean: 0.34,
  thighs: [1.05, -0.75],
  shins: [0.05, -0.85],
  arms: [1.5, -1.1],
  hands: [1.55, -1.3],
};

export const surfing = (low: number, t: number): Pose => ({
  lean: 0.35 + low * 0.35,
  thighs: [0.95 + low * 0.4, -0.75 - low * 0.35],
  shins: [-0.25 - low * 0.5, 0.35 + low * 0.35],
  arms: [1.45 + Math.sin(t * 5) * 0.15, -1.6],
  hands: [1.75, -1.9 + Math.sin(t * 4) * 0.2],
});

export const wave = (t: number): Pose => ({
  ...idle(t),
  arms: [2.6, 0.1],
  hands: [2.9 + Math.sin(t * 7) * 0.5, 0.2],
});

export function figure(
  ctx: Ctx,
  look: Look,
  pose: Pose,
  x: number,
  y: number,
  dir: 1 | -1,
  blade?: string,
) {
  const k = look.scale ?? 1;
  const [THIGH, SHIN, TORSO, ARM, HAND] = [10, 10, 13, 7, 7].map((n) => n * k);
  const wide = Math.max(2, Math.round(4 * k));
  const slim = Math.max(2, Math.round(3 * k));
  const to = (px: number, py: number, angle: number, length: number) =>
    [
      px + Math.sin(angle) * length * dir,
      py + Math.cos(angle) * length,
    ] as const;

  // The longest leg stands on the ground.
  const reach = [0, 1].map(
    (i) => Math.cos(pose.thighs[i]) * THIGH + Math.cos(pose.shins[i]) * SHIN,
  );
  const hipX = x;
  const hipY = y - Math.max(...reach) - 1 - (pose.lift ?? 0);
  const [neckX, neckY] = to(hipX, hipY, Math.PI - pose.lean, TORSO);

  const leg = (i: 0 | 1, skin: string, cloth: string) => {
    const [kx, ky] = to(hipX, hipY, pose.thighs[i], THIGH);
    const [fx, fy] = to(kx, ky, pose.shins[i], SHIN);
    limb(ctx, skin, kx, ky, fx, fy, slim);
    limb(ctx, cloth, hipX, hipY, kx, ky, wide);
    rect(ctx, skin, dir > 0 ? fx - 1 : fx - 3 * k, fy - 1, 4 * k, 2);
  };
  const arm = (i: 0 | 1, skin: string, cloth: string) => {
    const [ex, ey] = to(neckX, neckY + 2, pose.arms[i], ARM);
    const [hx, hy] = to(ex, ey, pose.hands[i], HAND);
    limb(ctx, skin, ex, ey, hx, hy, slim - 1 || 1);
    limb(ctx, cloth, neckX, neckY + 2, ex, ey, slim);
    return [hx, hy] as const;
  };

  arm(1, look.skinFar, look.shirtFar);
  leg(1, look.skinFar, look.shortsFar);
  leg(0, look.skin, look.shorts);
  limb(ctx, look.shirt, hipX, hipY - 2, neckX, neckY + 1, Math.round(6 * k));

  const hx = Math.round(neckX + dir * k);
  const hy = Math.round(neckY - 7 * k);
  const s = Math.round(6 * k);
  rect(ctx, look.skin, hx - s / 2, hy, s, s + 1);
  rect(ctx, look.hair, hx - s / 2 - (dir > 0 ? 1 : 0), hy - 2, s + 1, 3);
  rect(ctx, look.hair, dir > 0 ? hx - s / 2 - 1 : hx + s / 2 - 1, hy, 2, s - 1);
  if (look.beard) {
    rect(ctx, look.hair, dir > 0 ? hx : hx - s / 2, hy + s - 2, s / 2, 3);
  }
  const hand = arm(0, look.skin, look.shirt);
  if (blade) {
    const [bx, by] = to(hand[0], hand[1], pose.hands[0] + 0.12, 15);
    limb(ctx, blade, hand[0], hand[1], bx, by, 1);
  }
  return hand;
}
