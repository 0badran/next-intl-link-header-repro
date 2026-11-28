import {defineRouting} from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['en', 'ar', 'fr'],
  defaultLocale: 'en',
  localePrefix: 'always'

  // `alternateLinks` defaults to `true`, which makes the next-intl proxy add a
  // `Link` response header with one `rel="alternate"; hreflang="…"` entry per
  // locale. With `cacheComponents: true` those entries pile up in the cached
  // response headers on every background revalidation.
  //
  // Fix: `alternateLinks: false`
});
