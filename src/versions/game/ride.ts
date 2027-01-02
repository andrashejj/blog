import type { Synth } from "../synth";
import * as pose from "./figure";
import { ROOM, VIEW_H } from "./grid";
import { mountain, sunset } from "./level";
import { type Ctx, dither, limb, rect, seeded, sign } from "./pixels";

/** Where the hooves land: hers a little further back. */
const GROUND = 160;
const HERS = 154;
const HORIZON = 104;
/** Where I am in the picture. */
const SEAT = 112;

/** Pixels a second: held back, on her own, and flat out. */
const TROT = 88;
const CANTER = 128;
const GALLOP = 178;
const JUMP = 158;
const GRAVITY = 420;
/** Holding on makes the way up longer. */
const FLOAT = 300;

/** The gate where the arena stops and the beach starts. */
const GATE = 1960;
/** From here on it's a race. */
const RACE = 3020;
const FINISH = 4020;
/** Slowing down behind the finish. */
const OUT = 2.6;

/** A rail comes down when you touch it. In front of a wall or a log the horse
 *  stops dead. Water only makes you wet. */
type Kind = "rail" | "wall" | "log" | "water";
const COURSE: { x: number; kind: Kind; h: number; w: number }[] = [
  { x: 430, kind: "rail", h: 14, w: 4 },
  { x: 720, kind: "rail", h: 18, w: 4 },
  { x: 1010, kind: "rail", h: 18, w: 18 },
  { x: 1310, kind: "wall", h: 21, w: 12 },
  // One stride between them, so not at a gallop.
  { x: 1600, kind: "rail", h: 15, w: 4 },
  { x: 1722, kind: "rail", h: 15, w: 4 },
  { x: 2230, kind: "log", h: 14, w: 16 },
  { x: 2540, kind: "water", h: 2, w: 92 },
  { x: 2850, kind: "log", h: 19, w: 18 },
  { x: 3260, kind: "log", h: 14, w: 16 },
  { x: 3520, kind: "water", h: 2, w: 112 },
  { x: 3790, kind: "log", h: 18, w: 18 },
];
/** Carrots over the jumps, in the shape of a good one. */
const CARROTS = [1, 2, 4, 7, 10].flatMap((i) =>
  [-30, 0, 30].map((dx) => ({
    x: COURSE[i].x + dx,
    up: dx ? 50 : 58,
  })),
);

type Horse = { x: number; up: number; vy: number; speed: number; run: number };
type Keys = { up: boolean; left: boolean; right: boolean; act: boolean };

/** Out of the arena and along the beach, with my daughter. The horse runs by
 *  itself: up jumps, right is faster, left is slower. */
export function createRide(synth: Synth, say: (text: string) => void) {
  const me: Horse = { x: 0, up: 0, vy: 0, speed: 0, run: 0 };
  const her: Horse = { x: 90, up: 0, vy: 0, speed: 0, run: 0.4 };
  const s = {
    t: 0,
    score: 0,
    note: "",
    noteT: 0,
    /** What she calls out. */
    line: "",
    lineT: 0,
    /** In a row, without touching anything. */
    clean: 0,
    /** Seconds left of a refusal. */
    balk: 0,
    shake: 0,
    /** Seconds since the finish. */
    over: -1,
    won: false,
  };
  let lead = 88;
  let held = false;
  let long = false;
  let herLong = false;
  let beat = 0;
  /** How often the horse has said no to the same jump. */
  let refused = 0;
  /** The last one taken right in the middle. */
  let best = -1;
  let hints: [number, string][] = [];
  const passed = new Set<number>();
  const down = new Map<number, number>();
  const eaten = new Set<number>();
  let bits: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    colour: string;
    long: number;
  }[] = [];

  const layer = (width: number, paint: (ctx: Ctx) => void) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = VIEW_H;
    paint(canvas.getContext("2d") as Ctx);
    return canvas;
  };
  const noon = layer(ROOM, (ctx) =>
    dither(ctx, 0, 0, ROOM, HORIZON + 4, [
      "#7a5fd0",
      "#c47fd8",
      "#ff9fb0",
      "#ffc98a",
      "#ffe6a8",
    ]),
  );
  const dusk = layer(ROOM, (ctx) => {
    sunset(ctx, ROOM, HORIZON);
    for (let j = -20; j <= 6; j++) {
      const half = Math.sqrt(400 - j * j);
      if (j < 6) rect(ctx, "#fff0a8", 288 - half, HORIZON - 6 + j, half * 2, 1);
    }
  });
  const peak = layer(150, (ctx) => mountain(ctx, 4, HORIZON + 1, 1));
  // These two repeat, so whatever goes off one side comes in at the other.
  const LOOP = 512;
  const wave = (x: number, turns: number, off: number) =>
    Math.sin(((x * turns) / LOOP) * Math.PI * 2 + off);
  const hills = layer(LOOP, (ctx) => {
    for (let x = 0; x < LOOP; x++) {
      const far = 84 - wave(x, 2, 0) * 8 - wave(x, 5, 1) * 4;
      rect(ctx, "#8f6fa8", x, far, 1, 40);
      rect(ctx, "#b08cc0", x, far, 1, 2);
      const close = 97 - wave(x, 3, 2) * 6 - wave(x, 7, 0) * 2;
      rect(ctx, "#5f8a6a", x, close, 1, 40);
      rect(ctx, "#8fb87a", x, close, 1, 2);
    }
  });
  const trees = layer(LOOP, (ctx) => {
    const rand = seeded(31);
    rect(ctx, "#477a5c", 0, 116, LOOP, 20);
    for (let i = 0; i < 20; i++) {
      const r = 7 + rand() * 7;
      const x = 14 + ((i * 25) % (LOOP - 28));
      rect(ctx, "#4a3a44", x - 1, 110, 3, 14);
      for (let j = -r; j <= r; j++) {
        const half = Math.sqrt(r * r - j * j);
        const colour = j < -r / 3 ? "#6fa86a" : "#3f6f52";
        rect(ctx, colour, x - half, 104 + j, half * 2, 1);
      }
    }
  });

  const shout = (text: string, points = 0) => {
    s.note = points ? `${text} +${points}` : text;
    s.noteT = 1.2;
    s.score += points;
  };
  const call = (text: string) => {
    s.line = text;
    s.lineT = 1.5;
  };
  const spray = (
    x: number,
    y: number,
    count: number,
    colours: string[],
    lift = 90,
  ) => {
    for (let i = 0; i < count; i++)
      bits.push({
        x: x + (Math.random() - 0.5) * 22,
        y,
        vx: (Math.random() - 0.3) * 110,
        vy: -Math.random() * lift,
        colour: colours[i % colours.length],
        long: 2,
      });
  };
  const SAND = ["#f0cf94", "#b98a52"];
  const WET = ["#ffffff", "#8ff0e8", "#3fd0d8"];

  function begin() {
    Object.assign(me, { x: 0, up: 0, vy: 0, speed: 0, run: 0 });
    Object.assign(her, { x: 90, up: 0, vy: 0, speed: 0, run: 0.4 });
    Object.assign(s, { t: 0, score: 0, noteT: 0, clean: 0, balk: 0 });
    Object.assign(s, { shake: 0, over: -1, won: false });
    passed.clear();
    down.clear();
    eaten.clear();
    bits = [];
    best = -1;
    refused = 0;
    // The key that got him on the horse doesn't make it jump.
    held = true;
    call("FOLLOW ME!");
    say("Press up to jump. She shows you when.");
    hints = [
      [800, "Right to gallop, left to slow down."],
      [1180, "Jump the wall in time, or the horse says no."],
      [1430, "Two in a row. Not too fast."],
      [1960, "And out to the beach."],
      [2330, "Hold up to fly over the water."],
      [RACE, "First one to the flags wins."],
    ];
  }

  function step(dt: number, keys: Keys) {
    s.t += dt;
    s.noteT -= dt;
    s.lineT -= dt;
    s.shake = Math.max(0, s.shake - dt);
    if (hints.length && me.x > hints[0][0]) {
      const [at, text] = hints.shift() as [number, string];
      say(text);
      if (at === RACE) {
        call("RACE YOU!");
        synth.jingle([74, 78, 81, 86], 0.05);
      }
    }
    mine(dt, keys);
    hersToo(dt);
    for (const bit of bits) {
      bit.vy += 380 * dt;
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
    }
    bits = bits.filter(({ y }) => y < VIEW_H);

    if (s.over < 0 && Math.max(me.x, her.x) > FINISH) {
      s.over = 0;
      s.won = me.x >= her.x;
      if (s.won) shout("YOU WON", 1000);
      else shout("SHE WON", 300);
      call(s.won ? "AGAIN! AGAIN!" : "TOO SLOW!");
      synth.jingle([62, 66, 69, 74, 78, 81, 86], 0.07);
      say(s.won ? "She'll want another go." : "She usually does.");
      spray(FINISH, GROUND - 60, 70, ["#ffd23f", "#e0457b", "#19b5a5"], 160);
    } else if (s.over >= 0) s.over += dt;
    return s.over > OUT;
  }

  /** Up in the air, and down again. True when it has just landed. */
  function fall(h: Horse, dt: number, floats: boolean) {
    if (!h.up && h.vy <= 0) return false;
    h.vy -= (floats && h.vy > 0 ? FLOAT : GRAVITY) * dt;
    h.up += h.vy * dt;
    if (h.up > 0) return false;
    h.up = 0;
    h.vy = 0;
    return true;
  }

  function mine(dt: number, keys: Keys) {
    const pull = keys.up || keys.act;
    const tap = pull && !held;
    held = pull;
    if (s.balk > 0) {
      // Dug in, then a few steps back for another run at it.
      s.balk -= dt;
      me.speed = s.balk > 0.75 ? 0 : -76;
      me.x += me.speed * dt;
      me.run -= dt * (s.balk > 0.75 ? 0 : 1);
      if (s.balk <= 0) me.speed = 40;
      return;
    }
    const goal =
      s.over >= 0 ? 60 : keys.right ? GALLOP : keys.left ? TROT : CANTER;
    if (!me.up)
      me.speed += Math.max(-190 * dt, Math.min(120 * dt, goal - me.speed));
    me.x += me.speed * dt;
    me.run += (me.speed / 74) * dt;
    if (!pull) long = false;
    if (tap && !me.up && s.over < 0) {
      me.vy = JUMP;
      me.up = 0.01;
      long = true;
      synth.sweep(180, 420, 0.16, 0.14);
      spray(me.x - 14, GROUND - 2, 8, SAND);
    }
    if (fall(me, dt, long)) {
      synth.sweep(120, 50, 0.08, 0.24);
      spray(me.x + 6, GROUND - 2, 10, SAND);
    }
    const hoof = Math.floor(me.run * 2);
    if (hoof !== beat && !me.up) {
      synth.hiss(0.03, 0.07, 1400);
      spray(me.x - 12, GROUND - 1, 2, SAND, 60);
    }
    beat = hoof;
    COURSE.forEach((o, i) => {
      if (!passed.has(i)) meet(o, i);
    });
    CARROTS.forEach((carrot, i) => {
      if (eaten.has(i) || Math.abs(carrot.x - me.x - 12) > 13) return;
      if (Math.abs(me.up + 32 - carrot.up) > 15) return;
      eaten.add(i);
      s.score += 50;
      synth.jingle([79 + (eaten.size % 8) * 2, 91], 0.04);
      spray(carrot.x, GROUND - carrot.up, 6, ["#ff9a4a", "#7bd13c"], 60);
    });
  }

  function meet(o: (typeof COURSE)[number], i: number) {
    const from = o.x - o.w / 2;
    const to = o.x + o.w / 2;
    const fail = (text: string, keep: number) => {
      passed.add(i);
      s.clean = 0;
      me.speed *= keep;
      s.shake = 0.18;
      shout(text);
    };
    if ((o.kind === "wall" || o.kind === "log") && !me.up)
      if (me.x + 24 > from && me.x < from) {
        s.clean = 0;
        // Nobody gets stuck here: the third time it hops over by itself.
        if (++refused > 2) {
          refused = 0;
          passed.add(i);
          me.vy = JUMP;
          me.up = 0.01;
          shout("OK, OK");
          return;
        }
        s.balk = 1.45;
        s.shake = 0.12;
        shout("WHOA!");
        call("ONE MORE TIME!");
        synth.sweep(700, 320, 0.4, 0.14);
        spray(me.x + 14, GROUND - 2, 16, SAND);
        say("The horse said no. Again, and jump a bit earlier.");
        return;
      }
    if (me.x + 10 > from && me.x - 10 < to && me.up < Math.max(1, o.h - 3)) {
      if (o.kind === "water") {
        if (me.x < from + 4 || me.x > to - 4) return;
        fail("SPLASH!", 0.5);
        spray(me.x, GROUND - 2, 60, WET, 170);
        synth.hiss(0.5, 0.35, 900);
        call("YOU'RE ALL WET!");
      } else {
        fail(o.kind === "rail" ? "RAIL DOWN!" : "OUCH!", 0.5);
        down.set(i, s.t);
        synth.jingle([57, 50], 0.05);
        synth.hiss(0.12, 0.25, 700);
        call("OOPS!");
        if (o.kind === "rail")
          for (let k = 0; k < 3; k++)
            bits.push({
              x: o.x + k * 3,
              y: GROUND - o.h + k * 4,
              vx: 60 + k * 26,
              vy: -110 + k * 20,
              colour: k % 2 ? "#ffffff" : "#e0457b",
              long: 9,
            });
      }
      return;
    }
    if (me.x - 11 < to) {
      // Right over the middle at the top of the jump is as good as it gets.
      if (Math.abs(me.x - o.x) < 2 && Math.abs(me.vy) < 48) best = i;
      return;
    }
    passed.add(i);
    refused = 0;
    s.clean++;
    const more = Math.min(s.clean - 1, 6) * 50;
    if (best === i) {
      shout("PERFECT", 400 + more);
      synth.jingle([74, 78, 81, 86], 0.05);
      call(["NICE!", "WOW!", "LIKE THAT!"][i % 3]);
    } else {
      shout("CLEAR", 200 + more);
      synth.jingle([74, 81], 0.05);
    }
  }

  /** She never misses. A length ahead of me, until it's a race. */
  function hersToo(dt: number) {
    const ahead = her.x - me.x;
    const racing = me.x > RACE && s.over < 0;
    const goal =
      s.over >= 0
        ? 60
        : racing
          ? ahead > 80
            ? 136
            : ahead < -60
              ? 166
              : 152
          : Math.max(0, Math.min(235, me.speed + (lead - ahead) * 2.5));
    if (!her.up)
      her.speed += Math.max(-260 * dt, Math.min(260 * dt, goal - her.speed));
    her.x += her.speed * dt;
    her.run += (her.speed / 74) * dt;
    const next = COURSE.find((o) => o.x > her.x);
    if (next && !her.up && her.speed > 20) {
      herLong = next.kind === "water";
      const rise = JUMP / (herLong ? FLOAT : GRAVITY);
      if (next.x - her.x <= Math.max(her.speed * rise, next.w / 2 + 16)) {
        her.vy = JUMP;
        her.up = 0.01;
      }
    }
    if (fall(her, dt, herLong)) spray(her.x + 6, HERS - 2, 6, SAND);
  }

  function draw(ctx: Ctx, view: number) {
    lead = Math.min(88, view * 0.41);
    const camera = Math.round(me.x - SEAT * (view / ROOM));
    const jolt = s.shake > 0 ? Math.round(Math.sin(s.t * 80) * 2) : 0;
    const t = Math.floor(s.t * 15) / 15;
    ctx.save();
    ctx.translate(0, jolt);
    // It gets later on the way.
    ctx.drawImage(noon, 0, 0);
    ctx.globalAlpha = Math.max(0, Math.min(1, (me.x - 900) / 1300));
    ctx.drawImage(dusk, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(peak, Math.round(196 - camera * 0.025), 0);
    const gate = GATE - camera;
    if (gate > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, gate, VIEW_H);
      ctx.clip();
      tile(ctx, hills, camera * 0.2, view);
      tile(ctx, trees, camera * 0.5, view);
      ctx.restore();
    }
    arena(ctx, camera, Math.min(view, gate));
    beach(ctx, camera, Math.max(0, gate), view, t);
    if (gate > -60 && gate < view + 60) opening(ctx, gate);

    COURSE.forEach((o, i) => {
      const x = o.x - camera;
      if (x > -80 && x < view + 80) obstacle(ctx, o, x, down.has(i), t);
    });
    if (FINISH - camera < view + 40) flags(ctx, FINISH - camera, t);
    CARROTS.forEach((carrot, i) => {
      const x = carrot.x - camera;
      if (eaten.has(i) || x < -8 || x > view + 8) return;
      const y = GROUND - carrot.up + Math.sin(t * 5 + carrot.x) * 2;
      limb(ctx, "#7bd13c", x, y - 5, x + 1, y - 3, 2);
      limb(ctx, "#ff8a2b", x, y - 2, x - 1, y + 3, 3);
      rect(ctx, "#ffb866", x - 1, y - 2, 1, 3);
    });

    animal(ctx, her, HERS, camera, pose.daughter, t);
    animal(ctx, me, GROUND, camera, pose.andras, t, pose.GREY);
    for (const bit of bits)
      rect(ctx, bit.colour, bit.x - camera, bit.y, bit.long, 2);
    if (s.lineT > 0) speak(ctx, her.x - camera, HERS - her.up - 62, view);
    ctx.restore();
  }

  function animal(
    ctx: Ctx,
    h: Horse,
    ground: number,
    camera: number,
    look: pose.Look,
    t: number,
    coat?: pose.Coat,
  ) {
    const x = Math.round(h.x - camera);
    const wide = Math.round(38 - h.up * 0.35);
    ctx.globalAlpha = 0.25;
    rect(ctx, "#1c0f5a", x - wide / 2, ground - 1, wide, 3);
    ctx.globalAlpha = 1;
    // Stretched out over the jump, on the go on the ground.
    const phase = h.up ? 0.12 : Math.floor(h.run * 12) / 12;
    const moving = !!h.up || Math.abs(h.speed) > 8;
    pose.pony(ctx, look, x, ground - Math.round(h.up), phase, moving, t, coat);
  }

  const tile = (
    ctx: Ctx,
    picture: HTMLCanvasElement,
    scroll: number,
    view: number,
  ) => {
    const start = ((Math.round(scroll) % LOOP) + LOOP) % LOOP;
    for (let x = -start; x < view; x += LOOP) ctx.drawImage(picture, x, 0);
  };

  /** Whatever stands every so many pixels along the way. */
  const every = (
    gap: number,
    camera: number,
    from: number,
    to: number,
    put: (x: number, n: number) => void,
  ) => {
    for (let n = Math.floor((camera + from) / gap); ; n++) {
      const x = n * gap - camera;
      if (x > to) return;
      if (x >= from - gap) put(x, n);
    }
  };

  function arena(ctx: Ctx, camera: number, to: number) {
    if (to <= 0) return;
    rect(ctx, "#f0cf94", 0, 134, to, 14);
    rect(ctx, "#e6bf80", 0, 148, to, VIEW_H - 148);
    rect(ctx, "#b98a52", 0, 178, to, VIEW_H - 178);
    every(38, camera, 0, to - 4, (x) => rect(ctx, "#fff6e0", x, 114, 3, 22));
    rect(ctx, "#fff6e0", 0, 116, to, 3);
    rect(ctx, "#cdb8a8", 0, 126, to, 2);
    every(23, camera, 0, to - 8, (x, n) => {
      rect(ctx, "#c99a5c", x, 150 + ((n * 7) % 26), 5, 1);
      rect(ctx, "#fbe3b4", x + 9, 141 + ((n * 11) % 36), 3, 1);
    });
  }

  function beach(
    ctx: Ctx,
    camera: number,
    from: number,
    view: number,
    t: number,
  ) {
    if (from >= view) return;
    const w = view - from;
    rect(ctx, "#5a3a9c", from, HORIZON, w, 8);
    rect(ctx, "#2f4fb0", from, HORIZON + 8, w, 10);
    rect(ctx, "#1f8fb0", from, HORIZON + 18, w, 14);
    for (let i = 0; i < 34; i++) {
      const y = HORIZON + 2 + ((i * 5) % 27);
      const drift = camera * (0.1 + (y - HORIZON) * 0.02) + t * 6;
      const x = (((i * 67 - drift) % view) + view) % view;
      if (x > from) rect(ctx, i % 3 ? "#6fdcea" : "#ffcf6a", x, y, 7, 1);
    }
    // The last bit of a wave, running up the sand and back.
    const reach = Math.round(Math.sin(t * 1.4) * 3);
    rect(ctx, "#f2c27a", from, 134, w, VIEW_H - 134);
    rect(ctx, "#c98f5e", from, 134, w, 7 + reach);
    rect(ctx, "#ffffff", from, 133 + reach, w, 2);
    rect(ctx, "#d99a5a", from, 178, w, VIEW_H - 178);
    every(29, camera, from + 29, view, (x, n) => {
      rect(ctx, "#d99a5a", x, 148 + ((n * 7) % 28), 5, 1);
      rect(ctx, "#ffe6b0", x + 11, 146 + ((n * 13) % 30), 3, 1);
    });
    every(236, camera, from + 250, view + 236, (x, n) =>
      palm(ctx, x, 144, n % 2 ? 58 : 46, Math.sin(t * 1.2 + n) * 2),
    );
  }

  function palm(ctx: Ctx, x: number, y: number, tall: number, sway: number) {
    const top = y - tall;
    limb(ctx, "#3b1f3c", x, y, x + 7 + sway * 0.4, top, 3);
    for (const [dx, dy] of [
      [-22, 7],
      [-17, -6],
      [-3, -12],
      [15, -7],
      [22, 6],
    ]) {
      const [cx, cy] = [x + 7 + sway * 0.4, top];
      limb(ctx, "#2a5f4c", cx, cy, cx + dx * 0.6 + sway, cy + dy - 3, 3);
      limb(
        ctx,
        "#2a5f4c",
        cx + dx * 0.6 + sway,
        cy + dy - 3,
        cx + dx + sway,
        cy + dy + 5,
        2,
      );
    }
  }

  /** The end of the arena: a hedge, and the gate standing open. */
  function opening(ctx: Ctx, x: number) {
    for (let i = 0; i < 9; i++) {
      const r = 12 + ((i * 5) % 7);
      const cx = x - 22 + ((i * 17) % 46);
      const cy = 126 - ((i * 11) % 34);
      for (let j = -r; j <= r; j++) {
        const half = Math.sqrt(r * r - j * j);
        const colour = j < -r / 2 ? "#6fa86a" : "#2f5f4a";
        rect(ctx, colour, cx - half, cy + j, half * 2, 1);
      }
    }
    rect(ctx, "#8a5638", x - 30, 96, 5, 52);
    rect(ctx, "#8a5638", x + 27, 96, 5, 52);
    rect(ctx, "#a86f3c", x - 36, 92, 74, 7);
    sign(ctx, "#fff6e0", "TO THE BEACH", x - 23, 93);
  }

  function obstacle(
    ctx: Ctx,
    o: (typeof COURSE)[number],
    x: number,
    fallen: boolean,
    t: number,
  ) {
    const { kind, h, w } = o;
    if (kind === "water") {
      rect(ctx, "#1f8fb0", x - w / 2, 146, w, 24);
      rect(ctx, "#8ff0e8", x - w / 2, 146, w, 2);
      rect(ctx, "#c98f5e", x - w / 2 - 2, 146, 2, 24);
      rect(ctx, "#c98f5e", x + w / 2, 146, 2, 24);
      for (let i = 0; i < w / 9; i++)
        rect(
          ctx,
          "#6fdcea",
          x - w / 2 + 3 + ((i * 19 + t * 14) % (w - 10)),
          150 + ((i * 7) % 18),
          6,
          1,
        );
      return;
    }
    if (kind === "log") {
      for (let k = 0; k * 12 < h; k++) {
        const y = GROUND - 6 - k * 9;
        limb(ctx, "#5f3a28", x - w / 2 + k, y - 5, x + w / 2 + k, y + 4, 11);
        limb(ctx, "#8a5638", x - w / 2 + k, y - 8, x + w / 2 + k, y + 1, 4);
        rect(ctx, "#d69c5c", x + w / 2 + k - 2, y + 1, 6, 6);
      }
      return;
    }
    if (kind === "wall") {
      for (let j = 0; j < h; j += 5)
        for (let i = 0; i < 3; i++)
          rect(
            ctx,
            (i + j / 5) % 2 ? "#a8543c" : "#c9694a",
            x - w / 2 + i * 4 - (j % 2),
            GROUND + 4 - j - 5,
            4,
            4,
          );
      rect(ctx, "#fff6e0", x - w / 2 - 2, GROUND + 4 - h - 3, w + 4, 3);
      return;
    }
    // Two stands, one in front of the other, and the rails between them.
    for (const side of w > 8 ? [-w / 2, w / 2] : [0]) {
      const [bx, by, fx, fy] = [x + side - 4, 148, x + side + 4, 168];
      rect(ctx, "#fff6e0", bx - 1, by - h - 9, 3, h + 9);
      if (!fallen)
        for (const [up, colour] of [
          [h, "#e0457b"],
          [h - 7, "#ffd23f"],
        ] as const)
          for (let k = 0; k < 5; k++)
            limb(
              ctx,
              k % 2 ? "#ffffff" : colour,
              bx + ((fx - bx) * k) / 5,
              by - up + ((fy - by) * k) / 5,
              bx + ((fx - bx) * (k + 1)) / 5,
              by - up + ((fy - by) * (k + 1)) / 5,
              3,
            );
      rect(ctx, "#fff6e0", fx - 1, fy - h - 9, 4, h + 9);
      rect(ctx, "#cdb8a8", fx + 2, fy - h - 9, 1, h + 9);
    }
  }

  function flags(ctx: Ctx, x: number, t: number) {
    for (const [px, y] of [
      [x - 5, 146],
      [x + 5, 174],
    ]) {
      rect(ctx, "#fff6e0", px, y - 58, 2, 58);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4; j++)
          rect(
            ctx,
            (i + j) % 2 ? "#1a0d14" : "#ffffff",
            px + 2 + i * 4,
            y - 58 + j * 4 + Math.round(Math.sin(t * 7 - i * 0.8)),
            4,
            4,
          );
    }
  }

  function speak(ctx: Ctx, x: number, y: number, view: number) {
    const w = s.line.length * 4 + 7;
    const left = Math.round(Math.max(3, Math.min(view - w - 3, x - w / 2)));
    const top = Math.round(Math.max(40, y - 11));
    rect(ctx, "#1a0d14", left - 1, top, w + 2, 11);
    rect(ctx, "#1a0d14", left, top - 1, w, 13);
    rect(ctx, "#fff6e0", left, top, w, 11);
    const tail = Math.max(left + 4, Math.min(left + w - 6, x));
    rect(ctx, "#fff6e0", tail, top + 11, 4, 2);
    rect(ctx, "#fff6e0", tail, top + 13, 2, 2);
    sign(ctx, "#1a0d14", s.line, left + 4, top + 3);
  }

  function hud(ctx: Ctx, view: number) {
    const mid = Math.round(view / 2);
    const at = String(Math.floor(s.score)).padStart(5, "0");
    sign(ctx, "#1c0f5a", at, mid - 19, 9, 2);
    sign(ctx, "#ffffff", at, mid - 20, 8, 2);
    // A warning before the fence comes into view on a narrow phone.
    const next = COURSE.find((o, i) => !passed.has(i) && o.x > me.x);
    if (next && !me.up && !s.balk && me.speed > 0) {
      const eta = (next.x - me.x) / me.speed;
      const takeoff = JUMP / (next.kind === "water" ? FLOAT : GRAVITY);
      if (eta < takeoff + 0.85) {
        const ready = eta < takeoff + 0.14;
        const cue = ready
          ? next.kind === "water"
            ? "HOLD!"
            : "JUMP!"
          : next.kind.toUpperCase();
        rect(ctx, "#1c0f5a", mid - 26, 40, 52, 16);
        sign(
          ctx,
          ready ? "#ffd23f" : "#fff6e0",
          cue,
          mid - cue.length * 4,
          42,
          2,
        );
        rect(
          ctx,
          "#6fe3d0",
          mid - 26,
          54,
          52 * Math.min(1, 1 - (eta - takeoff) / 0.85),
          2,
        );
      }
    }
    if (s.noteT <= 0 || !(Math.floor(s.noteT * 12) % 4)) return;
    const scale = s.note.length * 8 + 4 > view ? 1 : 2;
    const x = mid - s.note.length * 2 * scale;
    sign(ctx, "#1c0f5a", s.note, x + 1, 27, scale);
    sign(ctx, "#ffd23f", s.note, x, 26, scale);
  }

  return {
    begin,
    step,
    draw,
    hud,
    /** Racing her, which is when the music picks up. */
    get racing() {
      return me.x > RACE && s.over < 0;
    },
    get state() {
      return {
        ...s,
        x: me.x,
        up: me.up,
        vy: me.vy,
        speed: me.speed,
        her: her.x,
        next: COURSE.find((_, i) => !passed.has(i)),
      };
    },
  };
}
