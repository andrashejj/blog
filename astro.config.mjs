import { readFileSync, readdirSync } from "node:fs";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

// Last change per post, so crawlers can tell what's new.
const postDates = new Map(
  readdirSync("content/posts")
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const text = readFileSync(`content/posts/${file}`, "utf8");
      const field = (name) =>
        text.match(new RegExp(`^${name}: "?([^"\\n]+)"?`, "m"))?.[1];
      return [`/blog/${field("slug")}`, field("updated") ?? field("date")];
    }),
);

export default defineConfig({
  site: "https://www.andrashejj.com",
  output: "static",
  compressHTML: true,
  adapter: vercel({
    webAnalytics: { enabled: true },
    maxDuration: 30,
  }),
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    mdx(),
    // Standalone pages stay out of the blog's public sitemap.
    sitemap({
      filter: (page) =>
        !["/aszofo", "/algernon-ventures", "/hora-capital", "/versions"].some(
          (path) => new URL(page).pathname.startsWith(path),
        ),
      // Same form as the canonical links: no trailing slash.
      serialize(item) {
        const { origin, pathname } = new URL(item.url);
        const path = pathname.replace(/\/$/, "");
        const lastmod = postDates.get(path);
        return {
          ...item,
          url: `${origin}${path || "/"}`,
          ...(lastmod && { lastmod }),
        };
      },
    }),
  ],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkGfm],
      rehypePlugins: [
        rehypeSlug,
        [rehypeAutolinkHeadings, { behavior: "append" }],
      ],
    }),
  },
});
