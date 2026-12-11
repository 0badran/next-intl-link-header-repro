# next-intl `Link` header grows until nginx returns 502

**Reproduction setup:** The script requests `http://localhost:8080/en`. Run Next.js on port 3003 and configure a reverse proxy on port 8080 forwarding to port 3003 before running `npm run repro`. Starting Next.js on 3003 alone is not sufficient. The measurements below used the earlier direct-to-3003 setup and have not been reverified with the current script.

Minimal reproduction of the bug behind Safe Health's `502 upstream sent too big header` errors.

With `cacheComponents: true`, every background revalidation of a prerendered page appends another copy of the `Link` response header that next-intl's proxy sets for hreflang alternates. After enough revalidations the header outgrows nginx's `proxy_buffer_size` (16 KB in the affected deployment) and nginx rejects the response with `upstream sent too big header while reading response header from upstream`.

- Upstream issue: [vercel/next.js#94945](https://github.com/vercel/next.js/issues/94945)
- Fix merged into canary: [vercel/next.js#100960](https://github.com/vercel/next.js/pull/100960) (2026-11-06)
- Not in 16.4.6, which is the current stable at the time of writing.

## Versions

- next 16.4.6
- next-intl 4.14.9
- react 19.3.0
- Node 22

## What it takes to trigger

Three things together:

1. **next-intl proxy with `alternateLinks` on** (the default). It sets `Link` with `rel="alternate"; hreflang="…"` for every locale — four entries here (`en`, `ar`, `fr`, `x-default`).
2. **`cacheComponents: true`** and a prerendered route whose cached content revalidates (`"use cache"` + `cacheLife` in `src/app/[locale]/locale-home.tsx`).
3. **A React-emitted preload `Link` in the same response** — here the `next/font` preloads in `src/app/[locale]/layout.tsx`. Drop the fonts and the header stays at four entries; an `<img fetchPriority="high">` has the same effect.

The short `cacheLife({revalidate: 1})` is only there to make the reproduction finish in seconds. Safe Health keeps the default (revalidate 900s) and reaches the same state after a few hours.

## Reproduce

```bash
npm ci
npm run build
npm start -- -p 3003     # in one terminal
npm run repro            # in another
```

`reproduce.mjs` requests `/en` once every two seconds and prints the size of the `Link` header plus how many `hreflang` entries it carries.

Measured on 2026-11-28, 12 rounds:

```
# 1 linkBytes=489  hreflangEntries=4
# 2 linkBytes=733  hreflangEntries=8
# 3 linkBytes=977  hreflangEntries=12
# 4 linkBytes=1221 hreflangEntries=16
...
#12 linkBytes=3173 hreflangEntries=48
```

One more copy of the four alternates per revalidation. A grown header looks like this:

```
link: <http://127.0.0.1:3003/en>; rel="alternate"; hreflang="en", <http://127.0.0.1:3003/ar>; rel="alternate"; hreflang="ar", <http://127.0.0.1:3003/fr>; rel="alternate"; hreflang="fr", <http://127.0.0.1:3003/>; rel="alternate"; hreflang="x-default",
      <http://127.0.0.1:3003/en>; rel="alternate"; hreflang="en", … (same four again, and again)
```

## Fix

```ts
// src/i18n/routing.ts
export const routing = defineRouting({
  locales: ['en', 'ar', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'always',
  alternateLinks: false
});
```

Verified with the same script: the header stays at 0 `hreflang` entries and 304 bytes across revalidations.

`alternateLinks` only controls this HTTP header; next-intl does not write hreflang tags into the HTML. If the app renders `<link rel="alternate" hreflang="…">` itself (Safe Health does, in its own SEO helper), turning the header off loses nothing for crawlers.

## How big is the problem in practice

One copy is ~244 bytes with `127.0.0.1` URLs, ~520 bytes with a real domain. At the default 900 s `cacheLife`, roughly 34 revalidations — about 8.5 hours — push the header past 16 KB. The Safe Health deployment had reached ~32 KB (124 `hreflang` entries, 31 copies) before it was fixed.

## Files

- `src/i18n/routing.ts` — next-intl routing; the switch that causes the bug is here
- `src/i18n/request.ts` — request config, locale from `next/root-params`
- `src/proxy.ts` — next-intl proxy (middleware in Next.js 16)
- `src/app/[locale]/layout.tsx` — prerendered shell with `next/font` preloads
- `src/app/[locale]/page.tsx` — awaits `params`, renders the cached component
- `src/app/[locale]/locale-home.tsx` — `"use cache"` + `cacheLife`, translated content
- `next.config.ts` — `cacheComponents: true` + next-intl plugin
- `reproduce.mjs` — the measurement script
