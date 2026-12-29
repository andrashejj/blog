export type Ctx = CanvasRenderingContext2D;

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** Vertical gradient through a few flat colours, dithered between them. */
export function dither(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  stops: string[],
) {
  const image = ctx.createImageData(w, h);
  const colours = stops.map(rgb);
  for (let j = 0; j < h; j++) {
    const f = (j / h) * (stops.length - 1);
    const base = Math.floor(f);
    for (let i = 0; i < w; i++) {
      const up = f - base > (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16;
      const c = colours[Math.min(stops.length - 1, base + (up ? 1 : 0))];
      const at = (j * w + i) * 4;
      image.data.set([c[0], c[1], c[2], 255], at);
    }
  }
  ctx.putImageData(image, x, y);
}

export function rect(
  ctx: Ctx,
  colour: string,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = colour;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const packed = new Map<string, number>();
const pack = (hex: string) => {
  let value = packed.get(hex);
  if (value === undefined) {
    const [r, g, b] = rgb(hex);
    // Little-endian RGBA, which is every machine with a browser on it.
    value = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    packed.set(hex, value);
  }
  return value;
};

/** A picture written pixel by pixel in memory and handed over in one go. For
 *  anything that would otherwise be thousands of tiny canvas calls. */
export function pixelLayer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true }) as Ctx;
  const image = ctx.createImageData(width, height);
  const pixels = new Uint32Array(image.data.buffer);
  return {
    canvas,
    clear: () => pixels.fill(0),
    flush: () => ctx.putImageData(image, 0, 0),
    fill(colour: string, x: number, y: number, w: number, h: number) {
      const left = Math.round(x);
      const top = Math.round(y);
      const from = Math.max(0, left);
      const to = Math.min(width, left + Math.round(w));
      if (from >= to) return;
      const value = pack(colour);
      const end = Math.min(height, top + Math.round(h));
      // Plain loops: most of these are a pixel wide, where fill() is slow.
      for (let row = Math.max(0, top) * width; row < end * width; row += width)
        for (let i = row + from; i < row + to; i++) pixels[i] = value;
    },
  };
}

/** Half the width of a circle at row `j` from its middle. */
export const arcRow = (r: number, j: number) => Math.sqrt(r * r - j * j);

/** A limb: a thick line made of whole pixels, so nothing gets smoothed. */
export function limb(
  ctx: Ctx,
  colour: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick: number,
) {
  ctx.fillStyle = colour;
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(
      Math.round(x0 + (x1 - x0) * t - thick / 2),
      Math.round(y0 + (y1 - y0) * t - thick / 2),
      thick,
      thick,
    );
  }
}

/** Repeatable noise, so the scenery is the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// A 3x5 alphabet for signs, one octal digit per row.
const GLYPHS: Record<string, string> = {
  A: "25755",
  B: "65656",
  C: "34443",
  D: "65556",
  E: "74647",
  F: "74644",
  G: "34553",
  H: "55755",
  I: "72227",
  J: "11152",
  K: "55655",
  L: "44447",
  M: "57755",
  N: "65555",
  O: "25552",
  Ö: "50757",
  Á: "12575",
  É: "12747",
  P: "65644",
  Q: "25563",
  R: "65655",
  S: "34216",
  T: "72222",
  U: "55557",
  V: "55552",
  W: "55775",
  X: "55255",
  Y: "55222",
  Z: "71247",
  "0": "75557",
  "1": "26227",
  "2": "71747",
  "3": "71717",
  "4": "55711",
  "5": "74717",
  "6": "74757",
  "7": "71122",
  "8": "75757",
  "9": "75717",
  ":": "02020",
  ".": "00002",
  "-": "00700",
  "+": "02720",
  "/": "11244",
  "!": "22202",
  "'": "22000",
  ",": "00024",
  "?": "61202",
};

export function sign(
  ctx: Ctx,
  colour: string,
  text: string,
  x: number,
  y: number,
  size = 1,
) {
  ctx.fillStyle = colour;
  [...text].forEach((char, i) => {
    [...(GLYPHS[char] ?? "00000")].forEach((digit, row) => {
      const bits = Number(digit);
      for (let col = 0; col < 3; col++) {
        if (bits & (4 >> col)) {
          ctx.fillRect(
            Math.round(x) + (i * 4 + col) * size,
            Math.round(y) + row * size,
            size,
            size,
          );
        }
      }
    });
  });
}
