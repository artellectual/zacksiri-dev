import { slugifyStr } from "@utils/slugify";
import Datetime from "./Datetime";
import type { CollectionEntry } from "astro:content";

export interface Props {
  href?: string;
  frontmatter: CollectionEntry<"blog">["data"];
  secHeading?: boolean;
}

export default function Card({ href, frontmatter, secHeading = true }: Props) {
  const { title, pubDatetime, modDatetime, description } = frontmatter;
  const Heading = secHeading ? "h2" : "h3";

  return (
    <li className="border-skin-line border-t py-6">
      <a
        href={href}
        className="hover:text-skin-accent inline-block underline-offset-4 hover:underline"
      >
        <Heading
          style={{ viewTransitionName: slugifyStr(title) }}
          className="text-2xl leading-tight font-semibold"
        >
          {title}
        </Heading>
      </a>
      <Datetime
        pubDatetime={pubDatetime}
        modDatetime={modDatetime}
        className="mt-1 mb-2"
      />
      <p className="line-clamp-3">{description}</p>
    </li>
  );
}
