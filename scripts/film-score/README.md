# The film's score

`score.mjs` is the music, written out note by note and timed to the cuts. `render/` is a small [Blood](https://github.com/anomalyco/blood) program that plays it, with the audio library behind [bloodshot](https://github.com/anomalyco/bloodshot) and recordings of a real piano and strings. It's melodic house at 120 beats a minute, on synths and a drum machine made from scratch in `render/electro.blood`, built around a singer. The opening is drawn by `scripts/film-intro.mjs`, which also puts picture and sound together.

The recordings are [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0), branch `SFZ`. They run to a few gigabytes, so they stay out of this repo.

The singer is Snowflake, and the song is [Straight to the Light](https://ccmixter.org/files/snowflake/29523), which is [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Download "Pella - flac" from that page. The song runs at exactly half the film's speed, so `vocal.mjs` moves her lines to the scenes they fit without stretching them. The licence asks for a credit and a note that it was changed: the homepage has both in its footer, and a film shared anywhere else needs them too.

## Render it again

You need Clang 16 or newer. In an empty folder, with `$BLOG` pointing here:

```sh
git clone --depth 1 https://github.com/anomalyco/bloodshot
(cd bloodshot && ./scripts/bloodshot setup --no-oidn)   # warns about graphics headers, which this doesn't use
git clone --depth 1 -b SFZ https://github.com/sgossner/VSCO-2-CE vsco
git -C "$BLOG" archive 2effba5 public/videos/versions | tar x   # the film before the opening

mkdir desk && cp -r bloodshot/pkg "$BLOG/scripts/film-score/render" desk
echo 'Workspace { toolchain: "0.0.23", members: ["pkg/audio", "render"] }' > desk/workspace.blood
(cd desk && ../bloodshot/.toolchain/blood-*/bin/blood build render.main -o play --release)

node "$BLOG/scripts/film-score/score.mjs" score
node "$BLOG/scripts/film-score/vocal.mjs" <ffmpeg> <vocal.flac> score
desk/play score/score.txt vsco score/score.wav   # a minute and a half

node "$BLOG/scripts/film-michael.mjs" <ffmpeg> "$PWD/public/videos/versions" "$PWD/moved"   # Michael to Avaloq
node "$BLOG/scripts/film-cuts.mjs" <ffmpeg> "$PWD/moved" "$PWD/cut"   # a new shot nearly every beat
node "$BLOG/scripts/film-intro.mjs" <ffmpeg> "$PWD/moved" "$PWD/cut" score/score.wav <Jacquard24.ttf> "$PWD/film"
```

Add a folder as a fourth argument to `play` to get every instrument on its own.

## Change it

Times in `score.mjs` are seconds into the film, not counting the 16-second opening, so they match `src/versions/captions.ts`. Instruments have a loudness in LUFS where they're made. The booms, risers and choir have a plain gain in dB. If the opening changes length, change `OPENING` in `captions.ts` too.
