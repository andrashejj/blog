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
  /** Hair down to the shoulders. */
  long?: boolean;
  /** A skirt instead of shorts, in this colour. */
  skirt?: string;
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

/** In a riding hat, or without it on the beach. */
export const daughter: Look = {
  skin: "#f0b48a",
  skinFar: "#bd7f58",
  hair: "#8a5a34",
  shirt: "#6fe3d0",
  shirtFar: "#3fa598",
  shorts: "#fff6e0",
  shortsFar: "#cdb8a8",
  long: true,
  scale: 0.76,
};

export const wife: Look = {
  skin: "#f0b48a",
  skinFar: "#c48a62",
  hair: "#6a4228",
  shirt: "#ff7f96",
  shirtFar: "#c4566e",
  shorts: "#ff7f96",
  shortsFar: "#c4566e",
  skirt: "#ff7f96",
  long: true,
  scale: 0.94,
};

/** Apuja with Andrea, and Édesanya with Burkhard: two couples, so never at
 *  the same table. */
export const apuja: Look = {
  skin: "#e0a27a",
  skinFar: "#ad754f",
  hair: "#c3c3cf",
  shirt: "#5b8cff",
  shirtFar: "#3c62bd",
  shorts: "#6b5a4a",
  shortsFar: "#4d4036",
};
export const andrea: Look = {
  skin: "#f0b48a",
  skinFar: "#c48a62",
  hair: "#b87a42",
  shirt: "#ffd23f",
  shirtFar: "#c99a1e",
  shorts: "#7a2f4b",
  shortsFar: "#571f3a",
  long: true,
  scale: 0.93,
};
export const edesanya: Look = {
  skin: "#e8b08a",
  skinFar: "#b9805c",
  hair: "#6f4226",
  shirt: "#c79bff",
  shirtFar: "#8f68c4",
  shorts: "#4a5388",
  shortsFar: "#363d68",
  skirt: "#4a5388",
  scale: 0.92,
};
export const burkhard: Look = {
  skin: "#e8a678",
  skinFar: "#b5744f",
  hair: "#7a6a5c",
  shirt: "#19b5a5",
  shirtFar: "#0f7f7c",
  shorts: "#3a3f5f",
  shortsFar: "#282c46",
};

/** Nikos and Tamas in Switzerland. */
export const friends: Look[] = [
  {
    ...andras,
    shirt: "#ff7a2b",
    shirtFar: "#b8501a",
    shorts: "#2f3f8f",
    shortsFar: "#1d2860",
  },
  {
    ...andras,
    hair: "#5a3a28",
    shirt: "#7bd13c",
    shirtFar: "#549428",
    shorts: "#4a4058",
    shortsFar: "#342c40",
    beard: false,
  },
];

export type Person = { name: string; look: Look };
/** Who I've built things and spent these years with. */
export const people: Person[] = [
  { name: "TAMAS", look: friends[1] },
  { name: "NIKOS", look: friends[0] },
  {
    name: "LOUIS",
    look: {
      skin: "#e8a678",
      skinFar: "#b5744f",
      hair: "#4a2f24",
      shirt: "#6fe3d0",
      shirtFar: "#3fa598",
      shorts: "#5a3a5c",
      shortsFar: "#3c263e",
    },
  },
  {
    name: "PASCAL",
    look: {
      skin: "#f0b48a",
      skinFar: "#bd7f58",
      hair: "#a8713c",
      shirt: "#ffd23f",
      shirtFar: "#c99a1e",
      shorts: "#4a5388",
      shortsFar: "#363d68",
    },
  },
  {
    name: "MARKO",
    look: {
      skin: "#e0a27a",
      skinFar: "#ad754f",
      hair: "#2b1a1f",
      shirt: "#ff7f96",
      shirtFar: "#c4566e",
      shorts: "#2f3f8f",
      shortsFar: "#1d2860",
    },
  },
  {
    name: "MIMI",
    look: {
      ...wife,
      hair: "#c9a05a",
      shirt: "#c79bff",
      shirtFar: "#8f68c4",
      shorts: "#c79bff",
      skirt: "#c79bff",
    },
  },
  {
    name: "DALMA",
    look: {
      ...wife,
      hair: "#4a2f24",
      shirt: "#19b5a5",
      shirtFar: "#0f7f7c",
      shorts: "#19b5a5",
      skirt: "#19b5a5",
    },
  },
  {
    name: "BARNA",
    look: {
      skin: "#f0b48a",
      skinFar: "#bd7f58",
      hair: "#6a4228",
      shirt: "#fff6e0",
      shirtFar: "#cdb8a8",
      shorts: "#4a4058",
      shortsFar: "#342c40",
      beard: true,
    },
  },
  {
    name: "STEFAN",
    look: {
      skin: "#f0b48a",
      skinFar: "#bd7f58",
      hair: "#c9a05a",
      shirt: "#5b8cff",
      shirtFar: "#3c62bd",
      shorts: "#4a4058",
      shortsFar: "#342c40",
    },
  },
];

/** Credit Suisse, on the far side of the gate. */
export const bankers: Person[] = [
  {
    name: "RUPEN",
    look: {
      skin: "#d8976a",
      skinFar: "#a26a45",
      hair: "#1a1016",
      shirt: "#19b5a5",
      shirtFar: "#0f7f7c",
      shorts: "#3a3f5f",
      shortsFar: "#282c46",
    },
  },
  {
    name: "TANJA",
    look: {
      skin: "#f0b48a",
      skinFar: "#c48a62",
      hair: "#c9a05a",
      shirt: "#e0457b",
      shirtFar: "#a32a5b",
      shorts: "#2f3f8f",
      shortsFar: "#1d2860",
      long: true,
      scale: 0.94,
    },
  },
];

/** Avaloq. */
export const fintech: Person[] = [
  {
    name: "MICHAEL",
    look: {
      skin: "#e8a678",
      skinFar: "#b5744f",
      hair: "#5a3a28",
      shirt: "#ff7a2b",
      shirtFar: "#b8501a",
      shorts: "#2f3f8f",
      shortsFar: "#1d2860",
    },
  },
];

/** The Onodys, Dori's family: the parents, then Zsofi, Robi with Anett, and
 *  Peti with Panni. */
export const onodys: Person[] = [
  {
    name: "ZSOFI",
    look: {
      ...wife,
      hair: "#b9a9a4",
      shirt: "#c79bff",
      shirtFar: "#8f68c4",
      shorts: "#c79bff",
      shortsFar: "#8f68c4",
      skirt: "#c79bff",
    },
  },
  {
    name: "TAMAS",
    look: {
      skin: "#eab08a",
      skinFar: "#b87c58",
      hair: "#a9a6b0",
      shirt: "#5b8cff",
      shirtFar: "#3a5fc0",
      shorts: "#4a4058",
      shortsFar: "#342c40",
    },
  },
  {
    name: "ZSOFI",
    look: {
      ...wife,
      hair: "#6a4228",
      shirt: "#ffd23f",
      shirtFar: "#c99a1e",
      shorts: "#ffd23f",
      shortsFar: "#c99a1e",
      skirt: "#ffd23f",
    },
  },
  {
    name: "ROBI",
    look: {
      skin: "#f0b48a",
      skinFar: "#bd7f58",
      hair: "#5a3a22",
      shirt: "#19b5a5",
      shirtFar: "#0f7f7c",
      shorts: "#2f3f8f",
      shortsFar: "#1d2860",
    },
  },
  {
    name: "ANETT",
    look: {
      ...wife,
      hair: "#c9a05a",
      shirt: "#ff7a2b",
      shirtFar: "#b8501a",
      shorts: "#ff7a2b",
      shortsFar: "#b8501a",
      skirt: "#ff7a2b",
    },
  },
  {
    name: "PETI",
    look: {
      skin: "#f0b48a",
      skinFar: "#bd7f58",
      hair: "#6a4228",
      shirt: "#fff6e0",
      shirtFar: "#cdb8a8",
      shorts: "#7a2a86",
      shortsFar: "#531a5c",
    },
  },
  {
    name: "PANNI",
    look: {
      ...wife,
      hair: "#4a2f24",
      shirt: "#7bd13c",
      shirtFar: "#549428",
      shorts: "#7bd13c",
      shortsFar: "#549428",
      skirt: "#7bd13c",
    },
  },
];

/** Pidgy the pigeon is hers. */
export const bron: Look = {
  skin: "#f0b48a",
  skinFar: "#bd7f58",
  hair: "#a8552c",
  shirt: "#7bd13c",
  shirtFar: "#549428",
  shorts: "#2f3f8f",
  shortsFar: "#1d2860",
  long: true,
  scale: 0.94,
};

/** Sunset Duckies, in the order they paddle out. Mark cheers from the pier. */
export type Duckie = Person & { fallAt: number };
export const duckies: Duckie[][] = [
  [
    {
      name: "MATS",
      fallAt: 10,
      look: {
        ...kid,
        hair: "#975022",
        shirt: "#ff7951",
        shirtFar: "#a33241",
        shorts: "#1d2860",
        shortsFar: "#151839",
      },
    },
    {
      name: "MAUD",
      fallAt: 12,
      look: {
        ...daughter,
        scale: 0.66,
        hair: "#d8a860",
        shirt: "#be85ff",
        shirtFar: "#763e9f",
      },
    },
  ],
  [
    {
      name: "ARJON",
      fallAt: 22,
      look: {
        skin: "#e0a27a",
        skinFar: "#ad754f",
        hair: "#2b1a1f",
        shirt: "#fff6e0",
        shirtFar: "#cdb8a8",
        shorts: "#e0457b",
        shortsFar: "#a32a5b",
      },
    },
    {
      name: "FEMKE",
      fallAt: 24,
      look: {
        skin: "#f0b48a",
        skinFar: "#c48a62",
        hair: "#d8a860",
        shirt: "#c79bff",
        shirtFar: "#8f68c4",
        shorts: "#19b5a5",
        shortsFar: "#0f7f7c",
        long: true,
        scale: 0.94,
      },
    },
  ],
  [
    {
      name: "TAYLOR",
      fallAt: 34,
      look: {
        ...daughter,
        scale: 0.69,
        hair: "#a8713c",
        shirt: "#75f1db",
        shirtFar: "#218c87",
        shorts: "#5534a9",
        shortsFar: "#391e71",
      },
    },
    {
      name: "ROBYN",
      fallAt: 48,
      look: {
        ...daughter,
        scale: 0.64,
        hair: "#653b2b",
        shirt: "#ff5984",
        shirtFar: "#ba2c61",
        shorts: "#fdd54d",
        shortsFar: "#da8835",
      },
    },
  ],
  [
    {
      name: "BRON",
      fallAt: 46,
      look: bron,
    },
  ],
];
export const mark: Person = {
  name: "MARK",
  look: {
    skin: "#e8a678",
    skinFar: "#b5744f",
    hair: "#4a2f24",
    shirt: "#5b8cff",
    shirtFar: "#3c62bd",
    shorts: "#fff6e0",
    shortsFar: "#cdb8a8",
  },
};
export const islanders = [...duckies.flat(), mark];

/** NBK Labs and Motif, with me. */
export const mario: Person = {
  name: "MARIO",
  look: {
    skin: "#e0a27a",
    skinFar: "#ad754f",
    hair: "#2b1a1f",
    shirt: "#e0457b",
    shirtFar: "#a32a5b",
    shorts: "#2a2d52",
    shortsFar: "#1b1d3a",
  },
};

/** Baubiber, with me. */
export const fabian: Look = {
  skin: "#f0b48a",
  skinFar: "#bd7f58",
  hair: "#8a5a34",
  shirt: "#7bd13c",
  shirtFar: "#549428",
  shorts: "#6b5a4a",
  shortsFar: "#4d4036",
};
export const christina: Look = {
  ...wife,
  hair: "#c9a05a",
  shirt: "#5b8cff",
  shirtFar: "#3c62bd",
  shorts: "#5b8cff",
  skirt: "#5b8cff",
};

/** Makes the wine. */
export const arpi: Look = {
  skin: "#e0a27a",
  skinFar: "#ad754f",
  hair: "#4a2f24",
  shirt: "#7a2a4a",
  shirtFar: "#551c34",
  shorts: "#3f5a48",
  shortsFar: "#2c4033",
};

/** Boardroom rules: a jacket on top. The shorts stay. */
export const suited: Look = {
  ...andras,
  shirt: "#2f3f8f",
  shirtFar: "#1d2860",
};

/** Connor, Rob, Paul, Srini, Phil, Angel and Brian, in the order of `MCO`. */
export const teammates: Look[] = [
  {
    ...andras,
    skin: "#f0b48a",
    skinFar: "#bd7f58",
    hair: "#a8552c",
    shirt: "#ff7a2b",
    shirtFar: "#b8501a",
    shorts: "#2f3f8f",
    shortsFar: "#1d2860",
    beard: true,
  },
  {
    ...andras,
    skin: "#eab08a",
    skinFar: "#b87c58",
    hair: "#5a3a22",
    shirt: "#5b8cff",
    shirtFar: "#3a5fc0",
    shorts: "#4b2440",
    shortsFar: "#351a35",
    beard: false,
  },
  {
    ...andras,
    skin: "#f0b48a",
    skinFar: "#bd7f58",
    hair: "#8f8f9f",
    shirt: "#19b5a5",
    shirtFar: "#0f7f7c",
    shorts: "#2f3f8f",
    shortsFar: "#1d2860",
    beard: false,
  },
  {
    ...andras,
    skin: "#a86a42",
    skinFar: "#7a4a2c",
    hair: "#1a1016",
    shirt: "#ffd23f",
    shirtFar: "#c99a1e",
    shorts: "#7a2a86",
    shortsFar: "#531a5c",
    beard: false,
  },
  {
    ...andras,
    skin: "#eab08a",
    skinFar: "#b87c58",
    hair: "#d8a860",
    shirt: "#e0457b",
    shirtFar: "#a32a5b",
    shorts: "#2f3f8f",
    shortsFar: "#1d2860",
    beard: false,
  },
  {
    ...andras,
    skin: "#d8976a",
    skinFar: "#a26a45",
    hair: "#2b1a1f",
    shirt: "#c79bff",
    shirtFar: "#8f68c4",
    shorts: "#3a3f5f",
    shortsFar: "#282c46",
    beard: false,
  },
  {
    ...andras,
    skin: "#f0b48a",
    skinFar: "#bd7f58",
    hair: "#8a5a34",
    shirt: "#7bd13c",
    shirtFar: "#549428",
    shorts: "#4a4058",
    shortsFar: "#342c40",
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

/** Both arms up, and off the ground. */
export const cheer = (t: number): Pose => ({
  ...idle(t),
  arms: [2.5, -2.5],
  hands: [2.9 + Math.sin(t * 8) * 0.3, -2.9],
  lift: Math.abs(Math.sin(t * 6)) * 5,
});

/** Holding something, or somebody. */
export const carry = (t: number): Pose => ({
  ...idle(t),
  arms: [0.35, 0.5],
  hands: [1.75, 1.6],
});

/** One arm up, palm out, mid-stride or standing. */
export const five = (from: Pose): Pose => ({
  ...from,
  arms: [2.2, from.arms[1]],
  hands: [2.5, from.hands[1]],
});

export const hug: Pose = {
  lean: 0.3,
  thighs: [0.2, -0.2],
  shins: [0.05, -0.25],
  arms: [1.5, 1.2],
  hands: [1.7, 1.5],
};

export const kick: Pose = {
  lean: -0.2,
  thighs: [1.3, -0.1],
  shins: [1.1, -0.2],
  arms: [-0.8, 1.1],
  hands: [-0.5, 1.4],
};

/** Across a table with a glass. `clink` reaches for the other one. */
export const seated = (t: number, clink: boolean): Pose => ({
  ...sit(t),
  lean: clink ? 0.22 : 0.02,
  arms: [clink ? 1.6 : 0.9, 0.6],
  hands: [clink ? 1.75 : 2.1, 1.4],
});

export const toast = (t: number): Pose => ({
  ...idle(t),
  arms: [1.5 + Math.sin(t * 3) * 0.08, 0.1],
  hands: [2.1, 0.3],
});

/** On a chair, or on a horse. */
export const sit = (t: number): Pose => ({
  lean: 0.06,
  thighs: [1.35, 1.2],
  shins: [0.05, -0.05],
  arms: [0.7 + Math.sin(t * 2) * 0.05, 0.6],
  hands: [1.5, 1.4],
});

/** Gives back where the front hand is, then the top of the head. */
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
  if (look.skirt) {
    for (let j = 0; j < 9 * k; j++)
      rect(
        ctx,
        look.skirt,
        hipX - (2.5 + j * 0.32) * k,
        hipY - 1 + j,
        (5 + j * 0.64) * k,
        1,
      );
  }
  limb(ctx, look.shirt, hipX, hipY - 2, neckX, neckY + 1, Math.round(6 * k));

  const hx = Math.round(neckX + dir * k);
  const hy = Math.round(neckY - 7 * k);
  const s = Math.round(6 * k);
  rect(ctx, look.skin, hx - s / 2, hy, s, s + 1);
  rect(ctx, look.hair, hx - s / 2 - (dir > 0 ? 1 : 0), hy - 2, s + 1, 3);
  rect(ctx, look.hair, dir > 0 ? hx - s / 2 - 1 : hx + s / 2 - 1, hy, 2, s - 1);
  if (look.long) {
    const back = dir > 0 ? hx - s / 2 - 2 : hx + s / 2;
    rect(ctx, look.hair, back, hy - 1, 2, s + 4);
  }
  if (look.beard) {
    rect(ctx, look.hair, dir > 0 ? hx : hx - s / 2, hy + s - 2, s / 2, 3);
  }
  const hand = arm(0, look.skin, look.shirt);
  if (blade) {
    const [bx, by] = to(hand[0], hand[1], pose.hands[0] + 0.12, 15);
    limb(ctx, blade, hand[0], hand[1], bx, by, 1);
  }
  return [...hand, hx, hy - 2] as const;
}

export type Coat = { coat: string; far: string; dark: string };
const BAY: Coat = { coat: "#a8623a", far: "#7a4329", dark: "#3b1f1c" };
/** The one I get to ride. */
export const GREY: Coat = { coat: "#e8dccb", far: "#b3a39a", dark: "#6f6478" };

/** A pony at a canter, with its rider or waiting for one. `phase` counts
 *  strides. */
export function pony(
  ctx: Ctx,
  rider: Look | null,
  x: number,
  y: number,
  phase: number,
  moving: boolean,
  t: number,
  { coat, far, dark } = BAY,
) {
  const turn = phase * Math.PI * 2;
  const bob = moving ? Math.round(Math.sin(turn) * 1.6) : 0;
  const top = y - 25 + bob;
  const leg = (at: number, lag: number, colour: string, front: boolean) => {
    const swing = moving ? Math.sin(turn + lag) * 0.75 : front ? 0.06 : -0.06;
    const fold = moving ? Math.max(0, Math.cos(turn + lag)) * 1.1 : 0;
    const kx = x + at + Math.sin(swing) * 8;
    const ky = top + 11 + Math.cos(swing) * 7;
    const shin = front ? swing - fold : swing - fold * 0.9;
    const fx = kx + Math.sin(shin) * 8;
    const fy = Math.min(y - 1, ky + Math.cos(shin) * 8);
    limb(ctx, colour, x + at, top + 9, kx, ky, 4);
    limb(ctx, colour, kx, ky, fx, fy, 2);
    rect(ctx, dark, fx - 1, fy - 1, 3, 2);
  };
  leg(9, 0.5, far, true);
  leg(-11, Math.PI + 0.5, far, false);
  // Tail, body, neck, head.
  const flick = Math.sin(moving ? turn : t * 2) * 2;
  limb(ctx, dark, x - 15, top + 3, x - 21, top + 9 + flick, 3);
  limb(ctx, dark, x - 21, top + 9 + flick, x - 22, top + 16 + flick, 2);
  limb(ctx, coat, x - 11, top + 6, x + 10, top + 6, 11);
  limb(ctx, coat, x + 11, top + 3, x + 18, top - 8, 7);
  limb(ctx, coat, x + 18, top - 9, x + 26, top - 4, 5);
  rect(ctx, coat, x + 16, top - 15, 2, 4);
  rect(ctx, "#fff6e0", x + 21, top - 9, 3, 2);
  rect(ctx, "#14101a", x + 19, top - 10, 1, 2);
  limb(ctx, dark, x + 8, top - 1, x + 14, top - 12, 3);
  limb(ctx, "#ffd23f", x + 24, top - 4, x + 5, top - 4, 1);
  leg(10, 0, coat, true);
  leg(-10, Math.PI, coat, false);
  rect(ctx, "#4a2440", x - 5, top, 11, 3);
  if (!rider) return;
  // Sitting on it: the figure stands on its longest leg, so place the hip.
  const k = rider.scale ?? 1;
  const seat = sit(t);
  const drop = (Math.cos(seat.thighs[1]) + Math.cos(seat.shins[1])) * 10 * k;
  figure(ctx, rider, seat, x - 1, top + drop, 1);
  const hx = x + 1;
  const hy = top - 13 * k - 8 * k;
  rect(ctx, "#1d2860", hx - 4, hy - 1, 8, 3);
  rect(ctx, "#1d2860", hx + 3, hy + 1, 3, 1);
}

/** Six months of baby, in a blanket. */
export function baby(ctx: Ctx, x: number, y: number) {
  rect(ctx, "#fff6e0", x - 4, y - 3, 9, 6);
  rect(ctx, "#ffd23f", x - 4, y + 1, 9, 1);
  rect(ctx, "#f4bd96", x - 5, y - 6, 5, 5);
  rect(ctx, "#a8713c", x - 5, y - 7, 5, 2);
}
