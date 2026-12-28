import { getAllPostMeta } from "../lib/content";
import { site } from "../lib/site";
import {
  how,
  others,
  own,
  roles,
  sections,
  summary,
} from "../versions/profile";

const list = ({ title, jobs }: typeof own) => [
  `## ${title}`,
  "",
  ...jobs.map((job) => `- [${job.name}](${job.href}): ${job.body}`),
  "",
];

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
    ...list(own),
    "## How I build",
    "",
    ...how.map((item) => `- ${item.title}: ${item.body}`),
    "",
    ...others.flatMap(list),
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
    "## How I can help",
    "",
    ...roles.map((role) => `- ${role.title}: ${role.body}`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
