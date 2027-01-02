import type { Synth } from "../synth";
import { flying, thing } from "./box";
import * as pose from "./figure";
import { ROOM, VIEW_H } from "./grid";
import { mountain, sunset } from "./level";
import {
  type ExitBoard,
  RIDE_OUT,
  SET_SECONDS,
  WIPEOUT,
  guest,
  lineup,
  palm,
  pier,
  rideOut,
  washOut,
} from "./party";
import { type Head, createPidgy } from "./pets";
import { type Ctx, limb, pixelLayer, rect, sign } from "./pixels";

const HORIZON = 62;
const TROUGH = 176;
const SETS = ["CUTBACK", "BARREL", "AIR"];
// Leave time after each pop-up and before each wipeout for the trip back up the face.
type Invitation = { start: number; end: number } & (
  | { family: 1 | 2 }
  | { guest: string }
);
const HIGH_FIVES: Invitation[] = [
  { start: 3.6, end: 5.3, family: 1 },
  { start: 5.8, end: 8, guest: "MATS" },
  { start: 8.5, end: 10.7, guest: "MAUD" },
  { start: 11.6, end: 15, family: 2 },
  { start: 15.6, end: 18.8, guest: "ARJON" },
  { start: 19.3, end: 22.6, guest: "FEMKE" },
  { start: 23.5, end: 27, family: 1 },
  { start: 27.6, end: 31, guest: "TAYLOR" },
  { start: 31.5, end: 35, guest: "ROBYN" },
  { start: 35.6, end: 39, family: 2 },
  { start: 39.6, end: 45, guest: "BRON" },
];
const PARTY = 5;
const SURGES = [9, 17, 24, 30, 37, 42];
/** The water is thousands of pixels. Thirty times a second is plenty. */
const WATER_FPS = 30;
/** Where the curl normally is. A section that closes out pushes it along. */
const MOUTH_X = 92;
const MOUTH_Y = 116;
const SURGE = 78;
const CURL_W = 160 + SURGE;

/** Lying down, waiting for the lift: too early, just right, too late. */

const LIFT = 1.2;
const LATE = 1.6;
/** From flat on the board to standing. */
const STAND = 0.4;
/** Under water, and then back on the board. */
const UNDER = 1.35;
/** How crooked a landing can be, in radians. */
const CROOKED = 0.95;

type Mode = "paddle" | "up" | "ride" | "air" | "under";
type Rider = {
  name: string;
  duckie?: pose.Duckie;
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

/** At Tamarin. One of us listens to
 *  the keys, the others ride along. Up climbs the face and goes off the lip,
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

  const mine = (
    name: Rider["name"],
    look: pose.Look,
    size: Partial<Rider>,
  ): Rider => ({
    name,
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
    "Coach",
    { ...pose.andras, shirt: "#1d2860", shirtFar: "#131a42" },
    {},
  );
  const noah = mine("Noah", pose.kid, {
    board: 12,
    colour: "#19b5a5",
    tall: 22,
    x: 240,
  });
  const lara = mine(
    "Lara",
    { ...pose.daughter, scale: 0.65 },
    {
      board: 11,
      colour: "#f95e99",
      tall: 21,
      x: 149,
    },
  );
  const family = [me, noah, lara];
  const nameOf = (name: string) => name[0] + name.slice(1).toLowerCase();
  const friends = pose.duckies.flat().map((duckie) => {
    const k = duckie.look.scale ?? 1;
    return mine(nameOf(duckie.name), duckie.look, {
      duckie,
      tall: Math.round(32 * k),
      board: Math.round(17 * k),
      colour: duckie.look.shirt,
    });
  });
  const released = new Map<pose.Duckie, number>();
  const pidgy = createPidgy();
  const onWave = () =>
    lineup(s.t, released).filter(({ person }) => person !== lead.duckie);
  const nextRider = (offset: number) =>
    family[(Math.max(0, family.indexOf(lead)) + offset) % family.length];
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
  let waiting = false;
  let ending: { t: number; boards: ExitBoard[] } | undefined;
  let setStart = 0;
  let previousScore = 0;
  let best = 0;
  let allTricks = 0;
  const setTime = () => s.t - setStart;
  let invitation = -1;
  let announced = false;
  let fiveAt = Number.NEGATIVE_INFINITY;
  let highFives = 0;
  let partyUntil = 0;
  let cheerUntil = 0;
  let side: 1 | -1 = 1;
  // The two other family boards stay playable while a guest drops in.
  let offset = 1;
  const buddy = () => nextRider(offset);
  const third = () => nextRider(3 - offset);
  const crew = () =>
    lead.duckie ? [lead, buddy(), third(), me] : [lead, buddy(), third()];
  const reach = (r: { look: pose.Look }) =>
    Math.round(16 * (r.look.scale ?? 1));
  const handX = () => lead.x + side * reach(lead);
  const handY = () => lead.y - lead.tall - 3;
  const party = () => s.t < partyUntil;
  const slap = () => s.t - fiveAt < 0.4;
  const offer = () => HIGH_FIVES[invitation];
  const offered = () =>
    invitation >= 0 &&
    fiveAt < setStart + offer().start &&
    setTime() < offer().end;
  const visiting = () => {
    const turn = offer();
    return turn && "guest" in turn && turn.guest !== lead.duckie?.name;
  };
  const partner = () => {
    const turn = offer();
    if (turn && "guest" in turn && visiting()) return nameOf(turn.guest);
    return buddy().name;
  };
  const alongside = () =>
    lead.mode === "ride" &&
    (visiting() || buddy().mode === "ride") &&
    lead.x > mouth + 48 &&
    lead.y > lip(lead.x, s.t) + 16;
  type Visit = {
    x: number;
    y: number;
    depth: number;
    look: pose.Look;
    tall: number;
    dir: 1 | -1;
  };
  const visits = new Map<string, Visit>();
  const visitor = () => {
    const turn = offer();
    return turn && "guest" in turn ? visits.get(turn.guest) : undefined;
  };
  function ready() {
    if (ending || !offered() || !alongside()) return false;
    const other = visiting() ? visitor() : buddy();
    if (!other || ("depth" in other && other.depth < 1)) return false;
    return (
      Math.abs(other.x - lead.x - side * (reach(lead) + reach(other))) < 3 &&
      Math.abs(other.y - other.tall - (lead.y - lead.tall)) < 3
    );
  }

  // Depth blends from the shoulder to the player's board. Each guest returns
  // independently, even if the next invitation has already begun.
  function visit(dt: number) {
    const turn = offer();
    const coming =
      turn &&
      "guest" in turn &&
      visiting() &&
      (offered() || slap()) &&
      alongside();
    for (const [person, at] of released) {
      if (s.t >= at + WIPEOUT) {
        released.delete(person);
        visits.delete(person.name);
      }
    }
    if (!coming && !visits.size) return;
    for (const { person, mode, lane } of onWave()) {
      const current = visits.get(person.name);
      if (coming && turn.guest === person.name && mode === "ride") {
        if (!current) side = lane ? 1 : -1;
        if (!slap()) {
          if (lead.x > 300) side = -1;
          if (lead.x < mouth + 90) side = 1;
        }
        const tall = Math.round(32 * (person.look.scale ?? 1));
        const x = lead.x + side * (reach(lead) + reach(person));
        const y = lead.y + tall - lead.tall;
        const v = current ?? {
          x,
          y,
          tall,
          look: person.look,
          depth: 0,
          dir: 1,
        };
        v.x += between(-180 * dt, x - v.x, 180 * dt);
        v.y += between(-180 * dt, y - v.y, 180 * dt);
        v.dir = side === 1 ? -1 : 1;
        v.depth = Math.min(1, v.depth + dt / 0.85);
        visits.set(person.name, v);
      } else if (current && !released.has(person)) {
        current.depth -= dt / 0.85;
        if (current.depth <= 0) visits.delete(person.name);
      }
    }
  }
  let swell = 0;
  let streak = 0;
  let lastTrick = -10;
  let lastMove = "";
  let lastRider = me;
  let completed = 0;
  let stage = 0;
  let focusX = 196;
  let idle = 0;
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
    47 -
    swell * 7 +
    (Math.max(0, x - mouth + 22) / ROOM) ** 1.35 * 78 +
    Math.sin(x * 0.03 + t * 1.4) * 2 +
    Math.sin(x * 0.043 + t * 3.6) * (3 + 3 * swell);

  const shout = (text: string, points = 0) => {
    s.note = points ? `${text} +${points}` : text;
    s.noteT = 1.3;
    s.score += points;
    if (points) cheerUntil = s.t + 1.65;
  };
  function trick(move: string, value: number, name = move) {
    const linked =
      s.t - lastTrick < 5 && (lastMove !== move || lastRider !== lead);
    streak = linked ? Math.min(5, streak + 1) : 1;
    const pass = linked && lastRider !== lead;
    lastTrick = s.t;
    lastRider = lead;
    lastMove = move;
    const target = move === SETS[stage] && !(completed & (1 << stage));
    if (target) {
      completed |= 1 << stage;
      burst(lead.x, lead.y - 20, 45, 50);
    }
    const bonus = target ? (completed === 7 ? 3000 : 800) : 0;
    const points = value * streak + bonus + (pass ? 500 : 0);
    shout(pass ? "TAG TEAM" : name, party() ? points * 2 : points);
  }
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
    frameLeft = 0;
    frameWidth = ROOM;
    side = 1;
    mouth = MOUTH_X;
    next = 0;
    waiting = true;
    invitation = -1;
    offset = 1;
    visits.clear();
    released.clear();
    setStart = previousScore = best = allTricks = 0;
    ending = undefined;
    announced = false;
    fiveAt = Number.NEGATIVE_INFINITY;
    partyUntil = cheerUntil = highFives = 0;
    completed = stage = streak = idle = swell = s.cam = 0;
    lastTrick = -10;
    focusX = 196;
    painted = -1;
    closing = 0;
    // Still holding the key that got him to the beach doesn't count.
    held = true;
    spray.length = 0;
    family.forEach((r, i) => {
      Object.assign(r, {
        x: 196 + [0, 38, -38][i],
        y: TROUGH - 16,
        vx: 0,
        vy: 0,
      });
      Object.assign(r, {
        dir: 1,
        spin: 0,
        tube: 0,
        high: 0,
        slash: 0,
        trail: [],
      });
      enter(r, "paddle");
    });
    say("Tap or press up to catch the wave.");
    hints = [
      [2, "Left to carve back. Turn right to throw spray."],
      [9, "Tap a surfer to switch. Tap FIVE! for a high-five."],
      [16, "Stay low near the curl, then race out to the right."],
      [22, "Pass the ride between us to score a team bonus."],
      [32, "Hold up to launch off the lip. Let go to land."],
      [35, "Keep turning for a 360. Land flat."],
    ];
  }

  /** Tap the raised hand, or switch riders between invitations. */
  function interact(target?: Board | "five") {
    if (ending || slap()) return;
    if (ready() && (!target || target === "five")) {
      fiveAt = s.t;
      highFives++;
      partyUntil = s.t + PARTY;
      shout("HIGH FIVE", 500);
      synth.highFive();
      announced = false;
      burst(handX(), handY(), 16, 75);
      say(`Party wave with ${partner()}! Double points for tricks.`);
      return;
    }
    if (
      target === "five" ||
      s.demo ||
      waiting ||
      lead.mode === "air" ||
      lead.mode === "under" ||
      lead.mode === "paddle"
    )
      return;
    const available = boards().filter((b) => b.rider.mode === "ride");
    const i = available.findIndex((b) => b.rider === lead);
    const chosen = target
      ? available.find((b) => b.rider === target.rider)
      : available[(i + 1) % available.length];
    if (!chosen || chosen.rider === lead) return;
    if (lead.duckie) {
      // The player can keep a board beyond its normal turn. Let it wipe out
      // only once they pass control on, or coast back if its turn is still live.
      const current = lineup(s.t, released).find(
        (g) => g.person === lead.duckie,
      );
      if (current?.mode !== "ride") released.set(lead.duckie, s.t);
      visits.set(lead.duckie.name, {
        x: lead.x,
        y: lead.y,
        tall: lead.tall,
        look: lead.look,
        depth: 1,
        dir: lead.dir,
      });
    }
    announced = false;
    lead = chosen.rider;
    if (lead.duckie) {
      visits.delete(lead.duckie.name);
      Object.assign(lead, {
        x: chosen.x,
        y: chosen.y,
        vx: 52,
        vy: 60,
        dir: 1,
        spin: 0,
        tube: 0,
        high: 0,
        slash: 0,
        trail: [],
      });
      enter(lead, "ride");
    }
    side = buddy().x < lead.x ? -1 : 1;
    s.who = 0;
    held = true;
    hints = hints.filter(([, text]) => !text.includes("switch"));
    say(`You're riding as ${lead.name}. Link a trick for a team bonus.`);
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
    partyUntil = cheerUntil = 0;
    streak = 0;
    lastTrick = -10;
    s.shake = 0.35;
    shout(why);
    synth.hiss(0.7, 0.4, 900);
  }

  function step(dt: number, keys: Keys & { act?: boolean }) {
    if (ending) {
      const was = ending.t;
      ending.t += dt;
      idle += dt;
      mouth = Math.max(MOUTH_X, mouth - dt * 48);
      if (was < 2.1 && ending.t >= 2.1) synth.highFive();
      return ending.t >= RIDE_OUT;
    }
    if (waiting) {
      idle += dt;
      // Give people time to read before the first wave or a deep link.
      if (!keys.up && !keys.left && !keys.right && !keys.act) {
        held = false;
        for (const r of family)
          r.y = TROUGH - (r === me ? 10 : 24) + 3 * Math.sin(idle * 3 + r.x);
        return false;
      }
      waiting = false;
      held = keys.up;
      say("Press up at the crest for a clean start.");
    }
    s.t += dt;
    if (setTime() >= SET_SECONDS) {
      setStart += SET_SECONDS;
      best = Math.max(best, s.score - previousScore);
      previousScore = s.score;
      allTricks |= completed;
      completed = next = 0;
      invitation = -1;
      announced = false;
    }
    s.noteT -= dt;
    s.who += dt;
    s.shake = Math.max(0, s.shake - dt);
    if (!s.demo) {
      sections(dt);
      const nextTurn = HIGH_FIVES[invitation + 1];
      if (nextTurn && setTime() >= nextTurn.start) {
        invitation++;
        if ("family" in nextTurn) {
          offset = nextTurn.family;
          side = buddy().x < lead.x ? -1 : 1;
        }
        announced = false;
      }
    }
    const tap = keys.up && !held;
    held = keys.up;
    // Move the controlled board first so the partner follows this frame's turn.
    for (const r of crew()) {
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
    if (!s.demo) {
      visit(dt);
      if (ready()) {
        if (!announced) say(`${partner()} has a hand up! Space to high-five.`);
        announced = true;
      } else {
        // Space switches boards again as soon as the raised hand goes away.
        if (announced) say("");
        announced = false;
        if (
          hints.length &&
          s.t > hints[0][0] &&
          lead.mode === "ride" &&
          !slap()
        )
          say((hints.shift() as [number, string])[1]);
      }
      synth.wave(s.t, lead.tube > 0.1 || lead.mode === "under");
      focusX += (lead.x - focusX) * Math.min(1, dt * 10);
    }
    // Tip the camera up when he leaves the wave.
    s.cam +=
      ((lead.mode === "air" ? Math.max(0, 80 - lead.y) : 0) - s.cam) *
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

    return false;
  }

  /** A repeatable set, with less space between the last two surges. */
  function sections(dt: number) {
    stage = Math.min(2, Math.floor(setTime() / 16));
    if (setTime() >= SURGES[next]) {
      next++;
      closing = 2.45;
      synth.hiss(1.4, 0.14, 500);
    }
    closing = Math.max(0, closing - dt);
    swell = Math.min(1, closing * 2) + (stage === 1 ? 0.5 : 0);
    const to = MOUTH_X + (closing > 0 && closing < 1.6 ? SURGE : 0);
    const pace = to > mouth ? 62 + setTime() * 0.6 : 46;
    mouth += between(-pace * dt, to - mouth, pace * dt);
  }

  /** Flat on the board. The wave comes from behind and lifts him. */
  function paddle(r: Rider, dt: number, keyed: boolean, tap: boolean) {
    const top = lip(r.x, s.t);
    const lifted = Math.min(1, r.t / LIFT) ** 2;
    r.dir = 1;
    r.x = Math.max(r.x, mouth + 74);
    const start = TROUGH - (r === me ? 10 : 24);
    r.y = start + (top + 30 - start) * lifted;
    if (Math.random() < dt * 14)
      spray.push({ x: r.x - 14, y: r.y, vx: -50, vy: -30 });
    if (!keyed) {
      if (r.t > LIFT + 0.2) enter(r, "up");
      return;
    }
    if (tap && r.t > LIFT - 0.22) {
      shout("CLEAN POP-UP", 500);
      burst(r.x - 10, r.y, 10);
      enter(r, "up");
    } else if (r.t > LATE) enter(r, "up");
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
    say("Back on the board. Ride down to build speed.");
  }

  /** The one with the keys. */
  function ride(r: Rider, dt: number, { up, left, right }: Keys) {
    const top = lip(r.x, s.t);
    const low = r.y > TROUGH - 20;
    // Down on the flat there's no speed, and the wave catches up.
    const drive = between(0, r.vy * 0.35, 40);
    const goal = left
      ? -106
      : right
        ? (low ? 58 : 88) + drive
        : r.tube > 0
          ? -5
          : low
            ? -27
            : drive - 16;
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
      if (r.from - r.x > 26) {
        trick("CUTBACK", 400);
        r.vx = 72;
        r.vy = -65;
        burst(r.x, r.y, 28);
      }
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
        trick("BARREL", 1000 + Math.round(r.tube * 10) * 100);
        burst(r.x - 14, r.y - 12, 40, 90);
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
    trick(
      "AIR",
      turns ? turns * 1000 : 300,
      turns ? `${turns * 360} AIR` : "AIR",
    );
  }

  /** The partners ride staggered lines so each is easy to tap. */
  function follow(r: Rider, dt: number) {
    if (
      !s.demo &&
      !visiting() &&
      r === buddy() &&
      (offered() || slap()) &&
      alongside()
    ) {
      if (!slap()) {
        if (lead.x > 305) side = -1;
        if (lead.x < mouth + 78) side = 1;
      }
      const toX = lead.x + side * (reach(lead) + reach(r));
      const toY = lead.y + r.tall - lead.tall;
      r.x += between(-160 * dt, toX - r.x, 160 * dt);
      r.y += between(-180 * dt, toY - r.y, 180 * dt);
      r.vx = lead.vx;
      r.vy = lead.vy;
      r.dir = side === 1 ? -1 : 1;
      r.slash = r.tube = r.high = 0;
      return;
    }
    const free = r === lead;
    const behind = lead.duckie && r === me;
    const wing = r === third();
    const lane = wing ? -side : side;
    const x = behind
      ? lead.x + Math.sin(s.t * 0.9) * 11
      : free
        ? 211 + Math.sin(s.t * 0.62) * 32
        : lead.x + lane * 38 + Math.sin(s.t * 0.7) * 4;
    const to = between(mouth + 50, x, 353);
    const makeRoom = visitor()?.depth ?? 0;
    const height = behind ? 28 : free ? 66 : wing ? 56 : 68 - makeRoom * 29;
    const y = Math.min(
      163,
      lip(r.x, s.t) +
        height +
        Math.sin(s.t * (free ? 1.3 : 1.9) + (wing ? Math.PI : 0)) *
          (free ? 12 : 7),
    );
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
    "#b9fff0",
    "#5aefda",
    "#2ed8ce",
    "#17c4c6",
    "#10acbd",
    "#0d94b7",
    "#117dac",
    "#1466a3",
    "#165398",
    "#193f89",
    "#202e74",
  ];

  type Board = { rider: Rider; x: number; y: number; depth: number };
  let frameLeft = 0;
  let frameWidth = ROOM;

  // Drawing and picking use the very same board positions, including camera
  // crop and the trip from the shoulder to a high-five.
  function shoulder() {
    const gap = Math.min(60, frameWidth * 0.29);
    const mid = between(
      mouth + gap + 47,
      frameLeft + frameWidth / 2,
      ROOM - gap - 20,
    );
    const paddleDistance = Math.min(42, frameWidth / 2 - gap - 13);
    const time = s.t + idle;
    return onWave().map((surfer) => {
      const { lane, approach } = surfer;
      const phase = lane * Math.PI;
      const x =
        mid +
        (lane ? gap : -gap) +
        Math.sin(time * 1.15 + phase) * 5 * (1 - approach) -
        approach * paddleDistance;
      const y =
        Math.max(lane ? 88 : 67, lip(x, s.t) + 13) +
        Math.sin(time * 2 + phase) * 3 -
        approach * 10;
      const v = visits.get(surfer.person.name);
      const d = v?.depth ?? 0;
      const depth = d * d * (3 - 2 * d);
      return {
        surfer,
        x: v ? x + (v.x - x) * depth : x,
        y: v ? y + (v.y - y) * depth : y,
        depth,
        v,
      };
    });
  }

  function boards(): Board[] {
    const result = family.map((rider) => ({
      rider,
      x: rider.x,
      y: rider.y,
      depth: 1,
    }));
    const positions = shoulder();
    for (const rider of friends) {
      if (rider === lead)
        result.push({ rider, x: lead.x, y: lead.y, depth: 1 });
      else {
        const board = positions.find(
          (b) => b.surfer.person === rider.duckie && b.surfer.mode === "ride",
        );
        if (board)
          result.push({ rider, x: board.x, y: board.y, depth: board.depth });
      }
    }
    return result;
  }

  function finish() {
    if (ending || s.demo) return;
    const positions = shoulder();
    const order = [...friends, noah, lara, me].filter((r) => r !== lead);
    // Launch from right to left, with our own board at the tail.
    order.splice(5, 0, lead);
    const exitBoards = order.map((r): ExitBoard => {
      const spot = positions.find((b) => b.surfer.person === r.duckie);
      const here = !r.duckie || r === lead;
      return {
        look: r.look,
        colour: r.colour,
        from: here
          ? (r.x - frameLeft) / frameWidth
          : spot
            ? (spot.x - frameLeft) / frameWidth
            : -0.22,
        y: here ? r.y + s.cam : spot ? spot.y + s.cam : 116,
        scale: here ? 1 : 0.63 + (spot?.depth ?? 0) * 0.37,
      };
    });
    ending = { t: 0, boards: exitBoards };
    waiting = false;
    s.cam = s.shake = 0;
    synth.finishWave();
    say("One last party wave. Everyone in!");
  }

  function draw(ctx: Ctx, left = 0, view = ROOM) {
    frameLeft = left;
    frameWidth = view;
    const tick = Math.floor((s.t + idle) * WATER_FPS);
    if (tick !== painted) {
      painted = tick;
      paintWater(tick / WATER_FPS);
      paintCurl(tick / WATER_FPS);
    }
    ctx.drawImage(sky, 0, 0);
    const time = s.t + idle;
    // A small flock crosses the sun. The formation drifts behind the wave.
    for (let i = 0; i < 5; i++) {
      const x = ROOM + 40 - ((time * 14 + i * 13 + 115) % (ROOM + 80));
      const y = 30 + Math.abs(2 - i) * 4 + Math.sin(time * 1.7 + i) * 3;
      const flap = Math.sin(time * 5 + i) * 2;
      for (const d of [-1, 1])
        limb(ctx, "#29164d", x, y, x + d * 4, y - flap - 1, 1);
    }
    const heads: Head[] = [];
    if (!s.demo) {
      // The pier is on the far shore. Keep the family in the portrait shot.
      const end = left + view;
      const x = Math.min(
        end - 36,
        Math.max(left + 48, Math.round(320 + (left + view / 2 - 192) * 0.45)),
      );
      heads.push(pier(ctx, x, time, !!ending || party() || s.t < cheerUntil));
    }
    if (!s.demo && stage === 1) {
      ctx.globalAlpha = Math.min(
        0.48,
        (setTime() - 16) * 0.4,
        (32 - setTime()) * 0.4,
      );
      rect(ctx, "#170950", 0, 0, ROOM, VIEW_H);
      ctx.globalAlpha = 1;
    }
    ctx.save();
    const jolt = s.shake > 0 ? Math.round(Math.sin(s.t * 90) * 2) : 0;
    ctx.translate(jolt, Math.round(s.cam));
    ctx.drawImage(water.canvas, 0, 0);
    if (ending) {
      ctx.drawImage(curl.canvas, 0, 0);
      heads.push(...rideOut(ctx, ending.boards, ending.t, left, view));
      ctx.restore();
      bird(ctx, heads, time);
      washOut(ctx, ending.t, left, view);
      return;
    }
    if (!s.demo && lead.tube > 0) {
      ctx.globalAlpha = Math.min(0.32, lead.tube * 0.55);
      rect(ctx, "#052158", 0, -60, ROOM, VIEW_H + 60);
      ctx.globalAlpha = 1;
    }
    const riding: (Head | undefined)[] = [];
    if (!s.demo) {
      for (const { surfer, x, y, depth, v } of shoulder())
        riding.push(
          guest(
            ctx,
            surfer,
            x,
            y,
            time,
            party(),
            depth,
            v && v === visitor() && (ready() || slap()) ? v.dir : undefined,
            pidgy.host === surfer.person.look,
          ),
        );
    }
    const group = crew().reverse();
    for (const r of group)
      r.trail.forEach(({ x, y }, i) => {
        if (i % 2 === 0 || i > 30)
          rect(ctx, i > 30 ? "#ffffff" : "#8ff0e8", x, y, 2, 1);
      });
    // In the barrel, the lip comes down in front of him.
    const inTube = (r: Rider) => r.x < mouth + 42 && r.mode !== "air";
    for (const r of group) if (inTube(r)) riding.push(rider(ctx, r));
    ctx.drawImage(curl.canvas, 0, 0);
    for (const drop of spray)
      rect(ctx, "#ffffff", drop.x, drop.y, drop.vy < 0 ? 2 : 1, 1);
    for (const r of group) if (!inTube(r)) riding.push(rider(ctx, r));
    if (!s.demo) {
      label(ctx);
      if (waiting || s.t < 2) {
        for (const r of [noah, lara]) {
          const x = Math.round(r.x);
          const y = Math.round(r.y - 24);
          rect(ctx, "#1d1236", x - 10, y, 21, 9);
          sign(ctx, "#fff6e0", r.name.toUpperCase(), x - 8, y + 2);
        }
      }
      if (ready() || (slap() && alongside())) {
        palm(
          ctx,
          handX(),
          handY(),
          ready() ? -1 : s.t - fiveAt,
          partner().toUpperCase(),
        );
      }
      if (waiting || s.t < 2 || (completed === 7 && !offered() && !party())) {
        const to = waiting ? 0 : Math.min(s.t, 2) * 78;
        thing(
          ctx,
          lead.x - 20 - (completed === 7 ? 0 : to),
          91 + 4 * Math.sin(time * 3),
          0.83,
          flying(time),
        );
      }
    }
    ctx.restore();
    if (s.demo) return;
    for (const head of riding)
      if (head) heads.push({ ...head, y: head.y + Math.round(s.cam) });
    bird(ctx, heads, time);
  }

  /** Pidgy only sits where you can see her. */
  function bird(ctx: Ctx, heads: Head[], time: number) {
    const end = frameLeft + frameWidth;
    pidgy.draw(
      ctx,
      heads.filter(({ x }) => x > frameLeft + 4 && x < end - 4),
      time,
      240,
    );
  }

  /** Who you are, and when to get up. */
  function label(ctx: Ctx) {
    const x = Math.round(lead.x);
    const y = Math.round(lead.y - lead.tall - 18);
    const lifted = lead.mode === "paddle" && lead.t > LIFT - 0.12;
    const text = lifted ? "UP!" : lead.name.toUpperCase();
    if (
      (lifted || s.who < 1.8 || lead.mode === "ride") &&
      !ready() &&
      !slap()
    ) {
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

  const SHARES = [
    0.035, 0.08, 0.15, 0.24, 0.35, 0.48, 0.61, 0.73, 0.84, 0.93, 1,
  ];
  const crest = new Float32Array(ROOM);

  function paintWater(t: number) {
    const { fill } = water;
    water.clear();
    // The face: bands of blue that follow the lip, combed by moving streaks.
    for (let x = 0; x < ROOM; x++) {
      const top = lip(x, s.t);
      crest[x] = top;
      const deep = TROUGH - top;
      let from = top;
      for (let i = 0; i < blues.length; i++) {
        const to =
          top +
          deep * SHARES[i] +
          (i === blues.length - 1
            ? 4
            : Math.sin(x * 0.057 + 5 * t + i * 0.55) * 1.8 + ((x + i) % 2));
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
    // Refracted shafts of sunlight bend along the moving face.
    for (let i = 0; i < 56; i++) {
      const base = ((i * 73 - ((t * 68) % 480) + 480) % 480) - 60;
      for (let k = 0; k < 46; k++) {
        const x = Math.floor(base + k * k * 0.016);
        if (x < 0 || x >= ROOM || (k + i) % 5 === 0) continue;
        const top = crest[x];
        fill(
          blues[Math.floor(k / 8)],
          x,
          top + ((TROUGH - top) * k) / 72,
          i % 3 === 0 ? 2 : 1,
          2,
        );
      }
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
      for (let band = 0; band < 3; band++) {
        const run = x * (0.075 + band * 0.017) + t * (6 + band * 2);
        const line = y + band * 8 + 2 * Math.sin(run);
        fill(["#1952a0", "#143d86", "#151d57"][band], x, line, 1, 9);
        if (Math.cos(run * 0.7) > 0.26)
          fill(band === 0 ? "#59dfe0" : "#3186bb", x, line, 1, 1);
        if (Math.abs(x - 262) < 34 + band * 6 && Math.sin(run * 1.3) > 0.25)
          fill(band === 0 ? "#fff1a4" : "#ff9590", x, line + 3, 1, 1);
      }
      if ((x + Math.floor(t * 190)) % 23 < 9)
        fill("#2f6fb0", x, y + 6 + (x % 3), 1, 1);
    }

    // The hollow section. Successive bands wind towards the light.
    for (let j = -57; j <= 57; j++) {
      const half = Math.sqrt(1 - (j / 58) ** 2) * 43;
      const right = mouth + half;
      fill("#101c52", 0, MOUTH_Y + j, right, 1);
      for (let band = 0; band < 7; band++) {
        const end = right - band * half * 0.21;
        fill(
          blues[band + 3],
          end - half * 0.23,
          MOUTH_Y + j,
          half * 0.23 + 1,
          1,
        );
      }
      if ((j + Math.floor(t * 45)) % 7 === 0)
        fill("#93f8ec", right - half * 0.52, MOUTH_Y + j, half * 0.42, 1);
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
    // A solid wall of whitewater with a ragged, rolling edge.
    for (let j = 0; j < 133; j++) {
      const edge =
        mouth -
        10 -
        Math.sin((j / 133) * Math.PI) * 29 +
        Math.sin(j * 0.2 + t * 7) * 4;
      fill("#63bddd", 0, 48 + j, edge + 4, 1);
      fill("#cdffff", 0, 48 + j, edge, 1);
    }
    // Spindrift flying back from the crest.
    for (let i = 0; i < 114; i++) {
      const travel = (i * 0.618 + t * (0.6 + (i % 4) * 0.16)) % 1;
      const x = mouth + 26 - ((i * 29) % 110) - travel * 32;
      const y =
        52 +
        Math.sin(x * 0.11 + t * 3) * 3 -
        Math.sin(travel * Math.PI) * (5 + (i % 13));
      fill(i % 4 ? "#fff6e0" : "#bff4f4", x, y, 1 + (i % 3), 1 + (i % 2));
    }
    const wide = 74 + mouth - MOUTH_X;
    for (let i = 0; i < 230 + (mouth - MOUTH_X) * 2; i++) {
      const u = (i * 0.618 + t * 0.35) % 1;
      const w = (i * 0.377) % 1;
      const r = 2 + ((i * 7) % 6);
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
    if (s.demo || ending) return;
    const mid = Math.floor(view / 2);
    function banner(
      text: string,
      y: number,
      ink = "#fff6d6",
      size = 1,
      center = mid,
    ) {
      const scale = text.length * size * 4 + 10 > view ? 1 : size;
      const half = text.length * scale * 2;
      rect(
        ctx,
        "#170e41",
        center - half - 4,
        y - 3,
        half * 2 + 7,
        5 * scale + 6,
      );
      sign(ctx, ink, text, center - half, y, scale);
    }
    if (waiting) {
      banner(
        view < 170 ? "PADDLE OUT" : "TAMARIN",
        view < 200 ? 6 : 19,
        "#ffd23f",
        2,
      );
      banner("ENDLESS SURF", view < 200 ? 20 : 34);

      return;
    }
    const points =
      s.score < 1e6
        ? String(Math.floor(s.score)).padStart(6, "0")
        : `${Math.floor(s.score / 1000)}K`;
    banner(points, 6, "#fff6d6", 2, view < 200 ? 30 : mid);
    const goal = completed & (1 << stage) ? "CLEAR!" : SETS[stage];
    banner(
      `${stage + 1}/3  ${goal}`,
      view < 200 ? 9 : 22,
      "#ffd23f",
      1,
      view < 200 ? view - 28 : mid,
    );
    const width = Math.min(view - 16, 144);
    const x = mid - width / 2;
    rect(ctx, "#170e41", x - 1, VIEW_H - 8, width + 2, 5);
    rect(
      ctx,
      "#6fe3d0",
      x,
      VIEW_H - 7,
      width * Math.min(setTime() / SET_SECONDS, 1),
      3,
    );
    for (let i = 0; i < 3; i++) {
      const px = x + width * Math.min(1, ((i + 1) * 16) / SET_SECONDS);
      rect(
        ctx,
        completed & (1 << i) ? "#ffd23f" : "#fff",
        px - 2,
        VIEW_H - 9,
        4,
        7,
      );
    }
    if (party()) {
      const center = view < 200 ? mid : 34;
      const y = view < 200 ? 177 : 9;
      banner("PARTY WAVE X2", y, "#75ffdd", 1, center);
      rect(
        ctx,
        "#ffd23f",
        center - 28,
        y + 8,
        (56 * (partyUntil - s.t)) / PARTY,
        2,
      );
    }
    if (lead.mode === "air") return;
    // Keep the family's reaction visible next to the points on a phone.
    const inset = view < 200;
    const message =
      closing > 0.4 && lead.x < mouth + 114
        ? "GO RIGHT!"
        : s.noteT > 0
          ? s.note
          : "";
    if (message)
      banner(
        message,
        inset ? 21 : 39,
        "#ffd23f",
        inset ? 1 : 2,
        inset ? 6 + message.length * 2 : mid,
      );
    if (streak > 1 && s.t - lastTrick < 5)
      banner(
        `X${streak} COMBO`,
        inset ? 34 : 58,
        "#ffd23f",
        1,
        inset ? 22 : mid,
      );
  }

  /** Gives back the head of anybody riding along. */
  function rider(ctx: Ctx, r: Rider): Head | undefined {
    const headOf = ([, , x, y]: ReturnType<typeof pose.figure>) => ({
      look: r.look,
      x: Math.round(r.x) + x,
      y: Math.round(r.y) + y,
    });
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
      const stroke = (s.t + idle) * 7;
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
    const meeting = !s.demo && alongside() && (ready() || slap());
    if (meeting && ((!visiting() && r === buddy()) || (r === lead && slap()))) {
      const dir = r === lead ? side : side === 1 ? -1 : 1;
      const met = pose.figure(
        ctx,
        r.look,
        pose.five(pose.surfing(0.35, beat)),
        0,
        0,
        dir,
      );
      ctx.restore();
      return headOf(met);
    }
    const stance = pose.surfing(low, beat);
    const glad = s.noteT > 0 && r !== lead && lead.mode !== "under" && !s.demo;
    const drawn = pose.figure(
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
    if (r.mode === "ride") return headOf(drawn);
  }

  return {
    begin,
    get waiting() {
      return waiting;
    },
    focus(view: number) {
      const center =
        (Math.min(me.x, noah.x, lara.x) + Math.max(me.x, noah.x, lara.x)) / 2;
      if (s.demo) return center;
      return focusX + between(-view * 0.16, center - focusX, view * 0.16);
    },
    step,
    draw,
    hud,
    finish,
    interact,
    /** Hit-test against the moving boards and the speech bubble. */
    other(x: number, y: number): Board | "five" | undefined {
      if (ending || waiting || lead.mode !== "ride") return;
      if (
        ready() &&
        Math.abs(x - handX()) < 17 &&
        Math.abs(y - s.cam - (handY() - 15)) < 19
      )
        return "five";
      let nearest: Board | undefined;
      let distance = 1;
      for (const b of boards()) {
        const r = b.rider;
        if (r.mode !== "ride") continue;
        const height = r.tall * (0.63 + b.depth * 0.37);
        const dy = y - s.cam - b.y;
        const d = Math.hypot(
          (x - b.x) / 18,
          (dy + height / 2) / (height / 2 + 11),
        );
        const tag =
          r.duckie &&
          r !== lead &&
          b.depth < 0.9 &&
          Math.abs(x - b.x) <= r.name.length * 2 + 3 &&
          Math.abs(dy + height * 1.3 + 7) < 6;
        if (tag) return b;
        if (d < distance) {
          nearest = r === lead ? undefined : b;
          distance = d;
        }
      }
      return nearest;
    },
    get state() {
      const { mode, t, x, y, vx, vy, dir, spin, tube } = lead;
      return {
        ...{ mode, x, y, vx, vy, dir, spin, tube, since: t },
        air: mode === "air",
        waiting,
        stage,
        completed: completed | allTricks,
        best: Math.max(best, s.score - previousScore),
        finishing: !!ending,
        set: 1 + setStart / SET_SECONDS,
        highFives,
        party: party(),
        canFive: ready(),
        hand: ready()
          ? {
              x: handX(),
              y: handY() + s.cam - 16,
            }
          : undefined,
        guests: onWave().map(({ person, mode }) => ({
          name: person.name,
          mode,
        })),
        partner: partner(),
        streak,
        t: s.t,
        score: s.score,
        falls: s.falls,
        note: s.noteT > 0 ? s.note : "",
        who: lead.duckie
          ? "duckie"
          : lead === me
            ? "me"
            : lead === noah
              ? "son"
              : "daughter",
        name: lead.name,
        boards: boards().map(({ rider: r, x, y, depth }) => ({
          name: r.name,
          x,
          y: y + s.cam - (r.tall * (0.63 + 0.37 * depth)) / 2,
        })),
        mouth,
        top: lip(x, s.t),
      };
    },
  };
}
