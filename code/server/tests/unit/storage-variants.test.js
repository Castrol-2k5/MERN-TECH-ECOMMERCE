import { buildCatalog } from '../../src/scripts/seed/01-master.seed.js';

test('iPhone Air has every storage/color pair and retains the original default SKU', () => {
  const categories = new Proxy({}, { get: () => ({ _id: 'demo' }) });
  const air = buildCatalog(categories).find(p => p.slug === 'apple-iphone-air-256gb');
  expect(air.skus.filter(s => s.isDefault).map(s => s.sku)).toEqual(['IPAIR-DEN-KHONG-GIAN']);
  expect(new Set(air.skus.map(s => s.sku)).size).toBe(9);
  const colors = air.options.find(o => o.name === 'Màu sắc').values;
  for (const color of colors) {
    const matches = air.skus.filter(s => s.optionValues.some(o => o.value === color));
    expect(matches.map(s => s.optionValues.find(o => o.optionName === 'Bộ nhớ trong').value))
      .toEqual(['256GB', '512GB', '1TB']);
    expect(matches.every(s => s.images[0] === matches[0].images[0])).toBe(true);
    expect(new Set(matches.map(s => s.salePrice)).size).toBe(3);
  }
});
