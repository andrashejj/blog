import { getAllPostMeta } from "../lib/content";
import { site } from "../lib/site";
import {
  firsts,
  groups,
  how,
  roles,
  sections,
  summary,
} from "../versions/profile";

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
    "## How I build",
    "",
    ...how.map((item) => `- ${item.title}: ${item.body}`),
    "",
    "## What I built while it was new",
    "",
    ...firsts.map((item) => `- ${item.field}: ${item.title}. ${item.body}`),
    "",
    ...groups.flatMap(({ title, jobs }) => [
      `## ${title}`,
      "",
      ...jobs.map((job) => `- [${job.name}](${job.href}): ${job.body}`),
      "",
    ]),
    "## How I can help",
    "",
    ...roles.map((role) => `- ${role.title}: ${role.body}`),
    "",
    "## More about me",
    "",
    ...sections.flatMap(({ title, body }) => [`### ${title}`, "", body, ""]),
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
