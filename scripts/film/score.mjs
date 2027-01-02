// Build only the in-game cues and scored films from the nine local originals.
// node scripts/film/score.mjs ~/Downloads /tmp/versions-score
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

const [folder, output] = process.argv.slice(2);
if (!folder || !output)
  throw new Error("Usage: score.mjs <local recordings> <staging folder>");

const vocal = (song, number = "01") =>
  `${song}-Free-No-Copyright-Music-by-Liborio-Conti-${number}-${song}-With-Vocals`;

// Titles, source offsets and phrase lengths in seconds. Related rooms share a cue.
const cues = [
  ["childhood", "Beautiful-Day-No-Copyright-Music.com-01-Beautiful-Day", 0, 60],
  ["dori", vocal("Always-Be-There"), 21.6, 57.6],
  ["bank", vocal("Complicated"), 32, 51.2],
  ["work", "01-Whatever-It-Takes-With-Vocals", 25.26, 75.79],
  ["ride", vocal("Run-Away"), 51.43, 42.86],
  ["beach", vocal("Baila-Conmigo"), 10.21, 51.06],
  ["surf", vocal("Higher"), 55.2, 105.6],
  ["finale", vocal("You-Found-Me", "02"), 196.8, 13.6],
];
const file = (name) => join(folder, `${name}.mp3`);
const film = file(vocal("Memories"));
for (const path of [film, ...cues.map(([, name]) => file(name))])
  statSync(path);
const audio = join(output, "audio");
const videos = join(output, "videos");
mkdirSync(audio, { recursive: true });
mkdirSync(videos, { recursive: true });

function ffmpeg(...args) {
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args], {
    stdio: "inherit",
  });
}

// Measure the chosen passage, preserving its dynamics with one constant gain.
function master(input, lufs) {
  const meter = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      ...input,
      "-af",
      "ebur128=metadata=1,ametadata=print:key=lavfi.r128.I:file=-",
      "-f",
      "null",
      "-",
    ],
    { encoding: "utf8" },
  );
  const measured = Number(meter.trim().split("=").at(-1));
  if (!Number.isFinite(measured) || measured < -60)
    throw new Error("No usable audio in the selected passage");
  return `volume=${lufs - measured}dB,alimiter=limit=0.8:level=0:latency=1`;
}

const credit = ["-map_metadata", "-1", "-metadata", "artist=Liborio Conti"];
for (const [part, name, start, duration] of cues) {
  const input = [
    "-ss",
    String(start),
    "-t",
    String(duration),
    "-i",
    file(name),
    "-vn",
  ];
  const tail = part === "finale" ? 1.4 : 0.025;
  ffmpeg(
    ...input,
    "-af",
    `${master(input, -16)},afade=in:d=0.02,afade=out:st=${duration - tail}:d=${tail}`,
    ...credit,
    "-c:a",
    "libmp3lame",
    "-b:a",
    "128k",
    join(audio, `${part}.mp3`),
  );
}

// The first 32 seconds have a pickup into the downbeat at the wings.
// Take the same downbeat from the final chorus so the song resolves on the title.
const mix = join(output, "memories.wav");
ffmpeg(
  "-i",
  film,
  "-filter_complex",
  [
    "[0:a]asplit[opening][ending]",
    "[opening]atrim=end=32,adelay=400:all=1,afade=in:st=0.4:d=0.08,afade=out:st=32.35:d=0.05[intro]",
    "[ending]atrim=start=172.8:end=194.4,asetpts=PTS-STARTPTS,afade=in:d=0.01,afade=out:st=21:d=0.6[outro]",
    "[intro][outro]concat=n=2:v=0:a=1[score]",
  ].join(";"),
  "-map",
  "[score]",
  "-ar",
  "48000",
  "-c:a",
  "pcm_f32le",
  mix,
);
const level = master(["-i", mix], -16);
for (const cut of ["teaser-small", "teaser-wide", "andras-hejj-share"]) {
  const name = `${cut}.mp4`;
  ffmpeg(
    "-i",
    join("public/videos/versions", name),
    "-i",
    mix,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-af",
    level,
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-metadata",
    "comment=Music: Memories by Liborio Conti",
    "-movflags",
    "+faststart",
    join(videos, name),
  );
}
