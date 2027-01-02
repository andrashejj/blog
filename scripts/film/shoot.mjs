// Films the scenes: every picture of it, 384 by 200, one after the other in
// `film.rgb`, and next to it where the camera goes and the title for the film to
// share.
//
//   npx astro dev --port 4391
//   node scripts/film/shoot.mjs <out> [chrome] [pictures a second]
import {
  closeSync,
  mkdirSync,
  openSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { createServer } from "node:http";
import puppeteer from "puppeteer";

const [out, executablePath, rate = "60"] = process.argv.slice(2);
if (!out) throw new Error("Usage: shoot.mjs <out> [chrome] [rate]");
const fps = Number(rate);
const SECONDS = 72;
const SIZE = 384 * 200 * 3;
mkdirSync(out, { recursive: true });
const film = openSync(`${out}/film.rgb`, "w");

// The browser sends the pictures here. It's quicker than asking for them.
const server = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const first = Number(new URL(request.url, "http://x").searchParams.get("n"));
  if (request.method === "POST")
    writeSync(film, Buffer.concat(chunks), 0, undefined, first * SIZE);
  response.end();
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
const { port } = server.address();

const browser = await puppeteer.launch({
  executablePath,
  args: ["--no-sandbox"],
});
async function open() {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error.message));
  page.setDefaultTimeout(0);
  await page.goto("http://localhost:4391/404", { waitUntil: "networkidle0" });
  return page;
}
const first = await open();
const { cameras, title } = await first.evaluate(async () => {
  const { scenes } = await import("/scripts/film/scenes.ts");
  const { music } = await import("/src/versions/captions.ts");
  const canvas = document.createElement("canvas");
  canvas.width = 1152;
  canvas.height = 600;
  const ctx = canvas.getContext("2d");
  await document.fonts.load('200px "Jacquard 24"');
  await document.fonts.load("50px VT323");
  ctx.textAlign = "center";
  ctx.font = '206px "Jacquard 24"';
  for (const [colour, off] of [
    ["#1c0f5a", 13],
    ["#6a1440", 9],
    ["#e4560c", 4],
    ["#ffd23f", 0],
  ]) {
    ctx.fillStyle = colour;
    ctx.fillText("Andras Hejj", 576 + off, 225 + off);
  }
  ctx.font = "50px VT323";
  for (const [text, y, ink] of [
    ["I build products people love.", 282, "#ffffff"],
    ["andrashejj.com", 470, "#ffd23f"],
  ]) {
    const wide = ctx.measureText(text).width + 44;
    ctx.fillStyle = "#1c0f5a";
    ctx.fillRect(576 - wide / 2, y, wide, 56);
    ctx.fillStyle = ink;
    ctx.fillText(text, 576, y + 42);
  }
  ctx.font = "26px VT323";
  ctx.fillStyle = "#fff6e0";
  ctx.fillText(
    `Music: "${music.title}" by ${music.by}, CC BY 3.0, shortened`,
    576,
    582,
  );
  return {
    cameras: scenes.map(({ name, at, camera }) => ({ name, at, camera })),
    title: canvas.toDataURL("image/png"),
  };
});
writeFileSync(`${out}/camera.json`, JSON.stringify({ fps, cameras }));
writeFileSync(`${out}/title.png`, Buffer.from(title.split(",")[1], "base64"));

// A few at a time, each with its own piece of the film.
const crew = [first, ...(await Promise.all(Array.from({ length: 7 }, open)))];
const some = 30;
let next = 0;
await Promise.all(
  crew.map(async (page) => {
    while (next < SECONDS * fps) {
      const from = next;
      next += some;
      const to = Math.min(SECONDS * fps, next);
      await page.evaluate(
        async ({ from, to, fps, port, size }) => {
          const { picture } = await import("/scripts/film/scenes.ts");
          const all = new Uint8Array((to - from) * size);
          let at = 0;
          for (let n = from; n < to; n++) {
            const data = picture(n / fps);
            for (let i = 0; i < data.length; i += 4) {
              all[at++] = data[i];
              all[at++] = data[i + 1];
              all[at++] = data[i + 2];
            }
          }
          await fetch(`http://127.0.0.1:${port}/?n=${from}`, {
            method: "POST",
            mode: "no-cors",
            body: all,
          });
        },
        { from, to, fps, port, size: SIZE },
      );
    }
  }),
);
await browser.close();
server.close();
closeSync(film);
