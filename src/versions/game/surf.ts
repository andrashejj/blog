import type { Synth } from "../synth";
import * as pose from "./figure";
import { ROOM, VIEW_H } from "./grid";
import { mountain, sunset } from "./level";
import { type Ctx, limb, pixelLayer, rect, sign } from "./pixels";

const HORIZON = 62;
const TROUGH = 176;
/** Seconds on the wave, falls included. */
const RIDE = 38;
/** The water is thousands of pixels. Thirty times a second is plenty. */
const WATER_FPS = 30;
/** Where the curl normally is. A section that closes out pushes it along. */
const MOUTH_X = 92;
const MOUTH_Y = 116;
const SURGE = 78;
const CURL_W = 160 + SURGE;

/** Lying down, waiting for the lift: too early, just right, too late. */
const EARLY = 0.55;
const LIFT = 1.2;
const LATE = 1.95;
/** From flat on the board to standing. */
const STAND = 0.4;
/** Under water, and then back on the board. */
const UNDER = 1.35;
/** How crooked a landing can be, in radians. */
const CROOKED = 0.95;

type Mode = "paddle" | "up" | "ride" | "air" | "under";
type Rider = {
  look: pose.Look;
  /** The board, from the middle to the tip. */
  board: number;
  colour: string;
  /** How tall he is, crouching. */
  tall: number;
  mode: Mode;
  /** Seconds in this mode. */
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  spin: number;
  /** Seconds in the barrel, hanging on the lip, and throwing spray. */
  tube: number;
  high: number;
  slash: number;
  /** Where the cutback started. */
  from: number;
  trail: { x: number; y: number }[];
};
type Keys = { up: boolean; left: boolean; right: boolean };

/** One Eye, a left on the reef at Le Morne, with my son. One of us listens to
 *  the keys, the other rides along. Up climbs the face and goes off the lip,
 *  left cuts back towards the curl, right gets away from it. */
export function createSurf(synth: Synth, say: (text: string) => void) {
  const [sky] = [document.createElement("canvas")];
  sky.width = ROOM;
  sky.height = VIEW_H;
  const back = sky.getContext("2d") as Ctx;
  sunset(back, ROOM, HORIZON);
  for (let j = -24; j <= 8; j++) {
    const half = Math.sqrt(576 - j * j);
    if (HORIZON - 8 + j < HORIZON)
      rect(back, "#fff0a8", 262 - half, HORIZON - 8 + j, half * 2, 1);
  }
  mountain(back, 268, HORIZON, 0.86);
  rect(back, "#6a3aa0", 0, HORIZON, ROOM, 4);
  rect(back, "#5a3a9c", 0, HORIZON + 4, ROOM, 134);
  for (let i = 0; i < 16; i++) {
    const x = 226 + ((i * 29) % 74);
    rect(back, "#ffcf6a", x, HORIZON + 4 + (i % 5) * 3, 6 + (i % 4) * 3, 1);
  }

  const mine = (look: pose.Look, size: Partial<Rider>): Rider => ({
    look,
    board: 17,
    colour: "#ff7a2b",
    tall: 32,
    mode: "ride",
    t: 0,
    x: 190,
    y: 120,
    vx: 0,
    vy: 0,
    dir: 1,
    spin: 0,
    tube: 0,
    high: 0,
    slash: 0,
    from: 0,
    trail: [],
    ...size,
  });
  const me = mine(
    { ...pose.andras, shirt: "#1d2860", shirtFar: "#131a42" },
    {},
  );
  const son = mine(pose.kid, {
    board: 12,
    colour: "#19b5a5",
    tall: 22,
    x: 240,
  });
  const riders = [me, son];
  /** The one who listens to the keys. */
  let lead = me;
  const s = {
    t: 0,
    score: 0,
    demo: true,
    note: "",
    noteT: 0,
    cam: 0,
    falls: 0,
    /** Since the last switch, to show who it is. */
    who: 9,
    shake: 0,
  };
  let mouth = MOUTH_X;
  let next = 0;
  let closing = 0;
  let held = false;
  let hints: [number, string][] = [];
  const water = pixelLayer(ROOM, VIEW_H);
  const curl = pixelLayer(CURL_W, VIEW_H);
  let painted = -1;
  const spray: { x: number; y: number; vx: number; vy: number }[] = [];

  const lip = (x: number, t: number) =>
    46 +
    (Math.max(0, x - mouth + 22) / ROOM) ** 1.35 * 78 +
    Math.sin(x * 0.03 + t * 1.4) * 2;

  const shout = (text: string, points = 0) => {
    s.note = points ? `${text} +${points}` : text;
    s.noteT = 1.3;
    s.score += points;
  };
  const enter = (r: Rider, mode: Mode) => {
    r.mode = mode;
    r.t = 0;
  };
  const between = (low: number, x: number, high: number) =>
    Math.max(low, Math.min(high, x));

  function begin() {
    Object.assign(s, {
      t: 0,
      score: 0,
      noteT: 0,
      falls: 0,
      demo: false,
      who: 0,
      shake: 0,
    });
    lead = me;
    mouth = MOUTH_X;
    next = 8;
    closing = 0;
    // Still holding the key that got him to the beach doesn't count.
    held = true;
    spray.length = 0;
    riders.forEach((r, i) => {
      Object.assign(r, { x: 196 + i * 52, y: TROUGH - 16, vx: 0, vy: 0 });
      Object.assign(r, { dir: 1, spin: 0, tube: 0, slash: 0, trail: [] });
      enter(r, "paddle");
    });
    say("Here it comes. Press up when the wave lifts you.");
    hints = [
      [4, "Left to cut back, right to get away from the curl."],
      [10, "Space to switch to my son."],
      [
        17,
        "Get close to the curl for the barrel. Not too high, or the lip gets you.",
      ],
      [25, "Hold up to fly off the lip. Let go to land it."],
    ];
  }

  /** From me to my son and back. */
  function swap() {
    if (s.demo) return;
    lead = lead === me ? son : me;
    s.who = 0;
    held = true;
    hints = hints.filter(([, text]) => !text.includes("switch"));
    synth.jingle(lead === son ? [81, 86] : [74, 69], 0.05);
    say(
      lead === son
        ? "Now you're my son. Space to switch back."
        : "Now you're me again.",
    );
  }

  function fall(r: Rider, why: string) {
    enter(r, "under");
    r.tube = 0;
    r.slash = 0;
    r.high = 0;
    r.trail.length = 0;
    burst(r.x, r.y - 8, 46);
    if (r !== lead) return;
    s.falls++;
    s.shake = 0.35;
    shout(why);
    synth.hiss(0.7, 0.4, 900);
    synth.sweep(240, 50, 0.5, 0.3);
  }

  function step(dt: number, keys: Keys & { act?: boolean }) {
    s.t += dt;
    s.noteT -= dt;
    s.who += dt;
    s.shake = Math.max(0, s.shake - dt);
    if (!s.demo) sections(dt);
    if (hints.length && s.t > hints[0][0] && lead.mode === "ride")
      say((hints.shift() as [number, string])[1]);

    const tap = keys.up && !held;
    held = keys.up;
    for (const r of riders) {
      r.t += dt;
      if (r.mode === "paddle") paddle(r, dt, r === lead && !s.demo, tap);
      else if (r.mode === "under") under(r, dt);
      else if (r.mode === "up") stand(r, dt);
      else if (r.mode === "air")
        fly(
          r,
          dt,
          r === lead ? keys : { up: false, left: false, right: false },
        );
      else if (r === lead && !s.demo) ride(r, dt, keys);
      else follow(r, dt);
      wake(r, dt);
    }
    // Tip the camera up when he leaves the wave.
    s.cam +=
      ((lead.mode === "air" ? Math.max(0, 50 - lead.y) : 0) - s.cam) *
      Math.min(1, dt * 12);
    for (const drop of spray) {
      drop.vy += 210 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
    }
    while (
      spray.length &&
      (spray[0].y > VIEW_H || spray[0].x < -10 || spray.length > 260)
    )
      spray.shift();

    return !s.demo && s.t > RIDE && lead.mode !== "air";
  }

  /** Every now and then a whole section comes down at once, and the curl
   *  jumps ahead. Each one gives less time to get away. */
  function sections(dt: number) {
    if (s.t > next) {
      next = s.t + 6.5 + Math.random() * 2;
      closing = 2.1;
      if (lead.mode === "ride") shout("IT'S CLOSING! GO RIGHT!");
      synth.hiss(1.4, 0.2, 500);
    }
    closing -= dt;
    const to = MOUTH_X + (closing > 0 && closing < 1.6 ? SURGE : 0);
    const pace = to > mouth ? 62 + s.t * 0.6 : 46;
    mouth += between(-pace * dt, to - mouth, pace * dt);
  }

  /** Flat on the board. The wave comes from behind and lifts him. */
  function paddle(r: Rider, dt: number, keyed: boolean, tap: boolean) {
    const top = lip(r.x, s.t);
    const lifted = Math.min(1, r.t / LIFT) ** 2;
    r.dir = 1;
    r.x = Math.max(r.x, mouth + 74);
    r.y = TROUGH - 14 + (top + 30 - TROUGH + 14) * lifted;
    if (Math.random() < dt * 14)
      spray.push({ x: r.x - 14, y: r.y, vx: -50, vy: -30 });
    if (!keyed) {
      if (r.t > LIFT + 0.2) enter(r, "up");
      return;
    }
    if (r.t > LATE) fall(r, "TOO LATE!");
    else if (tap && r.t > LIFT - 0.12) {
      if (r.t < LIFT + 0.28) shout("CLEAN POP-UP", 500);
      else shout("POP-UP", 200);
      synth.jingle([69, 74, 81], 0.05);
      burst(r.x - 10, r.y, 10);
      enter(r, "up");
    } else if (tap && r.t > EARLY) fall(r, "TOO EARLY!");
  }

  /** Hands down, feet under him, and away. */
  function stand(r: Rider, dt: number) {
    r.y += 46 * dt;
    r.x += 16 * dt;
    if (r.t < STAND) return;
    r.vy = 60;
    r.vx = 20;
    enter(r, "ride");
  }

  function under(r: Rider, dt: number) {
    r.y += (TROUGH - 14 - r.y) * Math.min(1, dt * 3);
    r.x += (Math.max(r.x, mouth + 96) - r.x) * Math.min(1, dt * 2);
    if (Math.random() < 0.4)
      spray.push({
        x: r.x + (Math.random() - 0.5) * 30,
        y: r.y,
        vx: (Math.random() - 0.5) * 60,
        vy: -40 - Math.random() * 50,
      });
    if (r.t < UNDER) return;
    r.x = between(200, mouth + 110, 280);
    r.vx = 0;
    r.vy = 0;
    enter(r, "paddle");
    if (r !== lead) return;
    r.t = 0.2;
    say("Back on the board. Press up when the wave lifts you.");
  }

  /** The one with the keys. */
  function ride(r: Rider, dt: number, { up, left, right }: Keys) {
    const top = lip(r.x, s.t);
    const low = r.y > TROUGH - 20;
    // Down on the flat there's no speed, and the wave catches up.
    const goal = left ? -104 : right ? (low ? 34 : 74) : low ? -44 : -12;
    r.vx += (goal - r.vx) * Math.min(1, dt * (left ? 6 : 4));
    r.x = Math.min(330, r.x + r.vx * dt);

    if (left && r.dir > 0) {
      // Rail in, tail out: the whole board comes round in a sheet of water.
      r.dir = -1;
      r.from = r.x;
      r.slash = 0.42;
      r.vy = Math.min(r.vy, 20);
      synth.hiss(0.35, 0.32, 1500);
    } else if (!left && r.dir < 0) {
      r.dir = 1;
      r.slash = 0.28;
      synth.hiss(0.2, 0.22, 1900);
      if (r.from - r.x > 26) shout("CUTBACK", 400);
    }

    r.vy += ((up ? -330 : 190) - r.vy * 1.1) * dt;
    r.y += r.vy * dt;
    if (r.y > TROUGH - 12) {
      r.y = TROUGH - 12;
      r.vy = Math.min(0, r.vy) - 20;
    }
    if (r.y < top + 6) {
      if (r.vy < -95 && r.x > mouth + 50) {
        r.vy = Math.max(-190, r.vy * 1.25);
        r.spin = 0;
        r.dir = 1;
        r.high = 0;
        enter(r, "air");
        synth.sweep(260, 620, 0.25, 0.16);
        burst(r.x, top, 20);
        return;
      }
      r.y = top + 6;
      r.vy = Math.max(r.vy, 0);
    }
    s.score += dt * 90;
    // Nobody stays on top of the lip for long.
    r.high = r.y < top + 12 ? r.high + dt : 0;
    if (r.high > 0.7) {
      fall(r, "OVER THE FALLS!");
      return;
    }

    const inside = r.x < mouth + 42;
    if (r.x < mouth + 4) fall(r, "THE WAVE GOT YOU!");
    else if (inside && r.y - r.tall < MOUTH_Y - 54) fall(r, "THE LIP GOT YOU!");
    else if (inside) {
      r.tube += dt;
      s.score += dt * 700;
      if (r.tube > 0.4 && s.noteT < 0.3) shout("BARREL!");
      // The wave breathes out and takes him along.
      if (r.tube > 2.4) r.vx = 150;
    } else {
      if (r.tube > 0.4) {
        shout("OUT OF THE BARREL", 1000 + Math.round(r.tube * 10) * 100);
        burst(r.x - 14, r.y - 12, 40, 90);
        synth.jingle([74, 78, 81, 86, 90], 0.05);
      }
      r.tube = 0;
    }
  }

  /** Any key keeps him turning. Letting go levels the board out. */
  function fly(r: Rider, dt: number, { up, left, right }: Keys) {
    const full = Math.PI * 2;
    r.vy += 250 * dt;
    r.y += r.vy * dt;
    r.x = between(mouth + 50, r.x + (left ? -20 : 14) * dt, 330);
    const off = r.spin - Math.round(r.spin / full) * full;
    if (up || left || right) r.spin += dt * 7.6;
    else r.spin -= between(-dt * 4.6, off, dt * 4.6);
    const top = lip(r.x, s.t);
    if (r.vy < 0 || r.y < top + 12) return;
    const turns = Math.round(r.spin / full);
    r.spin = 0;
    if (r === lead && Math.abs(off) > CROOKED) {
      fall(r, "WIPEOUT!");
      return;
    }
    r.vy = 90;
    enter(r, "ride");
    burst(r.x, r.y, 26);
    if (r !== lead) return;
    if (turns) shout(`${turns * 360} AIR`, turns * 1000);
    else shout("AIR", 300);
    synth.jingle([74, 79, 83, 86], 0.05);
  }

  /** The other one keeps close, and out of the way. On the title screen
   *  that's both of us. */
  function follow(r: Rider, dt: number) {
    const free = r === lead;
    const x = free
      ? 188 + Math.sin(s.t * 0.62) * 42
      : lead.x + (lead.x > 272 ? -54 : 54) + Math.sin(s.t * 0.7) * 6;
    const to = between(mouth + 58, x, 334);
    const height = free ? 58 : 46;
    const y = lip(r.x, s.t) + height + Math.sin(s.t * (free ? 1.3 : 1.9)) * 18;
    const was = r.y;
    r.vx = between(-90, (to - r.x) * 2.2, 90);
    r.x += r.vx * dt;
    r.y += (y - r.y) * Math.min(1, dt * 4);
    r.vy = (r.y - was) / dt;
    r.tube = 0;
    r.high = 0;
    // A lazy cutback whenever he has to come back.
    const way = r.vx < (r.dir > 0 ? -22 : -8) ? -1 : 1;
    if (way !== r.dir) {
      r.dir = way;
      r.slash = 0.26;
    }
  }

  /** The white line behind the board, and what the turns throw up. */
  function wake(r: Rider, dt: number) {
    for (const dot of r.trail) dot.x -= 118 * dt;
    if (r.mode !== "ride") {
      if (r.trail.length) r.trail.shift();
      return;
    }
    r.trail.push({ x: r.x - r.dir * r.board * 0.7, y: r.y + 2 });
    if (r.trail.length > 46) r.trail.shift();
    const size = r.board / 17;
    if (Math.random() < 0.7)
      spray.push({
        x: r.x - 12 * r.dir * size,
        y: r.y + 1,
        vx: -70 - Math.random() * 60,
        vy: -30 - Math.random() * 50,
      });
    r.slash -= dt;
    if (r.slash <= 0) return;
    // A fan off the tail, the way he came from.
    for (let i = 0; i < 6 * size; i++) {
      const wide = Math.random();
      spray.push({
        x: r.x - r.dir * r.board * (0.4 + wide * 0.6),
        y: r.y + 2 - wide * 4,
        vx: -r.dir * (30 + wide * 130) - 20,
        vy: -70 - Math.random() * 110 * size,
      });
    }
  }

  function burst(x: number, y: number, count: number, push = 0) {
    for (let i = 0; i < count; i++) {
      spray.push({
        x: x + Math.random() * 20 - 10,
        y,
        vx: Math.random() * 150 - 110 + push,
        vy: -Math.random() * 120,
      });
    }
  }

  const blues = [
    "#8ff0e8",
    "#3fd0d8",
    "#1fa3c8",
    "#1a78b8",
    "#17559c",
    "#1a3a80",
  ];

  function draw(ctx: Ctx) {
    const tick = Math.floor(s.t * WATER_FPS);
    if (tick !== painted) {
      painted = tick;
      paintWater(tick / WATER_FPS);
      paintCurl(tick / WATER_FPS);
    }
    ctx.drawImage(sky, 0, 0);
    ctx.save();
    const jolt = s.shake > 0 ? Math.round(Math.sin(s.t * 90) * 2) : 0;
    ctx.translate(jolt, Math.round(s.cam));
    ctx.drawImage(water.canvas, 0, 0);
    for (const r of riders)
      r.trail.forEach(({ x, y }, i) => {
        if (i % 2 === 0 || i > 30)
          rect(ctx, i > 30 ? "#ffffff" : "#8ff0e8", x, y, 2, 1);
      });
    // In the barrel, the lip comes down in front of him.
    const inTube = (r: Rider) => r.x < mouth + 42 && r.mode !== "air";
    for (const r of [son, me]) if (inTube(r)) rider(ctx, r);
    ctx.drawImage(curl.canvas, 0, 0);
    for (const drop of spray)
      rect(ctx, "#ffffff", drop.x, drop.y, drop.vy < 0 ? 2 : 1, 1);
    for (const r of [son, me]) if (!inTube(r)) rider(ctx, r);
    if (!s.demo) label(ctx);
    ctx.restore();
  }

  /** Who you are, and when to get up. */
  function label(ctx: Ctx) {
    const x = Math.round(lead.x);
    const y = Math.round(lead.y - lead.tall - 18);
    const lifted = lead.mode === "paddle" && lead.t > LIFT - 0.12;
    const text = lifted ? "UP!" : lead === me ? "ME" : "MY SON";
    if (lifted || s.who < 1.8) {
      const w = text.length * 4 + 3;
      rect(ctx, lifted ? "#ffd23f" : "#1d1236", x - w / 2, y - 6, w, 9);
      sign(
        ctx,
        lifted ? "#1d1236" : "#ffffff",
        text,
        Math.round(x - w / 2) + 2,
        y - 4,
      );
    }
    if (lead.mode === "under") return;
    for (let i = 0; i < 3; i++)
      rect(ctx, "#ffd23f", x - 2 + i, y + 5 + i, 5 - i * 2, 1);
  }

  const SHARES = [0.05, 0.16, 0.34, 0.56, 0.8, 1];
  const crest = new Float32Array(ROOM);

  function paintWater(t: number) {
    const { fill } = water;
    water.clear();
    // The face: bands of blue that follow the lip, combed by moving streaks.
    for (let x = 0; x < ROOM; x++) {
      const top = lip(x, t);
      crest[x] = top;
      const deep = TROUGH - top;
      let from = top;
      for (let i = 0; i < blues.length; i++) {
        const to =
          top + deep * SHARES[i] + (i === blues.length - 1 ? 4 : (x + i) % 2);
        fill(blues[i], x, from, 1, Math.max(1, to - from + 1));
        from = to;
      }
      const feather = Math.max(0, 1 - (x - 18 - mouth) / 130);
      fill(
        "#ffffff",
        x,
        top - 1,
        1,
        1 + feather * 3 + ((x * 7 + Math.floor(t * 15)) % 3 ? 0 : 2 * feather),
      );
    }
    for (let i = 0; i < 64; i++) {
      const v = 0.08 + ((i * 0.618) % 1) * 0.88;
      const run = 150 + v * 170;
      const x = Math.floor(ROOM - ((i * 53 + t * run) % (ROOM + 40)));
      const long = 8 + (i % 5) * 5;
      for (let k = 0; k < long; k++) {
        const px = x + k;
        if (px < 0 || px >= ROOM) continue;
        const top = crest[px];
        const y = top + (TROUGH - top) * v - k * 0.22;
        fill(i % 4 ? "#6fdcea" : "#e8ffff", px, y, 1, 1);
      }
    }
    for (let x = 0; x < ROOM; x++) {
      const y = TROUGH + Math.sin(x * 0.05 - t * 5) * 2;
      fill("#122c68", x, y, 1, VIEW_H - y);
      if ((x + Math.floor(t * 190)) % 23 < 9)
        fill("#2f6fb0", x, y + 6 + (x % 3), 1, 1);
    }

    // Inside the curl.
    for (let j = -56; j <= 56; j++) {
      const half = Math.sqrt(1 - (j / 57) ** 2) * 40;
      fill("#0f2f6a", mouth - half - 8, MOUTH_Y + j, half * 2 + 8, 1);
      if (j % 5 === 0) {
        const roll = Math.abs(((j + t * 90) % 30) - 15);
        fill("#1f6fa8", mouth - half + 8 + roll, MOUTH_Y + j, half, 1);
      }
      fill("#3fd0d8", mouth + half - 2, MOUTH_Y + j, 3, 1);
    }
    water.flush();
  }

  /** The lip coming down in front, and the white mess behind it. */
  function paintCurl(t: number) {
    const { fill } = curl;
    curl.clear();
    for (let k = 0; k < 96; k++) {
      const a = -1.75 + (k / 96) * 2.5;
      const x = mouth + Math.cos(a) * 43;
      const y = MOUTH_Y + Math.sin(a) * 60;
      const thick = 10 - (k / 96) * 5;
      fill("#bff4f4", x - 1, y, thick, 2);
      fill(
        (k + Math.floor(t * 24)) % 5 < 2 ? "#ffffff" : "#5fd6dc",
        x + 1,
        y,
        thick - 3,
        2,
      );
    }
    const wide = 74 + mouth - MOUTH_X;
    for (let i = 0; i < 120 + (mouth - MOUTH_X) * 1.6; i++) {
      const u = (i * 0.618 + t * 0.35) % 1;
      const w = (i * 0.377) % 1;
      const r = 4 + ((i * 7) % 9);
      fill(
        i % 5 === 0 ? "#a8dcec" : i % 3 === 0 ? "#dff8ff" : "#ffffff",
        -14 + w * wide + Math.sin(i + t * 6) * 4,
        48 + w * 14 + u * 134,
        r,
        r * 0.8,
      );
    }
    for (let i = 0; i < 26; i++) {
      const x = mouth - 32 + ((i * 29 + t * 60) % 78);
      fill("#ffffff", x, 166 + Math.sin(i * 2 + t * 8) * 6, 7, 5);
    }
    curl.flush();
  }

  /** Score and shouts, placed in the visible width rather than the scene. */
  function hud(ctx: Ctx, view: number) {
    if (!s.demo) {
      sign(
        ctx,
        "#ffffff",
        String(Math.floor(s.score)).padStart(6, "0"),
        Math.round(view / 2) - 24,
        8,
        2,
      );
      if (s.noteT > 0 && Math.floor(s.noteT * 12) % 4) {
        sign(
          ctx,
          "#1c0f5a",
          s.note,
          Math.round(view / 2) - s.note.length * 4 + 1,
          27,
          2,
        );
        sign(
          ctx,
          "#ffd23f",
          s.note,
          Math.round(view / 2) - s.note.length * 4,
          26,
          2,
        );
      }
    }
  }

  function rider(ctx: Ctx, r: Rider) {
    const beat = Math.floor(s.t * 15) / 15;
    const long = r.board;
    ctx.save();
    ctx.translate(Math.round(r.x), Math.round(r.y));
    const plank = (dx: number, dy: number) => {
      limb(ctx, "#17559c", -dx, -dy + 3, dx, dy + 3, 2);
      limb(ctx, r.colour, -dx, -dy + 1, dx, dy + 1, 2);
      limb(ctx, "#fff6e0", -dx + 1, -dy, dx + 1, dy - 1, 2);
    };
    if (r.mode === "under") {
      // The board goes one way, he goes the other.
      const k = r.t / UNDER;
      const up = Math.sin(Math.min(1, k * 1.3) * Math.PI) * 44;
      ctx.save();
      ctx.translate(Math.round(16 * k), -Math.round(up));
      ctx.rotate(Math.round(k * 14) * (Math.PI / 8));
      plank(long, 0);
      ctx.restore();
      if (k < 0.55) {
        ctx.save();
        ctx.translate(-Math.round(k * 26), -8 - Math.round(up * 0.35));
        ctx.rotate(-Math.round(k * 20) * (Math.PI / 8));
        pose.figure(ctx, r.look, pose.fall, 0, 14, 1);
        ctx.restore();
      }
      for (let i = 0; i < 16; i++)
        rect(
          ctx,
          i % 3 ? "#ffffff" : "#bff4f4",
          -24 + ((i * 17 + Math.floor(s.t * 40)) % 48),
          -9 + ((i * 7 + Math.floor(s.t * 25)) % 14),
          6,
          4,
        );
      ctx.restore();
      return;
    }
    if (r.mode === "paddle" || (r.mode === "up" && r.t < STAND * 0.4)) {
      const lift = r.mode === "up" ? 0.35 : 0;
      const nose = r.mode === "up" ? 0.35 : -0.12;
      plank(Math.cos(nose) * long, Math.sin(nose) * long);
      // Flat out, arms going round.
      ctx.translate(-long * 0.8, -1);
      ctx.rotate(1.45 - lift);
      const stroke = s.t * 7;
      pose.figure(
        ctx,
        r.look,
        {
          lean: -0.05,
          thighs: [0.05, -0.05],
          shins: [0, -0.1],
          arms: lift ? [1.2, 1] : [2.6 + Math.sin(stroke) * 0.9, 2.2],
          hands: lift ? [0.6, 0.5] : [2.3 + Math.sin(stroke) * 1.1, 2],
        },
        0,
        2,
        1,
      );
      ctx.restore();
      return;
    }
    // Coming round, the board stands on its rail for a moment.
    const carve = r.mode === "ride" ? Math.max(0, r.slash) : 0;
    const air = r.mode === "air";
    const tilt = air
      ? 0
      : between(-0.6, r.vy / 260, 0.5) * r.dir - carve * 1.5 * r.dir;
    if (air) {
      ctx.translate(0, -14);
      ctx.rotate(-Math.round(r.spin / (Math.PI / 8)) * (Math.PI / 8));
      ctx.translate(0, 14);
    }
    plank(Math.cos(tilt) * long, Math.sin(tilt) * long);
    const low =
      r.mode === "up" || r.x < mouth + 42 || carve > 0
        ? 1
        : air
          ? 0.8
          : between(0, r.vy / 150, 1);
    const stance = pose.surfing(low, beat);
    const glad = s.noteT > 0 && r !== lead && lead.mode !== "under" && !s.demo;
    pose.figure(
      ctx,
      r.look,
      glad
        ? { ...stance, arms: [2.6, -2.6], hands: [2.9, -2.9] }
        : carve > 0
          ? { ...stance, lean: 0.95, arms: [0.7, -2.2], hands: [0.4, -2.4] }
          : stance,
      0,
      0,
      r.dir,
    );
    ctx.restore();
  }

  return {
    begin,
    step,
    draw,
    hud,
    swap,
    /** Whether the other one is at this point in the scene. */
    other(x: number, y: number) {
      const r = lead === me ? son : me;
      return (
        Math.abs(x - r.x) < 24 && Math.abs(y - s.cam - r.y + r.tall / 2) < 34
      );
    },
    get state() {
      const { mode, t, x, y, vx, vy, dir, spin, tube } = lead;
      return {
        ...{ mode, x, y, vx, vy, dir, spin, tube, since: t },
        air: mode === "air",
        t: s.t,
        score: s.score,
        falls: s.falls,
        note: s.noteT > 0 ? s.note : "",
        who: lead === me ? "me" : "son",
        mouth,
        top: lip(x, s.t),
      };
    },
  };
}
