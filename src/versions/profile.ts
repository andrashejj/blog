import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place, for the homepage and /llms.txt. Keep every claim here checkable.

export const headline = "CTO, CPO, board member and advisor";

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
  "I'm a founder. I build software companies: Motif Wealth, Wondr Wealth, Baubiber and Flipp. I'm an advisor to MyComplianceOffice (MCO), and I join other companies as CTO, CPO, board member or advisor.",
  "I stay close to clients, from the first call to the rollout, and what I hear shapes what we build next. I'm often asked into sales meetings to help close the deal. When something's stuck at a client, I go there. I bring a lot of energy and I'm direct: if I'm not the right person for you, I'll say so.",
];

export const summary =
  "I'm Andras Hejj, a founder. I build software companies (Motif Wealth, Wondr Wealth, Baubiber and Flipp), advise MyComplianceOffice (MCO), and join other companies as CTO, CPO, board member or advisor. I stay close to clients from the first call to the rollout, shape the product around what they tell me, and work with teams in America, Europe, India and APAC. I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq.";

/** For search results, which cut off at about 160 characters. */
export const metaDescription =
  "I'm Andras Hejj, a founder. I build software companies and join others as CTO, CPO, board member or advisor. I stay close to clients from first call to rollout.";

export const roles = [
  {
    id: "cto",
    title: "CTO",
    body: "I connect what clients need with what the team can build. I'm close enough to the technology to know what's realistic, and I say so early, before it turns into a promise to a client.",
  },
  {
    id: "cpo",
    title: "CPO",
    body: "I've worked on products for wealth management, compliance, construction and HR. I start from the client's problem and put a first version in front of them early. Their reaction settles more than an internal debate does.",
  },
  {
    id: "advisor",
    title: "Advisor",
    body: "I advise MCO today. I'm most useful in two places: closing deals and putting AI to real use. I'd rather join the client meeting than comment on slides.",
  },
  {
    id: "board",
    title: "Board member",
    body: "I'm on the boards of my own companies. I can talk to the clients, read the contract and judge the technology myself, then tell the board plainly what I found.",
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
    body: "About a hundred AI agents work on one repository, seven thousand commits in. I've learned where they help and where their output has to be thrown away.",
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
    body: "I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq before starting my own companies. I co-founded NBK Labs and Motif with Mario Leoni.",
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
    body: "Intense and fully engaged. I move fast and like having several things in motion. I'm direct, and I'd rather hear a hard truth early than a polite one late.",
  },
  {
    title: "Home",
    body: "Budapest made me, Switzerland sharpened me, and Mauritius is where we live now: my wife, our son, our two daughters and I, in Tamarin. My parents, Apuja and Édesanya, and my friends Nikos and Tamas are in Switzerland, where we still have Zug. In Hungary there's Arpi, who makes natural wine, and an old press house in Aszófő, above Lake Balaton, that we're restoring. I shape surfboards with my son and cheer when my daughter rides. You'll meet them all in the game.",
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
  jobTitle: ["Founder", "CTO", "CPO", "Board member", "Advisor"],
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
  `mailto:${site.email}?subject=${encodeURIComponent(`${role} role`)}`;
