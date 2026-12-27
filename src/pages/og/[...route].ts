import { type CollectionEntry, getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { renderOG } from "../../lib/og";
import { site } from "../../lib/site";

interface PageEntry {
  slug: string;
  title: string;
  description: string;
  kicker?: string;
}

async function collectPages(): Promise<PageEntry[]> {
  const posts = await getCollection(
    "posts",
    ({ data }: CollectionEntry<"posts">) => !data.draft,
  );

  const pages: PageEntry[] = [
    {
      slug: "index",
      title: site.name,
      description: site.description,
      kicker: "The Dispatch",
    },
    {
      slug: "blog",
      title: "Blog",
      description: "Everything I've written, newest first.",
      kicker: "Archive",
    },
    {
      slug: "about",
      title: "About",
      description: "Who I am, what I work on and what to ask me.",
      kicker: "Colophon",
    },
    {
      slug: "subscribe",
      title: "Subscribe",
      description: `RSS feed for ${site.name}'s posts.`,
      kicker: "Subscribe",
    },
  ];

  for (const post of posts) {
    pages.push({
      slug: `blog/${post.data.slug}`,
      title: post.data.title,
      description: post.data.summary,
      kicker: "Dispatch",
    });
  }

  return pages;
}

export const getStaticPaths: GetStaticPaths = async () => {
  const pages = await collectPages();
  return pages.map((page) => ({
    params: { route: `${page.slug}.png` },
    props: { page },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { page } = props as { page: PageEntry };
  const bytes = await renderOG({
    title: page.title,
    description: page.description,
    kicker: page.kicker,
  });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
