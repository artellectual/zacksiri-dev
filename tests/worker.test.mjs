import assert from "node:assert/strict";
import test, { beforeEach, mock } from "node:test";
import worker from "../worker/index.ts";
import { ago } from "../src/utils/ago.ts";

const URL_ = "https://zacksiri.dev/api/activity";
const item = (title, merged_at) => ({
  title,
  html_url: `https://github.com/upmaru/macus/pull/${title}`,
  repository_url: "https://api.github.com/repos/upmaru/macus",
  pull_request: { merged_at },
});
const found = (...items) => Response.json({ items });

let github, store, background;
beforeEach(() => {
  store = new Map();
  background = [];
  github = mock.fn(async () =>
    found(item("1", "2026-12-20T00:00:00Z"), item("2", "2026-12-24T00:00:00Z"))
  );
  globalThis.fetch = github;
  globalThis.caches = {
    default: {
      match: async key => store.get(key)?.clone(),
      put: async (key, response) => void store.set(key, response),
    },
  };
  mock.method(console, "error", () => {});
  mock.timers.reset();
  mock.timers.enable({
    apis: ["Date"],
    now: Date.parse("2026-12-24T09:00:00Z"),
  });
});
const ask = async (url = URL_, env = {}, init) => {
  const ctx = { waitUntil: promise => background.push(promise) };
  const response = await worker.fetch(new Request(url, init), env, ctx);
  await Promise.all(background);
  return response;
};

test("the latest merge wins, even if an older one was updated since", async () => {
  assert.deepEqual(await (await ask()).json(), {
    title: "2",
    url: "https://github.com/upmaru/macus/pull/2",
    repo: "upmaru/macus",
    mergedAt: "2026-12-24T00:00:00Z",
  });
});

test("GitHub is only ever asked for public work", async () => {
  await ask();
  const { searchParams } = new URL(github.mock.calls[0].arguments[0]);
  assert.match(searchParams.get("q"), /(^| )is:public( |$)/);
});

test("the cache answers for five minutes, whatever the query string", async () => {
  await ask();
  await ask(`${URL_}?a=1`);
  mock.timers.tick(4 * 60_000);
  await ask(`${URL_}?b=2`);
  assert.equal(github.mock.callCount(), 1);
});

test("an old answer is shown while a new one is fetched", async () => {
  await ask();
  mock.timers.tick(6 * 60_000);
  github.mock.mockImplementation(async () =>
    found(item("3", "2026-12-24T09:05:00Z"))
  );
  assert.equal((await (await ask()).json()).title, "2");
  assert.equal((await (await ask()).json()).title, "3");
  assert.equal(github.mock.callCount(), 2);
});

test("the last good answer survives GitHub failing", async () => {
  await ask();
  mock.timers.tick(6 * 60_000);
  github.mock.mockImplementation(async () => new Response("", { status: 403 }));
  await ask();
  const response = await ask();
  assert.equal(response.status, 200);
  assert.equal((await response.json()).title, "2");
  assert.equal(github.mock.callCount(), 2, "should wait before trying again");
});

test("with nothing saved, a failure is a 503 and GitHub gets a minute", async () => {
  github.mock.mockImplementation(async () => {
    throw new Error("down");
  });
  assert.equal((await ask()).status, 503);
  assert.equal((await ask()).status, 503);
  assert.equal(github.mock.callCount(), 1);
});

test("the token goes to GitHub and nowhere else", async () => {
  const response = await ask(URL_, { GITHUB_TOKEN: "test-token" });
  const { headers } = github.mock.calls[0].arguments[1];
  assert.equal(headers.Authorization, "Bearer test-token");
  const saved = await store.get(URL_).text();
  const sent = (await response.text()) + JSON.stringify([...response.headers]);
  assert.doesNotMatch(saved + sent, /test-token/);
});

test("other methods are refused and other paths go to the static site", async () => {
  assert.equal((await ask(URL_, {}, { method: "POST" })).status, 405);
  const ASSETS = { fetch: async () => new Response("page") };
  const page = await ask("https://zacksiri.dev/about/", { ASSETS });
  assert.equal(await page.text(), "page");
  assert.equal(github.mock.callCount(), 0);
});

test("times read naturally", () => {
  const now = new Date("2026-12-24T09:00:00Z");
  const at = date => ago(new Date(date), now);
  assert.equal(at("2026-12-24T08:59:40Z"), "just now");
  assert.equal(at("2026-12-24T09:00:30Z"), "just now");
  assert.equal(at("2026-12-24T08:59:00Z"), "1 minute ago");
  assert.equal(at("2026-12-24T07:04:52Z"), "1 hour ago");
  assert.equal(at("2026-12-22T09:00:00Z"), "2 days ago");
  assert.equal(at("2026-12-03T09:00:00Z"), "3 weeks ago");
  assert.equal(at("nonsense"), "");
});
