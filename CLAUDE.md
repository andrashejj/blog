# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Andras Hejj's personal blog. Astro 5 + MDX, content collections, deployed static to Vercel.

Content lives in:

- `content/posts/*.mdx` — blog posts (loaded via `src/content.config.ts`)
- `content/pages/*.mdx` — static pages

## Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Astro dev server |
| `pnpm build` | Production build |
| `pnpm preview` | Preview the built site |
| `pnpm check` | Biome lint/format check |
| `pnpm format` | Biome format-write |
| `pnpm deploy` | `vercel deploy` |

## Architecture

### Routes (`src/pages/`)

- `index.astro` — homepage: a film and a small platform game (`src/versions/SixtyMinutes.astro`, `src/versions/game/`; hidden things in `secrets.ts` and `treasures.ts`, things you can use in `gadgets.ts`, what gets in the way per chapter in `hazards.ts`, who stands where in `meets.ts`, with looks in `figure.ts` and animals in `pets.ts` (Bron's pigeon Pidgy, and her and Mark's two old dogs): add a name to a list and its room gets wider, any chapter opens with `/?chapter=<room id>` or `?chapter=surf` (add `&full` to go full screen on the first key or tap), camera steering in `hands.ts`, which runs in the browser and pins `@mediapipe/tasks-vision` to 0.10.20 because later versions report usage to Google; the warm-up for it in `drill.ts`, the high scores in `scoreboard.ts`; the two parts that play by their own rules are `surf.ts` and `ride.ts`), then who Andras is in first person (copy in `src/versions/profile.ts` and `content.ts`). `/about` redirects here
- `llms.txt.ts` — plain-text profile for AI assistants
- `blog/index.astro` — blog index
- `blog/[slug].astro` — canonical post page
- `blog/[year]/[month]/[slug].ts` — dated URL redirect/handler
- `subscribe.astro`, `404.astro`
- `feed.ts`, `rss.xml.ts`, `sitemap.xml.ts`
- `og/[...route].ts` — OG image generation (`astro-og-canvas`)
- `api/scores.ts` — the game's shared high-score table (`src/lib/scores.ts`; same Upstash Redis as the booking pages, under `game:`; without it the browser keeps its own table). A daily cron in `vercel.json` reads it, because Upstash deletes free databases that get no requests for a couple of weeks
- `api/*.ts` — server endpoints (Gemini-powered exercise/sketch/word generators for the Noah and surf-coaching worksheets)

### Content pipeline

- `src/content.config.ts` — Astro content collections (`posts`, `pages`) with Zod frontmatter schema
- `src/lib/content.ts` — post helpers (sorting, route metadata)
- `src/lib/seo.ts` — SEO metadata helpers (a post's optional `seoTitle` is what search results show; the page and shares keep `title`)
- `src/lib/site.ts` — site constants
- `src/lib/gemini.ts` — Gemini client for the AI endpoints
- `src/lib/{exercise-collection-data,noah-worksheet,noah-worksheet-client,surf-exercises,surf-skills}.ts` — interactive worksheet data

### Layouts & components

- `src/layouts/SiteLayout.astro`
- `src/components/{PostCard,PostMeta,NoahWorksheet,SurfCoachingPlan,ExerciseCollection}.astro`
- `src/components/mdx/{Callout,Divider,Highlight,Quote,CTA,ImageFloat,ImageGrid}.astro` — components usable inside MDX posts

### Look

One theme everywhere: the game's dusk. Colours and type are tokens in `src/styles/global.css` (deep indigo, cream text, sun yellow, teal). Jacquard 24 is for short page names, VT323 for headings and labels (it runs small, so keep it at 1rem or more), Grenze (self-hosted, blackletter bones in a readable serif) for anything longer than a line. Every other page opens with `public/images/sunset-band.png`, drawn with the game's own scenery code. Every page closes on the same beach after dark (`public/images/dusk/`), with stars behind the text. Boxes and pictures get `.pixel-panel` or `.pixel-frame` (colour via `--frame`), section titles `.trail`, and rules are a line of waves. The printable worksheets stay on white, in Atkinson Hyperlegible Next. Product pictures for the homepage are in `public/images/work/`.

### The film

The film on the homepage is `public/videos/versions/` (the files are still called `teaser-*`): 72 seconds, in two sizes for the page and one to share, with the captions burned in. It's Andras' life as one walk: a boy in Budapest pulls a yellow box on a string, and it comes along to Germany, Switzerland, ETH, Dori, the bank, Pier, the companies and Mauritius. Places put something on it (wheels, a light, a tie, wings) until it flies. It isn't a sales pitch or an engineer's. At the end the page's own title takes over (`TITLE` in `src/versions/captions.ts`, next to the captions). `scripts/film/scenes.ts` is the whole picture, drawn with the game's own people as a function of time, with the camera's path in the list at the bottom. The music is "Vice Police" by Tausdei (CC BY 3.0), so the credit on the homepage and in the shared film has to stay. `scripts/film/README.md` has the timing and how to make it again.

### Aszófő booking pages

`/aszofo` is a separate, trilingual (en/hu/de) booking-request site for the Balaton press house, with its own branding. Everything lives in `src/aszofo/` (config, copy, data, layout, components, client scripts) and `src/pages/aszofo/` (static public page; server-rendered guest page, host dashboard and API). Storage is Upstash Redis via REST, email is Resend. It is not linked from the blog and is excluded from the sitemap. See `src/aszofo/README.md`.

### Markdown plugins

- `remark-gfm`
- `rehype-slug`
- `rehype-autolink-headings` (append behaviour)

## Tech Stack

- Framework: Astro 5
- Content: MDX via `@astrojs/mdx`
- Styling: Tailwind CSS v4 (`@tailwindcss/vite`)
- AI: `@google/genai` (Gemini) for the worksheet endpoints
- Package manager: pnpm
- Deployment: Vercel (`@astrojs/vercel`, static output)

<writing_voice>
This applies to all blog post prose in `content/posts/*.mdx` and `content/pages/*.mdx`.

## Voice

Be direct. Have opinions. Use specific examples and names, not vague claims. State the point first, then support it. Trust the reader to recognise what matters without labelling it as "significant" or "important."

## Banned words

Never use: delve, dive into, navigate (figurative), underscore, bolster, foster, harness, leverage, unpack, shed light on, pave the way, pivotal, groundbreaking, cutting-edge, transformative, game-changing, innovative, robust, comprehensive, seamless, intricate, nuanced (as empty praise), vibrant, multifaceted, holistic, testament, landscape (figurative), realm.

## Banned phrases

- "In today's [fast-paced/rapidly evolving/digital] world..."
- "It's important/worth noting that..."
- "One of the most [important/significant/crucial]..."
- "When it comes to..." / "At its core..." / "At the end of the day..."
- "This is where X comes in" / "Let's break it down"
- "Plays a crucial role in..." / "It cannot be overstated..."
- "...underscoring the importance of..." / "...highlighting the need for..."
- "...reflecting a broader trend toward..." / "...marking a significant shift in..."

## Banned structures

- "It's not just X — it's Y"
- "Not only X, but Y"
- "This isn't about X. It's about Y."
- "No X. No Y. Just Z."

These mimic insight without providing any.

## Structure rules

- Vary paragraph and sentence length. Don't write uniform blocks.
- Never use the "Bold term: explanation sentence" list format. It's the single most recognisable AI pattern.
- Don't signpost ("Let's explore," "Now let's turn to"). Make the point.
- Don't open with a sweeping contextual statement. Don't close with a summary or inspirational wrap-up. Start and end on substance.
- Don't restate the question back before answering it.

## Style rules

- Use contractions. "It's," "don't," "won't."
- Maximum one em dash per post. Use commas or parentheses instead.
- Don't over-format. Plain prose is often clearer than headers and bullet points.
- Drop preamble ("Great question!"), performative enthusiasm ("exciting," "incredible," "powerful"), and unsolicited caveats.
- Match tone to context. Casual post, casual tone.

## Before finishing, check

1. Read it out loud. Does any sentence sound like a press release? Rewrite it.
2. Are you repeating the same point in different words? Say it once.
3. Does the opening sentence set the scene with a grand statement about the state of the world? Delete it, start with the second sentence.
</writing_voice>

<frontend_aesthetics>
You tend to converge toward generic, "on distribution" outputs. In frontend design, this creates what users call the "AI slop" aesthetic. Avoid this: make creative, distinctive frontends that surprise and delight. Focus on:

Typography: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics.

Color & Theme: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes. Draw from IDE themes and cultural aesthetics for inspiration.

Motion: Use animations for effects and micro-interactions. Prioritize CSS-only solutions for HTML. Use Motion library for React when available. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (animation-delay) creates more delight than scattered micro-interactions.

Backgrounds: Create atmosphere and depth rather than defaulting to solid colors. Layer CSS gradients, use geometric patterns, or add contextual effects that match the overall aesthetic.

Avoid generic AI-generated aesthetics:
- Overused font families (Inter, Roboto, Arial, system fonts)
- Clichéd color schemes (particularly purple gradients on white backgrounds)
- Predictable layouts and component patterns
- Cookie-cutter design that lacks context-specific character

Interpret creatively and make unexpected choices that feel genuinely designed for the context. Vary between light and dark themes, different fonts, different aesthetics. You still tend to converge on common choices (Space Grotesk, for example) across generations. Avoid this: it is critical that you think outside the box!
</frontend_aesthetics>
