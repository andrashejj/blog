import type { Synth } from "../synth";
import * as pose from "./figure";
import { FLOOR, ROOM, VIEW_H } from "./grid";
import type { Scenery } from "./level";
import { type Head, createPidgy, dog } from "./pets";
import { type Ctx, rect, sign } from "./pixels";

/** Seconds until the offer comes up. The fireworks carry on behind it. */
export const FINALE = 8;
const COLOURS = ["#ffd23f", "#ff4f7b", "#8fe3cf", "#ff8a4a", "#c79bff"];

type Guest = {
  look: pose.Look;
  x: number;
  y: number;
  /** When they come running, in seconds. */
  at: number;
  baby?: boolean;
};
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  colour: string;
};

/** After the wave: everyone from every chapter, on the beach at night. */
export function createFinale(synth: Synth, beach: Scenery) {
  const back = [FLOOR[1] + 5, FLOOR[1] + 32, FLOOR[1] + 63];
  // However many there are, a row is as wide as the beach allows.
  const row = (looks: pose.Look[], y: number, wide: number) => {
    const gap = Math.min(28, wide / (looks.length - 1));
    const from = (ROOM - gap * (looks.length - 1)) / 2;
    return looks.map((look, i) => ({ look, y, x: Math.round(from + i * gap) }));
  };
  const guests: Guest[] = [
    ...row(
      [
        ...pose.teammates,
        pose.mario.look,
        pose.fabian,
        pose.christina,
        pose.prospect,
        pose.arpi,
        ...pose.bankers.map(({ look }) => look),
        ...pose.fintech.map(({ look }) => look),
      ],
      back[0],
      280,
    ),
    ...row(
      [...pose.people, ...pose.onodys, ...pose.islanders].map(
        ({ look }) => look,
      ),
      back[1],
      256,
    ),
    ...row(
      [
        pose.apuja,
        pose.andrea,
        pose.kid,
        pose.andras,
        pose.wife,
        pose.daughter,
        pose.edesanya,
        pose.burkhard,
      ],
      back[2],
      168,
    ),
  ].map((guest, i) => ({
    ...guest,
    baby: guest.look === pose.wife,
    at: 0.3 + ((i * 7) % 23) * 0.09,
  }));

  const pidgy = createPidgy(false);
  let t = 0;
  let rocket = 0;
  let count = 0;
  let sparks: Spark[] = [];

  function begin() {
    t = 0;
    rocket = 1.4;
    count = 0;
    sparks = [];
  }

  function step(dt: number) {
    t += dt;
    if (t > rocket) {
      // Mostly high, never twice in the same place, and faster at the end.
      const x = ROOM / 2 + (((count * 67) % 150) - 75);
      const y = 22 + ((count * 31) % 34);
      const colour = COLOURS[count % COLOURS.length];
      for (let i = 0; i < 54; i++) {
        const a = (i / 27) * Math.PI * 2;
        const v = i < 27 ? 46 : 27;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: 1.1 + (i % 5) * 0.12,
          colour: i < 27 ? colour : "#fff6e0",
        });
      }
      if (t < FINALE + 1) {
        synth.sweep(150, 40, 0.3, 0.2);
        synth.hiss(0.5, 0.07, 2600);
      }
      count++;
      rocket = t + (t > 5 && t < FINALE ? 0.32 : 0.75);
    }
    for (const s of sparks) {
      s.life -= dt;
      s.vx *= 0.97;
      s.vy = s.vy * 0.97 + 26 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    sparks = sparks.filter((s) => s.life > 0);
  }

  function fire(ctx: Ctx, x: number, y: number, beat: number) {
    for (const [dx, w] of [
      [-13, 26],
      [-9, 18],
    ])
      rect(ctx, "#4a2a24", x + dx, y - (w > 20 ? 3 : 6), w, 3);
    for (let i = -8; i <= 8; i += 2) {
      const tall =
        (17 - Math.abs(i) * 1.5) * (0.75 + ((beat + i * 3) % 5) / 12);
      rect(ctx, "#e4560c", x + i, y - 5 - tall, 2, tall);
      rect(ctx, "#ffb03a", x + i, y - 5 - tall * 0.6, 2, tall * 0.6);
      if (Math.abs(i) < 5)
        rect(ctx, "#fff0a8", x + i, y - 5 - tall * 0.3, 2, tall * 0.3);
    }
  }

  function draw(ctx: Ctx, clock: number, title: number) {
    const now = Math.floor(clock * 15) / 15;
    ctx.drawImage(beach.far, 0, 0);
    ctx.drawImage(beach.near, 0, 0);
    // Night falls while they arrive.
    ctx.fillStyle = "#0d0838";
    ctx.globalAlpha = Math.min(0.62, t * 0.5);
    ctx.fillRect(0, 0, ROOM, VIEW_H);
    ctx.globalAlpha = 1;
    if (t > 1)
      for (let i = 0; i < 44; i++)
        if ((i + Math.floor(now * 2)) % 9)
          rect(ctx, "#e8e0ff", (i * 83) % ROOM, (i * 37) % 62, 1, 1);
    for (const s of sparks) {
      const size = s.life > 0.5 ? 2 : 1;
      rect(ctx, s.colour, s.x, s.y, size, size);
    }
    fire(ctx, ROOM / 2 - 100, back[2], Math.floor(clock * 12));
    fire(ctx, ROOM / 2 + 100, back[2], Math.floor(clock * 12) + 2);
    const heads: Head[] = [];
    for (const [i, guest] of guests.entries()) {
      const left = guest.x < ROOM / 2;
      const way = left ? 1 : -1;
      const start = left ? -20 : ROOM + 20;
      const reach = Math.abs(guest.x - start);
      const gone = Math.max(0, t - guest.at) * 130;
      const x = start + way * Math.min(gone, reach);
      const there = gone >= reach;
      const hand = pose.figure(
        ctx,
        guest.look,
        there
          ? guest.baby
            ? pose.carry(now)
            : pose.cheer(now + i * 0.37)
          : pose.run(Math.floor((t * 1.9 + i * 0.3) * 12) / 12),
        x,
        guest.y,
        way,
      );
      if (guest.baby) pose.baby(ctx, hand[0] + 3, hand[1] - 1);
      heads.push({ look: guest.look, x: hand[2], y: hand[3] });
      // The dogs run in with Mark and end up in front.
      if (guest.look === pose.mark.look)
        for (const which of [0, 1] as const) {
          const hop = Math.abs(Math.sin(now * (there ? 5 : 11) + which)) * 4;
          dog(ctx, which, x + 20 * which - 8, guest.y + 12, way, now, { hop });
        }
    }
    pidgy.draw(ctx, heads, clock);
    if (t > 2.6) {
      plane(ctx, title + 150 - (t - 2.6) * 58, 18, now);
      for (const [i, text] of ["ONE MORE", "WAVE, COACH?"].entries()) {
        const x = title - (text.length * 4 - 1);
        sign(ctx, "#1a0d14", text, x + 1, 38 + i * 14, 2);
        sign(ctx, i ? "#ffffff" : "#ffd23f", text, x, 37 + i * 14, 2);
      }
    }
  }

  /** Ours, heading north. */
  function plane(ctx: Ctx, x: number, y: number, now: number) {
    rect(ctx, "#f0f0ff", x, y, 34, 5);
    rect(ctx, "#f0f0ff", x - 3, y + 1, 3, 3);
    rect(ctx, "#b9b6dc", x, y + 4, 34, 1);
    rect(ctx, "#ffd23f", x + 29, y - 7, 5, 7);
    rect(ctx, "#8f86b8", x + 13, y + 3, 11, 2);
    for (let i = 0; i < 7; i++)
      rect(ctx, "#ffd98a", x + 4 + i * 3, y + 1, 1, 1);
    if (Math.floor(now * 3) % 2) rect(ctx, "#ff3b3b", x + 15, y + 5, 2, 1);
  }

  return {
    begin,
    step,
    draw,
    get t() {
      return t;
    },
  };
}
