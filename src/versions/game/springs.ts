import type { RoomId } from "./chapters";
import { FLOOR } from "./grid";
import { type Ctx, rect } from "./pixels";

// Positions are local to the chapter. The crabs walk on ordinary floors,
// so a missed jump never closes the original route.
type PerRoom = Partial<Record<RoomId, [number, number]>>;
const springs: PerRoom = {
  budapest: [210, 1],
  germany: [148, 2],
  people: [180, 2],
  eth: [201, 2],
  pythagoras: [153, 2],
  mco: [144, 2],
  baubiber: [139, 2],
};
const parcels: PerRoom = {
  budapest: [111, 1],
  germany: [221, 1],
  zug: [91, 1],
  hungary: [142, 1],
  avaloq: [86, 1],
  nbk: [105, 1],
  motif: [82, 1],
  wondr: [99, 1],
  paddock: [90, 1],
};

export function crab(id: RoomId, time: number) {
  const pos = springs[id];
  if (!pos) return;
  const [x, row] = pos;
  return { x: x + Math.round(13 * Math.sin(time * 2.7)), floor: FLOOR[row] };
}

export function parcel(id: RoomId) {
  const pos = parcels[id];
  if (pos) return { x: pos[0], floor: FLOOR[pos[1]] };
}

export function toys(
  ctx: Ctx,
  id: RoomId,
  left: number,
  time: number,
  ready: boolean,
  opened: boolean,
) {
  const ink = "#281536";
  const gift = parcel(id);
  if (gift && !opened) {
    const x = left + gift.x;
    const y =
      gift.floor -
      (id === "budapest" ? 52 : 62) +
      Math.round(Math.sin(time * 4));
    rect(ctx, ink, x - 8, y - 7, 16, 15);
    rect(ctx, "#f65363", x - 7, y - 6, 14, 13);
    rect(ctx, "#ab294d", x - 7, y + 4, 14, 3);
    rect(ctx, ink, x - 9, y - 7, 18, 6);
    rect(ctx, "#ff9174", x - 8, y - 6, 16, 4);
    rect(ctx, "#ffe158", x - 2, y - 9, 4, 16);
    for (const dir of [-1, 1]) {
      rect(ctx, ink, x + dir * 4 - 3, y - 11, 6, 5);
      rect(ctx, "#ffe158", x + dir * 4 - 2, y - 10, 4, 3);
      rect(ctx, "#fff4bf", x + dir * 5 - 1, y - 10, 2, 1);
    }
  }
  const spring = crab(id, time);
  if (!spring) return;
  const x = left + spring.x;
  const y = spring.floor;
  const top = y - (ready ? 13 : 8);
  for (const d of [-1, 1]) {
    const rise = Math.round(Math.sin(time * 12) * d);
    rect(ctx, ink, x + d * 6 - 4, y - 4 + rise, 8, 4);
    rect(ctx, "#68f3d9", x + d * 6 - 3, y - 3 + rise, 6, 2);
    rect(ctx, ink, x + d * 10 - 3, top - 2 + rise, 6, 7);
    rect(ctx, "#ff7643", x + d * 10 - 2, top - 2 + rise, 4, 5);
    rect(ctx, ink, x + d * 10 - 1, top - 2 + rise, 2, 2);
    rect(ctx, ink, x + d * 4 - 2, top - 4, 5, 6);
    rect(ctx, "#fff6d8", x + d * 4 - 1, top - 3, 3, 4);
    rect(ctx, ink, x + d * 4, top - 2, 2, 2);
  }
  rect(ctx, ink, x - 5, top + 5, 10, y - top - 5);
  for (let i = top + 6; i < y; i += 3) rect(ctx, "#68f3d9", x - 4, i, 8, 1);
  rect(ctx, ink, x - 8, top, 16, 7);
  rect(ctx, "#ff6035", x - 7, top + 1, 14, 5);
  rect(ctx, "#ffb74c", x - 6, top + 1, 12, 1);
  rect(ctx, ink, x - 2, top + 3, 4, 1);
  if (ready)
    for (let i = -3; i <= 3; i++) {
      const arrow = top - 13 + Math.abs(i) + Math.round(Math.sin(time * 6));
      rect(ctx, ink, x + i - 1, arrow, 3, 4);
    }
  if (ready)
    for (let i = -3; i <= 3; i++)
      rect(
        ctx,
        "#80ffe1",
        x + i,
        top - 12 + Math.abs(i) + Math.round(Math.sin(time * 6)),
        1,
        2,
      );
}

export function magneticField(
  ctx: Ctx,
  x: number,
  y: number,
  t: number,
  remaining: number,
) {
  if (remaining < 1.5 && Math.floor(t * 8) % 2) return;
  for (let i = 0; i < 6; i++) {
    const angle = t * 5 + (i * Math.PI) / 3;
    const px = x + Math.sin(angle) * 19;
    const py = y - 21 + Math.cos(angle) * 23;
    rect(ctx, "#ffad38", px - 1, py - 1, 3, 3);
    rect(ctx, "#fffada", px, py, 2, 2);
  }
}
