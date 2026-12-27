import { site } from "../lib/site";

// The companies and contact details, for the homepage and /llms.txt.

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
  email: site.email,
  links: [{ label: "LinkedIn", href: site.social.linkedin }],
} as const;
