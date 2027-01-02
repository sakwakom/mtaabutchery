import { readStoreAsync } from '../lib/store.js';
import { fuzzyScore, isCategoryVisible, nonNilArray } from '../lib/domain.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const q = String(parsedUrl.searchParams.get('q') || '').trim().slice(0, 120);

  const store = await readStoreAsync();
  if (!store.ok) return res.status(503).json({ error: store.error });
  const d = store.data;
  const nowMs = Date.now();
  const commerceEnabled = d.settings?.commerceEnabled !== false;

  const visibleCats = nonNilArray(d.categories).filter((c) => isCategoryVisible(c, d.products, nowMs));
  const catMap = new Map(visibleCats.map((c) => [c.id, c]));

  const scored = nonNilArray(d.products)
    .filter((p) => p && !p.archived && (!p.categoryId || catMap.has(p.categoryId) || d.categories.some((c) => c.id === p.categoryId && !c.archived && !c.promoOnly)))
    .map((p) => {
      const cat = catMap.get(p.categoryId);
      const score = fuzzyScore(p, q, cat?.name || '');
      return { p, cat, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.p.sortOrder ?? 0) - (b.p.sortOrder ?? 0))
    .slice(0, 40)
    .map(({ p, cat }) => ({
      id: p.id,
      slug: p.slug || p.id,
      name: p.name,
      variantLabel: p.variantLabel || '',
      groupKey: p.groupKey || '',
      categoryId: p.categoryId,
      categoryName: cat?.name || 'Fresh Cut',
      tag: p.tag || '',
      unit: p.unit || 'per kg',
      priceMinor: commerceEnabled ? p.priceMinor : null,
      offerPriceMinor: commerceEnabled ? p.offerPriceMinor : null,
      onOffer: commerceEnabled ? Boolean(p.onOffer) : false,
      currency: p.currency || 'KES',
      imageUrl: p.imageUrl || '',
      primaryMediaId: p.primaryMediaId || null
    }));

  res.setHeader('Cache-Control', 'public, max-age=15');
  return res.status(200).json({ query: q, results: nonNilArray(scored) });
}
