# The film's score

`score.mjs` is the music, written out note by note and timed to the cuts. `render/` is a small [Blood](https://github.com/anomalyco/blood) program that plays it on the synthesizers in [blood-sound](https://github.com/anomalyco/blood-sound), and mixes and masters it there too. It's a bass, a few synths and a drum machine, each set up in `render/electro.blood`. One pulse, one slow theme, and it stops when the film needs quiet.

Nothing in it is a recording, so there's nobody to credit. That changes if you use blood-sound's acoustic instruments or its measured rooms: many of those need a credit (see its `THIRD-PARTY-NOTICES.md`).

The opening is drawn by `scripts/film-intro.mjs`, which also puts picture and sound together.

## Render it again

You need Clang 16 or newer with lld, and [Blood 0.0.29](https://github.com/anomalyco/blood/releases/tag/v0.0.29). In an empty folder, with `$BLOG` pointing here:

```sh
git clone https://github.com/anomalyco/blood-sound
git -C blood-sound checkout d3fc09d
git -C "$BLOG" archive 2effba5 public/videos/versions | tar x   # the film before the opening

mkdir -p desk/pkg && cp -r blood-sound/pkg/sounds desk/pkg && cp -r "$BLOG/scripts/film-score/render" desk
echo 'Workspace { toolchain: "0.0.29", members: ["pkg/sounds", "render"] }' > desk/workspace.blood
(cd desk && blood build render.main -o play --release)

node "$BLOG/scripts/film-score/score.mjs" score
desk/play score/score.txt score/score.wav   # under a minute

node "$BLOG/scripts/film-michael.mjs" <ffmpeg> "$PWD/public/videos/versions" "$PWD/moved"   # Michael to Avaloq
node "$BLOG/scripts/film-camera.mjs" <ffmpeg> "$PWD/moved" "$PWD/shot"   # five minutes
node "$BLOG/scripts/film-intro.mjs" <ffmpeg> "$PWD/moved" "$PWD/shot" score/score.wav <Jacquard24.ttf> "$PWD/film"
```

Add a folder as a third argument to `play` to get every instrument on its own.

## Change it

Times in `score.mjs` are seconds into the film, not counting the 16-second opening, so they match `src/versions/captions.ts`. Instruments have a loudness in LUFS where they're listed. The booms and risers have a plain gain in dB. If the opening changes length, change `OPENING` in `captions.ts` too.
