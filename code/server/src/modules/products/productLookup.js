import { Product } from './product.model.js';

export async function productsById(items) {
  const products = await Product.find({ _id: { $in: items.map((item) => item.productId) } }).lean();
  return new Map(products.map((product) => [String(product._id), product]));
}
