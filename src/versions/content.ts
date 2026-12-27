import { type PostMeta, getAllPostMeta } from "../lib/content";
import { site } from "../lib/site";

// Shared content for the homepage candidates under /versions. Each version
// brings its own opening, layout and styling; the facts live here once.

export const sentence = [
  "I shape surfboards",
  "with my son",
  "and software",
  "with my friends",
] as const;

export const work = [
  {
    name: "MyComplianceOffice",
    line: "Compliance software for financial firms.",
    href: "https://mycomplianceoffice.com/",
    body: "Compliance software for financial firms, built by teams in Hyderabad, Dublin and the US.",
  },
  {
    name: "Motif Wealth",
    line: "A wealth advisor that works only for the client.",
    href: "https://chatwithmotif.com/",
    body: "A wealth advisor that works only for the client. Five engineers and about a hundred AI agents share one repo.",
  },
  {
    name: "Wondr Wealth",
    line: "Software for wealth managers.",
    href: "https://wondrwealth.com/",
    body: "Software for wealth managers. The AI prepares the work and a person approves it.",
  },
  {
    name: "Baubiber",
    line: "An Uber for construction.",
    href: "https://baubiber.com/",
    body: "An Uber for construction. I started it when I couldn't find an architect who would read the brief for our cottage.",
  },
  {
    name: "Flipp",
    line: "Business software for small Swiss companies.",
    href: "https://flippapp.ai/",
    body: "Business software for small and mid-sized Swiss companies. Each team switches on only the parts it needs.",
  },
  {
    name: "Sunset Duckies",
    line: "A kids' surf club.",
    href: "https://sunsetduckies.com",
    body: "A kids' surf club in Tamarin Bay. The logo is a duck my son drew at the kitchen table.",
  },
] as const;

export const contact = {
  body: "I'm not buying and I'm not selling. Write to me if you want to partner with one of the companies, or if you have an idea to bounce around.",
  email: site.email,
  links: [
    { label: "LinkedIn", href: site.social.linkedin },
    { label: "X", href: site.social.x },
    { label: "GitHub", href: site.social.github },
    { label: "RSS", href: "/rss.xml" },
  ],
} as const;

export const versions = [
  {
    id: "sixty-minutes",
    name: "Sixty minutes",
    note: "A cinematic platformer, 1989 style. Run from a cellar at Balaton to a wave in Mauritius. It ends with a job offer.",
  },
  {
    id: "full-stop",
    name: "Full stop",
    note: "Breakout, played with my own sentence. The full stop drops out and knocks the letters off, and there's a longer story behind each line.",
  },
  {
    id: "high-tide",
    name: "High tide",
    note: "A surf game with a duck. Push the water around, score the ride, and the rising tide uncovers what's written below. The archive gets deeper with age.",
  },
] as const;

export type VersionId = (typeof versions)[number]["id"];

const monthFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});

export type ArchivePost = PostMeta & { monthName: string };

export async function getArchive(): Promise<
  { year: string; posts: ArchivePost[] }[]
> {
  const years = new Map<string, ArchivePost[]>();
  for (const post of await getAllPostMeta()) {
    const entry = {
      ...post,
      monthName: monthFormat.format(new Date(`${post.date}T00:00:00Z`)),
    };
    years.set(post.year, [...(years.get(post.year) ?? []), entry]);
  }
  return [...years].map(([year, posts]) => ({ year, posts }));
}
