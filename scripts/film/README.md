# The film

My life so far, as one walk, with a cardboard box on a string. `scenes.ts` has the scenes, the order and the camera. `kit.ts` has what they're drawn with. The captions are in `src/versions/captions.ts`.

## The music

["Vice Police"](https://opengameart.org/content/vice-police) by Tausdei, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The licence asks for a credit, a link and a note that it's been changed. They're on the homepage and at the end of the film to share, so leave them there.

It runs at exactly 100 beats a minute, so a beat is 0.6 seconds and a bar is 2.4. Every scene starts on a bar. The bass stops at 57.6 seconds, where the last walk starts, and comes back at 67.2, where the title does.

## Make it again

Download `tausdei_-_vice_police.mp3` from the link above, then:

```sh
ffmpeg -ss 0.05 -t 72 -i tausdei_-_vice_police.mp3 -af "volume=-4.3dB,alimiter=limit=0.8:level=0,afade=t=out:st=69.3:d=2.6:curve=qsin" -ar 48000 music.wav

npx astro dev --port 4391 &
node scripts/film/shoot.mjs shot [chrome]                # under a minute
node scripts/film/cut.mjs <ffmpeg> shot music.wav film   # a few minutes
```

Copy the three films to `public/videos/versions/`.
