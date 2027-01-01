# The film's score

`score.mjs` is the music, written out note by note and timed to the cuts. `render/` is a small [Blood](https://github.com/anomalyco/blood) program that plays it on the synthesizers in [blood-sound](https://github.com/anomalyco/blood-sound), and mixes and masters it there too. It's a bass, a few synths and a drum machine, each set up in `render/electro.blood`. It's a conversation: a question that goes up, an answer that comes down, and one more layer each time somebody in the film adds something.

Nothing in it is a recording, so there's nobody to credit. That changes if you use blood-sound's acoustic instruments or its measured rooms: many of those need a credit (see its `THIRD-PARTY-NOTICES.md`).

The picture comes from `scripts/film/scenes.ts`. `shoot.mjs` next to it films that in Chrome, and `cut.mjs` puts picture and sound together.

## Render it again

You need Clang 16 or newer with lld, and [Blood 0.0.29](https://github.com/anomalyco/blood/releases/tag/v0.0.29). In an empty folder, with `$BLOG` pointing here:

```sh
git clone https://github.com/anomalyco/blood-sound
git -C blood-sound checkout d3fc09d

mkdir -p desk/pkg && cp -r blood-sound/pkg/sounds desk/pkg && cp -r "$BLOG/scripts/film-score/render" desk
echo 'Workspace { toolchain: "0.0.29", members: ["pkg/sounds", "render"] }' > desk/workspace.blood
(cd desk && blood build render.main -o play --release)

node "$BLOG/scripts/film-score/score.mjs" score
desk/play score/score.txt score/score.wav   # under a minute

HERE="$PWD"
(cd "$BLOG" && npx astro dev --port 4391) &
(cd "$BLOG" && node scripts/film/shoot.mjs "$HERE/shot" [chrome])   # about a minute
node "$BLOG/scripts/film/cut.mjs" <ffmpeg> "$PWD/shot" score/score.wav "$PWD/film"   # a few minutes
```

Add a folder as a third argument to `play` to get every instrument on its own.

## Change it

Times in `score.mjs` are seconds into the film, the same as in `src/versions/captions.ts` and the list at the bottom of `scenes.ts`. Every cut is on a beat, so if you move one, move the music with it. Instruments have a loudness in LUFS where they're listed. The booms and risers have a plain gain in dB.
