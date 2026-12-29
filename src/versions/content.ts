import { site } from "../lib/site";

// The companies and contact details, for the homepage and /llms.txt.

export const work = [
  {
    name: "MyComplianceOffice",
    kind: "engagement",
    // No screenshot: it isn't mine to show. The game's sign stands in.
    image: undefined,
    alt: undefined,
    href: "https://mycomplianceoffice.com/",
    body: "Before a banker buys a share or accepts a gift, someone has to check it's allowed. More than 1,500 companies in over 125 countries use MCO for that and the rest of their compliance work. I'm an advisor to MCO and look after platform engineering, DevOps and the products that check customers and third parties (KYC and KYTP).",
  },
  {
    name: "Motif Wealth",
    kind: "own",
    image: "/images/work/motif.webp",
    alt: "Three Motif cards: a morning market brief, a share price with its thesis, and a client's portfolio",
    href: "https://motifwealth.ai/",
    body: "I co-founded it with Mario Leoni in December 2024, and I'm its Chief Builder. Banks, brokers and wealth managers can put it in their own app, so each client hears what changed in their portfolio and why, with the sources. AI desks from macro to risk read the news every hour, across around 100,000 securities.",
    post: "/blog/puzzle-pieces-falling-into-place",
  },
  {
    name: "Wondr Wealth",
    kind: "own",
    image: "/images/work/wondr.webp",
    alt: "The Wondr home screen: ten things ready for an adviser, with a drafted reply waiting to be sent",
    href: "https://wondrwealth.com/",
    body: "Wondr comes from the same company as Motif, and I'm Chief Builder here too. It gives an adviser clients, portfolios, inbox and markets in one place. The AI drafts the reply, the proposal or the quarterly report, and nothing is sent or traded until a person approves it.",
  },
  {
    name: "Baubiber",
    kind: "own",
    image: "/images/work/baubiber.webp",
    alt: "The Baubiber website, with Bobo the beaver next to a chat about a dripping tap",
    href: "https://baubiber.com/",
    body: "I started it after weeks of unanswered messages to architects about our cottage at Lake Balaton. You describe the repair, add a few photos, and compare quotes from verified contractors. You can also scan a room with your phone, and a contractor abroad can walk around it in 3D before quoting. It's live in Mönchengladbach, Germany, and more cities will follow.",
    post: "/blog/gaussian-splatting-in-baubiber",
  },
  {
    name: "Flipp",
    kind: "own",
    image: "/images/work/flipp.webp",
    alt: "The Flipp app on three phones: a timer, company news and expenses",
    href: "https://flippapp.ai/",
    body: "Hiring, onboarding, reviews and projects in one app for small and mid-sized Swiss companies, in German, French, Italian and English. It's part of NBK Labs, which I also co-founded with Mario. I'm the CEO and Chief Builder.",
  },
  {
    name: "Sunset Duckies",
    kind: "hobby",
    image: "/images/work/duckies.webp",
    alt: "The first Sunset Duckies board, front and back, with the duck logo",
    logo: "/images/work/duckies-logo.webp",
    href: "https://sunsetduckies.com",
    body: "My son and I do this one together. We surf every morning and train a lot. It started with a board he shaped with the crew at Santosha and a duck he drew at the kitchen table. Now it's a brand and a volunteer-run surf club for kids in Mauritius, with its own cup, and we're working on a granola.",
  },
] as const;

export const contact = {
  email: site.email,
  links: [{ label: "LinkedIn", href: site.social.linkedin }],
} as const;
