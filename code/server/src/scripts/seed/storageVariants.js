// Demo configurations and price deltas in VND. Keep original SKU codes for
// existing purchases, inventory and serial references.
export function addStorageVariants(product, oid) {
  const storage = product.attributes.find(attr => attr.key === 'storage')?.value;
  const base = storage?.match(/^(128GB|256GB|512GB)(?: SSD.*)?$/)?.[1];
  if (!base || !product.isActive) return;
  const name = storage.includes('SSD') ? 'Dung lượng SSD' : 'Bộ nhớ trong';
  const option = product.options.find(o => o.name === name);
  if (option && (option.values.length !== 1 || option.values[0] !== base)) return;
  product.name = product.name.replace(new RegExp('(?:/| )' + base + '(?= |$)'), '');
  const tiers = {
    '128GB': [['256GB', 2000000]],
    '256GB': [['512GB', 3000000]],
    '512GB': [['1TB', 4000000]]
  }[base];
  if (product.slug === 'apple-iphone-air-256gb') tiers.push(['1TB', 7000000]);
  const values = [base, ...tiers.map(([value]) => value)];
  if (option) option.values = values;
  else product.options.unshift({ name, displayType: 'button', values });

  const originals = [...product.skus];
  for (const sku of originals) {
    const others = sku.optionValues.filter(v => v.optionName !== name);
    sku.optionValues = [{ optionName: name, value: base }, ...others];
    for (const [value, extra] of tiers) {
      const variant = {
        ...sku, _id: oid(), sku: sku.sku + '-' + value, isDefault: false,
        price: sku.price + extra,
        salePrice: sku.salePrice ? sku.salePrice + extra : sku.salePrice,
        optionValues: [{ optionName: name, value }, ...others]
      };
      delete variant.costPrice; // calculated from the new price by buildCatalog
      product.skus.push(variant);
    }
  }
}
