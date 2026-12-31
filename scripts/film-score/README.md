# The film's score

`score.mjs` is the music, written out note by note and timed to the cuts. `render/` is a small [Blood](https://github.com/anomalyco/blood) program that plays it, with the audio library behind [bloodshot](https://github.com/anomalyco/bloodshot). It's a bass, a synth and a drum machine, all made from scratch in `render/electro.blood`, so there's nobody to credit. One steady pulse, one slow theme, and it stops when the film needs quiet. The opening is drawn by `scripts/film-intro.mjs`, which also puts picture and sound together.

## Render it again

You need Clang 16 or newer. In an empty folder, with `$BLOG` pointing here:

```sh
git clone --depth 1 https://github.com/anomalyco/bloodshot
(cd bloodshot && ./scripts/bloodshot setup --no-oidn)   # warns about graphics headers, which this doesn't use
git -C "$BLOG" archive 2effba5 public/videos/versions | tar x   # the film before the opening

mkdir desk && cp -r bloodshot/pkg "$BLOG/scripts/film-score/render" desk
echo 'Workspace { toolchain: "0.0.23", members: ["pkg/audio", "render"] }' > desk/workspace.blood
(cd desk && ../bloodshot/.toolchain/blood-*/bin/blood build render.main -o play --release)

node "$BLOG/scripts/film-score/score.mjs" score
desk/play score/score.txt . score/score.wav   # the dot is where recordings would be, if it used any

node "$BLOG/scripts/film-michael.mjs" <ffmpeg> "$PWD/public/videos/versions" "$PWD/moved"   # Michael to Avaloq
node "$BLOG/scripts/film-camera.mjs" <ffmpeg> "$PWD/moved" "$PWD/shot"   # five minutes
node "$BLOG/scripts/film-intro.mjs" <ffmpeg> "$PWD/moved" "$PWD/shot" score/score.wav <Jacquard24.ttf> "$PWD/film"
```

Add a folder as a fourth argument to `play` to get every instrument on its own.

## Change it

Times in `score.mjs` are seconds into the film, not counting the 16-second opening, so they match `src/versions/captions.ts`. Instruments have a loudness in LUFS where they're made. The booms and risers have a plain gain in dB. If the opening changes length, change `OPENING` in `captions.ts` too.
