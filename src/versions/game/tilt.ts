import type { Key } from "./game";

/** Degrees of lean before he runs, and to stop again. */
const LEAN = 9;
const LEVEL = 5;
/** How hard a bump has to be, in m/s², and how long until the next one. */
const BUMP = 5.5;
const REST = 450;

type Permission = { requestPermission?: () => Promise<string> };

export const canTilt = () =>
  typeof DeviceMotionEvent !== "undefined" && window.isSecureContext;

/** How far the phone is turned: 0, 90, 180 or 270. Older iPhones only have
 *  window.orientation, which says -90 for 270. */
const angle = () =>
  screen.orientation?.angle ?? ((window.orientation ?? 0) + 360) % 360;

/** Plays the game by moving the phone: lean it to run, bump it up to jump.
 *  Works from gravity, so it doesn't matter how upright it's held. */
export function createTilt(press: (key: Key, down: boolean) => void) {
  // iPhones ask first, and report every direction the other way round.
  const ask = (globalThis.DeviceMotionEvent as Permission | undefined)
    ?.requestPermission;
  const sign = ask ? -1 : 1;
  let way = 0;
  let side = 0;
  let calm: [number, number, number] | undefined;
  let bumped = 0;
  let held = angle();
  let heard: (() => void) | undefined;

  function lean(next: number) {
    if (way && next !== way) press(way > 0 ? "right" : "left", false);
    way = next;
    // Every time, since a pause lets go of all the keys.
    if (way) press(way > 0 ? "right" : "left", true);
  }

  function listen(event: DeviceMotionEvent) {
    const g = event.accelerationIncludingGravity;
    if (g?.x == null || g.y == null || g.z == null) return;
    heard?.();
    const now = [g.x * sign, g.y * sign, g.z * sign] as const;
    // Slow average: which way is up. What's left over is the hand moving.
    if (calm) for (const i of [0, 1, 2]) calm[i] += (now[i] - calm[i]) * 0.08;
    else calm = [...now];
    const pull = Math.hypot(...calm) || 1;
    const lift =
      (now[0] * calm[0] + now[1] * calm[1] + now[2] * calm[2]) / pull - pull;
    if (lift > BUMP && event.timeStamp - bumped > REST) {
      bumped = event.timeStamp;
      press("up", true);
      setTimeout(() => press("up", false), 120);
    }

    // The screen's right-hand side, whichever way round the phone is.
    const turn = angle();
    if (turn !== held) {
      // Turning the phone round isn't a bump or a lean.
      held = turn;
      calm = undefined;
      side = 0;
      bumped = event.timeStamp;
      lean(0);
      return;
    }
    const right =
      turn === 90
        ? -now[1]
        : turn === 270
          ? now[1]
          : turn === 180
            ? -now[0]
            : now[0];
    side += (right - side) * 0.3;
    const tipped =
      (-Math.asin(Math.max(-1, Math.min(1, side / 9.81))) * 180) / Math.PI;
    if (Math.abs(tipped) < LEVEL) lean(0);
    else if (Math.abs(tipped) > LEAN) lean(Math.sign(tipped));
  }

  return {
    get way() {
      return way;
    },
    /** Call straight from a tap, or an iPhone won't ask. False if there's no
     *  permission, or nothing that can feel movement. */
    async start() {
      if (!canTilt()) return false;
      try {
        if (ask && (await ask.call(DeviceMotionEvent)) !== "granted")
          return false;
      } catch {
        return false;
      }
      removeEventListener("devicemotion", listen);
      const felt = new Promise<boolean>((done) => {
        heard = () => done(true);
        setTimeout(() => done(false), 900);
      });
      addEventListener("devicemotion", listen);
      const works = await felt;
      heard = undefined;
      if (!works) this.stop();
      return works;
    },
    stop() {
      removeEventListener("devicemotion", listen);
      lean(0);
      calm = undefined;
      side = 0;
    },
  };
}
