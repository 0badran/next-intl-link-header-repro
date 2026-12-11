// Requests the same page repeatedly and reports how many `hreflang` alternates
// the `Link` response header carries on each round.
const base = 'http://localhost:8080';
const pathname = '/en';
const rounds = 15;
const waitMs = 2000;

const count = (header) => (header ? (header.match(/hreflang=/g) || []).length : 0);

for (let i = 1; i <= rounds; i++) {
  const res = await fetch(base + pathname, {redirect: 'manual'});
  const html = await res.text();
  const link = res.headers.get('link') || '';
  const linkBytes = Buffer.byteLength(link);
  const renderedAt = (html.match(/id="rendered-at">(\d+)</) || [])[1] || '-';
  console.log(
    `#${String(i).padStart(2)} status=${res.status} linkBytes=${linkBytes} ` +
      `hreflangEntries=${count(link)} cache=${res.headers.get('x-nextjs-cache') || '-'} ` +
      `renderedAt=${renderedAt}`
  );
  if (i < rounds) await new Promise((r) => setTimeout(r, waitMs));
}
