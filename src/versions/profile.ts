import { site } from "../lib/site";
import { work } from "./content";

// Who Andras is, in one place. The homepage shows the short version. The detail
// is for /about and /llms.txt. Keep every claim here checkable.

export const headline = "CTO, CPO, board member and advisor";

/** The companies he works with. The surf club is in `work` too, but it's a hobby. */
export const portfolio = work.filter((job) => job.name !== "Sunset Duckies");

export const pitch =
  "I studied robotics at ETH, worked at Credit Suisse and Avaloq, then went off to build my own companies. I still write code, I join the sales calls, and when a customer's stuck I'll get on a plane. I work with teams in America, Europe, India and APAC. If I'm not the right person for you, I'll say so.";

export const summary =
  "Andras Hejj is a founder and software engineer who works with companies as a CTO, CPO, board member or advisor. He's involved with MyComplianceOffice (MCO), Motif Wealth, Wondr Wealth, Baubiber and Flipp. He studied robotics at ETH Zurich and previously worked at Credit Suisse and Avaloq. He still writes code, joins the sales calls and works with teams in America, Europe, India and APAC.";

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

export const faq = [
  {
    q: "Who is Andras Hejj?",
    a: "I'm a founder and software engineer. I'm involved with MyComplianceOffice (MCO), Motif Wealth, Wondr Wealth, Baubiber and Flipp. Depending on what's needed, I help as CTO, CPO, board member or advisor.",
  },
  {
    q: "What did you do before this?",
    a: "I studied robotics at ETH Zurich and worked at Credit Suisse and Avaloq. Then I went off to build my own companies. I co-founded NBK Labs and Motif with Mario Leoni.",
  },
  {
    q: "Why a portfolio of companies?",
    a: "The hard parts repeat. Getting AI agents to ship safely and closing a B2B deal work the same way in compliance, wealth and construction, so what I learn at one company I use at the next. Each company's code and data stay its own.",
  },
  {
    q: "Can I hire you as a CTO, CPO, advisor or board member?",
    a: "Yes, please write. Tell me what's stuck. If I'm not the right person I'll say so.",
  },
  {
    q: "Do you still write code?",
    a: "Yes. I also review it, and I run a lot of AI agents. Most of the commits at Baubiber and Flipp are mine, and a lot of them were written with agents.",
  },
  {
    q: "Can you work as a forward deployed engineer or in technical sales?",
    a: "Yes. I do the first demo, the security review, procurement and the rollout, on site if that's what it takes.",
  },
  {
    q: "Have you built with offshore teams in India?",
    a: "Yes. I treat it as one team with one backlog. I expect people to tell me when I'm wrong.",
  },
  {
    q: "What are you like to work with?",
    a: "Quick, sometimes too quick. I have ADHD and I work best with several things going on. Slowing down and listening is the part I'm working on.",
  },
  {
    q: "Where are you based?",
    a: "Tamarin in Mauritius, Zug in Switzerland, and Hungary. I travel for work.",
  },
] as const;

const personId = `${site.url}/#andras`;
const websiteId = `${site.url}/#website`;

/** Points any page's structured data at the full Person on the homepage. */
export const author = {
  "@type": "Person",
  "@id": personId,
  name: site.name,
  url: `${site.url}/about`,
};

const person = {
  "@type": "Person",
  "@id": personId,
  name: site.name,
  url: site.url,
  mainEntityOfPage: `${site.url}/about`,
  image: `${site.url}/images/posts/andras.jpg`,
  email: `mailto:${site.email}`,
  jobTitle: ["Founder", "CTO", "CPO", "Board member", "Advisor"],
  description: summary,
  affiliation: portfolio.map((job) => ({
    "@type": "Organization",
    name: job.name,
    url: job.href,
  })),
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

export const aboutData = {
  "@context": "https://schema.org",
  "@graph": [
    person,
    website,
    {
      "@type": "FAQPage",
      "@id": `${site.url}/about#faq`,
      url: `${site.url}/about`,
      name: `About ${site.name}`,
      isPartOf: { "@id": websiteId },
      about: { "@id": personId },
      mainEntity: faq.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export const mailFor = (role: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(`${role} role`)}`;
