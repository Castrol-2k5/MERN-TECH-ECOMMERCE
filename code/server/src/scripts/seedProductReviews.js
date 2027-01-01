import mongoose from 'mongoose';
import { env } from '../config/environment.js';
import { Product } from '../modules/products/product.model.js';
import { ProductReview } from '../modules/reviews/productReview.model.js';
import { seedProductReviews } from './seed/productReviews.js';

if (env.NODE_ENV !== 'development' || !['localhost', '127.0.0.1'].includes(new URL(env.MONGODB_URI).hostname)) {
  throw new Error('Chỉ thêm đánh giá mẫu vào MongoDB local ở môi trường development.');
}
try {
  await mongoose.connect(env.MONGODB_URI, { autoIndex: false });
  const products = await Product.find({ isActive: true }).select('name').lean();
  await ProductReview.createIndexes();
  await seedProductReviews(products);
  const filter = { isDemo: true, productId: { $in: products.map(p => p._id) } };
  const ids = await ProductReview.distinct('productId', filter);
  console.log(await ProductReview.countDocuments(filter), 'samples for', ids.length, '/', products.length, 'active products');
} finally {
  await mongoose.disconnect();
}
