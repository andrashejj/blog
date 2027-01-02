// The film, scene by scene: my life so far, as one walk. I start with a cardboard
// box on a string in Budapest, and it comes along everywhere. Every place puts
// something on it, until it flies. It's drawn with the game's own people and
// places, 384 by 200, with a black bar above and below. `shoot.mjs` films it and
// `cut.mjs` puts the camera, the music and the captions on.
//
// Every scene gets the seconds since its own start. The music runs at 100 beats
// a minute and every scene starts on the first beat of a bar.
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
  sign,
} from "../../src/versions/game/pixels";
import * as places from "../../src/versions/game/places";
import { boat, dinosaur, heart } from "../../src/versions/game/props";
import {
  BEAT,
  END,
  type Parts,
  TOP,
  W,
  backdrop,
  between,
  big,
  blend,
  blinks,
  clamp,
  disc,
  ease,
  flying,
  glow,
  hop,
  me,
  neon,
  neonSun,
  palm,
  pop,
  robot,
  theHouse,
  theRun,
  theWorld,
  thing,
} from "./kit";

/** Where people walk. */
const G = 142;
const young = (scale: number): Look => ({ ...me, beard: false, scale });
/** Walking at `v` pixels a second, for somebody of this size. The feet stay
 *  where they're put. */
const walk = (t: number, v: number, look: Look, late = 0): Pose => ({
  ...blend(
    people.idle(0),
    people.run(0.25 + late + (v * t) / (40.8 * (look.scale ?? 1))),
    0.62,
  ),
  lean: 0.08,
});
/** How fast that is with a step on every beat. */
const pace = (look: Look) => (20.4 * (look.scale ?? 1)) / BEAT;
/** One arm back, for the string. */
const back: Partial<Pose> = { arms: [-0.5, 0.45], hands: [-0.35, 0.8] };

const layers = new Map<string, HTMLCanvasElement>();
/** A piece of scenery that moves, painted once. */
function layer(name: string, paint: (ctx: Ctx) => void, wide = W + 40) {
  let set = layers.get(name);
  if (!set) {
    set = document.createElement("canvas");
    set.width = wide;
    set.height = 200;
    paint(set.getContext("2d") as Ctx);
    layers.set(name, set);
  }
  return set;
}
/** A place from the game, moved down so its street is ours. What's far away
 *  slides a little, `slide` pixels a second. */
function place(
  ctx: Ctx,
  name: string,
  t: number,
  far: (ctx: Ctx, rand: () => number) => void,
  near: ((ctx: Ctx) => void) | undefined,
  ground: string[],
  edge: string,
  slide = 3,
) {
  const sky = layer(`${name} far`, (c) => far(c, seeded(20260530)));
  ctx.drawImage(sky, Math.round(t * slide) - 32, 12);
  if (near) ctx.drawImage(layer(`${name} near`, near), 0, G - 125);
  backdrop(ctx, `${name} street`, (c) => {
    dither(c, 0, G - 4, W, END - G + 4, ground);
    rect(c, edge, 0, G - 4, W, 2);
  });
}
const face = (t: number): Parts["face"] => (blinks(t) ? "asleep" : "awake");
/** The box, on its string. */
function pulled(
  ctx: Ctx,
  hand: readonly [number, number],
  x: number,
  base: number,
  k: number,
  parts: Parts,
) {
  const y = base - 9 * k;
  const end = x + 9 * k;
  const slack = Math.max(0, 62 - Math.hypot(hand[0] - end, hand[1] - y)) / 5;
  for (let i = 0; i <= 60; i++) {
    const n = i / 60;
    rect(
      ctx,
      "#fff6e0",
      end + (hand[0] - end) * n,
      y + (hand[1] - y) * n + Math.sin(n * Math.PI) * (3 + slack),
      1,
      1,
    );
  }
  thing(ctx, x, base, k, parts);
}
/** Little lines that fly off when something's put on. */
function sparks(ctx: Ctx, x: number, y: number, age: number, far = 22) {
  if (age < 0 || age > 0.5) return;
  const [from, to] = [far * ease(age, 0, 0.5), far * ease(age, -0.15, 0.35)];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    limb(
      ctx,
      i % 2 ? "#ffffff" : "#ffe27a",
      x + Math.cos(a) * (8 + from),
      y + Math.sin(a) * (8 + from),
      x + Math.cos(a) * (8 + to),
      y + Math.sin(a) * (8 + to),
      1,
    );
  }
}
/** Something that goes up and comes down between two moments. */
const arc = (t: number, from: number, to: number, high: number) => {
  const n = clamp((t - from) / (to - from));
  return 4 * n * (1 - n) * high;
};

function budapest(ctx: Ctx, t: number) {
  place(
    ctx,
    "budapest",
    t,
    places.budapestFar,
    places.budapestNear,
    ["#5a4470", "#2c1f48"],
    "#e8c9a0",
  );
  const look = big(young(0.68), 1.9);
  const v = pace(look);
  const x = 96 + v * t;
  const hand = people.figure(
    ctx,
    look,
    { ...walk(t, v, look), ...back },
    x,
    G,
    1,
  );
  // No wheels yet: it gets dragged, and jumps a bit at every step.
  const at = x - 50 + Math.sin((t / BEAT) * Math.PI * 2) * 1.5;
  for (let i = 0; i < 5; i++)
    rect(ctx, "#a890b8", at - 16 - i * 7 - ((t * 30) % 7), G + 1, 3, 1);
  pulled(ctx, hand, at, G - hop(t, 1.6), 1.25, { face: face(t + 1) });
}
function germany(ctx: Ctx, t: number) {
  place(
    ctx,
    "germany",
    t,
    places.germanyFar,
    places.germanyNear,
    ["#6fae4a", "#35703f"],
    "#a9d25a",
  );
  // A bar of dragging, then we pass the bikes, and it wants wheels too.
  const ON = BEAT * 4;
  const look = big(young(0.78), 1.9);
  const v = pace(look) * 0.9;
  const x = 124 + v * t;
  const wheels = pop(t, ON);
  const jump = arc(t, ON, ON + BEAT, 20);
  const glad = clamp(1 - Math.abs(t - ON - BEAT) / BEAT);
  const pose: Pose = { ...walk(t, v, look), ...back };
  const hand = people.figure(
    ctx,
    look,
    { ...pose, lift: hop(t, 5) * glad, arms: [-0.5, 0.45 + glad * 2] },
    x,
    G,
    1,
  );
  const box = x - 56 + 10 * ease(t, ON + BEAT, ON + BEAT * 3);
  const base = G - (wheels ? jump : hop(t, 1.6));
  pulled(ctx, hand, box, base, 1.35, { face: face(t), wheels });
  sparks(ctx, box, base - 4, t - ON, 26);
}
function zug(ctx: Ctx, t: number) {
  place(
    ctx,
    "zug",
    t,
    switzerlandFar,
    switzerlandNear,
    ["#7f8aa3", "#3c4563"],
    "#f4f7ff",
  );
  const v = 42;
  const dad = big(people.apuja, 1.8);
  const mum = big(people.edesanya, 1.8);
  const son = big(young(0.88), 1.8);
  const x = 62 + v * t;
  // They look back once, to see if I'm still there.
  const wave = clamp(1 - Math.abs(t - 3) / 0.9);
  people.figure(ctx, dad, walk(t, v, dad, 0.1), x + 92, G, 1);
  const hers = walk(t, v, mum, 0.4);
  people.figure(
    ctx,
    mum,
    blend(
      hers,
      { ...hers, arms: people.wave(t).arms, hands: people.wave(t).hands },
      wave,
    ),
    x + 50,
    G,
    1,
  );
  const hand = people.figure(
    ctx,
    son,
    { ...walk(t, v, son), ...back },
    x,
    G,
    1,
  );
  pulled(ctx, hand, x - 58, G, 1.35, { face: face(t + 2), wheels: 1 });
}
function friends(ctx: Ctx, t: number) {
  place(
    ctx,
    "friends",
    t,
    places.eveningFar,
    (c) => places.eveningNear(c, seeded(8), W),
    ["#7a5638", "#3a2436"],
    "#ffcf8a",
    1,
  );
  const all = people.people.map(({ look }) => look);
  const mine = 4;
  const row = [...all.slice(0, mine), young(0.96), ...all.slice(mine)];
  const up = ease(t, 0.2, BEAT);
  row.forEach((look, i) => {
    const x = 34 + i * 35;
    // Every second one jumps on every second beat.
    const turn = Math.floor(t / BEAT) % 2 === i % 2 ? 1 : 0;
    const cheer: Pose = {
      ...people.cheer(0),
      hands: [2.9 + Math.sin(t * 8 + i) * 0.3, -2.9],
      lift: hop(t, 7) * turn,
    };
    const pose =
      i === mine
        ? { ...blend(people.idle(t), people.cheer(0), up), lift: hop(t, 3) }
        : i % 2
          ? { ...people.toast(t + i), lift: hop(t, 4) * turn }
          : cheer;
    people.figure(ctx, big(look, 1.6), pose, x, G, x < 174 ? 1 : -1);
  });
  const high = between(0, 71, up) + hop(t, 3);
  thing(ctx, 174, G - high, 1.2, { face: face(t), wheels: 1 });
}
function eth(ctx: Ctx, t: number) {
  place(
    ctx,
    "eth",
    t,
    places.zurichFar,
    places.ethNear,
    ["#6f7590", "#272c4a"],
    "#e6dfd0",
    1,
  );
  const ON = BEAT * 4;
  const done = ease(t, ON, ON + 0.25);
  const works: Pose = {
    ...people.idle(0),
    lean: 0.34,
    arms: [1.55 + Math.sin(t * 15) * 0.12, 1.2],
    hands: [1.95 + Math.sin(t * 15) * 0.2, 1.7],
  };
  people.figure(
    ctx,
    big(young(1), 1.8),
    { ...blend(works, people.cheer(t), done), lift: hop(t, 6) * done },
    196 - done * 8,
    G,
    1,
  );
  // The one that helps. It hammers on the beat.
  ctx.save();
  ctx.translate(304, G);
  ctx.scale(1.6, 1.6);
  if (t < ON) robot(ctx, 0, 0, -1, "out", "#8fb8d8", ((t / BEAT) % 1) ** 3);
  else robot(ctx, 0, -hop(t, 4), -1, "up");
  ctx.restore();
  const lamp = pop(t, ON);
  const lit = t > ON && (t - ON) % (BEAT * 2) < BEAT * 1.4;
  if (lit) glow(ctx, "#ffe9a8", 252, G - 50, 46, 34, 0.9);
  const jump = t > ON ? hop(t, 4) : 0;
  thing(ctx, 252, G - jump, 1.9, { face: face(t + 1), wheels: 1, lamp, lit });
  sparks(ctx, 252, G - 50, t - ON, 30);
  if (t < ON && (t / BEAT) % 1 < 0.2)
    sparks(ctx, 274, G - 20, (t / BEAT) % 1, 6);
}
/** Summer in Budapest, 1985 rules: a white suit, a floor that lights up. */
const suit: Look = {
  ...young(1),
  shirt: "#ffffff",
  shirtFar: "#c8c0e8",
  shorts: "#fff4f8",
  shortsFar: "#c8c0e8",
};
function dori(ctx: Ctx, t: number) {
  const night = layer(
    "dori",
    (c) => {
      const day = layer("hungary", (d) =>
        place(
          d,
          "hungary",
          0,
          places.hungaryFar,
          (n) => places.hungaryNear(n, seeded(8)),
          ["#8a6a58", "#432b3c"],
          "#f0d2a0",
        ),
      );
      c.drawImage(day, 0, 0);
      c.globalCompositeOperation = "multiply";
      rect(c, "#8a62c8", 0, 0, W, 200);
      c.globalCompositeOperation = "source-over";
    },
    W,
  );
  ctx.drawImage(night, 0, 0);
  // The café's sign, and the lights over the street.
  const step = Math.floor(t / BEAT);
  for (const [x, y, w, h] of [
    [229, G - 73, 90, 1],
    [229, G - 61, 90, 1],
    [229, G - 73, 1, 13],
    [318, G - 73, 1, 13],
  ])
    rect(ctx, "#ff5fc0", x, y, w, h);
  rect(ctx, "#2a1040", 230, G - 72, 88, 11);
  sign(ctx, "#ffe27a", "KÁVÉHÁZ", 259, G - 70, 1);
  for (let i = 108, n = 0; i < 232; i += 12, n++) {
    const sag = G - 64 + Math.sin(((i - 100) / 132) * Math.PI) * 11;
    rect(ctx, (n + step) % 2 ? "#6fe3ff" : "#ff8fd0", i - 1, sag + 1, 3, 3);
  }
  const dance = ease(t, BEAT * 3, BEAT * 5);
  // The floor: a few tiles change on every beat, never all of them.
  const tiles = ["#3a2478", "#6a2a9a", "#b0348e", "#2a5aa8", "#1f8aa0"];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 13; i++) {
      const n = (i * 7 + j * 11 + Math.floor((step + i + j * 2) / 4) * 3) % 5;
      const lean = (i - 6.5) * (30 + j * 5);
      const [x, y] = [192 + lean, G - 1 + j * 10];
      rect(ctx, "#1a0f2e", x, y, 31 + j * 5, 10);
      rect(ctx, tiles[n], x + 1, y + 1, 28 + j * 5, 8);
      rect(ctx, "#ffffff22", x + 1, y + 1, 28 + j * 5, 1);
    }
  const his = big(suit, 1.9);
  const hers = big(people.wife, 1.9);
  const v = pace(his);
  const coming = Math.min(t, BEAT * 4);
  const side = Math.sin((t / BEAT / 2) * Math.PI) * 9 * dance;
  const x = between(56, 168, coming / (BEAT * 4)) + side;
  const y = between(292, 206, coming / (BEAT * 4)) + side;
  const beat = (t / BEAT) * Math.PI;
  const hold: Pose = {
    ...people.idle(0),
    lean: 0.06 + Math.sin(beat / 2) * 0.1,
    arms: [1.75, 1.0],
    hands: [1.95, 1.3],
    thighs: [0.1 + Math.sin(beat) * 0.3, -0.05 - Math.sin(beat) * 0.3],
    shins: [0, -0.4],
  };
  // Twice, he turns her round.
  const turning = [7, 10].some((n) => t >= BEAT * n && t < BEAT * (n + 1.5));
  const spun = Math.floor((t / BEAT) * 3) % 2 === 0;
  const lifted: Pose = { ...hold, arms: [2.5, 1.0], hands: [2.3, 1.3] };
  const mine = blend(walk(t, v * 0.85, his), turning ? lifted : hold, dance);
  people.figure(ctx, his, mine, x, G + 4, 1);
  const her = turning
    ? { ...people.idle(0), arms: [2.7, 0.6], hands: [2.9, 0.9], lift: 2 }
    : { ...hold, lean: -hold.lean, arms: [1.85, 0.9] };
  people.figure(
    ctx,
    hers,
    blend(walk(t, v * 0.6, hers, 0.3), her as Pose, dance),
    y,
    G + 4,
    turning && spun ? 1 : -1,
  );
  for (let i = 0; i < 6; i++) {
    const age = t - BEAT * (5 + i);
    if (age < 0 || age > 2) continue;
    heart(
      ctx,
      186 + Math.sin(age * 4 + i) * 7 + ((i * 17) % 30) - 15,
      64 - age * 20,
      i % 2 ? "#ff9fb0" : "#ff5f7a",
    );
  }
  const box = Math.min(x - 58, 102);
  const lit = step % 2 === 0;
  thing(ctx, box, G + 4 - hop(t, 7) * dance, 1.3, {
    ...{ face: face(t), wheels: 1, lamp: 1, lit },
  });
}
function bank(ctx: Ctx, t: number) {
  place(
    ctx,
    "bank",
    t,
    places.zurichFar,
    (c) => places.bankNear(c, seeded(8), W),
    ["#5f6f92", "#1b2543"],
    "#dfe6f5",
    1,
  );
  // As large as it felt. It breathes, and that's all it does.
  const beast = document.createElement("canvas");
  beast.width = 160;
  beast.height = 130;
  dinosaur(beast.getContext("2d") as Ctx, 70, t + 1.2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(beast, 0, 50, 160, 74, 118, G - 107, 240, 111);
  const look = big(people.suited, 1.7);
  const v = pace(look);
  const PUSH = BEAT * 3;
  const x = 112 - v * Math.max(0, PUSH - t);
  // Leaning into it with everything, and going nowhere.
  const slip = (t - PUSH) / BEAT;
  const legs = people.run(slip * 1.5);
  const shove: Pose = {
    lean: 0.62 + Math.sin(slip * Math.PI * 2) * 0.05,
    thighs: [legs.thighs[0] * 0.5 - 0.35, legs.thighs[1] * 0.5 - 0.35],
    shins: [legs.shins[0] * 0.4 - 0.6, legs.shins[1] * 0.4 - 0.6],
    arms: [1.25, 1.05],
    hands: [1.35, 1.15],
  };
  const pose = blend(
    { ...walk(t - PUSH, v, look), ...back },
    shove,
    ease(t, PUSH, PUSH + 0.25),
  );
  const hand = people.figure(ctx, look, pose, x, G + 3, 1);
  const parts = { face: face(t), wheels: 1, lamp: 1, tie: true };
  if (t < PUSH) pulled(ctx, hand, x - 58, G + 2, 1.2, parts);
  else thing(ctx, 54, G + 2, 1.2, parts);
  if (t > PUSH)
    for (let i = 0; i < 3; i++) {
      const n = (slip * 1.5 + i / 3) % 1;
      rect(ctx, "#dbe6ff", x + 6 - n * 16, G - 46 - n * 14 + n * n * 26, 2, 3);
    }
}
function pier(ctx: Ctx, t: number) {
  place(
    ctx,
    "pier",
    t,
    switzerlandFar,
    undefined,
    ["#5a86d8", "#2f5aa8", "#183a78"],
    "#8fb4ff",
    1,
  );
  const sunk = between(0, 1, clamp((t - BEAT * 2) / (BEAT * 8)));
  const JUMP = BEAT * 4;
  const IN = BEAT * 5;
  const PULL = BEAT * 7;
  const OUT = BEAT * 9;
  const mine = big(me, 1.7);
  const wet = t > IN - 0.05 && t < PULL;
  const deck = 102 + (sunk * sunk * 66 + sunk * 6) * 1.8;
  // On the roof, over the side, and then up on the pier.
  if (t < JUMP)
    people.figure(
      ctx,
      mine,
      t < BEAT * 2.5 ? people.wave(t) : people.cheer(t * 1.3),
      153,
      deck + 2,
      1,
    );
  const ship = document.createElement("canvas");
  ship.width = 160;
  ship.height = 130;
  boat(ship.getContext("2d") as Ctx, 80, sunk, false, t);
  ctx.imageSmoothingEnabled = false;
  if (sunk < 1) ctx.drawImage(ship, -34, -70, 288, 234);
  backdrop(ctx, "lake", (c) =>
    dither(c, 0, G - 8, W, END - G + 8, ["#4a78cc", "#2a529c", "#183a78"]),
  );
  const rand = seeded(6);
  for (let i = 0; i < 46; i++) {
    const [x, y, w] = [rand() * 270, G - 6 + rand() * 46, 5 + rand() * 9];
    rect(ctx, "#8fc0ff", x + Math.sin(t * 2 + i) * 4, y, w, 1);
  }
  if (sunk > 0.05 && t < BEAT * 11)
    for (let i = 0; i < 30; i++) {
      const up = (t * 0.9 + i * 0.37) % 1;
      const x = 50 + ((i * 47) % 120);
      rect(ctx, "#ffffff", x, G - 3 - up * 16 * Math.min(1, sunk * 2), 3, 3);
    }
  const air = clamp((t - JUMP) / (IN - JUMP));
  if (t >= JUMP && t < IN)
    people.figure(
      ctx,
      mine,
      people.leap,
      between(153, 214, air),
      between(between(102, 150, 0.3), G + 34, air * air) - arc(t, JUMP, IN, 22),
      1,
    );
  if (wet) {
    const swim = t * 9;
    people.figure(
      ctx,
      mine,
      {
        lean: 0.5,
        thighs: [-0.3, -0.5],
        shins: [-0.6, -0.9],
        arms: [2.0 + Math.sin(swim) * 0.25, 0.9 - Math.sin(swim) * 0.4],
        hands: [2.1, 1.4 - Math.sin(swim) * 0.4],
      },
      214 + ease(t, IN, PULL) * 8,
      G + 30 + Math.sin(t * 5) * 1.5,
      1,
    );
    dither(ctx, 184, G + 4, 70, END - G - 4, ["#3a68b8", "#2a529c", "#183a78"]);
    for (const x of [190, 202, 226, 238])
      rect(ctx, "#dbe6ff", x + Math.sin(t * 5 + x) * 2, G + 3, 7, 2);
  }
  const splash = t - IN;
  if (splash > 0 && splash < 0.7)
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI * (0.15 + (i / 17) * 0.7);
      const far = 50 + ((i * 29) % 30);
      const x = 214 + Math.cos(a) * far * splash;
      const y = G + Math.sin(a) * far * 1.6 * splash + 150 * splash * splash;
      if (y < G + 6) rect(ctx, i % 3 ? "#ffffff" : "#8fc0ff", x, y, 3, 3);
    }
  for (const x of [262, 318, 370])
    rect(ctx, "#4a2c30", x, G - 10, 7, END - G + 4);
  rect(ctx, "#a8683c", 254, G - 12, W - 254, 6);
  rect(ctx, "#d08a50", 254, G - 12, W - 254, 2);
  // Out of the water, onto the boards.
  const out = clamp((t - PULL) / (OUT - PULL));
  if (t >= PULL) {
    const at = between(222, 270, ease(t, PULL + 0.1, OUT - BEAT));
    const y = between(G + 30, G - 12, ease(t, PULL, OUT - BEAT));
    const climb: Pose = {
      lean: 0.6,
      thighs: [1.1, 0.2],
      shins: [-0.4, -0.6],
      arms: [1.7, 1.3],
      hands: [1.9, 1.5],
    };
    const up = ease(t, OUT - BEAT, OUT);
    people.figure(
      ctx,
      mine,
      blend(climb, t > OUT ? people.five(people.idle(t)) : people.idle(t), up),
      at,
      y,
      1,
    );
    if (out > 0.4)
      for (let i = 0; i < 4; i++) {
        const n = (t * 1.6 + i * 0.27) % 1;
        rect(ctx, "#8fc0ff", at - 8 + i * 5, G - 40 + n * 28, 1, 3);
      }
  }
  const lends: Pose = {
    lean: 0.75,
    thighs: [1.1, -0.35],
    shins: [-0.3, -0.75],
    arms: [1.25, -0.9],
    hands: [1.15, -1.1],
  };
  const mario = big(people.mario.look, 1.7);
  const reaching = ease(t, IN, PULL - BEAT) * (1 - ease(t, OUT - BEAT, OUT));
  const sees = t < IN && t > BEAT * 2.5 ? people.wave(t * 1.6) : people.idle(t);
  people.figure(
    ctx,
    mario,
    blend(t > OUT ? people.five(people.idle(t)) : sees, lends, reaching),
    // A step back with every pull.
    t < PULL
      ? 302 - reaching * 16
      : between(286, 304, ease(t, PULL, OUT - BEAT)),
    G - 12,
    -1,
  );
  // One beat before we go, it has an idea.
  const WINGS = BEAT * 10;
  const wings = t > WINGS ? 2 : 0;
  const rise = 26 * ease(t, WINGS + 0.15, BEAT * 12) ** 1.5;
  thing(ctx, 346, G - 12 - rise, 1.5, {
    ...(wings ? flying(t) : { face: face(t), wheels: 1, lamp: 1 }),
    lit: wings > 0 || t % 1.2 < 0.6,
  });
  sparks(ctx, 346, G - 26, t - WINGS, 26);
}
/** Down the beach, until the stars come out. */
function whoKnows(ctx: Ctx, t: number) {
  const LONG = BEAT * 16;
  const late = ease(t, 1, LONG - 1);
  const shore = (c: Ctx) => {
    mountain(c, 196, 104, 1.1);
    dither(c, 0, 104, W, 24, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
  };
  backdrop(ctx, "last sky", (c) => neon(c, 112));
  ctx.globalAlpha = late * 0.72;
  rect(ctx, "#120a3e", 0, TOP, W, 100);
  ctx.globalAlpha = 1;
  const rand = seeded(12);
  for (let i = 0; i < 70; i++) {
    const [x, y, from] = [rand() * W, TOP + rand() * 62, rand()];
    if (late > 0.25 + from * 0.7)
      rect(ctx, i % 5 ? "#e8e0ff" : "#6fe3ff", x, y, i % 9 ? 1 : 2, 1);
  }
  const sun = Math.round(70 + late * 60);
  neonSun(ctx, 112, sun, 34, 104);
  // The same shore twice: with the sun on it, and after.
  backdrop(ctx, "last shore", shore);
  ctx.globalAlpha = late;
  ctx.drawImage(
    layer("late shore", (c) => {
      shore(c);
      c.globalCompositeOperation = "source-atop";
      rect(c, "#160c44b0", 0, 0, W, 200);
    }),
    0,
    0,
  );
  ctx.globalAlpha = 1;
  for (let i = 0; i < 12 * (1 - late); i++)
    rect(
      ctx,
      "#ffd98a",
      96 + ((i * 29) % 30) + Math.sin(t * 2 + i) * 3,
      106 + i * 1.7,
      18 - i,
      1,
    );
  const v = 30;
  const gone = v * t * 0.8;
  dither(ctx, 0, 126, W, END - 126, ["#ffc79a", "#d88a7a", "#7a4470"]);
  ctx.globalAlpha = late * 0.5;
  rect(ctx, "#2a1458", 0, 126, W, END - 126);
  ctx.globalAlpha = 1;
  const sand = seeded(9);
  for (let i = 0; i < 60; i++) {
    const x = (sand() * (W + 20) - gone + (W + 20) * 4) % (W + 20);
    rect(ctx, "#ffe6c0", x - 10, 130 + sand() * 50, 2, 1);
  }
  for (const [x, tall] of [
    [36, 92],
    [300, 100],
    [336, 78],
    [520, 96],
  ])
    palm(ctx, x - gone, 136, tall, t);
  const x0 = 66 + v * t * 0.2;
  // Where we've been.
  for (let n = 0; n < 40; n++) {
    const x = ((n * 11 - gone) % 440) + (n * 11 - gone < -20 ? 440 : 0);
    if (x < x0 + 70) rect(ctx, "#a8607a", x, G + 2 + (n % 2) * 3, 4, 1);
  }
  const step = (look: Look, late: number, speed = v) =>
    walk(t, speed, look, late);
  const wife = big(people.wife, 1.7);
  const [hx, hy] = people.figure(
    ctx,
    wife,
    { ...step(wife, 0), arms: [0.35, 0.5], hands: [1.75, 1.6] },
    x0 + 40,
    G,
    1,
  );
  ctx.save();
  ctx.translate(Math.round(hx + 4), Math.round(hy - 1));
  ctx.scale(-1.6, 1.6);
  people.baby(ctx, 0, 0);
  ctx.restore();
  const girl = big(people.daughter, 1.7);
  people.figure(ctx, girl, step(girl, 0.3), x0 + 84, G, 1);
  const dad = big(me, 1.7);
  const points = ease(t, 3, 3.5) * (1 - ease(t, 7, 7.6));
  const mine = step(dad, 0.1);
  people.figure(
    ctx,
    dad,
    blend(
      mine,
      { ...mine, arms: [2.1, mine.arms[1]], hands: [2.3, mine.hands[1]] },
      points,
    ),
    x0 + 122,
    G,
    1,
  );
  // He can't wait, of course.
  const ahead = between(166, 232, ease(t, 1, 8));
  const boy = big(people.kid, 1.7);
  people.figure(
    ctx,
    boy,
    people.run(t / BEAT / 1.2),
    x0 + ahead,
    G - arc(t, 5.4, 6, 14),
    1,
  );
  const fx = between(300, 322, ease(t, 0, 5)) + Math.sin(t * 0.9) * 16;
  const off = ease(t, LONG - BEAT * 3, LONG + 0.2);
  thing(
    ctx,
    fx + off * 70,
    84 + Math.sin(t * 2.1) * 9 - off * 50,
    1.7,
    flying(t),
  );
}
/** The page has its own title here. This is for whoever watches without it. */
function theEnd(ctx: Ctx, t: number) {
  backdrop(ctx, "shore", (c) => {
    sunset(c, W, 112);
    disc(c, "#fff0a8", 84, 92, 22);
    mountain(c, 226, 104, 1.1);
    dither(c, 0, 102, W, 22, ["#c04a86", "#5a3aa0", "#1f7fb8"]);
    for (let i = 0; i < 10; i++)
      rect(c, "#ffd98a", 66 + ((i * 29) % 30), 103 + i * 2, 16 - i, 1);
    dither(c, 0, 122, W, END - 122, ["#c98a5a", "#7a4450", "#3a2048"]);
  });
  for (let i = 0; i < 14; i++)
    rect(
      ctx,
      "#ffb0b0",
      (i * 61 + Math.sin(t * 1.5 + i) * 6 + W) % W,
      105 + ((i * 7) % 16),
      8 + (i % 3) * 3,
      1,
    );
  thing(ctx, 60 + t * 62, 153 + Math.sin(t * 5) * 2, 1.3, flying(t));
}

const ALL: [number, number, number] = [1, 192, 100];
/** `at` is the second it starts. `camera` is where the camera is: [seconds in,
 *  how close, x, y], with x and y the middle of what you see. Without one you
 *  see everything. */
export const scenes: {
  name: string;
  at: number;
  draw: (ctx: Ctx, t: number) => void;
  camera?: [number, number, number, number][];
}[] = [
  {
    ...{ name: "budapest", at: 0, draw: budapest },
    camera: [
      [0, 2.3, 92, 117],
      [1.2, 2.2, 128, 117],
      [3.4, ...ALL],
    ],
  },
  {
    ...{ name: "germany", at: 4.8, draw: germany },
    camera: [
      [0, 1.5, 130, 112],
      [2.4, 1.6, 200, 112],
      [4.2, ...ALL],
    ],
  },
  {
    ...{ name: "zug", at: 9.6, draw: zug },
    camera: [
      [0, ...ALL],
      [4.8, 1.12, 206, 102],
    ],
  },
  {
    ...{ name: "friends", at: 14.4, draw: friends },
    camera: [
      [0, 1.55, 174, 90],
      [0.9, 1.5, 174, 84],
      [2.4, ...ALL],
    ],
  },
  {
    ...{ name: "eth", at: 19.2, draw: eth },
    camera: [
      [0, 1, 192, 100],
      [2.2, 1.55, 240, 104],
      [3, 1.5, 240, 104],
      [4.8, 1.15, 214, 100],
    ],
  },
  {
    ...{ name: "dori", at: 24, draw: dori },
    camera: [
      [0, ...ALL],
      [2.4, 1.2, 188, 106],
      [7.2, 1.38, 188, 108],
    ],
  },
  {
    ...{ name: "the bank", at: 31.2, draw: bank },
    camera: [
      [0, ...ALL],
      [1.8, ...ALL],
      [4.8, 1.3, 160, 104],
    ],
  },
  {
    ...{ name: "pier", at: 36, draw: pier },
    camera: [
      [0, ...ALL],
      [5, ...ALL],
      [7.2, 1.35, 300, 84],
    ],
  },
  {
    ...{
      name: "the world",
      at: 43.2,
      draw: (ctx, t) => theWorld(ctx, t * 1.25),
    },
    camera: [
      [0, 1.5, 192, 74],
      [2.1, ...ALL],
    ],
  },
  {
    // Until somebody shouts that there are waves.
    ...{ name: "the house", at: 48, draw: (ctx, t) => theHouse(ctx, t + 2.5) },
    camera: [
      [0, 2.7, 72, 104],
      [0.6, 2.7, 72, 104],
      [2.2, ...ALL],
    ],
  },
  { name: "mauritius", at: 52.8, draw: mauritius },
  {
    ...{ name: "who knows", at: 57.6, draw: whoKnows },
    camera: [
      [0, 1.28, 206, 100],
      [4.2, ...ALL],
    ],
  },
  { name: "the end", at: 67.2, draw: theEnd },
];
function mauritius(ctx: Ctx, t: number) {
  theRun(ctx, t);
  palm(ctx, 348, 146, 96, t);
  palm(ctx, 372, 150, 74, t + 1);
  thing(ctx, 250 - t * 46, 70 + Math.sin(t * 2.4) * 7, 1.3, flying(t));
}

const small = document.createElement("canvas");
small.width = W;
small.height = 200;
const lens = small.getContext("2d", { willReadFrequently: true }) as Ctx;
/** The film at `t`, as 384 by 200 pixels. */
export function picture(t: number) {
  const scene = scenes.findLast(({ at }) => at <= t + 1e-6) ?? scenes[0];
  rect(lens, "#000000", 0, 0, W, 200);
  scene.draw(lens, Math.max(0, t - scene.at));
  rect(lens, "#000000", 0, 0, W, TOP);
  rect(lens, "#000000", 0, END, W, 200 - END);
  return lens.getImageData(0, 0, W, 200).data;
}
