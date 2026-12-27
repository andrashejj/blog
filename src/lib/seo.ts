import { site } from "./site";

export type Seo = {
  title: string;
  shareTitle: string;
  description: string;
  canonicalUrl: string;
  image: string;
};

// Google cuts titles at about 60 characters, so long ones go without the name.
const withName = (title: string) => {
  const full = `${title} | ${site.name}`;
  return title.includes(site.name) || full.length > 65 ? title : full;
};

export function buildSeo({
  title,
  seoTitle,
  description,
  path,
}: {
  title?: string;
  /** What search results show. Shares keep `title`. */
  seoTitle?: string;
  description?: string;
  path?: string;
}): Seo {
  const shareTitle = title ? withName(title) : site.title;
  const safeTitle = seoTitle ? withName(seoTitle) : shareTitle;
  const safeDescription = description || site.description;
  const canonicalUrl = `${site.url}${path || ""}`;
  const ogPath = !path || path === "/" ? "/og/index.png" : `/og${path}.png`;
  const safeImage = `${site.url}${ogPath}`;

  return {
    title: safeTitle,
    shareTitle,
    description: safeDescription,
    canonicalUrl,
    image: safeImage,
  };
}

/** Safe to print inside a script tag. */
export const toJsonLd = (data: object) =>
  JSON.stringify(data).replaceAll("<", "\\u003c");
