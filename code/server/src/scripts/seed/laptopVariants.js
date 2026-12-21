// These two demo models offer both finishes at each RAM tier.
const variants = {
  'macbook-pro-16-m3-max': [
    ['MBP16-M3MAX-36GB-BLK', '36GB', 'Space Black'],
    ['MBP16-M3MAX-48GB-SLV', '48GB', 'Silver']
  ],
  'laptop-dell-xps-13-9340': [
    ['DELL-XPS13-16GB-GRA', '16GB', 'Graphite'],
    ['DELL-XPS13-32GB-PLT', '32GB', 'Platinum']
  ]
};

export function additionalLaptopSkus(product, oid) {
  const findBy = (name, value) => product.skus.find((s) =>
    s.optionValues.some((option) => option.optionName === name && option.value === value)
  );
  return (variants[product.slug] ?? [])
    .filter(([code]) => !product.skus.some((s) => s.sku === code))
    .map(([sku, ram, color]) => {
      const { price, salePrice, costPrice } = findBy('Dung lượng RAM', ram);
      const { images } = findBy('Màu sắc', color);
      return {
        _id: oid(), sku, price, salePrice, costPrice, images, isActive: true, isDefault: false,
        optionValues: [
          { optionName: 'Dung lượng RAM', value: ram },
          { optionName: 'Màu sắc', value: color }
        ]
      };
    });
}
