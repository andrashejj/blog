import { getAllPostMeta } from "../lib/content";
import { site } from "../lib/site";
import { faq, portfolio, roles, strengths, summary } from "../versions/profile";

// A plain-text brief for AI assistants, in the llms.txt format.
export async function GET() {
  const posts = await getAllPostMeta();
  const lines = [
    `# ${site.name}`,
    "",
    `> ${summary}`,
    "",
    `Contact: ${site.email}, ${site.social.linkedin}`,
    "",
    "## What I'm involved with",
    "",
    ...portfolio.map((job) => `- [${job.name}](${job.href}): ${job.body}`),
    "",
    "## How I can help",
    "",
    ...roles.map((role) => `- ${role.title}: ${role.body}`),
    "",
    "## Strengths",
    "",
    ...strengths.map((item) => `- ${item.name}: ${item.body}`),
    "",
    "## Questions",
    "",
    ...faq.flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
    "## Writing",
    "",
    ...posts.map(
      (post) =>
        `- [${post.title}](${site.url}${post.routePath}): ${post.summary}`,
    ),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
