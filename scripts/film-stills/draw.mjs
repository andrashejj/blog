// Draws the storyboard.
//
//   npx astro dev --port 4391
//   node scripts/film-stills/draw.mjs <out> [chrome]
import { mkdirSync, writeFileSync } from "node:fs";
import puppeteer from "puppeteer";

const [out, executablePath] = process.argv.slice(2);
if (!out) throw new Error("Usage: draw.mjs <out> [chrome]");
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({
  executablePath,
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
await page.goto("http://localhost:4391/404", { waitUntil: "networkidle0" });
const stills = await page.evaluate(async () => {
  const font = new FontFace("VT323", "url(/fonts/VT323-Regular.ttf)");
  document.fonts.add(await font.load());
  const { scenes, still } = await import("/scripts/film-stills/scenes.ts");
  return scenes.map(({ name }, i) => [name, still(i)]);
});
for (const [name, url] of stills)
  writeFileSync(`${out}/${name}.png`, Buffer.from(url.split(",")[1], "base64"));
await browser.close();
