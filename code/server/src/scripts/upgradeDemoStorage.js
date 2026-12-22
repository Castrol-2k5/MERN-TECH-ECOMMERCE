// Preview by default. Only upgrade unchanged, color-only demo configurations.
// Existing SKU IDs and stock are retained. New configurations start without stock.
import mongoose from 'mongoose';
import { env } from '../config/environment.js';
import { Product } from '../modules/products/product.model.js';
import catalog from './seed/storefront-catalog.json' with { type: 'json' };
import { addStorageVariants } from './seed/storageVariants.js';
import { slugify } from '../utils/slugify.js';

const apply = process.argv.includes('--apply');
try {
  await mongoose.connect(env.MONGODB_URI, { autoIndex: false, serverSelectionTimeoutMS: 10000 });
  for (const item of catalog.filter(row => row.attributes.storage)) {
    const p = await Product.findOne({ slug: item.slug, name: item.name, isActive: true }).lean();
    if (!p || p.options.some(o => o.name !== 'Màu sắc')) continue;
    const codes = item.colors.length
      ? item.colors.map(c => item.code + '-' + slugify(c).toUpperCase()) : [item.code];
    if (p.skus.length !== codes.length || !p.skus.every((sku, i) =>
      sku.sku === codes[i] && sku.isActive && sku.price === item.price && sku.salePrice === item.salePrice &&
      sku.optionValues.length === (item.colors.length ? 1 : 0) &&
      sku.optionValues[0]?.value === item.colors[i])) continue;
    if (!p.attributes.some(a => a.key === 'storage' && a.value === item.attributes.storage)) continue;
    const original = { _id: p._id, updatedAt: p.updatedAt, name: item.name, 'options.name': { $nin: ['Bộ nhớ trong', 'Dung lượng SSD'] } };
    addStorageVariants(p, () => new mongoose.Types.ObjectId());
    const added = p.skus.slice(codes.length);
    if (!added.length) continue;
    for (const sku of added) sku.costPrice = Math.round((sku.salePrice || sku.price) * 0.8 / 10000) * 10000;
    console.log(apply ? 'Updating' : 'Preview', item.slug, '+', added.length);
    if (apply) {
      const result = await Product.updateOne(original, {
        $set: { name: p.name, options: p.options, skus: p.skus }, $inc: { __v: 1 }
      }, { runValidators: true });
      if (!result.modifiedCount) console.warn('Skipped concurrent change', item.slug);
    }
  }
} finally {
  await mongoose.disconnect();
}
