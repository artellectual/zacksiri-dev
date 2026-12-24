import { SITE } from "@config";
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const blog = defineCollection({
  loader: glob({ pattern: "**/[^_]*.{md,mdx}", base: "./src/content/blog" }),
  schema: ({ image }) =>
    z.object({
      author: z.string().default(SITE.author),
      pubDatetime: z.date(),
      modDatetime: z.date().optional().nullable(),
      title: z.string(),
      featured: z.boolean().optional(),
      draft: z.boolean().optional(),
      tags: z.array(z.string()).default(["others"]),
      // Image dimensions are checked after resolution in PostDetails.astro.
      ogImage: image().or(z.string()).optional(),
      description: z.string(),
      canonicalURL: z.string().optional(),
    }),
});

const DAY = 86_400_000;

const journal = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/journal" }),
  schema: z
    .object({
      title: z.string(),
      // First and last day covered, in UTC like the dates on GitHub.
      start: z.date(),
      end: z.date(),
      // Pull requests merged on each day from start to end, by repository.
      merged: z.record(z.string(), z.array(z.number().int().nonnegative())),
    })
    .refine(
      ({ start, end, merged }) => {
        const days = (end.getTime() - start.getTime()) / DAY + 1;
        return (
          days >= 1 &&
          days <= 7 &&
          Object.values(merged).every(counts => counts.length === days)
        );
      },
      { error: "merged needs one number for each day from start to end" }
    ),
});

export const collections = { blog, journal };
