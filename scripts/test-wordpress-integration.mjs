/**
 * Temporary development-only validation test for the Headless WordPress integration.
 * Tests:
 *  1. Automatic /wp-json/ (404) -> /index.php?rest_route= (200) fallback retrieval
 *  2. Individual article retrieval by slug
 *  3. Pagination headers (X-WP-Total, X-WP-TotalPages) & embedded media/author/category/tag mapping
 *  4. Resilience: empty WP response & CMS outage never impact existing JSON content in lib/store.ts
 *  5. Live diagnostic check against https://cms.threepointslondon.com
 *
 * Usage: node scripts/test-wordpress-integration.mjs
 */

import http from "node:http";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const tmpBuildDir = path.join(process.cwd(), ".tmp-wp-test");

async function main() {
  console.log("1. Compiling lib/wordpress.ts and lib/store.ts for Node test...");
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
  fs.mkdirSync(tmpBuildDir, { recursive: true });
  const tmpTsConfig = path.join(tmpBuildDir, "tsconfig.json");
  fs.writeFileSync(
    tmpTsConfig,
    JSON.stringify({
      compilerOptions: {
        outDir: tmpBuildDir,
        rootDir: process.cwd(),
        module: "commonjs",
        target: "es2022",
        esModuleInterop: true,
        resolveJsonModule: true,
        moduleResolution: "node",
        skipLibCheck: true,
        baseUrl: process.cwd(),
        paths: { "@/*": ["./*"] },
      },
      files: [
        path.join(process.cwd(), "lib/wordpress.ts"),
        path.join(process.cwd(), "lib/store.ts"),
        path.join(process.cwd(), "lib/types.ts"),
      ],
    })
  );
  execSync(`npx tsc -p "${tmpTsConfig}"`, { stdio: "inherit" });

  // Patch tsconfig path alias "@/..." in compiled JS
  const fixAliases = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) fixAliases(full);
      else if (entry.name.endsWith(".js")) {
        let code = fs.readFileSync(full, "utf8");
        code = code.replace(/require\("@\/lib\/([^"]+)"\)/g, 'require("./$1")');
        code = code.replace(
          /require\("@\/data\/site-data\.json"\)/g,
          `require(${JSON.stringify(path.join(process.cwd(), "data", "site-data.json"))})`
        );
        fs.writeFileSync(full, code, "utf8");
      }
    }
  };
  fixAliases(tmpBuildDir);

  const wp = require(path.join(tmpBuildDir, "lib", "wordpress.js"));
  const store = require(path.join(tmpBuildDir, "lib", "store.js"));

  // Sample WordPress post payload simulating a published story with _embed
  const sampleWpPost = {
    id: 901,
    date: "2026-12-12T10:00:00Z",
    modified: "2026-12-12T11:00:00Z",
    slug: "chelsea-january-midfield-shortlist",
    status: "publish",
    type: "post",
    link: "https://cms.threepointslondon.com/?p=901",
    title: { rendered: "Chelsea&#8217;s January midfield shortlist" },
    excerpt: { rendered: "<p>Why Cobham&nbsp;recruitment has shifted.</p>", protected: false },
    content: {
      rendered: "<p>Full tactical breakdown of Chelsea recruitment targets for January.</p>",
      protected: false,
    },
    author: 3,
    featured_media: 44,
    categories: [12],
    tags: [21],
    _embedded: {
      author: [{ id: 3, name: "Vayam Lahoti", slug: "vayam-lahoti" }],
      "wp:featuredmedia": [
        {
          id: 44,
          source_url: "https://cms.threepointslondon.com/wp-content/uploads/2026/12/chelsea-midfield.jpg",
          alt_text: "Chelsea midfield training",
          caption: { rendered: "<p>Cobham training ground session</p>" },
        },
      ],
      "wp:term": [
        [{ id: 12, name: "Chelsea", slug: "chelsea", taxonomy: "category" }],
        [{ id: 21, name: "Transfers", slug: "transfers", taxonomy: "post_tag" }],
      ],
    },
    acf: {
      is_exclusive: true,
      is_lead: false,
      sub_desk: "TRANSFERS",
    },
  };

  let mockEmptyMode = false;
  let mockOutageMode = false;

  // Start mock WordPress server simulating Plain permalinks (/wp-json/ -> 404, /index.php?rest_route= -> 200)
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url, "http://127.0.0.1");

    if (mockOutageMode) {
      res.writeHead(503, { "Content-Type": "text/html" });
      res.end("Service Unavailable");
      return;
    }

    // Simulate pretty /wp-json/ returning 404
    if (reqUrl.pathname.startsWith("/wp-json")) {
      res.writeHead(404, { "Content-Type": "text/html" });
      res.end("<html><body>404 Not Found</body></html>");
      return;
    }

    if (reqUrl.pathname === "/index.php") {
      const restRoute = reqUrl.searchParams.get("rest_route");
      const slug = reqUrl.searchParams.get("slug");

      if (restRoute === "/wp/v2/posts") {
        if (mockEmptyMode) {
          res.writeHead(200, {
            "Content-Type": "application/json; charset=UTF-8",
            "X-WP-Total": "0",
            "X-WP-TotalPages": "1",
          });
          res.end("[]");
          return;
        }

        const payload = slug
          ? slug === sampleWpPost.slug
            ? [sampleWpPost]
            : []
          : [sampleWpPost];

        res.writeHead(200, {
          "Content-Type": "application/json; charset=UTF-8",
          "X-WP-Total": "15",
          "X-WP-TotalPages": "2",
        });
        res.end(JSON.stringify(payload));
        return;
      }
    }

    res.writeHead(404);
    res.end("Not Found");
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const mockBase = `http://127.0.0.1:${port}`;

  try {
    console.log("\n2. Testing /wp-json/ (404) -> index.php?rest_route= (200) fallback & mapping...");
    const listRes = await wp.fetchWordPressPostsWithMeta({
      endpoint: mockBase,
      perPage: 10,
      page: 1,
      revalidate: false,
      forceProbePretty: true,
    });
    assert.equal(listRes.mode, "rest_route");
    assert.equal(listRes.prettyStatus, 404);
    assert.equal(listRes.total, 15);
    assert.equal(listRes.totalPages, 2);
    assert.equal(listRes.articles.length, 1);

    const art = listRes.articles[0];
    assert.equal(art.slug, "chelsea-january-midfield-shortlist");
    assert.equal(art.title, "Chelsea’s January midfield shortlist".replace("’", "'"));
    assert.equal(art.club, "chelsea");
    assert.equal(art.desk, "transfers");
    assert.equal(art.subDesk, "TRANSFERS");
    assert.equal(art.authorName, "Vayam Lahoti");
    assert.equal(art.authorId, "vayam-lahoti");
    assert.equal(art.imageUrl, "https://cms.threepointslondon.com/wp-content/uploads/2026/12/chelsea-midfield.jpg");
    assert.equal(art.imageCaption, "Cobham training ground session");
    assert.equal(art.isExclusive, true);
    console.log("   PASS: Fallback transport, pagination (15 total / 2 pages), media, author, category, and tag mapping verified.");

    console.log("\n3. Testing individual article retrieval by slug...");
    const single = await wp.fetchWordPressPostBySlug("chelsea-january-midfield-shortlist", mockBase);
    assert.ok(single);
    assert.equal(single.id, "wp-901");
    assert.equal(single.slug, "chelsea-january-midfield-shortlist");
    const missing = await wp.fetchWordPressPostBySlug("non-existent-slug", mockBase);
    assert.equal(missing, null);
    console.log("   PASS: Single post by slug & non-existent slug handling verified.");

    console.log("\n4. Testing empty WP response & CMS outage resilience (JSON fallback intact)...");
    mockEmptyMode = true;
    const emptyRes = await wp.fetchWordPressPostsWithMeta({ endpoint: mockBase, revalidate: false });
    assert.equal(emptyRes.articles.length, 0);
    assert.equal(emptyRes.total, 0);

    mockOutageMode = true;
    const outageRes = await wp.fetchWordPressPostsWithMeta({ endpoint: mockBase, revalidate: false });
    assert.equal(outageRes.articles.length, 0);
    assert.ok(outageRes.error);

    const jsonArticles = store.getArticles();
    assert.equal(jsonArticles.length, 25);
    console.log(`   PASS: Empty response & 503 outage handled gracefully; local store retains all ${jsonArticles.length} JSON articles.`);

    console.log("\n5. Testing live diagnostic connection against https://cms.threepointslondon.com...");
    const liveDiag = await wp.inspectWordPressConnection("https://cms.threepointslondon.com");
    assert.equal(liveDiag.connected, true);
    assert.equal(liveDiag.mode, "rest_route");
    assert.equal(liveDiag.prettyUrlStatus, 404);
    assert.ok(liveDiag.postTypes.some((t) => t.slug === "post"));
    console.log(
      `   PASS: Live CMS connected via ${liveDiag.mode} (prettyStatus=${liveDiag.prettyUrlStatus}), ` +
        `postTypes=${liveDiag.postTypes.length}, publishedPosts=${liveDiag.totalPublishedPosts}, ` +
        `categories=${liveDiag.totalCategories}, users=${liveDiag.totalUsers}`
    );
  } finally {
    server.close();
    fs.rmSync(tmpBuildDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("TEST FAILED:", err);
  fs.rmSync(tmpBuildDir, { recursive: true, force: true });
  process.exit(1);
});
