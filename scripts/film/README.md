# The film

My life so far, as one walk, with a cardboard box on a string. `scenes.ts` has the scenes, the order and the camera. `kit.ts` has what they're drawn with. The captions are in `src/versions/captions.ts`.

## The music

The film uses Liborio Conti’s “Memories”. The [cue sheet](soundtrack.md) lists all nine recordings. The cut runs the 72-second storyboard at 4/3 speed, including the camera and captions. Pier sinks at 28.8 seconds, the box gets wings at 32.4, the family walk starts at 43.2 and the title lands at 50.4.

## Refresh the soundtrack

Run from the repository root with the original nine local MP3s. The script measures each passage, targets −16 LUFS before encoding and copies the video streams without rendering new frames. It writes to a staging directory so the cuts can be reviewed before replacing the current versions.

```sh
out=$(mktemp -d)
node scripts/film/score.mjs "$HOME/Downloads" "$out"
cp "$out"/videos/*.mp4 public/videos/versions/
cp "$out"/audio/*.mp3 public/audio/versions/
```

## Make the picture again

Use the original 48 kHz stereo score or extract it from the current web cut. The share render needs an FFmpeg build with drawtext.

```sh
ffmpeg -i public/videos/versions/teaser-wide.mp4 -vn music.wav
pnpm dev --port 4391
node scripts/film/shoot.mjs shot
node scripts/film/cut.mjs ffmpeg shot music.wav film
```

Copy the three films to `public/videos/versions/`.
