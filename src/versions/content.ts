import { site } from "../lib/site";

// The companies and contact details, for the homepage and /llms.txt.

export const work = [
  {
    name: "MyComplianceOffice",
    kind: "engagement",
    // No screenshot: it's not his company to show. The game's sign stands in.
    image: undefined,
    alt: undefined,
    line: "Used by more than 1,500 companies. I look after DevOps, platform engineering, KYC and third-party checks.",
    href: "https://mycomplianceoffice.com/",
    body: "Before a banker buys a share or accepts a gift, someone has to check it's allowed. More than 1,500 companies in over 125 countries use MCO for that and the rest of their compliance work. I lead DevOps, platform engineering and the products that check customers and third parties (KYC and KYTP).",
  },
  {
    name: "Motif Wealth",
    kind: "own",
    image: "/images/work/motif.webp",
    alt: "Three Motif cards: a morning market brief, a share price with its thesis, and a client's portfolio",
    line: "I co-founded it. It tells a bank's clients what changed in their portfolio and why, and shows its sources.",
    href: "https://motifwealth.ai/",
    body: "I co-founded it with Mario Leoni in December 2024, and I'm the CTO. Banks, brokers and wealth managers can put it in their own app, so each client hears what changed in their portfolio and why, with the sources. It covers around 100,000 securities. I'm in the code most days.",
  },
  {
    name: "Wondr Wealth",
    kind: "own",
    image: "/images/work/wondr.webp",
    alt: "The Wondr home screen: ten things ready for an adviser, with a drafted reply waiting to be sent",
    line: "Our app for advisers, built on Motif. It drafts the reply or the report, and asks before anything goes out.",
    href: "https://wondrwealth.com/",
    body: "This is the same company as Motif, and I'm the CTO here too. An adviser gets clients, portfolios, inbox and markets in one place. The AI drafts the reply, the proposal or the quarterly report. It can't send a message or place a trade until a person says yes.",
  },
  {
    name: "Baubiber",
    kind: "own",
    image: "/images/work/baubiber.webp",
    alt: "The Baubiber website, with Bobo the beaver next to a chat about a dripping tap",
    line: "I started it after failing to find an architect for our cottage. Describe the repair, add photos, compare quotes.",
    href: "https://baubiber.com/",
    body: "I started it after weeks of unanswered messages to architects about our cottage at Lake Balaton. You describe the repair, add a few photos, and compare quotes from verified contractors. It's live in one German city, Mönchengladbach, and we'll add more from there. Most of the commits are mine.",
  },
  {
    name: "Flipp",
    kind: "own",
    image: "/images/work/flipp.webp",
    alt: "The Flipp app on three phones: a timer, company news and expenses",
    line: "Hiring, reviews and projects in one app for small Swiss companies. I run it, and most of the commits are mine.",
    href: "https://flippapp.ai/",
    body: "Hiring, onboarding, reviews and projects in one app for small and mid-sized Swiss companies, in German, French, Italian and English. It's part of NBK Labs, which I also co-founded with Mario. I'm the CEO and CTO, and most of the commits are mine.",
  },
  {
    name: "Sunset Duckies",
    kind: "hobby",
    image: undefined,
    alt: undefined,
    line: "A kids' surf club.",
    href: "https://sunsetduckies.com",
    body: "A kids' surf club in Tamarin Bay. The logo is a duck my son drew at the kitchen table.",
  },
] as const;

export const contact = {
  email: site.email,
  links: [{ label: "LinkedIn", href: site.social.linkedin }],
} as const;
