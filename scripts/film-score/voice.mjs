// Makes real singers sing the score's vocal lines.
//
//   node scripts/film-score/voice.mjs <VocalSet folder> <score folder>
//
// The recordings are single held vowels from VocalSet. This cuts them into one
// or two breaths of the vocal cords at a time and lays those out again at the
// pitch and length the tune needs (PSOLA), so the voice keeps its own colour
// instead of turning into a chipmunk. Run it after `score.mjs`, which writes the
// lines to `voices.json`. It leaves a WAV per vocal track next to them.
//
// VocalSet: Wilkins, Seetharaman, Wahl and Pardo, 2018, CC BY 4.0,
// https://zenodo.org/records/10200775
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const [recordings, folder] = process.argv.slice(2);
if (!folder)
  throw new Error("Usage: voice.mjs <VocalSet folder> <score folder>");
const { seconds, tracks } = JSON.parse(
  readFileSync(`${folder}/voices.json`, "utf8"),
);
const RATE = 48000;

/** One channel of a WAV file. */
function read(path) {
  const file = readFileSync(path);
  let form;
  for (let at = 12; at < file.length - 8; ) {
    const id = file.toString("latin1", at, at + 4);
    const size = file.readUInt32LE(at + 4);
    if (id === "fmt ")
      form = {
        channels: file.readUInt16LE(at + 10),
        rate: file.readUInt32LE(at + 12),
        bytes: file.readUInt16LE(at + 22) / 8,
      };
    if (id === "data") {
      const step = form.bytes * form.channels;
      const count = Math.floor(Math.min(size, file.length - at - 8) / step);
      const full = 2 ** (form.bytes * 8 - 1);
      const samples = Float32Array.from(
        { length: count },
        (_, i) => file.readIntLE(at + 8 + i * step, form.bytes) / full,
      );
      return { rate: form.rate, samples };
    }
    at += 8 + size + (size & 1);
  }
  throw new Error(`${path} has no sound in it`);
}

/** How long one swing of the voice is at `at`, in samples, near `guess`. */
function period(samples, at, guess) {
  const wide = Math.round(guess * 2.5);
  const from = Math.max(0, Math.round(at - wide / 2));
  let best = { score: -1, lag: guess };
  const scores = new Map();
  const score = (lag) => {
    if (scores.has(lag)) return scores.get(lag);
    let [ab, aa, bb] = [0, 1e-9, 1e-9];
    for (let i = from; i < from + wide && i + lag < samples.length; i++) {
      ab += samples[i] * samples[i + lag];
      aa += samples[i] ** 2;
      bb += samples[i + lag] ** 2;
    }
    scores.set(lag, ab / Math.sqrt(aa * bb));
    return scores.get(lag);
  };
  for (let lag = Math.round(guess * 0.9); lag <= guess * 1.1; lag++)
    if (score(lag) > best.score) best = { score: score(lag), lag };
  const [a, b, c] = [-1, 0, 1].map((d) => score(best.lag + d));
  const lean = (a - c) / (2 * (a - 2 * b + c) || 1);
  return {
    lag: best.lag + Math.max(-0.5, Math.min(0.5, lean)),
    sure: best.score,
  };
}

/** The steadiest stretch of a recording near a key, with a mark at every swing. */
const known = new Map();
function held(singer, vowel, key) {
  const id = `${singer}_long_straight_${vowel}`;
  if (known.has(id + key)) return known.get(id + key);
  const files = readdirSync(recordings, { recursive: true });
  const name = files.find((f) => f.endsWith(`${id}.wav`));
  if (!name) throw new Error(`There's no ${id}.wav in ${recordings}`);
  const { rate, samples } = read(`${recordings}/${name}`);
  const guess = rate / (440 * 2 ** ((key + 0.2 - 69) / 12));

  // Where the voice holds that key: loud enough, and sure of its pitch.
  const hop = Math.round(rate / 100);
  let [from, best] = [0, { from: 0, to: 0 }];
  let loudest = 0;
  const power = [];
  for (let at = 0; at + hop < samples.length; at += hop) {
    let sum = 0;
    for (let i = at; i < at + hop; i++) sum += samples[i] ** 2;
    power.push(Math.sqrt(sum / hop));
    loudest = Math.max(loudest, power.at(-1));
  }
  for (let i = 0; i < power.length; i++) {
    const { lag, sure } = period(samples, i * hop, guess);
    // An octave up fits too, so check that half the length doesn't.
    const half = period(samples, i * hop, guess / 2).sure;
    const cents = 1200 * Math.abs(Math.log2(lag / guess));
    const good =
      power[i] > loudest * 0.08 && sure > 0.93 && half < sure && cents < 110;
    if (!good) from = i + 1;
    else if (i + 1 - from > best.to - best.from) best = { from, to: i + 1 };
  }
  const long = ((best.to - best.from) * hop) / rate;
  if (long < 0.8) throw new Error(`${id} isn't steady at ${key}: ${long} s`);

  const marks = [];
  let at = (best.from + 6) * hop;
  const end = (best.to - 6) * hop;
  while (at < end) {
    const { lag } = period(samples, at, guess);
    let sum = 0;
    const reach = Math.round(lag * 4);
    for (let i = -reach; i < reach; i++)
      sum += samples[Math.round(at) + i] ** 2;
    marks.push({ at, lag, loud: Math.sqrt(sum / (2 * reach)) });
    at += lag;
  }
  const found = { rate, samples, marks };
  known.set(id + key, found);
  return found;
}

/** In between the samples. */
function between(samples, at) {
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [-1, 0, 1, 2].map((k) => samples[i + k] ?? 0);
  return (
    b +
    0.5 *
      t *
      (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
  );
}

let seed = 3;
const chance = () => {
  seed = (seed * 1103515245 + 12345) % 2 ** 31;
  return seed / 2 ** 31;
};

/** One singer, one line. Notes that touch are sung in one breath. */
function sing(line, out) {
  const { singer, pan, gain, attack, release, glide, vibrato, notes } = line;
  const [l, r] = [Math.sqrt(0.5 - pan / 2), Math.sqrt(0.5 + pan / 2)];
  const joined = (i) =>
    i >= 0 &&
    notes[i + 1] &&
    notes[i + 1].at - (notes[i].at + notes[i].long) < 0.03;
  const rate = 5.1 + chance() * 0.6;
  let place = chance() * 6;
  let drift = 0;

  let time = notes[0].at;
  for (let n = 0; n < notes.length; n++) {
    const note = notes[n];
    const source = held(singer, note.vowel, note.from);
    const { marks, samples } = source;
    const [into, onto] = [joined(n - 1), joined(n)];
    if (!into) time = note.at;
    // Sung at the recording's own speed, back and forth when that runs out.
    const start = Math.floor(chance() * marks.length * 0.3);
    const pace = source.rate / marks[0].lag;
    const stop = note.at + note.long + (onto ? 0.06 : release);
    let now = time;
    const resume = note.at + note.long;
    let next = resume;
    while (now < stop) {
      const age = now - note.at;
      const past = into
        ? notes[n - 1].key
        : note.key - (attack > 0.03 ? 0.7 : 0);
      const slide = 1 - Math.min(1, Math.max(0, age) / glide);
      const wave =
        vibrato * Math.min(1, Math.max(0, (age - 0.3) / 0.5)) * Math.sin(place);
      drift += (chance() - 0.5) * 0.012 - drift * 0.01;
      const key =
        note.key +
        (past - note.key) * slide * slide * (3 - 2 * slide) +
        wave +
        drift;
      const hz = 440 * 2 ** ((key - 69) / 12);

      const rise = into
        ? Math.min(1, (age + 0.001) / 0.06)
        : Math.min(1, age / attack);
      const left = note.at + note.long - now;
      const fall = onto
        ? Math.min(1, Math.max(0, 1 + left / 0.06))
        : left > 0
          ? 1
          : Math.exp((left / release) * 4);
      // Long notes lean in and then ease off.
      const lean =
        0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, age / note.long));
      const amp =
        Math.sin((rise * Math.PI) / 2) * fall * lean * note.vel * gain;

      const span = marks.length - 1;
      const walk = (start + Math.max(0, age) * pace) % (2 * span);
      const mark = marks[Math.round(walk > span ? 2 * span - walk : walk)];
      const width = mark.lag / source.rate;
      const level = (amp * 0.1) / mark.loud / (hz * width);
      const middle = now * RATE;
      for (
        let i = Math.ceil(middle - width * RATE);
        i <= middle + width * RATE;
        i++
      ) {
        const off = (i - middle) / RATE;
        const window = 0.5 + 0.5 * Math.cos((Math.PI * off) / width);
        const x =
          between(samples, mark.at + off * source.rate) * window * level;
        if (i < 0 || i * 2 + 1 >= out.length) continue;
        out[i * 2] += x * l;
        out[i * 2 + 1] += x * r;
      }
      now += 1 / hz;
      place += (2 * Math.PI * rate) / hz;
      if (now <= resume) next = now;
    }
    time = next;
  }
}

function write(path, samples) {
  const file = Buffer.alloc(44 + samples.length * 4);
  file.write("RIFF", 0, "latin1");
  file.writeUInt32LE(36 + samples.length * 4, 4);
  file.write("WAVEfmt ", 8, "latin1");
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(3, 20);
  file.writeUInt16LE(2, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 8, 28);
  file.writeUInt16LE(8, 32);
  file.writeUInt16LE(32, 34);
  file.write("data", 36, "latin1");
  file.writeUInt32LE(samples.length * 4, 40);
  samples.forEach((x, i) => {
    file.writeFloatLE(x, 44 + i * 4);
  });
  writeFileSync(path, file);
}

for (const [name, lines] of Object.entries(tracks)) {
  const out = new Float32Array(Math.round(seconds * RATE) * 2);
  for (const line of lines) sing(line, out);
  write(`${folder}/${name}.wav`, out);
  console.log(`${name}: ${lines.length} lines`);
}
