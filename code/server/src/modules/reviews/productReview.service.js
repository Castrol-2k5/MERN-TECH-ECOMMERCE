import { ProductReview } from './productReview.model.js';
import { Order, ORDER_STATUS } from '../orders/order.model.js';
import { OrderQueryService } from '../orders/orderQuery.service.js';
import { Product } from '../products/product.model.js';
import { USER_ROLES } from '../users/user.model.js';
import { AppError } from '../../utils/appError.js';

async function activeProduct(productId) {
  const product = await Product.exists({ _id: productId, isActive: true });
  if (!product) throw new AppError('Không tìm thấy sản phẩm.', 404, 'PRODUCT_NOT_FOUND');
  return product._id;
}

async function eligibleOrder(productId, customerId, orderId) {
  const owner = await OrderQueryService.buildCustomerOwnershipFilter(customerId);
  return Order.exists({
    ...owner,
    ...(orderId ? { _id: orderId } : {}),
    orderStatus: { $in: [ORDER_STATUS.COMPLETED, ORDER_STATUS.PARTIALLY_RETURNED] },
    'items.productId': productId,
    // Quantity and returns must refer to the same line, even with multiple SKUs.
    $expr: { $anyElementTrue: [{ $map: {
      input: '$items', as: 'item',
      in: { $and: [
        { $eq: ['$$item.productId', productId] },
        { $gt: ['$$item.quantity', { $ifNull: ['$$item.returnedQuantity', 0] }] }
      ] }
    } }] }
  });
}

export async function saveProductReview(id, customerId, { rating, comment, orderId }, edit) {
  const productId = await activeProduct(id);
  const order = await eligibleOrder(productId, customerId, orderId);
  if (!order) throw new AppError('Bạn cần hoàn tất đơn mua sản phẩm này và chưa trả hết hàng.', 403, 'PURCHASE_REQUIRED');
  const owner = { productId, customerId, isDemo: false };
  const fields = { orderId: order._id, rating, comment };
  if (edit) {
    const result = await ProductReview.updateOne(owner, { $set: fields }, { runValidators: true });
    if (!result.matchedCount) throw new AppError('Bạn chưa đánh giá sản phẩm này.', 404, 'REVIEW_NOT_FOUND');
    return;
  }
  try {
    await ProductReview.create({ ...owner, ...fields });
  } catch (err) {
    if (err.code !== 11000) throw err;
    throw new AppError('Bạn đã đánh giá sản phẩm này. Hãy chỉnh sửa đánh giá hiện có.', 409, 'REVIEW_ALREADY_EXISTS');
  }
}

export async function listProductReviews(id, user, { rating, page = 1 }) {
  const productId = await activeProduct(id);
  const customerId = user?.role === USER_ROLES.CUSTOMER ? user.id : null;
  const [groups, order, mine] = await Promise.all([
    ProductReview.aggregate([
      { $match: { productId, ...(process.env.NODE_ENV === 'production' ? { isDemo: false } : {}) } },
      { $group: { _id: { isDemo: '$isDemo', rating: '$rating' }, count: { $sum: 1 } } }
    ]),
    customerId && eligibleOrder(productId, customerId),
    customerId && ProductReview.findOne({ productId, customerId }).select('rating comment').lean()
  ]);
  // Samples are only a development fallback, never part of real customer scores.
  const isDemo = groups.length > 0 && groups.every(g => g._id.isDemo);
  const counts = [0, 0, 0, 0, 0];
  for (const group of groups) {
    if (group._id.isDemo === isDemo) counts[group._id.rating - 1] = group.count;
  }
  const totalReviews = counts.reduce((sum, n) => sum + n, 0);
  const score = counts.reduce((sum, n, i) => sum + n * (i + 1), 0);
  const limit = 5;
  const rows = await ProductReview.find({ productId, isDemo, ...(rating ? { rating } : {}) })
    .select('customerId rating comment createdAt')
    .populate('customerId', 'fullName')
    .sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean();
  return {
    summary: { totalReviews, avgRating: totalReviews ? Number((score / totalReviews).toFixed(1)) : 0, counts, isDemo },
    page, totalPages: Math.ceil((rating ? counts[rating - 1] : totalReviews) / limit),
    canReview: Boolean(order), mine,
    reviews: rows.map(({ _id, customerId: author, rating, comment, createdAt }) => ({
      _id, rating, comment, createdAt,
      customerName: isDemo ? 'Khách mẫu' : author?.fullName?.trim() || 'Khách hàng'
    }))
  };
}
