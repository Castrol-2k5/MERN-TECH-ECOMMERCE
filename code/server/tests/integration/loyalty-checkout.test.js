import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import app from '../../src/app.js';
import { Branch } from '../../src/modules/branches/branch.model.js';
import { Category } from '../../src/modules/categories/category.model.js';
import { BranchInventory } from '../../src/modules/inventory/inventory.model.js';
import { LoyaltyService } from '../../src/modules/loyalty/loyalty.service.js';
import { Order } from '../../src/modules/orders/order.model.js';
import { Product } from '../../src/modules/products/product.model.js';
import { Promotion, PromotionRedemption } from '../../src/modules/promotions/promotion.model.js';
import { PromotionService } from '../../src/modules/promotions/promotion.service.js';
import { getLineRefund } from '../../src/modules/orders/orderPricing.js';
import { User, USER_ROLES } from '../../src/modules/users/user.model.js';
import { generateAccessToken } from '../../src/utils/token.js';

const token = (user) => `Bearer ${generateAccessToken({ id: user.id })}`;
let mongo;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('applies a redeemed reward only to its owner at checkout and restores the voucher after cancellation', async () => {
  const [member, other, admin] = await User.create([
    { fullName: 'Chủ phiếu', email: 'owner@example.com', phone: '0900123001', passwordHash: 'TestPassword@92' },
    { fullName: 'Khách khác', email: 'other@example.com', phone: '0900123002', passwordHash: 'TestPassword@92' },
    { fullName: 'Quản trị TechOne', email: 'admin@example.com', phone: '0900123003', passwordHash: 'TestPassword@92', role: USER_ROLES.SUPER_ADMIN }
  ]);
  const branch = await Branch.create({
    name: 'Chi nhánh Hà Nội', branchCode: 'HN-TEST', address: 'Hà Nội', phone: '0900123004',
    location: { type: 'Point', coordinates: [105.8342, 21.0278] }
  });
  const category = await Category.create({ name: 'Bộ sạc', slug: 'bo-sac' });
  const product = await Product.create({
    name: 'Sạc nhanh', slug: 'sac-nhanh', brand: 'TechOne', categoryId: category._id,
    isSerialManaged: false, skus: [{ sku: 'USB-C-20W', price: 100000, isActive: true }]
  });
  const sku = product.skus[0];
  await BranchInventory.create({ branchId: branch._id, productId: product._id, productSkuId: sku._id, quantity: 3 });

  const administrator = { id: admin.id, role: admin.role, fullName: admin.fullName };
  await LoyaltyService.updateProgram({ enabled: true, spendPerPoint: 10000, minOrderAmount: 0 }, administrator);
  const completed = await Order.create({
    orderCode: 'ORD-EARN-REWARD', orderType: 'POS_STORE', customerId: member._id, branchId: branch._id,
    items: [{ productId: product._id, productSkuId: sku._id, productName: product.name, sku: sku.sku,
      quantity: 1, unitPrice: 100000, subtotal: 100000 }],
    totalAmount: 100000, paymentMethod: 'CASH', paymentStatus: 'PAID', orderStatus: 'COMPLETED'
  });
  await LoyaltyService.syncOrder(completed);
  const reward = await LoyaltyService.saveReward(null, {
    name: 'Phiếu 20.000 đ', pointsCost: 8, discountAmount: 20000, minOrderAmount: 100000,
    validityDays: 30, enabled: true
  }, administrator);
  const { voucherCode } = await LoyaltyService.redeem(member.id, { rewardId: String(reward._id), requestId: randomUUID() });

  const checkout = (user) => request(app).post('/api/v1/orders/b2c/checkout').set('Authorization', token(user)).send({
    branchId: branch.id, items: [{ productId: product.id, productSkuId: String(sku._id), quantity: 1 }],
    shippingAddress: { fullName: user.fullName, phone: user.phone, address: 'Số 20 Hàng Bông, Hà Nội' },
    couponCode: voucherCode, paymentMethod: 'CASH', fulfillmentMethod: 'DELIVERY'
  });

  const wrongOwner = await checkout(other);
  expect(wrongOwner.status).toBe(400);
  expect(wrongOwner.body.errorCode).toBe('COUPON_NOT_APPLICABLE');
  expect((await BranchInventory.findOne({ branchId: branch._id, productSkuId: sku._id })).quantity).toBe(3);

  const placed = await checkout(member);
  expect(placed.status).toBe(201);
  const order = placed.body.data.order;
  expect(order).toMatchObject({ totalAmount: 80000, discountAmount: 20000, promotion: { code: voucherCode } });
  expect((await PromotionRedemption.findOne({ orderId: order._id })).status).toBe('RESERVED');
  const reservedWallet = await LoyaltyService.getWallet(member.id, { page: 1, limit: 12 });
  expect(reservedWallet.entries[0].voucherStatus).toBe('RESERVED_OR_USED');
  expect((await checkout(member)).status).toBe(400);

  const cancelled = await request(app).patch(`/api/v1/orders/${order._id}/cancel`)
    .set('Authorization', token(admin)).send({ reason: 'Khách đổi thời gian nhận hàng' });
  expect(cancelled.status).toBe(200);
  expect((await PromotionRedemption.findOne({ orderId: order._id })).status).toBe('RELEASED');
  expect((await LoyaltyService.getWallet(member.id, { page: 1, limit: 12 })).entries[0].voucherStatus).toBe('AVAILABLE');
  const automatic = await Promotion.create({
    name: 'Giảm 3%', trigger: 'AUTOMATIC', status: 'ACTIVE', discountType: 'PERCENT', discountValue: 3,
    startsAt: new Date(Date.now() - 60000), endsAt: new Date(Date.now() + 60000),
    minOrderAmount: 100000, categoryIds: [category._id], maxUses: 1
  });
  const preview = await request(app).post('/api/v1/promotions/quote').set('Authorization', token(member)).send({
    branchId: branch.id, items: [{ productId: product.id, productSkuId: String(sku._id), quantity: 1 }],
    couponCode: voucherCode
  });
  expect(preview.body.data.quote).toMatchObject({
    totalAmount: 77000, discountAmount: 23000, couponMessage: null, lineDiscounts: [23000],
    applied: { trigger: 'AUTOMATIC', reward: { code: voucherCode, amount: 20000 } }
  });
  expect(preview.body.data.quote.applied.reward).not.toHaveProperty('promotionId');
  expect((await checkout(other)).status).toBe(400);
  const stacked = await checkout(member);
  expect(stacked.status).toBe(201);
  const combined = stacked.body.data.order;
  expect(combined).toMatchObject({
    totalAmount: 77000, discountAmount: 23000, items: [{ promotionDiscountAmount: 23000 }],
    promotion: { amount: 23000, reward: { code: voucherCode, amount: 20000 } }
  });
  expect(getLineRefund(combined, combined.items[0], 1)).toBe(77000);
  const voucher = await Promotion.findOne({ code: voucherCode });
  const offers = [[automatic.id, 3000], [voucher.id, 20000]];
  expect((await checkout(member)).status).toBe(400);
  for (const [id, amount] of offers) {
    expect((await Promotion.findById(id)).usedCount).toBe(1);
    const usage = await PromotionService.usage(id, { page: 1, limit: 10 });
    expect(usage.redemptions.find(row => row.status === 'RESERVED').amount).toBe(amount);
    expect(usage.totals.find(row => row._id === 'RESERVED').amount).toBe(amount);
  }
  const cancelStack = await request(app).patch(`/api/v1/orders/${combined._id}/cancel`)
    .set('Authorization', token(admin)).send({ reason: 'Khách đổi ngày nhận hàng' });
  expect(cancelStack.status).toBe(200);
  for (const [id] of offers) expect((await Promotion.findById(id)).usedCount).toBe(0);
  expect((await LoyaltyService.getWallet(member.id, { page: 1, limit: 12 })).entries[0].voucherStatus).toBe('AVAILABLE');
});
