import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import remarkToc from "remark-toc";
import remarkCollapse from "remark-collapse";
import { SITE } from "./src/config";

export default defineConfig({
  site: SITE.website,
  output: "static",
  // Preserve HTML whitespace behavior from Astro 4.
  compressHTML: true,
  redirects: {
    "/posts/work-distribution-with-jump-consistent-hashing":
      "/posts/work-distribution-with-jump-consistent-hash",
  },
  integrations: [react(), mdx(), sitemap()],
  markdown: {
    // Keep the existing TOC/collapse plugins instead of changing Markdown engines.
    processor: unified({
      remarkPlugins: [
        remarkToc,
        [remarkCollapse, { test: "Table of contents" }],
      ],
    }),
    shikiConfig: {
      theme: "dracula",
      wrap: true,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      exclude: ["@resvg/resvg-js"],
    },
  },
  scopedStyleStrategy: "where",
});
