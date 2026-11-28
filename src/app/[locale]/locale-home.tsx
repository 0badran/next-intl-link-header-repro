import {getTranslations} from 'next-intl/server';
import {cacheLife} from 'next/cache';

// Revalidated in the background every second so the reproduction finishes in a
// few seconds. Safe Health keeps the default cacheLife (revalidate 900s) and
// hits the same problem after enough background revalidations.
export async function LocaleHome({locale}: {locale: string}) {
  'use cache';
  cacheLife({revalidate: 1, expire: 3600});

  const t = await getTranslations({locale, namespace: 'Home'});

  return (
    <main className="p-16">
      <h1 className="text-3xl font-semibold">{t('title')}</h1>
      <p className="mt-4">{t('body')}</p>
      <p id="rendered-at">{Date.now()}</p>
    </main>
  );
}
