// Refreshes src/data/repos.json, the data behind the home page timeline and /work/.
// Needs the GitHub CLI, signed in: `npm run sync:repos`.
// Only public, non-fork repositories with commits by the author are written.
import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const run = promisify(execFile);
const LOGIN = "zacksiri";
// Older commits were made with emails GitHub cannot link to the account.
const COMMIT_NAMES = ["Zack Siri", "Sakchai Siripanyawuth"];
const OWNERS = [
  "users/zacksiri",
  "orgs/artellectual",
  "orgs/upmaru",
  "orgs/kritama",
  "orgs/insterra",
  "orgs/artello",
  "orgs/frontojs",
  "orgs/code-ops-show",
];

const api = async path => {
  const { stdout } = await run("gh", ["api", "--paginate", "--slurp", path], {
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout.trim() ? JSON.parse(stdout).flat() : [];
};

const isAuthor = async fullName => {
  const people = await api(
    `repos/${fullName}/contributors?per_page=100&anon=1`
  );
  return people.some(p => p.login === LOGIN || COMMIT_NAMES.includes(p.name));
};

const groupOf = ({ language, name }) => {
  if (language === "Elixir") return "elixir";
  if (language === "Ruby") return "ruby";
  if (/terraform|infra$|docker|^(aws|digitalocean|cloudflare)$/.test(name))
    return "systems";
  if (["Go", "Rust", "HCL", "Shell"].includes(language)) return "systems";
  if (
    ["JavaScript", "TypeScript", "Vue", "Astro", "CSS", "HTML", "MDX"].includes(
      language
    )
  )
    return "web";
  return "other";
};

const all = (
  await Promise.all(
    OWNERS.map(owner => api(`${owner}/repos?per_page=100&type=public`))
  )
).flat();
const candidates = all.filter(
  repo => !repo.private && !repo.fork && repo.name !== ".github"
);

const repos = [];
while (candidates.length) {
  const batch = candidates.splice(0, 8);
  const authored = await Promise.all(batch.map(r => isAuthor(r.full_name)));
  batch.forEach((repo, i) => {
    if (!authored[i]) return;
    repos.push({
      name: repo.name,
      owner: repo.owner.login,
      url: repo.html_url,
      description: (repo.description ?? "")
        .replace(/:[a-z_]+:/g, "")
        .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "")
        .trim(),
      language: repo.language,
      group: groupOf(repo),
      stars: repo.stargazers_count,
      archived: repo.archived,
      start: repo.created_at.slice(0, 10),
      end: repo.pushed_at.slice(0, 10),
    });
  });
}

repos.sort(
  (a, b) => a.start.localeCompare(b.start) || a.url.localeCompare(b.url)
);
await writeFile(
  new URL("../src/data/repos.json", import.meta.url),
  JSON.stringify(repos, null, 2) + "\n"
);
console.log(`Wrote ${repos.length} repositories.`);
