import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({
    base: "./content/posts",
    pattern: ["**/*.{md,mdx}", "!**/_*.{md,mdx}"],
  }),
  schema: z.object({
    title: z.string().min(1),
    /** For search results, when the headline alone wouldn't say what it's about. */
    seoTitle: z.string().min(1).max(65).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    slug: z.string().min(1),
    summary: z.string().min(1),
    coverImage: z.string().min(1),
    draft: z.boolean().optional(),
    wide: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
    series: z.string().optional(),
    updated: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    readingTime: z.number().positive().optional(),
    canonicalUrl: z.string().url().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({
    base: "./content/pages",
    pattern: "**/*.{md,mdx}",
  }),
  schema: z.object({}),
});

export const collections = { posts, pages };
