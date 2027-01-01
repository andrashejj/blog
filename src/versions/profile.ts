import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place, for the homepage and /llms.txt. Keep every claim here checkable.

export const headline = "Founder and Chief Builder";

type Kind = (typeof work)[number]["kind"];
const group = (title: string, kind: Kind) => ({
  title,
  jobs: work.filter((job) => job.kind === kind),
});

/** Everything on the homepage with a picture next to it. */
export const own = group("What we're building", "own");
export const others = [
  group("Who I work with", "engagement"),
  group("What I do by the sea", "hobby"),
];

export const intro = [
  'The best part of my job is a good conversation. You say "what if it just...", I say "yes, and then...", and soon we\'re both drawing on the same napkin. Then I build it, with teams in America, Europe, India and APAC.',
  "I've done this for about 20 years, mostly in finance: banking first, then crypto, now AI. I've also built for construction, HR and compliance. Call me when nobody has agreed what the product should be, or when a product has slowed down and needs shaking up. I stay until clients are genuinely happy.",
];

/** The same story as the film: a conversation, everyone's part, the client's face. */
export const how = [
  {
    title: "We talk",
    body: "I come to you and sit with the people who'll use the product. I want to see how they really work before anybody decides what to build.",
  },
  {
    title: "Everyone adds something",
    body: "The teams are in America, Europe, India and APAC, and share one backlog. Somebody always adds a thing I'd never have thought of. What we learn with one client goes back into the product, so the next one gets it too.",
  },
  {
    title: "You try it",
    body: "AI agents do much of the building with us, so you can try an idea soon after we've talked about it. I check the work first. Then I watch your face, and that decides what we do next.",
  },
] as const;

export const summary =
  "I'm Andras Hejj, founder and Chief Builder. I sit down with clients, find out what they need, and build it with teams in America, Europe, India and APAC. I've done that for about 20 years, mostly in finance, and now with AI: Motif Wealth, Wondr Wealth, Baubiber and Flipp today, and the crypto wallet Pier before that. I advise MyComplianceOffice (MCO), and I join other companies as Chief Builder (the CTO and the CPO in one person), advisor or investor when they want to build something new or get a slow product moving again. I was an early investor in Muuvr and Bitwala. I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq.";

/** For search results, which cut off at about 160 characters. */
export const metaDescription =
  "I'm Andras Hejj. I sit down with clients, find the idea worth building, and build it with teams around the world. About 20 years of it, mostly in finance.";

export const roles = [
  {
    id: "builder",
    title: "Chief Builder",
    body: "When you want to start something new, or get a slow product moving again. I talk to your clients, put a first version in front of them with a small team, and let their reaction decide what comes next. It used to take a CTO and a CPO. It's my role at Motif, Wondr and Flipp today.",
  },
  {
    id: "advisor",
    title: "Advisor",
    body: "When a rollout has stalled or you're unsure where AI fits. I'd sooner join your client meetings than comment on slides. I advise MCO, whose compliance software more than 1,500 companies use.",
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
    body: "I studied robotics at ETH Zurich. At Credit Suisse I built a portfolio management system and mySolutions, the bank's platform for structured products. At Avaloq I built a product and service configurator and was part of the deal team. Then I started my own companies. With Mario Leoni I co-founded NBK Labs, where we built Pier, a crypto wallet with no secret phrase to lose, and now Flipp. We co-founded Motif too.",
  },
  {
    title: "How the companies fit together",
    body: "I take on an engagement where I can contribute fully, Pythagoras in Zug before and MCO in Ireland now, and I build my own companies alongside it. Each company's code and data stay its own.",
  },
  {
    title: "What I'm like to work with",
    body: "Intense. I move fast and like having several things in motion. I'm direct, and I'd rather hear a hard truth early than a polite one late.",
  },
  {
    title: "Home",
    body: "Budapest made me, Switzerland sharpened me, and Mauritius is where we live for now, in Tamarin: Dori, my wife and the love of my life, our son, our two daughters and I. Next stop: who knows, but it's gonna be awesome! I moved to Switzerland with my parents, Apuja and Édesanya. They still live there, Apuja's partner is Andrea and Édesanya's is Burkhard. My friends Nikos and Tamas are there too, and we still have Zug. In Hungary there's Arpi, who makes natural wine, and an old press house in Aszófő, above Lake Balaton, that we're restoring. I surf with my son every morning and cheer when my daughter rides. You'll meet them all in the game.",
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
  jobTitle: ["Founder", "Chief Builder", "CTO", "CPO"],
  description: summary,
  affiliation: work.map(organization),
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
