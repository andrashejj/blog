// Puts the singer on the film's beat.
//
//   node scripts/film-score/vocal.mjs <ffmpeg> <vocal.flac> <score folder>
//
// She is Snowflake, singing "Straight to the Light" (CC BY 3.0,
// https://ccmixter.org/files/snowflake/29523, the file called "Pella - flac").
// The song runs at 60 beats a minute, exactly half the film's speed, so her
// lines only have to be moved, never stretched. `score.mjs` says which go where
// in `voices.json`. This cleans them up, evens them out and leaves a WAV per
// track next to it. The chops are short bits of one long "oh", played faster or
// slower to get the note.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [ffmpeg, recording, folder] = process.argv.slice(2);
if (!folder)
  throw new Error("Usage: vocal.mjs <ffmpeg> <vocal.flac> <score folder>");
const { seconds, vocals, chops } = JSON.parse(
  readFileSync(`${folder}/voices.json`, "utf8"),
);
const RATE = 48000;

const clean = [
  "highpass=f=120",
  "afftdn=nr=10:nf=-50",
  "equalizer=f=280:t=q:w=1:g=-3",
  "acompressor=threshold=-26dB:ratio=3.5:attack=6:release=140:makeup=3",
  "equalizer=f=3500:t=q:w=1:g=2.5",
  "highshelf=f=9000:g=4",
];
const raw = execFileSync(
  ffmpeg,
  [
    ...["-v", "error", "-i", recording, "-af", clean.join(",")],
    ...["-ac", "1", "-ar", String(RATE), "-f", "f32le", "-"],
  ],
  { maxBuffer: 2 ** 30 },
);
const song = new Float32Array(
  raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
);

/** How loud she is between two times, not counting the breaths. */
function loudness(from, to) {
  const hop = RATE / 50;
  const parts = [];
  for (let at = from * RATE; at + hop < to * RATE; at += hop) {
    let sum = 0;
    for (let i = 0; i < hop; i++) sum += song[Math.round(at) + i] ** 2;
    parts.push(sum / hop);
  }
  parts.sort((a, b) => b - a);
  const loud = parts.slice(0, Math.ceil(parts.length / 2));
  return Math.sqrt(loud.reduce((a, b) => a + b, 0) / loud.length);
}
const between = (at) => {
  const i = Math.floor(at);
  return song[i] + (song[i + 1] - song[i]) * (at - i);
};
const sides = (pan) => [Math.sqrt(0.5 - pan / 2), Math.sqrt(0.5 + pan / 2)];

/** Copies part of the song to `at`, `speed` times as fast. */
function place(out, { from, long, at, speed, gain, pan, rise, fall }) {
  const [l, r] = sides(pan);
  const count = Math.round(long * RATE);
  const start = Math.round(at * RATE);
  for (let i = 0; i < count; i++) {
    const edge = Math.min(1, i / (rise * RATE), (count - i) / (fall * RATE));
    const x = between(from * RATE + i * speed) * edge * gain;
    if (start + i < 0 || (start + i) * 2 + 1 >= out.length) continue;
    out[(start + i) * 2] += x * l;
    out[(start + i) * 2 + 1] += x * r;
  }
}

function write(name, samples) {
  const bytes = Buffer.from(samples.buffer);
  const head = Buffer.alloc(44);
  head.write("RIFF", 0, "latin1");
  head.writeUInt32LE(36 + bytes.length, 4);
  head.write("WAVEfmt ", 8, "latin1");
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(3, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 8, 28);
  head.writeUInt16LE(8, 32);
  head.writeUInt16LE(32, 34);
  head.write("data", 36, "latin1");
  head.writeUInt32LE(bytes.length, 40);
  writeFileSync(`${folder}/${name}.wav`, Buffer.concat([head, bytes]));
}

const sung = new Float32Array(Math.round(seconds * RATE) * 2);
for (const { from, to, at, gain, pan } of vocals)
  place(sung, {
    ...{ from, long: to - from, at, speed: 1, pan, rise: 0.03, fall: 0.12 },
    gain: (0.12 * gain) / loudness(from, to),
  });
write("vocals", sung);

// A middle C, held.
const OH = { from: 104.86, key: 60 };
const level = 0.12 / loudness(OH.from, OH.from + 0.6);
const cut = new Float32Array(sung.length);
for (const { at, key, long, vel, pan } of chops)
  place(cut, {
    ...{ from: OH.from, long, at, pan, gain: level * vel },
    ...{ speed: 2 ** ((key - OH.key) / 12), rise: 0.006, fall: 0.05 },
  });
write("chops", cut);
console.log(`${vocals.length} lines, ${chops.length} chops`);
