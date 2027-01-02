import type { Key } from "./game";

type Point = { pointerId: number; clientX: number; clientY: number };
type Contact = {
  x: number;
  y: number;
  drag: boolean;
  side: number;
  up: boolean;
};

/** A floating origin follows the finger. Reversing never requires dragging
 * back across the screen. A second thumb can jump or act mid-stride. */
export function gestures(
  press: (key: Key, down: boolean) => void,
  tap: (point: Point) => void,
) {
  const fingers = new Map<number, Contact>();
  const down = new Set<Key>();

  function sync() {
    const next = new Set<Key>();
    for (const finger of fingers.values()) {
      if (finger.side) next.add(finger.side < 0 ? "left" : "right");
      if (finger.up) next.add("up");
    }
    for (const key of down) {
      if (!next.has(key)) {
        down.delete(key);
        press(key, false);
      }
    }
    for (const key of next) {
      if (!down.has(key)) {
        down.add(key);
        press(key, true);
      }
    }
  }

  function move({ pointerId, clientX, clientY }: Point) {
    const finger = fingers.get(pointerId);
    if (!finger) return;
    const dx = clientX - finger.x;
    const dy = clientY - finger.y;
    if (Math.hypot(dx, dy) > 10) finger.drag = true;
    if (Math.abs(dx) >= 12) finger.side = Math.sign(dx);
    else if (Math.abs(dx) < 6) finger.side = 0;
    if (dy < -19) finger.up = true;
    else if (dy > -7) finger.up = false;
    finger.x = clientX - Math.min(24, Math.max(-24, dx));
    finger.y = clientY - Math.min(0, Math.max(-30, dy));
    sync();
  }

  return {
    start({ pointerId, clientX, clientY }: Point) {
      fingers.set(pointerId, {
        x: clientX,
        y: clientY,
        side: 0,
        up: false,
        drag: false,
      });
    },
    move,
    end(point: Point, cancelled = false) {
      const finger = fingers.get(point.pointerId);
      if (!finger) return;
      if (!cancelled) move(point);
      fingers.delete(point.pointerId);
      sync();
      if (!cancelled && !finger.drag) tap(point);
    },
    reset() {
      fingers.clear();
      sync();
    },
  };
}
