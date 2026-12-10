/**
 * Headers every response carries, whether the Worker answers it or the static
 * assets do. scripts/postbuild.ts writes them into `_headers` too, for any
 * asset Cloudflare serves without the Worker.
 *
 * The site is unlisted: nothing links to it and it asks search engines not to
 * index it, locked or not. Flip `INDEXABLE` when that changes.
 */
export const INDEXABLE = false;

export const SAFETY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  // No script-src or style-src: React Router writes inline scripts into each
  // page.
  "Content-Security-Policy":
    "frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  "X-Frame-Options": "DENY",
  // Without includeSubDomains: this is v2.empyreangate.org, and the HSTS
  // policy for the rest of empyreangate.org belongs to that site.
  "Strict-Transport-Security": "max-age=63072000",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  ...(INDEXABLE ? {} : { "X-Robots-Tag": "noindex, nofollow" }),
};

/*
 * No year-long immutable Cache-Control for /assets/, even though Vite names
 * those files by content hash: it would land on the 404 for a missing file
 * too. Right after a deploy, a fresh page can ask for a new asset before it's
 * served everywhere, and the browser would keep that 404 for a year. The
 * default (max-age=0, must-revalidate, plus an ETag) costs a 304 per asset per
 * visit. (From ssg-base 18c40d7.)
 */

/** robots.txt while the site is unlisted: crawl nothing. */
export const UNLISTED_ROBOTS = `User-agent: *
Disallow: /
`;
