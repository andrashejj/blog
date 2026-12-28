import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place, for the homepage and /llms.txt. Keep every claim here checkable.

export const headline = "CTO, CPO, board member and advisor";

/** The companies. The surf club is in `work` too, but it's a hobby. */
export const groups = [
  {
    title: "Who I work with",
    jobs: work.filter((job) => job.kind === "engagement"),
  },
  { title: "What I build", jobs: work.filter((job) => job.kind === "own") },
];

export const intro = [
  "I'm a founder and software engineer. I work with MyComplianceOffice (MCO) and build my own companies: Motif Wealth, Wondr Wealth, Baubiber and Flipp. I also help others as CTO, CPO, board member or advisor.",
  "I still write code, I join the sales calls, and when a customer's stuck I'll get on a plane. If I'm not the right person for you, I'll say so.",
];

export const summary =
  "I'm Andras Hejj, a founder and software engineer. I work with MyComplianceOffice (MCO) and build my own companies: Motif Wealth, Wondr Wealth, Baubiber and Flipp. I also help others as a CTO, CPO, board member or advisor. I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq. I still write code, join the sales calls and work with teams in America, Europe, India and APAC.";

/** For search results, which cut off at about 160 characters. */
export const metaDescription =
  "I'm Andras Hejj, a founder and engineer. I help companies as CTO, CPO, board member or advisor. I write code, join sales calls and fly out when a customer's stuck.";

export const roles = [
  {
    id: "cto",
    title: "CTO",
    body: "I still write and review code. One repo I work in has five engineers and about a hundred AI agents on it, so I care a lot about what gets merged.",
  },
  {
    id: "cpo",
    title: "CPO",
    body: "I've worked on products for finance, construction and compliance. I build the first version myself because it's the quickest way to find out I'm wrong.",
  },
  {
    id: "advisor",
    title: "Advisor",
    body: "I can help with two things: getting AI agents to work in a real codebase, and B2B deals that have gone quiet. I'd rather open the laptop than comment on slides.",
  },
  {
    id: "board",
    title: "Board member",
    body: "I can read the code as well as the contract, which sometimes helps a board.",
  },
] as const;

export const strengths = [
  {
    name: "Forward deployed",
    body: "If it's stuck at the customer, I fly out, sit with the people using it and fix it there.",
  },
  {
    name: "Technical sales",
    body: "I'm the engineer on the sales call. I've learned to send the security documents early, put a price and a rollout date on the table, and ask who signs. I used to count a friendly meeting as progress.",
    href: "/blog/go-to-market-struggles",
  },
  {
    name: "Distributed teams",
    body: "I work with teams in America, Europe, India and APAC. I treat them as one team with one backlog.",
  },
  {
    name: "Ships with AI agents",
    body: "About a hundred AI agents on one repo, seven thousand commits in. Most mornings the question is whether it's slop or awesome, and it's usually both.",
    href: "/blog/puzzle-pieces-falling-into-place",
  },
  {
    name: "Overdoes hobbies",
    body: "I took up surfboard shaping with my son. That became a board, a kids' surf club, a duck with its own brand and a granola project.",
    href: "/blog/sunset-duckies-board",
  },
] as const;

export const sections = [
  {
    title: "What I did before this",
    body: "I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq. Then I went off to build my own companies. I co-founded NBK Labs and Motif with Mario Leoni.",
  },
  {
    title: "Why I'm not all in on one startup",
    body: "People say you have to pick one startup and commit completely. I have three kids, and I do it differently. I take on engagements where I can really bring myself in, Pythagoras before and MCO now, and I build my own companies alongside them. I'm super grateful I get to do both. Each company's code and data stay its own.",
  },
  {
    title: "How I work with teams",
    body: "I work with awesome people in America, Europe, India and APAC. I treat us as one team with one backlog, and I expect people to tell me when I'm wrong.",
  },
  {
    title: "What I'm like to work with",
    body: "Quick, sometimes too quick. I have ADHD and I work best with several things going on. Slowing down and listening is the part I'm working on.",
  },
  {
    title: "Home",
    body: "Budapest made me. Switzerland sharpened me. Mauritius is where my family lives now. We're in Tamarin, we still have Zug, and we're doing up an old press house in Aszófő, above Lake Balaton.",
  },
  {
    title: "The people in the game",
    body: "My wife, our son and two daughters. My parents, Nikos and Tamas, who are in Switzerland. Arpi in Hungary, who makes natural wine. There are more friends and family in both places than I could draw. I shape surfboards with my son and hold my daughter's horse. The baby mostly holds me.",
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
