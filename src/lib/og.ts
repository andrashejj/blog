// The 1200×630 share cards: the title in the game's pixel type, over the same
// sunset that tops every page.

import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import type { CanvasKit, FontMgr, Paragraph } from "canvaskit-wasm";
import { site } from "./site";

const require = createRequire(import.meta.url);

const WIDTH = 1200;
const HEIGHT = 630;

type RGBA = [number, number, number, number];

const rgb = (hex: number): RGBA => [
  ((hex >> 16) & 255) / 255,
  ((hex >> 8) & 255) / 255,
  (hex & 255) / 255,
  1,
];
// The site's dusk colours, from src/styles/global.css.
const night = rgb(0x211a4a);
const sun = rgb(0xffd23f);
const soft = rgb(0xddd6ef);
const teal = rgb(0x6fe3d0);

let ckPromise: Promise<CanvasKit> | null = null;
async function getCanvasKit(): Promise<CanvasKit> {
  if (!ckPromise) {
    ckPromise = (async () => {
      const { default: init } = await import("canvaskit-wasm/full");
      return init({
        locateFile: (file: string) =>
          require.resolve(`canvaskit-wasm/bin/full/${file}`),
      });
    })();
  }
  return ckPromise;
}

let mgrPromise: Promise<FontMgr> | null = null;
async function getFontMgr() {
  if (!mgrPromise) {
    mgrPromise = (async () => {
      const CK = await getCanvasKit();
      const files = [
        "./public/fonts/VT323-Regular.ttf",
        "./public/fonts/AtkinsonHyperlegibleNext.ttf",
      ];
      const datas = await Promise.all(files.map((f) => readFile(f)));
      const mgr = CK.FontMgr.FromData(
        ...datas.map((d) => d.buffer as ArrayBuffer),
      );
      if (!mgr) throw new Error("Failed to load OG fonts");
      return mgr;
    })();
  }
  return mgrPromise;
}

let sunsetBytes: Buffer | null = null;
async function getSunsetBytes(): Promise<Buffer> {
  if (!sunsetBytes) {
    sunsetBytes = await readFile("./public/images/sunset-band.png");
  }
  return sunsetBytes;
}

interface TextOpts {
  text: string;
  fontSize: number;
  color: RGBA;
  font?: "VT323" | "Atkinson Hyperlegible Next";
  align?: "left" | "right";
  lineHeight?: number;
  maxLines?: number;
}

function buildParagraph(
  CK: CanvasKit,
  fontMgr: FontMgr,
  opts: TextOpts,
): Paragraph {
  const paragraphStyle = new CK.ParagraphStyle({
    textAlign: opts.align === "right" ? CK.TextAlign.Right : CK.TextAlign.Left,
    textStyle: {
      color: CK.Color4f(...opts.color),
      fontFamilies: [opts.font ?? "VT323"],
      fontSize: opts.fontSize,
      heightMultiplier: opts.lineHeight ?? 1,
    },
    maxLines: opts.maxLines,
    ellipsis: "…",
  });
  const builder = CK.ParagraphBuilder.Make(paragraphStyle, fontMgr);
  builder.addText(opts.text);
  return builder.build();
}

export interface RenderOGParams {
  title: string;
  description?: string;
  kicker?: string;
}

export async function renderOG(params: RenderOGParams): Promise<Buffer> {
  const CK = await getCanvasKit();
  const fontMgr = await getFontMgr();
  const sunset = await getSunsetBytes();

  const surface = CK.MakeSurface(WIDTH, HEIGHT);
  if (!surface) throw new Error("Failed to create OG canvas surface");
  const canvas = surface.getCanvas();
  canvas.clear(CK.Color4f(...night));

  // Two screen pixels per drawn pixel, around the sun and the surfers.
  const band = CK.MakeImageFromEncoded(new Uint8Array(sunset));
  if (band) {
    canvas.drawImageRectOptions(
      band,
      CK.XYWHRect(400, 0, WIDTH / 2, band.height()),
      CK.XYWHRect(0, HEIGHT - band.height() * 2, WIDTH, band.height() * 2),
      CK.FilterMode.Nearest,
      CK.MipmapMode.None,
      new CK.Paint(),
    );
  }

  const gutter = 70;
  const innerW = WIDTH - gutter * 2;
  const draw = (opts: TextOpts, y: number) => {
    const text = buildParagraph(CK, fontMgr, opts);
    text.layout(innerW);
    canvas.drawParagraph(text, gutter, y);
    return text.getHeight();
  };

  draw({ text: params.kicker ?? site.name, fontSize: 36, color: teal }, 44);
  draw(
    { text: "andrashejj.com", fontSize: 36, color: teal, align: "right" },
    44,
  );
  const titleH = draw(
    {
      text: params.title,
      fontSize: pickTitleSize(params.title),
      color: sun,
      lineHeight: 0.9,
      maxLines: 3,
    },
    104,
  );
  // The words stop where the sky starts to glow.
  const room = HEIGHT - 224 - 104 - titleH;
  if (params.description && room > 60) {
    draw(
      {
        text: params.description,
        fontSize: 29,
        color: soft,
        font: "Atkinson Hyperlegible Next",
        lineHeight: 1.35,
        maxLines: room > 100 ? 2 : 1,
      },
      104 + titleH + 18,
    );
  }

  const image = surface.makeImageSnapshot();
  const bytes = image.encodeToBytes(CK.ImageFormat.PNG, 100);
  surface.dispose();
  if (!bytes) throw new Error("Failed to encode OG image");
  return Buffer.from(bytes);
}

function pickTitleSize(text: string): number {
  if (text.length <= 18) return 150;
  if (text.length <= 50) return 116;
  return 88;
}
