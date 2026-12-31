# The film's score

`score.mjs` is the music, written out note by note and timed to the cuts. `render/` is a small [Blood](https://github.com/anomalyco/blood) program that plays it, with the audio library behind [bloodshot](https://github.com/anomalyco/bloodshot) and recordings of a real orchestra. The orchestra has the opening to itself. From the first scene on it's warm, slow-building melodic trance, on synths and a drum machine made from scratch in `render/electro.blood`, with a piano and strings alongside. One tune runs through all of it: the piano has it first, then a singer, then everybody at the surf. Each bar is five notes, so "this is who I am" fits on it if someone records it. The opening is drawn by `scripts/film-intro.mjs`, which also puts picture and sound together.

The recordings are [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0), branch `SFZ`. They run to a few gigabytes, so they stay out of this repo.

The voices are held notes from [VocalSet](https://zenodo.org/records/10200775) (Wilkins, Seetharaman, Wahl and Pardo, 2018), which is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). `voice.mjs` cuts them up and sings the tune with them. The licence asks for a credit and a note that they were changed: the homepage has both in its footer, and a film shared anywhere else needs them too.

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
node "$BLOG/scripts/film-score/voice.mjs" <VocalSet> score   # the unzipped download, 2.5 GB
desk/play score/score.txt vsco score/score.wav   # a minute and a half

node "$BLOG/scripts/film-michael.mjs" <ffmpeg> "$PWD/public/videos/versions" "$PWD/moved"   # Michael to Avaloq
node "$BLOG/scripts/film-intro.mjs" <ffmpeg> "$PWD/moved" score/score.wav <Jacquard24.ttf> "$PWD/film"
```

Add a folder as a fourth argument to `play` to get every instrument on its own.

## Change it

Times in `score.mjs` are seconds into the film, not counting the 16-second opening, so they match `src/versions/captions.ts`. The synths have a loudness in LUFS where they're made. The players in the opening have a plain gain in dB, so changing the rest doesn't move them. If the opening changes length, change `OPENING` in `captions.ts` too.
