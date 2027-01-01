// The storyboard for the next film: my life so far, as one walk. I start with a
// cardboard box on a string in Budapest, and it comes along everywhere. Every
// place puts something on it, until it flies. `stills.mjs` draws it.
import * as people from "../../src/versions/game/figure";
import type { Look, Pose } from "../../src/versions/game/figure";
import {
  mountain,
  sunset,
  switzerlandFar,
  switzerlandNear,
} from "../../src/versions/game/level";
import {
  type Ctx,
  dither,
  limb,
  rect,
  seeded,
} from "../../src/versions/game/pixels";
import * as places from "../../src/versions/game/places";
import { boat, dinosaur, heart } from "../../src/versions/game/props";
import {
  END,
  EVERYTHING,
  TOP,
  W,
  big,
  blend,
  disc,
  me,
  theHouse,
  theRun,
  theWorld,
  thing,
} from "./scenes";

/** Where people walk. */
const G = 142;
const young = (scale: number): Look => ({ ...me, beard: false, scale });
const walk = (phase: number): Pose => ({
  ...blend(people.idle(0), people.run(phase), 0.62),
  lean: 0.08,
});

/** A place from the game, moved down so its street is ours. */
function place(
  ctx: Ctx,
  far: (ctx: Ctx, rand: () => number) => void,
  near: ((ctx: Ctx) => void) | undefined,
  ground: string[],
  edge: string,
  x = 0,
) {
  const set = document.createElement("canvas");
  set.width = W + 40;
  set.height = 200;
  const c = set.getContext("2d") as Ctx;
  far(c, seeded(20260530));
  ctx.drawImage(set, 0, 12);
  c.clearRect(0, 0, set.width, 200);
  near?.(c);
  ctx.drawImage(set, x, G - 125);
  dither(ctx, 0, G - 4, W, END - G + 4, ground);
  rect(ctx, edge, 0, G - 4, W, 2);
}
/** The box, on its string. */
function pulled(
  ctx: Ctx,
  hand: readonly [number, number],
  x: number,
  k: number,
  parts: Parameters<typeof thing>[4],
) {
  const y = G - 9 * k;
  const end = x + 9 * k;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const sag = Math.sin(t * Math.PI) * 5;
    rect(
      ctx,
      "#fff6e0",
      end + (hand[0] - end) * t,
      y + (hand[1] - y) * t + sag,
      1,
      1,
    );
  }
  thing(ctx, x, G, k, parts);
}
const back: Partial<Pose> = { arms: [-0.5, 0.45], hands: [-0.35, 0.8] };

function budapest(ctx: Ctx) {
  place(
    ctx,
    places.budapestFar,
    places.budapestNear,
    ["#5a4470", "#2c1f48"],
    "#e8c9a0",
  );
  const hand = figure(young(0.68), { ...walk(0.1), ...back }, 236);
  pulled(ctx, hand, 184, 1.25, { face: "awake" });
  function figure(look: Look, pose: Pose, x: number) {
    return people.figure(ctx, big(look, 1.9), pose, x, G, 1);
  }
}
function germany(ctx: Ctx) {
  place(
    ctx,
    places.germanyFar,
    places.germanyNear,
    ["#6fae4a", "#35703f"],
    "#a9d25a",
  );
  const hand = people.figure(
    ctx,
    big(young(0.78), 1.9),
    { ...walk(0.6), ...back },
    232,
    G,
    1,
  );
  pulled(ctx, hand, 172, 1.35, { face: "awake", wheels: 1 });
}
function zug(ctx: Ctx) {
  place(
    ctx,
    switzerlandFar,
    switzerlandNear,
    ["#7f8aa3", "#3c4563"],
    "#f4f7ff",
  );
  people.figure(ctx, big(people.apuja, 1.8), walk(0.15), 222, G, 1);
  people.figure(ctx, big(people.edesanya, 1.8), walk(0.65), 184, G, 1);
  const hand = people.figure(
    ctx,
    big(young(0.88), 1.8),
    { ...walk(0.4), ...back },
    136,
    G,
    1,
  );
  pulled(ctx, hand, 76, 1.35, { face: "awake", wheels: 1 });
}
function friends(ctx: Ctx) {
  place(
    ctx,
    places.eveningFar,
    (c) => places.eveningNear(c, seeded(8), W),
    ["#7a5638", "#3a2436"],
    "#ffcf8a",
  );
  const all = people.people.map(({ look }) => look);
  const mine = 4;
  const row = [...all.slice(0, mine), young(0.96), ...all.slice(mine)];
  row.forEach((look, i) => {
    const x = 34 + i * 35;
    const pose =
      i === mine
        ? people.cheer(0.1)
        : i % 2
          ? people.toast(i)
          : { ...people.cheer(0.1 + i / 7), lift: (i % 3) * 2 };
    people.figure(ctx, big(look, 1.6), pose, x, G, x < 174 ? 1 : -1);
  });
  thing(ctx, 176, G - 77, 1.2, { face: "awake", wheels: 1 });
}
function eth(ctx: Ctx) {
  place(
    ctx,
    places.zurichFar,
    places.ethNear,
    ["#6f7590", "#272c4a"],
    "#e6dfd0",
  );
  people.figure(
    ctx,
    big(young(1), 1.8),
    { ...people.idle(0), lean: 0.3, arms: [1.5, 1.2], hands: [1.9, 1.7] },
    196,
    G,
    1,
  );
  thing(ctx, 252, G, 1.9, { face: "awake", wheels: 1, lamp: 1, lit: true });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rect(
      ctx,
      i % 2 ? "#ffffff" : "#ffe27a",
      252 + Math.cos(a) * 21,
      86 + Math.sin(a) * 17,
      2,
      2,
    );
  }
}
function dori(ctx: Ctx) {
  place(
    ctx,
    places.hungaryFar,
    (c) => places.hungaryNear(c, seeded(8)),
    ["#8a6a58", "#432b3c"],
    "#f0d2a0",
  );
  // It's that kind of music.
  const hold: Pose = {
    ...people.idle(0),
    lean: 0.06,
    arms: [1.75, 1.0],
    hands: [1.95, 1.3],
    thighs: [0.35, -0.3],
    shins: [0.1, -0.5],
  };
  people.figure(ctx, big(young(1), 1.9), hold, 166, G, 1);
  people.figure(
    ctx,
    big(people.wife, 1.9),
    { ...hold, lean: -0.05, arms: [1.85, 0.9] },
    206,
    G,
    -1,
  );
  heart(ctx, 186, 50, "#ff5f7a");
  heart(ctx, 200, 38, "#ff9fb0");
  thing(ctx, 112, G, 1.3, { face: "awake", wheels: 1, lamp: 1, lit: true });
  heart(ctx, 112, 92, "#ff9fb0");
}
function bank(ctx: Ctx) {
  place(
    ctx,
    places.zurichFar,
    (c) => places.bankNear(c, seeded(8), W),
    ["#5f6f92", "#1b2543"],
    "#dfe6f5",
  );
  // As large as it felt.
  const big2 = document.createElement("canvas");
  big2.width = 160;
  big2.height = 130;
  dinosaur(big2.getContext("2d") as Ctx, 70, 1.2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(big2, 0, 60, 160, 64, 96, G - 92, 240, 96);
  const hand = people.figure(
    ctx,
    big(people.suited, 1.7),
    { ...walk(0.15), ...back },
    76,
    G + 2,
    1,
  );
  pulled(ctx, hand, 28, 1.2, { face: "awake", wheels: 1, lamp: 1 });
  limb(ctx, "#e02f3c", 28, G - 8, 28, G - 3, 2);
}
function pier(ctx: Ctx) {
  place(
    ctx,
    switzerlandFar,
    undefined,
    ["#5a86d8", "#2f5aa8", "#183a78"],
    "#8fb4ff",
  );
  const ship = document.createElement("canvas");
  ship.width = 160;
  ship.height = 130;
  boat(ship.getContext("2d") as Ctx, 80, 0.5, false, 0.4);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ship, -34, -80, 288, 234);
  dither(ctx, 0, G - 8, W, END - G + 8, ["#4a78cc", "#2a529c", "#183a78"]);
  const rand = seeded(6);
  for (let i = 0; i < 40; i++)
    rect(ctx, "#8fc0ff", rand() * 250, G - 6 + rand() * 46, 5 + rand() * 9, 1);
  for (let i = 0; i < 26; i++)
    rect(ctx, "#ffffff", 40 + rand() * 120, G - 12 + rand() * 7, 3, 3);
  people.figure(
    ctx,
    big(me, 1.7),
    {
      lean: 0.5,
      thighs: [-0.3, -0.5],
      shins: [-0.6, -0.9],
      arms: [2.0, 0.9],
      hands: [2.1, 1.4],
    },
    214,
    G + 30,
    1,
  );
  dither(ctx, 184, G + 4, 66, END - G - 4, ["#3a68b8", "#2a529c", "#183a78"]);
  for (const x of [190, 202, 226, 238]) rect(ctx, "#dbe6ff", x, G + 3, 7, 2);
  for (const x of [262, 318, 370])
    rect(ctx, "#4a2c30", x, G - 10, 7, END - G + 10);
  rect(ctx, "#a8683c", 254, G - 12, W - 254, 6);
  rect(ctx, "#d08a50", 254, G - 12, W - 254, 2);
  people.figure(
    ctx,
    big(people.mario.look, 1.7),
    {
      lean: 0.75,
      thighs: [1.1, -0.35],
      shins: [-0.3, -0.75],
      arms: [1.25, -0.9],
      hands: [1.15, -1.1],
    },
    284,
    G - 12,
    -1,
  );
  // It floats. Of course it does.
  thing(ctx, 336, G - 12, 1.5, {
    face: "awake",
    wheels: 1,
    lamp: 1,
    lit: true,
  });
}
function whoKnows(ctx: Ctx) {
  sunset(ctx, W, 112);
  disc(ctx, "#fff0a8", 300, 92, 24);
  mountain(ctx, -30, 104, 1.1);
  dither(ctx, 0, 104, W, 24, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
  for (let i = 0; i < 12; i++)
    rect(ctx, "#ffd98a", 282 + ((i * 29) % 26), 105 + i * 2, 18 - i, 1);
  dither(ctx, 0, 126, W, END - 126, ["#ffdf9a", "#eab066", "#b8743c"]);
  for (let i = 0; i < 13; i++)
    rect(ctx, "#c98a4c", 6 + i * 9, G + 4 + (i % 2) * 3, 4, 1);
  const step = (i: number) => walk(0.15 + i * 0.27);
  const [hx, hy] = people.figure(
    ctx,
    big(people.wife, 1.7),
    { ...step(0), arms: [0.35, 0.5], hands: [1.75, 1.6] },
    136,
    G,
    1,
  );
  ctx.save();
  ctx.translate(Math.round(hx + 4), Math.round(hy - 1));
  ctx.scale(-1.6, 1.6);
  people.baby(ctx, 0, 0);
  ctx.restore();
  people.figure(ctx, big(people.daughter, 1.7), step(1), 184, G, 1);
  people.figure(
    ctx,
    big(me, 1.7),
    { ...step(2), arms: [2.3, 0.3], hands: [2.5, 0.5] },
    222,
    G,
    1,
  );
  people.figure(ctx, big(people.kid, 1.7), people.run(0.12), 268, G, 1);
  thing(ctx, 334, 76, 1.7, { ...EVERYTHING, lit: true });
}

export const stills: {
  name: string;
  draw: (ctx: Ctx) => void;
  lines: string[];
}[] = [
  { name: "01-budapest", draw: budapest, lines: ["I grew up in Budapest."] },
  { name: "02-germany", draw: germany, lines: ["Then came Germany."] },
  {
    name: "03-zug",
    draw: zug,
    lines: ["Then Switzerland,", "with my parents."],
  },
  {
    name: "04-friends",
    draw: friends,
    lines: ["I found friends there.", "They're like family."],
  },
  { name: "05-eth", draw: eth, lines: ["I studied robotics."] },
  {
    name: "06-dori",
    draw: dori,
    lines: ["Back in Budapest for my thesis,", "I met Dori."],
  },
  {
    name: "07-the-bank",
    draw: bank,
    lines: ["Then the banks.", "Dinosaurs don't move."],
  },
  {
    name: "08-pier",
    draw: pier,
    lines: ["So I built my own ship.", "It sank."],
  },
  {
    name: "09-the-world",
    draw: (ctx) => theWorld(ctx, 3, true),
    lines: ["We built the next one", "with people everywhere."],
  },
  {
    name: "10-the-house",
    draw: (ctx) => theHouse(ctx, 4.5),
    lines: ["And the next, and the next.", "All at the same time."],
  },
  {
    name: "11-mauritius",
    draw: (ctx) => {
      theRun(ctx, 1.5);
      thing(ctx, 196, 74, 1.2, { ...EVERYTHING, lit: true });
    },
    lines: ["Home is an island now."],
  },
  {
    name: "12-who-knows",
    draw: whoKnows,
    lines: ["Next stop: who knows."],
  },
];

/** A scene as the film would show it, captions and all, five times the size. */
export function still(i: number) {
  const small = document.createElement("canvas");
  small.width = W;
  small.height = 200;
  const ctx = small.getContext("2d") as Ctx;
  stills[i].draw(ctx);
  rect(ctx, "#000000", 0, 0, W, TOP);
  rect(ctx, "#000000", 0, END, W, 200 - END);
  const full = document.createElement("canvas");
  full.width = W * 5;
  full.height = 1000;
  const out = full.getContext("2d") as Ctx;
  out.imageSmoothingEnabled = false;
  out.drawImage(small, 0, 0, full.width, full.height);
  out.font = "100px VT323";
  out.textAlign = "center";
  const { lines } = stills[i];
  lines.forEach((line, n) => {
    const y = 895 - (lines.length - n) * 98;
    const w = out.measureText(line).width + 34;
    out.fillStyle = "#ffd23f";
    out.fillRect(960 - w / 2, y, w, 98);
    out.fillStyle = "#1a0f2e";
    out.fillText(line, 960, y + 76);
  });
  return full.toDataURL("image/png");
}
