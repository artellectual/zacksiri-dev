import repos from "./repos.json";

export type Group = "ruby" | "web" | "elixir" | "systems" | "other";
export type Repo = Omit<(typeof repos)[number], "group" | "language"> & {
  group: Group;
  language: string | null;
};

export const REPOS = repos as Repo[];

export const GROUPS: { id: Group; label: string }[] = [
  { id: "ruby", label: "Ruby" },
  { id: "web", label: "JavaScript and web" },
  { id: "elixir", label: "Elixir" },
  { id: "systems", label: "Go, Rust, Terraform" },
  { id: "other", label: "Everything else" },
];

export const FIRST_YEAR = 2010;
export const END_YEAR = 2027;
const SPAN = END_YEAR - FIRST_YEAR;

/** "2019-04" or "2019-04-15" as a decimal year. */
const toYear = (date: string) => {
  const [y, m = 1, d = 1] = date.split("-").map(Number);
  return y + (m - 1) / 12 + (d - 1) / 365;
};

/** Position of a date range on the shared 2010 to 2027 scale, in percent. */
export const place = (start: string, end: string) => {
  const from = toYear(start);
  const to = Math.max(toYear(end), from);
  return {
    left: ((from - FIRST_YEAR) / SPAN) * 100,
    width: ((to - from) / SPAN) * 100,
  };
};

/** Shows the part of the .era gradient that a range covers, so the same year has
 * the same colour everywhere on the site. */
export const shade = (left: number, width: number) => {
  const w = Math.max(width, 0.5);
  const at = Math.min((left / (100 - w)) * 100, 100);
  return `background-size:${(1e4 / w).toFixed(0)}% 100%;background-position:${at.toFixed(2)}% 0`;
};

export const years = (start: string, end: string) => {
  const [a, b] = [start.slice(0, 4), end.slice(0, 4)];
  return b <= a ? a : `${a} to ${b}`;
};

/** Stack ranges into as few rows as possible without overlaps. */
export function pack<T extends { start: string; end: string }>(items: T[]) {
  const GAP = 0.35;
  const MIN = 0.7;
  const rowEnds: number[] = [];
  const bars = items.map(item => {
    const { left, width } = place(item.start, item.end);
    const right = left + Math.max(width, MIN);
    let row = rowEnds.findIndex(end => end + GAP <= left);
    if (row === -1) row = rowEnds.length;
    rowEnds[row] = right;
    return { item, left, width, row };
  });
  return { bars, rows: rowEnds.length };
}
