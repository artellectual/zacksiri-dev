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

export * from "./scale";
