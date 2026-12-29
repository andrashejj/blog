// The game's high scores. In production they're in the site's Redis, next to
// the booking data but under their own keys. Without one configured the page
// keeps them in the browser.

import { env, isDev } from "../aszofo/env";
import { storeFor } from "../aszofo/store";

export type Score = { name: string; score: number; at: number };

/** How many the table shows, and how many are worth keeping. */
export const SHOWN = 10;
const KEPT = 100;
export const LONGEST = 12;
/** More than anybody can get in one life. */
const CEILING = 60_000;

const store = storeFor("game:");
const TABLE = "scores";

export const configured = () =>
  isDev() ||
  Boolean(
    (env("KV_REST_API_URL") && env("KV_REST_API_TOKEN")) ||
      (env("UPSTASH_REDIS_REST_URL") && env("UPSTASH_REDIS_REST_TOKEN")),
  );

const RUDE = /fuck|shit|cunt|nigg|fag|rape|hitler|nazi|bitch|whore|porn/i;

/** Letters and numbers of any alphabet, or nothing. */
export function cleanName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const tidy = name.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!tidy || [...tidy].length > LONGEST) return null;
  if (!/^[\p{L}\p{M}\p{N} .'-]+$/u.test(tidy)) return null;
  return RUDE.test(tidy.replace(/[ .'-]/g, "")) ? null : tidy.toUpperCase();
}

export const cleanScore = (score: unknown): number | null =>
  typeof score === "number" &&
  Number.isInteger(score) &&
  score > 0 &&
  score <= CEILING
    ? score
    : null;

async function all(): Promise<[string, Score][]> {
  const rows = Object.entries(await store.hgetall(TABLE)).map(
    ([id, row]) => [id, JSON.parse(row) as Score] as [string, Score],
  );
  return rows.sort(([, a], [, b]) => b.score - a.score || a.at - b.at);
}

export const top = async () =>
  (await all()).slice(0, SHOWN).map(([, score]) => score);

/** Adds one and says where it came, counting from 1. */
export async function add(name: string, score: number) {
  const id = crypto.randomUUID();
  await store.hset(
    TABLE,
    id,
    JSON.stringify({ name, score, at: Date.now() } satisfies Score),
  );
  const rows = await all();
  await store.hdel(TABLE, ...rows.slice(KEPT).map(([old]) => old));
  return {
    rank: rows.findIndex(([row]) => row === id) + 1,
    scores: rows.slice(0, SHOWN).map(([, row]) => row),
  };
}

/** Ten an hour from one place is plenty. The address itself isn't kept. */
export async function tooMany(ip: string) {
  const bytes = new TextEncoder().encode(`score ${ip}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const id = [...new Uint8Array(hash)]
    .slice(0, 8)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return (await store.hit(`from:${id}`, 3600)) > 10;
}
