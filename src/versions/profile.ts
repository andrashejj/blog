import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place, for the homepage and /llms.txt. Keep every claim here checkable.

export const headline = "AI founder, CTO, CPO, advisor and investor";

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
  "For about 20 years I've built new products, mostly in finance: in banking first, then in crypto, and now with AI. I've also built for construction, HR and compliance.",
  "I'm most useful in two situations: at the start, when the technology is new and nobody has yet agreed what the product should be, and later, when a product has slowed down and needs shaking up. Either way I'm fully engaged, and I stay until it's live and clients are using it.",
];

/** The question everybody has now. How it works is on motifwealth.ai, in
 *  Wondr's approvals and in the posts. */
export const whyMe = {
  question: "Why me, when you have Claude?",
  answer:
    "You should have Claude. It keeps getting better, you can set it up with your company's knowledge, and I work with it every day. Your competitors have it too. The difference is which product you build with it and what you put around it. That's my work, and every better model can do more with it.",
  reasons: [
    {
      field: "Knowledge graph",
      title: "How your business connects",
      body: "A knowledge graph records your clients, products and events, how they're linked, and the date of each fact. At Motif, every news article is broken down this way, so the AI can follow a rate decision to a bank's margins and on to one client's portfolio.",
      href: "/blog/puzzle-pieces-falling-into-place",
    },
    {
      field: "Memory",
      title: "What it remembers, and about whom",
      body: "What the AI learns about a client should be there next time, and should never appear in another client's answer. I keep three kinds of memory apart: what the whole market knows, what your organisation knows and what belongs to one person.",
    },
    {
      field: "Harness",
      title: "What it's allowed to do",
      body: "The harness is everything around the model: the tools and data it can reach, what it may do alone and where a person signs off. In Wondr the AI drafts the reply, the proposal or the quarterly report, and nothing is sent or traded until a person approves it.",
    },
    {
      field: "Evaluation",
      title: "How you know it's good",
      body: "Before you hand over more work, you need to measure how good the work is. At Motif we score the AI analyst's answers, and the same test shows what a new model is worth on the day it comes out. I also read the results myself, looking for what the test didn't think to ask.",
      href: "/blog/red-teaming-the-agent",
    },
  ],
  close:
    "Which product to build gets decided with your clients, so that's where I spend much of my time. I talk to them a lot, and I'm often asked into sales meetings to help close.",
} as const;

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
    body: "At Credit Suisse I built a portfolio management system and mySolutions, the bank's platform for structured products. At Avaloq I built a product and service configurator.",
  },
] as const;

export const summary =
  "I'm Andras Hejj, a founder. For about 20 years I've built new products, mostly in finance, and now with AI: Motif Wealth, Wondr Wealth, Baubiber and Flipp today, and the crypto wallet Pier before that. I advise MyComplianceOffice (MCO), and I join other companies as CTO, CPO, advisor or investor when they want to build something new or get a slow product moving again. I was an early investor in Muuvr and Bitwala. I work with teams in America, Europe, India and APAC. I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq.";

/** For search results, which cut off at about 160 characters. */
export const metaDescription =
  "I'm Andras Hejj. For about 20 years I've built new products, mostly in finance, now with AI. I work as CTO, CPO, advisor or investor.";

export const roles = [
  {
    id: "cto",
    title: "CTO",
    body: "When AI is the product and the big technical choices are still open. I choose what to build on, get a first version working with a small team and say early if something won't work. It's my role today at Motif, Wondr and Flipp.",
  },
  {
    id: "cpo",
    title: "CPO",
    body: "When you have an idea or a new technology and no product yet. I put a first version in front of clients early and let their reaction decide what comes next. I've done this for wealth managers, homeowners and small Swiss companies.",
  },
  {
    id: "advisor",
    title: "Advisor",
    body: "When you need to know where AI belongs in your product, or a rollout has stalled. I advise MCO, whose compliance software more than 1,500 companies use, and I'd sooner join your client meeting than comment on slides.",
  },
  {
    id: "investor",
    title: "Investor",
    body: "When you're building something new for a client with a pressing problem. I was an early investor in Muuvr, a Zurich app that rewards people for exercising, and in Bitwala, a Berlin company that put bitcoin next to an everyday bank account. I can assess the product and the technology myself, and I'd help with both afterwards.",
  },
] as const;

export const strengths = [
  {
    name: "On site",
    body: "When something's stuck at a client, I go there, sit with the people using the product and get it resolved.",
  },
  {
    name: "Client conversations",
    body: "I talk to clients a lot, and I'm often asked into sales meetings to help close the deal. I send the security documents early, put a price and a rollout date on the table, and ask who signs.",
    href: "/blog/go-to-market-struggles",
  },
  {
    name: "Distributed teams",
    body: "I work with teams in America, Europe, India and APAC as one team with one backlog.",
  },
  {
    name: "Building with AI agents",
    body: "I design what goes around the model: the knowledge graph, the memory, the harness and the evaluation. I've learned where agents help and where their output has to be thrown away.",
    href: "/blog/puzzle-pieces-falling-into-place",
  },
  {
    name: "Outside work",
    body: "I took up surfboard shaping with my son. It grew into a board, a kids' surf club in Tamarin Bay, a duck with its own brand and a granola project.",
    href: "/blog/sunset-duckies-board",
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
    title: "How I work with clients",
    body: "I'm there from the first call to the rollout: the demo, the security questions, procurement, and on site when that helps. I send the security documents early, put a price and a rollout date on the table, and ask who signs.",
  },
  {
    title: "How I work with teams",
    body: "I work with teams in America, Europe, India and APAC as one team with one backlog. I say what I think, and I expect the same back.",
  },
  {
    title: "What I'm like to work with",
    body: "Intense. I move fast and like having several things in motion. I'm direct, and I'd rather hear a hard truth early than a polite one late.",
  },
  {
    title: "Home",
    body: "Budapest made me, Switzerland sharpened me, and Mauritius is where we live for now: my wife, our son, our two daughters and I, in Tamarin. We plan to be back in Europe around the end of 2027. My parents, Apuja and Édesanya, and my friends Nikos and Tamas are in Switzerland, where we still have Zug. In Hungary there's Arpi, who makes natural wine, and an old press house in Aszófő, above Lake Balaton, that we're restoring. I shape surfboards with my son and cheer when my daughter rides. You'll meet them all in the game.",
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
