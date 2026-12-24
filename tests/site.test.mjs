import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const dist = new URL("../dist/", import.meta.url);
const read = file => readFile(new URL(file, dist), "utf8");
const publishedPosts = [
  "data-visualization-for-machine-learning-in-elixir",
  "how-i-build-with-llms",
  "i-built-a-home-server",
  "i-used-to-place-every-brick",
  "learning-machine-learning-in-elixir",
  "llms-a-ghost-in-the-machine",
  "self-provisioning-ecto-based-application",
  "the-intelligent-balance",
  "why-i-created-pakman",
  "work-distribution-with-jump-consistent-hash",
];

test("published post URLs and canonical links survive the content migration", async () => {
  const rss = await read("rss.xml");
  const sitemap = await read("sitemap-0.xml");
  for (const id of publishedPosts) {
    const html = await read(`posts/${id}/index.html`);
    const url = `https://zacksiri.dev/posts/${id}/`;
    assert.ok(html.includes(url), `Missing canonical URL for ${id}`);
    assert.ok(html.includes("<h1"), `Missing post heading for ${id}`);
    assert.ok(rss.includes(url), `Missing RSS entry for ${id}`);
    assert.ok(sitemap.includes(url), `Missing sitemap entry for ${id}`);
  }
});

test("static pages never link to a missing collection slug", async () => {
  const files = await readdir(dist, { recursive: true });
  for (const file of files.filter(file => file.endsWith(".html"))) {
    const html = await read(file.split(path.sep).join("/"));
    assert.doesNotMatch(html, /\/posts\/(?:undefined|null)\//, file);
  }
});

test("the two removed YouTube embeds stay out of the published posts", async () => {
  for (const id of ["how-i-build-with-llms", "llms-a-ghost-in-the-machine"]) {
    const html = await read(`posts/${id}/index.html`);
    assert.doesNotMatch(html, /youtube(?:-nocookie)?\.com\/embed\//i, id);
    assert.doesNotMatch(html, /By the end of this video/, id);
  }
});

test("site and post social images are valid, full-size PNGs", async () => {
  const postImages = (await readdir(new URL("posts/", dist))).filter(file =>
    file.endsWith(".png")
  );
  assert.ok(postImages.length >= publishedPosts.length);
  for (const file of ["og.png", ...postImages.map(file => `posts/${file}`)]) {
    const png = await readFile(new URL(file, dist));
    assert.deepEqual(
      png.subarray(0, 8),
      Buffer.from("89504e470d0a1a0a", "hex"),
      file
    );
    assert.ok(png.readUInt32BE(16) >= 1200, `${file}: width`);
    assert.ok(png.readUInt32BE(20) >= 630, `${file}: height`);
  }
});

test("the Cloudflare redirects and custom 404 are included in the build", async () => {
  const redirects = await read("_redirects");
  for (const suffix of ["", "/"]) {
    assert.ok(
      redirects.includes(
        `/posts/work-distribution-with-jump-consistent-hashing${suffix} /posts/work-distribution-with-jump-consistent-hash/ 301`
      )
    );
  }
  assert.match(await read("404.html"), /Page Not Found/);
});

test("Tailwind directives are compiled and code highlighting is retained", async () => {
  const cssFiles = (await readdir(new URL("_astro/", dist))).filter(file =>
    file.endsWith(".css")
  );
  assert.ok(cssFiles.length > 0);
  for (const file of cssFiles) {
    assert.doesNotMatch(await read(`_astro/${file}`), /@(?:tailwind|apply)\s/);
  }
  assert.match(
    await read("posts/how-i-build-with-llms/index.html"),
    /astro-code/
  );
});

test("the timeline and the work page both list every repository", async () => {
  const repos = JSON.parse(
    await readFile(new URL("../src/data/repos.json", import.meta.url), "utf8")
  );
  const home = await read("index.html");
  const work = await read("work/index.html");
  for (const { url } of repos) {
    assert.ok(home.includes(`href="${url}"`), `Missing from timeline: ${url}`);
    assert.ok(work.includes(`href="${url}"`), `Missing from /work/: ${url}`);
  }
});

test("every year on the timeline is a button and every bar can be zoomed", async () => {
  const home = await read("index.html");
  const repos = JSON.parse(
    await readFile(new URL("../src/data/repos.json", import.meta.url), "utf8")
  );
  const years = [...home.matchAll(/data-year="?(\d{4})/g)].map(m => m[1]);
  assert.deepEqual(
    years,
    Array.from({ length: 17 }, (_, i) => String(2010 + i))
  );
  const bars = home.match(/<a\b[^>]*\bbar era\b[^>]*>/g) ?? [];
  assert.equal(bars.length, repos.length);
  for (const bar of bars) {
    assert.match(bar, /data-start="?\d{4}-\d{2}/);
    assert.match(bar, /data-end="?\d{4}-\d{2}/);
  }
});

test("contact details from the resume are never published", async () => {
  const files = await readdir(dist, { recursive: true });
  assert.ok(!files.some(file => file.endsWith(".pdf")));
  for (const file of files.filter(file => file.endsWith(".html"))) {
    const html = await read(file.split(path.sep).join("/"));
    assert.doesNotMatch(html, /@gmail\.com|tel:/i, file);
  }
});

test("every product on the home page has a part in the drawing", async () => {
  const html = await read("index.html");
  for (const name of ["macus", "exos", "memovee", "tama", "opsmaru"]) {
    assert.match(html, new RegExp(`<li[^>]*data-part="${name}"`), name);
    assert.match(html, new RegExp(`<g[^>]*data-part="[^"]*${name}`), name);
  }
});

test("the home page opens with the latest journal entry", async () => {
  const files = await readdir(
    new URL("../src/content/journal/", import.meta.url)
  );
  const ids = files.map(file => file.replace(/\.md$/, "")).sort();
  const home = await read("index.html");
  const journal = await read("journal/index.html");
  const at = home.search(new RegExp(`<article[^>]*id="?${ids.at(-1)}`));
  assert.ok(at > 0 && at < home.indexOf("<h1"), "Latest entry is not first");
  assert.equal(home.match(/<article\b/g)?.length, 1);
  const order = [...journal.matchAll(/<article[^>]*id="?([\d-]+)/g)];
  assert.deepEqual(
    order.map(match => match[1]),
    ids.reverse()
  );
});

test("a week shows one square for each pull request it counts", async () => {
  const html = await read("journal/index.html");
  for (const entry of html.split("<article").slice(1)) {
    const total = Number(entry.match(/<strong[^>]*>(\d+)</)[1]);
    assert.equal(entry.match(/<i\b/g).length, total);
    const counts = [...entry.matchAll(/<span[^>]*\bcount\b[^>]*>(\d+)</g)];
    assert.equal(
      counts.reduce((sum, match) => sum + Number(match[1]), 0),
      total
    );
  }
});

test("the site has its own icon in every format browsers ask for", async () => {
  const home = await read("index.html");
  for (const file of ["favicon.ico", "favicon.svg", "apple-touch-icon.png"])
    assert.ok(home.includes(`/${file}`), `Not linked: ${file}`);
  assert.match(
    await read("favicon.svg"),
    /#4e84ff[\s\S]*#a76ae0[\s\S]*#ef6fff/
  );
  const ico = await readFile(new URL("favicon.ico", dist));
  assert.deepEqual([...ico.subarray(0, 6)], [0, 0, 1, 0, 3, 0]);
  const touch = await readFile(new URL("apple-touch-icon.png", dist));
  assert.equal(touch.readUInt32BE(16), 180);
});

test("every part of the payments story is in both drawings", async () => {
  const home = await read("index.html");
  const bank = home.slice(
    home.indexOf('aria-labelledby="bank-title"'),
    home.indexOf('aria-labelledby="now-title"')
  );
  const drawings = bank
    .match(/<svg[\s\S]*?<\/svg>/g)
    .filter(svg => /role="?img/.test(svg));
  assert.equal(drawings.length, 2);
  for (const part of ["payments", "compliance", "ledger", "integrations"]) {
    assert.match(bank, new RegExp(`<li[^>]*data-part="?${part}`));
    for (const drawing of drawings)
      assert.ok(drawing.includes(part), `Not drawn: ${part}`);
  }
  assert.match(bank, /financial institution/);
  assert.doesNotMatch(bank, /DeeMoney/i);
});

test("every page loads Watchdog once and no other tracker", async () => {
  const files = await readdir(dist, { recursive: true });
  const pages = files.filter(file => file.endsWith(".html"));
  assert.ok(pages.length > 0);
  for (const page of pages) {
    const html = await read(page);
    // An old address that only forwards to the new one.
    if (/http-equiv="?refresh/.test(html)) continue;
    const external = [...html.matchAll(/<script[^>]*\ssrc="?https?:[^>]*>/g)];
    assert.equal(external.length, 1, `Unexpected outside scripts on ${page}`);
    assert.match(external[0][0], /src="?https:\/\/t\.watchdog\.io\/w\.js/);
    assert.match(external[0][0], /data-site="?wd_785a2e34220744a084e2/);
    assert.match(external[0][0], /\sdefer/);
    assert.doesNotMatch(html, /plausible\.io/);
    const filter = html.indexOf("__firefox__");
    assert.ok(
      filter > 0 && filter < external[0].index,
      `Errors from visitors' own browsers are not filtered on ${page}`
    );
  }
});

test("the brick drawing has as many bricks as the post says", async () => {
  const { house, city, scattered, HOUSE_BRICKS, CITY_BRICKS } =
    await import("../src/utils/bricks.ts");
  assert.equal(house().length, HOUSE_BRICKS);
  for (const aspect of [0.6, 0.8, 1.1, 1.5, 2.2]) {
    const town = city(aspect);
    const add = (sum, { count }) => sum + count;
    const { builds } = town;
    assert.equal(builds.reduce(add, HOUSE_BRICKS), CITY_BRICKS, `at ${aspect}`);
    // The distracted version has as many, and still fits the picture.
    const mess = scattered(town);
    assert.equal(mess.reduce(add, 0), CITY_BRICKS, `scattered at ${aspect}`);
    assert.ok(Math.max(...mess.map(({ h }) => h)) <= town.height);
  }
  const html = await read("posts/i-used-to-place-every-brick/index.html");
  assert.match(html, /data-bricks/);
  assert.match(html, /data-focus="?many/);
  assert.match(html, /house is 300\s+bricks/);
  assert.match(html, /100,000/);
});

test("the posts are called Thoughts everywhere", async () => {
  const home = await read("index.html");
  const posts = await read("posts/index.html");
  assert.match(home, /<h2[^>]*>\s*Thoughts\s*<\/h2>/);
  assert.match(posts, /<title>Thoughts \|/);
  assert.match(posts, /<h1[^>]*>\s*Thoughts\s*<\/h1>/);
  for (const html of [home, posts]) {
    assert.match(html, /href="?\/posts\/[^>]*>\s*Thoughts\s*</);
    assert.doesNotMatch(html, />\s*Writing\s*</);
  }
});

test("a new post is announced above the journal while it is new", async () => {
  const home = await read("index.html");
  const posts = await read("posts/index.html");
  const newest = posts.match(/href="?(\/posts\/[a-z0-9-]+\/)/)[1];
  const page = await read(`${newest.slice(1)}index.html`);
  const [, date] = page.match(/published_time" content="?([^">\s]+)/);
  const bar = home.match(/<a[^>]*\bnew-thought\b[^>]*>/);
  if (Date.now() - new Date(date) < 29 * 86_400_000) {
    assert.ok(bar, "No bar for a new post");
    assert.ok(bar[0].includes(newest), "The bar links to an older post");
    assert.ok(bar.index < home.indexOf("<article"), "The bar is not on top");
  }
  assert.doesNotMatch(posts, /<a[^>]*\bnew-thought\b/);
});
