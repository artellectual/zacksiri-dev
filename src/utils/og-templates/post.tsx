import { SITE } from "@config";
import type { CollectionEntry } from "astro:content";

export default (post: CollectionEntry<"blog">) => (
  <div
    style={{
      background: "#6b3fd4",
      color: "#fff",
      width: "100%",
      boxSizing: "border-box",
      height: "100%",
      display: "flex",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: 64,
    }}
  >
    <div
      style={{
        display: "flex",
        fontSize: 76,
        fontWeight: 600,
        lineHeight: 1.1,
      }}
    >
      {post.data.title}
    </div>
    <div
      style={{ display: "flex", justifyContent: "space-between", fontSize: 32 }}
    >
      <span>{post.data.author}</span>
      <span>{new URL(SITE.website).hostname}</span>
    </div>
  </div>
);
