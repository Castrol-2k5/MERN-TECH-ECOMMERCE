import catalog from './storefront-catalog.json' with { type: 'json' };
import { slugify } from '../../utils/slugify.js';

// Demo prices in VND. The first images are the color thumbnails, in option order.
export function buildStorefrontProducts(categories, oid) {
  return catalog.map(({ category, code, price, salePrice, attributes, colors, ...product }) => ({
    ...product,
    categoryId: categories[category]._id,
    isActive: true,
    isSerialManaged: category !== 'catGamingGear',
    attributes: Object.entries(attributes).map(([key, value]) => ({ key, value })),
    options: colors.length ? [{ name: 'Màu sắc', displayType: 'color_picker', values: colors }] : [],
    skus: (colors.length ? colors : [null]).map((color, index) => ({
      _id: oid(),
      sku: color ? `${code}-${slugify(color).toUpperCase()}` : code,
      price,
      salePrice,
      images: [product.images[index]],
      optionValues: color ? [{ optionName: 'Màu sắc', value: color }] : [],
      isDefault: index === 0,
      isActive: true
    }))
  }));
}
