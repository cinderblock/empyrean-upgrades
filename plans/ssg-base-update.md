# Site: bring it up to date with ssg-base

## Goal

Merge cinderblock/ssg-base master `c1faa1f`, then `18c40d7`, into this site, adopting what fits
and skipping or adapting what clashes with the site's own setup (the password
Worker, the explicit prerender list, CRLF, its CI and its hosting). Asked for by
Cameron on 2026-12-10 (via the ssg-base fan-out thread).

## Environment

- Worktree `C:\Users\camer\.t3\worktrees\Empyrean Upgrades\ssg-base-update-a193ac6326a83ca9`,
  branch `ssg-base-update`, from local `master` (`ff21290`). Host: noook.
- Template: remote `template`; the site last merged it at `c4a7a08`
  (`14a45e3`, "Merge ssg-base: the site starts from cinderblock/ssg-base").
  This update is a real `git merge template/master`, so the next one starts
  from `18c40d7` (merged from the local ssg-base checkout before it was
  pushed; same commit once it is).
- Template plans read: `plans/template-modernization.md`,
  `plans/image-optimisation.md`, `plans/workers-static-assets.md` in the
  ssg-base checkout (not copied here: they are the template's).
- Repo is **public**: nothing business-related goes in.

## Is the site built from ssg-base?

Yes. The `template` remote is ssg-base, and the history contains ssg-base's
commits up to `c4a7a08` through merge `14a45e3`.

## Hosting today

Already **Cloudflare Workers static assets**, with a Worker script (the
password lock, feedback Durable Object, visits), deployed by **Workers Builds**
from `master` (README "Deployment"). ops provisions the worker and domain in
`cloudflare/config/projects/empyreangate.yaml`:

```yaml
- domain: v2.empyreangate.org
  worker:
    name: empyreangate-v2
    external: true
    provision: true
```

So there is **no Pages-to-Workers cutover**: no ops diff and no dashboard
steps are needed. Workers Builds settings (dashboard, not ops) stay as they
are except possibly `BUN_VERSION` (see "Merge safety").

## Decisions (🤖 unless marked)

Each template change, and what this site does with it.

### Template modernisation

- **Real 404 (`404.html`, 404 status)**: _adapt._ The site already had it
  (postbuild copied `404/index.html` to `404.html`). Now the template's way:
  `buildEnd` in `react-router.config.ts` moves it, and the copy leaves
  `scripts/postbuild.ts`. The prerender list stays explicit for `/plans/:id`
  (from `CATEGORY_IDS`), but takes `getStaticPaths()` for the static routes.
- **`scripts/check-build.ts` after the build**: _adopt_, run after
  `postbuild.ts` (`bun run build`).
- **CI checks only**: _adopt the updates_ to the site's own `ci.yml` (it
  already deployed nothing): `actions/checkout@v7`, the Playwright report
  uploaded on failure, the `hosting` project. Keeps the site's unit tests.
- **oxfmt**: _adopt the new version_ (0.57 → latest). Keeps the site's
  `.oxfmtrc.json` (CRLF).
- **Current dependency versions**: _adopt_ (`bun update`, majors included, as
  the template did).
- **`.gitattributes` `* text=auto eol=lf`**: _skip._ The site checks out CRLF
  everywhere and pins oxfmt to CRLF (`efd4101`), deliberately, so files are
  CRLF on Windows. Both keep LF in git; switching would only churn every
  working tree.
- **Route types (`Route.MetaFunction` from `./+types/...`)**: _adopt_ in all
  four routes (the template did it in its 404 route).
- **`resolve.tsconfigPaths` in Vite**: _adopt_; the `~/*` alias is in
  `tsconfig.json` here too.
- **Icons and social card (`app/site.ts`, `pageMeta`, `scripts/icons.ts`,
  `og.png`, `apple-touch-icon.png`, `favicon-32.png`)**: _skip._ The site has
  its own `app/meta.ts` and `app/content/site.ts`, is unlisted (noindex) and
  locked, so a link preview can't fetch an `og:image` past the lock anyway.
  The template's PNGs are its own logo, not the site's. Worth revisiting when
  the site opens.
- **Template's `plans/*.md`**: _dropped_ from the merge; they describe the
  template, not this site.

### Image optimisation

- **vite-imagetools `?picture`, `<Picture>`, `app/images.d.ts`, the `img` CSS
  rule, and the build's image checks**: _adopt._ The site has **no raster
  images** today (its diagrams are SVG, the demo is canvas, the QR code is
  SVG), so no page changes. The check guards the photos a donor site will
  likely get, and its advice ("use `<Picture>` with a `?picture` import")
  only makes sense with the pipeline in place.
- **The social-card example on the home page**: _skip_ (template demo).
- **`tests/picture.spec.ts`**: _adopt_ the component tests, drop the
  home-page one (no image there).

### Workers static assets

- **`wrangler.jsonc`**: _keep the site's_ (Worker script, lock vars,
  bindings, `run_worker_first`). _Adopt_ the `dev` block (preview port) and a
  current `compatibility_date`.
- **`html_handling: "drop-trailing-slash"`**: _skip for now._ The live site
  uses the default (`auto-trailing-slash`: `/budget` redirects to `/budget/`),
  and links already shared with people use that form. See open question 1.
- **`public/_headers`**: _adapt._ The site writes `_headers` from
  `worker/headers.ts` (one list for the Worker and the assets). The
  template's extra headers (HSTS, Permissions-Policy, COOP, CSP `base-uri` /
  `object-src`) go there.
- **Immutable `/assets/*` caching**: adopted from `c1faa1f`, then _dropped_
  with ssg-base `18c40d7`: a `_headers` rule lands on a missing asset's 404
  too, and right after a deploy a page can ask for an asset that isn't served
  everywhere yet, so the browser would keep that 404 for a year. Assets now
  revalidate (`max-age=0, must-revalidate` + ETag, a 304). The locked path
  had the same problem from before this update (`private, max-age=31536000,
  immutable` on any `/assets/` path, 404s included); it is now `private,
  no-cache` like every locked response.
- **`bun run preview` = `wrangler dev`**: _adopt._ The old `preview:worker`
  becomes `preview` (with the Worker and lock, port in `wrangler.jsonc`), and
  the vite static server the browser tests use becomes `preview:static`.
- **`hosting` Playwright project**: _adapt_ to the site: runs against
  `wrangler dev` with the lock off, and checks the 404 status and page, the
  headers, the asset caching, and that `_headers` isn't served.
- **README Deployment section**: _keep the site's_ (already Workers Builds);
  update the script table and preview instructions.

## Merge safety (master deploys on push)

- Hosting doesn't change (already Workers static assets), so there is no
  cutover to sequence: merging deploys the same Worker, `empyreangate-v2`, by
  the same Workers Builds settings.
- Workers Builds runs `bun install --frozen-lockfile` with
  `BUN_VERSION=1.4.2`. `bun.lock` was rewritten with Bun 1.4.4. Checked:
  `npx bun@1.4.2 install --frozen-lockfile` on a copy of `package.json` +
  `bun.lock` installs and leaves the lock byte-identical. No dashboard change
  needed.
- sharp (for vite-imagetools) ships its Linux binary as an optional package
  (`@img/sharp-linux-x64@0.35.5` is in the lock); no install script.
- `compatibility_date` 2026-10-01 → 2026-12-09: the Worker runs under
  `wrangler dev` (workerd) with it in the `hosting` tests. Flags that turn on
  in between: see Findings.
- Same build command (`bun run build`); it now also runs `check-build.ts`,
  which passes.

## Plan / steps

1. [x] Confirm the site is from ssg-base; find how it deploys.
2. [x] Merge `template/master`, resolving per the decisions above, in one
       merge commit: the template's features, the site's adaptations, and the
       dependency update (the template's side of `package.json`; separate
       commits would leave the merge red, see Findings).
3. [x] Checks: fmt:check, typecheck, build, test:unit (82), Playwright
       (112 pass, 2 skipped as before: chromium, firefox, webkit, hosting).
4. [x] Vite's native-config-loader warning (extensionless imports): own
       commit.
5. [x] Merge ssg-base `18c40d7`: no immutable asset caching (`_headers`, the
       Worker open and locked), its revalidation `hosting` test; checks rerun.
6. [x] Cameron: "merge it. no pr needed" (2026-12-10). Fast-forwarded
       `master` to `2cc0ece` and pushed. CI run 48662995804: success. Live at
       2:31 PM PST (22:31Z): v2.empyreangate.org answers with the new headers
       (HSTS, COOP, Permissions-Policy, CSP `base-uri`/`object-src`).

## Findings / gotchas

- `git merge` warned `template/master is not a valid attribute name:
  .gitattributes:13` while `.gitattributes` held conflict markers (harmless,
  gone once resolved).
- Playwright 1.61 rewrote the JSX in an imported `.tsx` (Picture.tsx) for
  component testing, so `renderToStaticMarkup` failed in `picture.spec.ts`:
  `Objects are not valid as a React child (found: object with keys
  {__pw_type, type, props, key})`. Playwright 1.65 (the update) doesn't.
- wrangler 4.151's workerd refused the new date: `This Worker requires
  compatibility date "2026-12-09", but the newest date supported by this
  server binary is "2026-10-26"`. wrangler 4.172 runs it.
- oxfmt 0.57 → 0.82 reformatted nothing.
- Vite 8.4 warns that `vite.config.ts` imports without extensions won't work
  with `configLoader: 'native'` (a future default). Fixed with `.ts`
  extensions there and in `scripts/feedback-file.ts`
  (`allowImportingTsExtensions`).
- Compatibility flags that turn on between 2026-10-01 and 2026-12-09
  (developers.cloudflare.com/workers/configuration/compatibility-flags):
  `temporal`, `wasm_source_url_support`, `udp_ingress`,
  `nodejs_process_version_24`, `python_shared_standard_library`,
  `cache_option_preserves_cache_control`, `new_module_registry`,
  `pipe_to_backward_propagation`, `enable_request_signal`. The only ones that
  touch this Worker are `new_module_registry` (stricter imports; the Worker
  loads and serves under it in the `hosting` tests) and
  `enable_request_signal` (harmless). It doesn't use `pipeTo` or `require`.

## Open questions

1. Switch to `html_handling: "drop-trailing-slash"` like the template?
   Canonical URLs would lose the trailing slash (`/budget`), saving a redirect
   on every direct load; old `/budget/` links would still work (they'd
   redirect). Recommendation: yes, in a separate change after this merge.

## Things not to do

- Don't change Cloudflare, ops, ssg-base, or the live site.
- Don't push without asking: `master` deploys.
