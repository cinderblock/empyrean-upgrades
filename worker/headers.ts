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

/** `/assets/*`: Vite names these files by content hash, so they never change. */
export const ASSET_CACHE = "public, max-age=31536000, immutable";

/** robots.txt while the site is unlisted: crawl nothing. */
export const UNLISTED_ROBOTS = `User-agent: *
Disallow: /
`;
