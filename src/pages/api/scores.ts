export const prerender = false;

import type { APIContext } from "astro";
import { clientIp, json, readJson, sameOrigin } from "../../aszofo/http";
import {
  add,
  cleanName,
  cleanScore,
  configured,
  tooMany,
  top,
} from "../../lib/scores";

async function answer(work: () => Promise<Response>) {
  if (!configured()) return json({ error: "storage" }, 503);
  try {
    return await work();
  } catch (error) {
    console.error("[scores]", error);
    return json({ error: "server" }, 500);
  }
}

export const GET = () => answer(async () => json({ scores: await top() }));

export const POST = (context: APIContext) =>
  answer(async () => {
    if (!sameOrigin(context.request)) return json({ error: "origin" }, 403);
    const body = await readJson(context.request);
    const name = cleanName(body?.name);
    const score = cleanScore(body?.score);
    if (!name) return json({ error: "name" }, 400);
    if (!score) return json({ error: "score" }, 400);
    if (await tooMany(clientIp(context))) return json({ error: "limit" }, 429);
    return json(await add(name, score));
  });
