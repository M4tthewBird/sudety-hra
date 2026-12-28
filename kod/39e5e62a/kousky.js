/** Dlouha prace po kouscich: generator dostane par milisekund, pak se pusti ke slovu obraz, a tak dokola. Bez toho se obraz pri prvnim padaku, skutru nebo aute na pul az cele vteriny zastavil. */
export const pauza = () => new Promise((r) => setTimeout(r, 0));
export async function kousky(g, ms = 6) { for (;;) { const t = performance.now(); let r; do { r = g.next(); if (r.done) return r.value; } while (performance.now() - t < ms); await pauza(); } }
