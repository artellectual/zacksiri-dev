import { getCollection, type CollectionEntry } from "astro:content";

export type Entry = CollectionEntry<"journal">;

/** Every entry, latest week first. */
export const getJournal = async () =>
  (await getCollection("journal")).sort(
    (a, b) => b.data.start.getTime() - a.data.start.getTime()
  );

const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });

/** "21–24 December 2026" or "30 November – 6 December 2026". */
export const weekOf = (start: Date, end: Date) => {
  const last = part(end, { day: "numeric", month: "long", year: "numeric" });
  if (start.getTime() === end.getTime()) return last;
  if (part(start, { month: "long" }) === part(end, { month: "long" }))
    return `${part(start, { day: "numeric" })}–${last}`;
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const first = part(start, {
    day: "numeric",
    month: "long",
    year: sameYear ? undefined : "numeric",
  });
  return `${first} – ${last}`;
};

/** The seven days from the start of the week, each with a short name. */
export const daysOf = (start: Date) =>
  Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start.getTime() + i * 86_400_000);
    return {
      name: part(date, { weekday: "short" }),
      day: part(date, { day: "numeric" }),
    };
  });

/** GitHub's own list of the same pull requests, so anyone can check a count. */
export const pullsUrl = (repo: string, start: Date, end: Date) => {
  const day = (date: Date) => date.toISOString().slice(0, 10);
  const query = `is:pr is:merged author:zacksiri merged:${day(start)}..${day(end)}`;
  return `https://github.com/${repo}/pulls?q=${encodeURIComponent(query)}`;
};
