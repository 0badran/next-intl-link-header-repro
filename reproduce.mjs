// Requests the same page repeatedly and reports how many `hreflang` alternates
// the `Link` response header carries on each round.
const base = process.env.BASE_URL || 'http://127.0.0.1:3003';
const pathname = process.env.PATHNAME || '/en';
const rounds = Number(process.env.ROUNDS || 15);
const waitMs = Number(process.env.WAIT_MS || 2000);

const count = (header) => (header ? (header.match(/hreflang=/g) || []).length : 0);

for (let i = 1; i <= rounds; i++) {
  const res = await fetch(base + pathname, {redirect: 'manual'});
  const html = await res.text();
  const link = res.headers.get('link') || '';
  const renderedAt = (html.match(/id="rendered-at">(\d+)</) || [])[1] || '-';
  console.log(
    `#${String(i).padStart(2)} status=${res.status} linkBytes=${Buffer.byteLength(link)} ` +
      `hreflangEntries=${count(link)} cache=${res.headers.get('x-nextjs-cache') || '-'} ` +
      `renderedAt=${renderedAt}`
  );
  if (i < rounds) await new Promise((r) => setTimeout(r, waitMs));
}
