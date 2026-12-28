import type { Synth } from "../synth";
import * as pose from "./figure";
import { ROOM, VIEW_H } from "./grid";
import { mountain, sunset } from "./level";
import { type Ctx, limb, pixelLayer, rect, sign } from "./pixels";

const HORIZON = 62;
const TROUGH = 176;
const RIDE = 24;
/** The water is thousands of pixels. Thirty times a second is plenty. */
const WATER_FPS = 30;
const CURL_W = 160;
const MOUTH_X = 92;
const MOUTH_Y = 116;

/** One Eye, a left on the reef at Le Morne. Hold up to climb the face. Go off
 *  the lip with speed and you fly. Drop back towards the curl for the barrel. */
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

  const s = {
    t: 0,
    x: 190,
    y: 140,
    vy: 0,
    air: false,
    spin: 0,
    turns: 0,
    score: 0,
    tube: 0,
    demo: true,
    note: "",
    noteT: 0,
    cam: 0,
  };
  const water = pixelLayer(ROOM, VIEW_H);
  const curl = pixelLayer(CURL_W, VIEW_H);
  let painted = -1;
  const spray: { x: number; y: number; vx: number; vy: number }[] = [];

  const lip = (x: number, t: number) =>
    46 +
    (Math.max(0, x - 70) / ROOM) ** 1.35 * 78 +
    Math.sin(x * 0.03 + t * 1.4) * 2;

  const shout = (text: string) => {
    s.note = text;
    s.noteT = 1.3;
  };

  function begin() {
    Object.assign(s, {
      t: 0,
      x: 200,
      y: 150,
      vy: 0,
      air: false,
      spin: 0,
      turns: 0,
      score: 0,
      tube: 0,
      demo: false,
    });
    say("Hold up to fly. Left for the barrel.");
  }

  function step(
    dt: number,
    keys: { up: boolean; left: boolean; right: boolean },
  ) {
    s.t += dt;
    s.noteT -= dt;
    // Tip the camera up when he leaves the wave.
    s.cam += (Math.max(0, 50 - s.y) - s.cam) * Math.min(1, dt * 12);
    let { up, left, right } = keys;
    if (s.demo) {
      const beat = s.t % 7;
      up = beat < 1.7 || (beat > 3 && beat < 3.6);
      left = beat > 4.4 && beat < 6;
      right = !left && s.x < 205;
    }
    s.x += ((right ? 62 : 0) - (left ? 62 : 0) - 5) * dt;
    s.x = Math.max(96, Math.min(300, s.x));
    const top = lip(s.x, s.t);

    if (s.air) {
      s.vy += 250 * dt;
      s.y += s.vy * dt;
      s.spin += dt * 7.6;
      if (s.vy > 0 && s.y > top + 12) {
        s.air = false;
        const turns = Math.max(1, Math.round(s.spin / (Math.PI * 2)));
        s.spin = 0;
        s.vy = 90;
        s.turns += turns;
        s.score += turns * 1000;
        if (!s.demo) {
          shout(`${turns * 360} AIR +${turns * 1000}`);
          synth.jingle([74, 79, 83, 86], 0.05);
        }
        burst(s.x, s.y, 26);
      }
    } else {
      s.vy += ((up ? -330 : 190) - s.vy * 1.1) * dt;
      s.y += s.vy * dt;
      if (s.y > TROUGH - 12) {
        s.y = TROUGH - 12;
        s.vy = Math.min(0, s.vy) - 20;
      }
      if (s.y < top + (s.demo ? 34 : 6)) {
        if (s.vy < -95 && !s.demo) {
          s.air = true;
          s.vy = Math.max(-190, s.vy * 1.25);
          synth.sweep(260, 620, 0.25, 0.16);
          burst(s.x, top, 20);
        } else {
          s.y = top + (s.demo ? 34 : 6);
          s.vy = 20;
        }
      }
      s.score += dt * 90;
      if (s.x < 132 && s.y > top + 18) {
        s.tube += dt;
        s.score += dt * 700;
        if (!s.demo && s.tube > 0.5 && s.noteT < 0) shout("BARREL!");
      } else s.tube = 0;
      if (Math.random() < 0.7)
        spray.push({
          x: s.x - 12,
          y: s.y + 1,
          vx: -70 - Math.random() * 60,
          vy: -30 - Math.random() * 50,
        });
    }
    for (const drop of spray) {
      drop.vy += 210 * dt;
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
    }
    while (
      spray.length &&
      (spray[0].y > VIEW_H || spray[0].x < -10 || spray.length > 160)
    )
      spray.shift();

    return !s.demo && s.t > RIDE && !s.air;
  }

  function burst(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      spray.push({
        x: x + Math.random() * 20 - 10,
        y,
        vx: Math.random() * 150 - 110,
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
    ctx.translate(0, Math.round(s.cam));
    ctx.drawImage(water.canvas, 0, 0);
    // In the barrel, the lip comes down in front of him.
    const inTube = s.x < 134 && !s.air;
    if (!inTube) ctx.drawImage(curl.canvas, 0, 0);
    for (const drop of spray)
      rect(ctx, "#ffffff", drop.x, drop.y, drop.vy < 0 ? 2 : 1, 1);
    if (!s.demo) son(ctx, s.t);
    rider(ctx, s.t);
    if (inTube) ctx.drawImage(curl.canvas, 0, 0);
    ctx.restore();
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
      const feather = Math.max(0, 1 - (x - 110) / 130);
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
      fill("#0f2f6a", MOUTH_X - half - 8, MOUTH_Y + j, half * 2 + 8, 1);
      if (j % 5 === 0) {
        const roll = Math.abs(((j + t * 90) % 30) - 15);
        fill("#1f6fa8", MOUTH_X - half + 8 + roll, MOUTH_Y + j, half, 1);
      }
      fill("#3fd0d8", MOUTH_X + half - 2, MOUTH_Y + j, 3, 1);
    }
    water.flush();
  }

  /** The lip coming down in front, and the white mess behind it. */
  function paintCurl(t: number) {
    const { fill } = curl;
    curl.clear();
    for (let k = 0; k < 96; k++) {
      const a = -1.75 + (k / 96) * 2.5;
      const x = MOUTH_X + Math.cos(a) * 43;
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
    for (let i = 0; i < 120; i++) {
      const u = (i * 0.618 + t * 0.35) % 1;
      const w = (i * 0.377) % 1;
      const r = 4 + ((i * 7) % 9);
      fill(
        i % 5 === 0 ? "#a8dcec" : i % 3 === 0 ? "#dff8ff" : "#ffffff",
        -14 + w * 74 + Math.sin(i + t * 6) * 4,
        48 + w * 14 + u * 134,
        r,
        r * 0.8,
      );
    }
    for (let i = 0; i < 26; i++) {
      const x = 60 + ((i * 29 + t * 60) % 78);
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
        view - 60,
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

  function rider(ctx: Ctx, t: number) {
    const tilt = s.air ? 0 : Math.max(-0.6, Math.min(0.5, s.vy / 260));
    const beat = Math.floor(t * 15) / 15;
    ctx.save();
    ctx.translate(Math.round(s.x), Math.round(s.y));
    if (s.air) {
      ctx.translate(0, -14);
      ctx.rotate(-Math.round(s.spin / (Math.PI / 8)) * (Math.PI / 8));
      ctx.translate(0, 14);
    }
    const dx = Math.cos(tilt) * 17;
    const dy = Math.sin(tilt) * 17;
    limb(ctx, "#17559c", -dx, -dy + 3, dx, dy + 3, 2);
    limb(ctx, "#ff7a2b", -dx, -dy + 1, dx, dy + 1, 2);
    limb(ctx, "#fff6e0", -dx + 1, -dy, dx + 2, dy - 1, 2);
    const low =
      s.x < 134 && !s.air
        ? 1
        : s.air
          ? 0.8
          : Math.max(0, Math.min(1, s.vy / 150));
    pose.figure(
      ctx,
      { ...pose.andras, shirt: "#1d2860", shirtFar: "#131a42" },
      pose.surfing(low, beat),
      0,
      0,
      1,
    );
    ctx.restore();
  }

  /** A length ahead on his own line, and arms up whenever I land one. */
  function son(ctx: Ctx, t: number) {
    const beat = Math.floor(t * 15) / 15;
    const x = s.x + 50 + Math.sin(t * 0.7) * 6;
    const y = lip(x, t) + 44 + Math.sin(t * 1.9) * 17;
    const tilt = Math.cos(t * 1.9) * 0.3;
    const dx = Math.cos(tilt) * 12;
    const dy = Math.sin(tilt) * 12;
    rect(ctx, "#ffffff", x - 17, y - 1 - dy, 6, 1);
    rect(ctx, "#e8ffff", x - 23, y - dy, 5, 1);
    limb(ctx, "#17559c", x - dx, y - dy + 3, x + dx, y + dy + 3, 2);
    limb(ctx, "#19b5a5", x - dx, y - dy + 1, x + dx, y + dy + 1, 2);
    limb(ctx, "#fff6e0", x - dx + 1, y - dy, x + dx + 1, y + dy - 1, 2);
    const stance = pose.surfing(Math.max(0, tilt) * 2, beat);
    pose.figure(
      ctx,
      pose.kid,
      s.noteT > 0
        ? { ...stance, arms: [2.6, -2.6], hands: [2.9, -2.9] }
        : stance,
      x,
      y,
      1,
    );
  }

  return { begin, step, draw, hud, state: s };
}
