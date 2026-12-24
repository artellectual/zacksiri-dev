// The site is static. This Worker only answers /api/activity, the live line under
// the journal on the home page, and keeps GitHub's answer in Cloudflare's cache.

// is:public keeps private work out, whatever the token is allowed to read.
const QUERY = "author:zacksiri type:pr is:public is:merged";
const SEARCH = `https://api.github.com/search/issues?q=${encodeURIComponent(QUERY)}&sort=updated&order=desc&per_page=30`;
const REFRESH_AFTER = 5 * 60_000;
const RETRY_AFTER = 60_000;
const KEEP_SECONDS = 7 * 24 * 60 * 60;

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Optional. Without it GitHub allows far fewer requests. */
  GITHUB_TOKEN?: string;
}
interface Context {
  waitUntil(promise: Promise<unknown>): void;
}
interface Pull {
  title: string;
  url: string;
  repo: string;
  mergedAt: string;
}
interface Saved {
  pull: Pull | null;
  /** When to ask GitHub again, in milliseconds. */
  next: number;
}
interface SearchResult {
  items: {
    title: string;
    html_url: string;
    repository_url: string;
    pull_request: { merged_at: string };
  }[];
}

async function latestPull(token?: string): Promise<Pull> {
  const response = await fetch(SEARCH, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "zacksiri-dev",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { items } = (await response.json()) as SearchResult;
  // GitHub can't sort by merge date, and a new comment moves an old one up.
  const [item] = items.sort((a, b) =>
    b.pull_request.merged_at.localeCompare(a.pull_request.merged_at)
  );
  if (!item) throw new Error("GitHub returned no pull requests");
  return {
    title: item.title,
    url: item.html_url,
    repo: item.repository_url.split("/").slice(-2).join("/"),
    mergedAt: item.pull_request.merged_at,
  };
}

async function refresh(
  cache: Cache,
  key: string,
  last: Pull | null,
  token?: string
): Promise<Saved> {
  let saved: Saved;
  try {
    saved = {
      pull: await latestPull(token),
      next: Date.now() + REFRESH_AFTER,
    };
  } catch (error) {
    // Keep the last good answer, and give GitHub a minute before asking again.
    console.error(
      JSON.stringify({ message: "activity refresh failed", error: `${error}` })
    );
    saved = { pull: last, next: Date.now() + RETRY_AFTER };
  }
  await cache.put(
    key,
    Response.json(saved, {
      headers: { "Cache-Control": `public, max-age=${KEEP_SECONDS}` },
    })
  );
  return saved;
}

async function activity(request: Request, env: Env, ctx: Context) {
  if (request.method !== "GET" && request.method !== "HEAD")
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });

  const cache = (caches as CacheStorage & { default: Cache }).default;
  // Leaves out the query string, so adding one can't get past the cache.
  const key = new URL("/api/activity", request.url).href;
  const hit = await cache.match(key);
  let saved = hit && ((await hit.json()) as Saved);
  if (!saved) saved = await refresh(cache, key, null, env.GITHUB_TOKEN);
  else if (Date.now() >= saved.next)
    ctx.waitUntil(refresh(cache, key, saved.pull, env.GITHUB_TOKEN));

  return saved.pull
    ? Response.json(saved.pull, {
        headers: { "Cache-Control": "public, max-age=60" },
      })
    : Response.json(
        { error: "GitHub is unavailable" },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
}

export default {
  fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    return new URL(request.url).pathname === "/api/activity"
      ? activity(request, env, ctx)
      : env.ASSETS.fetch(request);
  },
};
