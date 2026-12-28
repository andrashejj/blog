import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place, for the homepage and /llms.txt. Keep every claim here checkable.

export const headline = "Founder, CTO, CPO, advisor and investor";

/** Everything on the homepage with a picture next to it. */
export const groups = [
  {
    title: "Who I work with",
    jobs: work.filter((job) => job.kind === "engagement"),
  },
  { title: "What I build", jobs: work.filter((job) => job.kind === "own") },
  {
    title: "What I do by the sea",
    jobs: work.filter((job) => job.kind === "hobby"),
  },
];

export const intro = [
  "For about 20 years I've worked mostly in finance: banking first, then crypto, now AI. I've also built for construction, HR and compliance.",
  "I'm most useful at the start, when nobody has agreed what the product should be, and later, when a product has slowed down and needs shaking up. Either way, I stay until clients are using it.",
];

export const how = [
  {
    title: "With agents",
    body: "AI agents do much of the building with me now. I read what they produce, keep what's good and throw the rest away.",
  },
  {
    title: "With teams",
    body: "People in America, Europe, India and APAC work as one team with one backlog. I say what I think and expect the same.",
  },
  {
    title: "With clients",
    body: "I talk to them a lot, often in sales meetings. When something's stuck, I go there and sit with the people using it.",
  },
] as const;

/** The proof behind the intro. Pier is described on pierwallet.com and the AI
 *  and 3D work in the posts. */
export const firsts = [
  {
    field: "AI in finance",
    title: "An investment team made of AI",
    body: "At Motif, AI desks from macro to risk read the news every hour. When something happens, each client hears what it means for the investments they hold, with the sources.",
    href: "/blog/puzzle-pieces-falling-into-place",
  },
  {
    field: "3D in construction",
    title: "Walk around a kitchen in another country",
    body: "In Baubiber you scan a room with your phone, and a contractor abroad can walk around it in a browser before quoting.",
    href: "/blog/gaussian-splatting-in-baubiber",
  },
  {
    field: "Crypto",
    title: "A wallet with no secret phrase to lose",
    body: "At NBK Labs we built Pier, a crypto wallet other companies could put inside their own apps. People kept full control of what they owned, and could still get back in after losing their phone.",
  },
  {
    field: "Banking",
    title: "Inside Credit Suisse and Avaloq",
    body: "At Credit Suisse I built a portfolio management system and mySolutions, the bank's platform for structured products. At Avaloq I built a product and service configurator and was part of the deal team.",
  },
] as const;

export const summary =
  "I'm Andras Hejj, a founder. For about 20 years I've built new products, mostly in finance, and now with AI: Motif Wealth, Wondr Wealth, Baubiber and Flipp today, and the crypto wallet Pier before that. I advise MyComplianceOffice (MCO), and I join other companies as CTO, CPO, advisor or investor when they want to build something new or get a slow product moving again. I was an early investor in Muuvr and Bitwala. I work with teams in America, Europe, India and APAC. I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq.";

/** For search results, which cut off at about 160 characters. */
export const metaDescription =
  "I'm Andras Hejj. For about 20 years I've built products people love, mostly in finance. I work as CTO, CPO, advisor or investor.";

export const roles = [
  {
    id: "cto",
    title: "CTO",
    body: "When the technical choices are still open. I get a first version working with a small team and say early what won't work. It's my role at Motif, Wondr and Flipp today.",
  },
  {
    id: "cpo",
    title: "CPO",
    body: "When you have an idea or a new technology and no product yet. I put a first version in front of clients and let their reaction decide what comes next.",
  },
  {
    id: "advisor",
    title: "Advisor",
    body: "When a rollout has stalled or you're unsure where AI fits. I advise MCO, whose compliance software more than 1,500 companies use, and I'd sooner join client meetings than comment on slides.",
  },
  {
    id: "investor",
    title: "Investor",
    body: "When you're solving a client's pressing problem. I invested early in Muuvr, a Zurich app that rewards exercise, and Bitwala, the Berlin company that put bitcoin next to a bank account.",
  },
] as const;

export const sections = [
  {
    title: "Background",
    body: "I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq. Then I started my own companies. With Mario Leoni I co-founded NBK Labs, where we built Pier and now Flipp, and Motif.",
  },
  {
    title: "How the companies fit together",
    body: "I take on an engagement where I can contribute fully, Pythagoras before and MCO now, and I build my own companies alongside it. Each company's code and data stay its own.",
  },
  {
    title: "What I'm like to work with",
    body: "Intense. I move fast and like having several things in motion. I'm direct, and I'd rather hear a hard truth early than a polite one late.",
  },
  {
    title: "Home",
    body: "Budapest made me, Switzerland sharpened me, and Mauritius is where we live for now: my wife, our son, our two daughters and I, in Tamarin. We plan to move to Portugal around the end of 2027. I moved to Switzerland with my parents, Apuja and Édesanya. They still live there, as do my friends Nikos and Tamas, and we still have Zug. In Hungary there's Arpi, who makes natural wine, and an old press house in Aszófő, above Lake Balaton, that we're restoring. I surf with my son every morning and cheer when my daughter rides. You'll meet them all in the game.",
  },
] as const;

const personId = `${site.url}/#andras`;
const websiteId = `${site.url}/#website`;

/** Points any page's structured data at the full Person on the homepage. */
export const author = {
  "@type": "Person",
  "@id": personId,
  name: site.name,
  url: site.url,
};

const organization = (job: (typeof work)[number]) => ({
  "@type": "Organization",
  name: job.name,
  url: job.href,
});

const person = {
  "@type": "Person",
  "@id": personId,
  name: site.name,
  url: site.url,
  mainEntityOfPage: { "@id": `${site.url}/#profile` },
  image: `${site.url}/images/posts/andras.jpg`,
  email: `mailto:${site.email}`,
  jobTitle: ["Founder", "CTO", "CPO", "Advisor", "Investor"],
  description: summary,
  affiliation: groups.flatMap((group) => group.jobs.map(organization)),
  alumniOf: {
    "@type": "CollegeOrUniversity",
    name: "ETH Zurich",
    url: "https://ethz.ch/",
  },
  homeLocation: [
    { "@type": "Place", name: "Tamarin, Mauritius" },
    { "@type": "Place", name: "Zug, Switzerland" },
    { "@type": "Place", name: "Hungary" },
  ],
  knowsAbout: [
    "Technology leadership",
    "Product management",
    "AI agents in software engineering",
    "Forward deployed engineering",
    "Technical enterprise sales",
    "Distributed teams",
    "Fintech and compliance software",
    "Crypto wallets and digital assets",
    "AI in wealth management",
    "Startup advisory",
  ],
  sameAs: [site.social.linkedin, site.social.github, site.social.x],
};

const website = {
  "@type": "WebSite",
  "@id": websiteId,
  url: site.url,
  name: site.name,
  description: site.description,
  inLanguage: "en",
  publisher: { "@id": personId },
};

export const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    person,
    website,
    {
      "@type": "ProfilePage",
      "@id": `${site.url}/#profile`,
      url: site.url,
      name: `${site.name}: ${headline}`,
      isPartOf: { "@id": websiteId },
      mainEntity: { "@id": personId },
    },
  ],
};

export const mailFor = (role: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(`Working together: ${role}`)}`;
