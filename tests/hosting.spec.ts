import { test, expect } from "@playwright/test";
import { ASSET_CACHE } from "../worker/headers";

// The built site as Cloudflare serves it: `bun run preview` (`wrangler dev`
// with wrangler.jsonc and the Worker), the lock off.

test("serves the home page with the safety headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  const headers = response.headers();
  expect(headers["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["strict-transport-security"]).toMatch(/^max-age=\d+/);
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-robots-tag"]).toContain("noindex");
});

test("answers an unknown path with the not-found page and a 404", async ({
  request,
}) => {
  for (const path of ["/nonexistent-page", "/deep/nonexistent-page"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain("Nothing here.");
  }
});

test("caches hashed assets for good", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const asset = html.match(/\/assets\/[^"]+\.js/)?.[0];
  expect(asset).toBeDefined();
  const response = await request.get(asset!);
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe(ASSET_CACHE);
});

test("pages live at their trailing-slash URLs", async ({ request }) => {
  for (const [from, to] of [
    ["/index.html", "/"],
    ["/budget", "/budget/"],
  ]) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), from).toBe(307);
    const location = response.headers()["location"]!;
    expect(new URL(location, "http://x").pathname, from).toBe(to);
  }
  expect((await request.get("/budget/")).status()).toBe(200);
});

test("robots.txt disallows everything", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("Disallow: /");
});

test("doesn't serve _headers itself", async ({ request }) => {
  expect((await request.get("/_headers")).status()).toBe(404);
});
