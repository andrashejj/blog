export const site = {
  name: "Andras Hejj",
  title: "Andras Hejj",
  description:
    "I'm Andras Hejj. I write about running AI agents, building and selling software, surfing in Mauritius and a cottage at Lake Balaton.",
  domain: "www.andrashejj.com",
  url: "https://www.andrashejj.com",
  author: "Andras Hejj",
  email: "andras@hejj.xyz",
  social: {
    x: "https://x.com/andrashejj",
    github: "https://github.com/andrashejj",
    linkedin: "https://www.linkedin.com/in/andras-hejj-70a18764/",
  },
} as const;

// Multi-part projects. A post's `series` frontmatter points at one of these
// ids, which lets the archive group and filter related dispatches together.
export const seriesRegistry: Record<string, { label: string }> = {
  "balaton-cottage": { label: "Balaton Cottage" },
  "sunset-duckies": { label: "Sunset Duckies" },
  baubiber: { label: "Baubiber" },
  "ai-slop": { label: "AI Slop" },
  "founder-notes": { label: "Founder Notes" },
};

export const staticPages = [
  { path: "/", priority: 1.0 },
  { path: "/blog", priority: 0.9 },
  { path: "/about", priority: 0.8 },
  { path: "/subscribe", priority: 0.6 },
] as const;
