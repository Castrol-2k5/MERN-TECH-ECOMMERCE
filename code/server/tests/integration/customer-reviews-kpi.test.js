import { ProductReview } from '../../src/modules/reviews/productReview.model.js';
import { seedProductReviews } from '../../src/scripts/seed/productReviews.js';
import request from 'supertest';

import app from '../../src/app.js';
import { setupTestDB } from '../setup.js';
import { User, USER_ROLES } from '../../src/modules/users/user.model.js';
import { Branch } from '../../src/modules/branches/branch.model.js';
import { Category } from '../../src/modules/categories/category.model.js';
import { Product } from '../../src/modules/products/product.model.js';
import {
  Order,
  ORDER_TYPES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS
} from '../../src/modules/orders/order.model.js';

setupTestDB();

describe('Customer Omnichannel Wave 3: Order Reviews & Staff KPI Sync', () => {
  let branch;
  let staffUser;
  let customerUser;
  let staffToken;
  let managerToken;
  let customerToken;
  let otherCustomerToken;
  let completedOnlineOrder;
  let completedPosOrder;
  let pendingOrder;

  beforeEach(async () => {
    branch = await Branch.create({
      branchCode: 'BR-REV-01',
      name: 'Showroom Q1 Review Test',
      address: '10 Lê Lợi, Q1',
      phone: '0901555666',
      location: { type: 'Point', coordinates: [106.7, 10.77] },
      isActive: true
    });

    const cat = await Category.create({ name: 'Phone Test', slug: 'phone-test', isActive: true });
    const prod = await Product.create({
      name: 'iPhone 16 Pro Test',
      slug: 'iphone-16-pro-test',
      categoryId: cat._id,
      brand: 'Apple',
      isActive: true,
      skus: [{ sku: 'IP16P-TEST', price: 28990000, isActive: true }]
    });

    [staffUser, , customerUser] = await User.create([
      {
        fullName: 'Thu Ngân A',
        email: 'staff.rev@techstore.com',
        phone: '0902000111',
        passwordHash: 'Pass@123',
        role: USER_ROLES.STAFF,
        branchId: branch._id,
        isActive: true
      },
      {
        fullName: 'Quản Lý A',
        email: 'manager.rev@techstore.com',
        phone: '0902000222',
        passwordHash: 'Pass@123',
        role: USER_ROLES.BRANCH_MANAGER,
        branchId: branch._id,
        isActive: true
      },
      {
        fullName: 'Khách Đánh Giá',
        email: 'cus.rev@test.com',
        phone: '0909888777',
        passwordHash: 'Pass@123',
        role: USER_ROLES.CUSTOMER,
        isActive: true
      },
      {
        fullName: 'Khách Khác',
        email: 'other.rev@test.com',
        phone: '0901111222',
        passwordHash: 'Pass@123',
        role: USER_ROLES.CUSTOMER,
        isActive: true
      }
    ]);

    const [sRes, mRes, cRes, oRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ identifier: 'staff.rev@techstore.com', password: 'Pass@123' }),
      request(app).post('/api/v1/auth/login').send({ identifier: 'manager.rev@techstore.com', password: 'Pass@123' }),
      request(app).post('/api/v1/auth/login').send({ identifier: 'cus.rev@test.com', password: 'Pass@123' }),
      request(app).post('/api/v1/auth/login').send({ identifier: 'other.rev@test.com', password: 'Pass@123' })
    ]);

    staffToken = sRes.body.data.accessToken;
    managerToken = mRes.body.data.accessToken;
    customerToken = cRes.body.data.accessToken;
    otherCustomerToken = oRes.body.data.accessToken;

    [completedOnlineOrder, completedPosOrder, pendingOrder] = await Order.create([
      {
        orderCode: 'ORD-REV-001',
        orderType: ORDER_TYPES.B2C_ONLINE,
        branchId: branch._id,
        staffId: staffUser._id,
        customerId: customerUser._id,
        customerInfo: { fullName: 'Khách Đánh Giá', phone: '0909888777' },
        items: [
          {
            productId: prod._id,
            productSkuId: prod.skus[0]._id,
            productName: prod.name,
            sku: 'IP16P-TEST',
            quantity: 1,
            unitPrice: 28990000,
            subtotal: 28990000
          }
        ],
        totalAmount: 28990000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PAID,
        orderStatus: ORDER_STATUS.COMPLETED
      },
      {
        orderCode: 'ORD-REV-POS',
        orderType: ORDER_TYPES.POS_STORE,
        branchId: branch._id,
        staffId: staffUser._id,
        customerId: null,
        customerInfo: { fullName: 'Khách Quầy', phone: '+84909888777' },
        items: [
          {
            productId: prod._id,
            productSkuId: prod.skus[0]._id,
            productName: prod.name,
            sku: 'IP16P-TEST',
            quantity: 1,
            unitPrice: 28990000,
            subtotal: 28990000
          }
        ],
        totalAmount: 28990000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PAID,
        orderStatus: ORDER_STATUS.COMPLETED
      },
      {
        orderCode: 'ORD-REV-PENDING',
        orderType: ORDER_TYPES.B2C_ONLINE,
        branchId: branch._id,
        staffId: staffUser._id,
        customerId: customerUser._id,
        customerInfo: { fullName: 'Khách Đánh Giá', phone: '0909888777' },
        items: [
          {
            productId: prod._id,
            productSkuId: prod.skus[0]._id,
            productName: prod.name,
            sku: 'IP16P-TEST',
            quantity: 1,
            unitPrice: 28990000,
            subtotal: 28990000
          }
        ],
        totalAmount: 28990000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PENDING,
        orderStatus: ORDER_STATUS.PENDING
      }
    ]);
  });

  it('allows reviewing COMPLETED online & POS orders (phone match), prevents duplicates & unauthorized reviews, and feeds Staff KPI', async () => {
    // 1. Review completed online order (5 stars)
    const rev1 = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: String(completedOnlineOrder._id),
        rating: 5,
        tags: ['Tư vấn nhiệt tình', 'Máy nguyên seal'],
        comment: 'Nhân viên hỗ trợ rất chu đáo!'
      });

    expect(rev1.statusCode).toBe(201);
    expect(rev1.body.data.review.rating).toBe(5);

    // 2. Duplicate review rejected with 409
    const dupRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: String(completedOnlineOrder._id),
        rating: 4
      });
    expect(dupRes.statusCode).toBe(409);

    // 3. Review completed POS order matched by phone (+84 -> 0) with 4 stars
    const rev2 = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: String(completedPosOrder._id),
        rating: 4,
        tags: ['Thanh toán nhanh gọn']
      });
    expect(rev2.statusCode).toBe(201);

    // 4. Other customer blocked with 403
    const forbiddenRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .send({
        orderId: String(completedPosOrder._id),
        rating: 1
      });
    expect(forbiddenRes.statusCode).toBe(403);

    // 5. Pending order rejected with 400
    const pendingRes = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: String(pendingOrder._id),
        rating: 5
      });
    expect(pendingRes.statusCode).toBe(400);

    // 6. My reviews returns 2 reviews
    const myReviewsRes = await request(app)
      .get('/api/v1/reviews/my-reviews')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(myReviewsRes.statusCode).toBe(200);
    expect(myReviewsRes.body.data.reviews).toHaveLength(2);

    // 7. Customer blocked from branch reviews, Manager allowed
    const cusBranchRes = await request(app)
      .get('/api/v1/reviews/branch')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(cusBranchRes.statusCode).toBe(403);

    const mgrBranchRes = await request(app)
      .get('/api/v1/reviews/branch')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(mgrBranchRes.statusCode).toBe(200);
    expect(mgrBranchRes.body.data.summary.totalReviews).toBe(2);
    expect(mgrBranchRes.body.data.summary.fiveStarCount).toBe(1);
    expect(mgrBranchRes.body.data.summary.avgRating).toBe(4.5);

    // 8. Branch Staff KPI reflects fiveStarReviewsCount=1, totalReviewsCount=2, avgCustomerRating=4.5
    const kpiRes = await request(app)
      .get('/api/v1/analytics/branch-staff-kpi?range=7d')
      .set('Authorization', `Bearer ${managerToken}`);
    expect(kpiRes.statusCode).toBe(200);
    const staffRow = kpiRes.body.data.ranking.find((r) => String(r.staffId) === String(staffUser._id));
    expect(staffRow).toBeDefined();
    expect(staffRow.fiveStarReviewsCount).toBe(1);
    expect(staffRow.totalReviewsCount).toBe(2);
    expect(staffRow.avgCustomerRating).toBe(4.5);

    // 9. Staff My Performance also includes customer review KPIs
    const myPerfRes = await request(app)
      .get('/api/v1/analytics/my-performance?range=7d')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(myPerfRes.statusCode).toBe(200);
    expect(myPerfRes.body.data.kpis.fiveStarReviewsCount).toBe(1);
    expect(myPerfRes.body.data.kpis.totalReviewsCount).toBe(2);
    expect(myPerfRes.body.data.kpis.avgCustomerRating).toBe(4.5);

    // Staff feedback must never be displayed as a product review.
    const pubRes = await request(app).get(`/api/v1/reviews/product/${completedOnlineOrder.items[0].productId}`);
    expect(pubRes.statusCode).toBe(200);
    expect(pubRes.body.data.summary.totalReviews).toBe(0);
  });

  it('isolates sample ratings, verifies purchases, edits once per customer and filters stars', async () => {
    const id = completedOnlineOrder.items[0].productId;
    const path = '/api/v1/reviews/product/' + id;
    const auth = 'Bearer ' + customerToken;
    const payload = { rating: 4, comment: 'Màn hình sáng, dễ đọc.' };
    const demo = [{ _id: id, name: 'Điện thoại' }];
    await seedProductReviews(demo);
    const samples = (await request(app).get(path)).body.data.summary;
    expect(samples.isDemo).toBe(true);
    await seedProductReviews(demo);
    expect((await request(app).get(path)).body.data.summary).toEqual(samples);
    await request(app).post(path).send(payload).expect(401);
    await request(app).post(path).set('Authorization', 'Bearer ' + staffToken).send(payload).expect(403);
    await request(app).post(path).set('Authorization', 'Bearer ' + otherCustomerToken).send(payload).expect(403);
    await request(app).post(path).set('Authorization', auth).send({ ...payload, rating: 6 }).expect(400);
    await request(app).post(path).set('Authorization', auth).send({ ...payload, comment: '   ' }).expect(400);
    await request(app).post(path).set('Authorization', auth).send(payload).expect(201);
    await request(app).post(path).set('Authorization', auth).send(payload).expect(409);
    await request(app).patch(path).set('Authorization', auth).send({ ...payload, rating: 5 }).expect(200);
    const own = (await request(app).get(path).set('Authorization', auth)).body.data;
    expect(own.canReview).toBe(true);
    expect(own.mine.rating).toBe(5);
    const pub = (await request(app).get(path)).body.data;
    expect(pub.summary).toEqual({ totalReviews: 1, avgRating: 5, counts: [0,0,0,0,1], isDemo: false });
    expect(pub.mine).toBeNull();
    expect(pub.reviews[0].customerName).toBe(customerUser.fullName);
    expect(pub.reviews[0]).not.toHaveProperty('customerId');
    expect(pub.reviews[0]).not.toHaveProperty('orderId');
    expect((await request(app).get(path + '?rating=4')).body.data.reviews).toHaveLength(0);
  });

  it('publishes only for the chosen item and verifies the specific order even when another order qualifies', async () => {
    const first = completedOnlineOrder.items[0];
    const second = await Product.create({
      name: 'Phone B', slug: 'phone-b', categoryId: (await Category.findOne())._id,
      brand: 'Test', isActive: true, skus: [{ sku: 'TEST-B', price: 100000, isActive: true }]
    });
    const path = '/api/v1/reviews/product/' + second._id;
    const auth = 'Bearer ' + customerToken;
    const post = (orderId) => request(app).post(path).set('Authorization', auth)
      .send({ orderId: String(orderId), rating: 4, comment: 'Màn hình rõ nét, pin tốt.' });
    await Order.updateOne({ _id: completedOnlineOrder._id }, { $push: { items: {
      productId: second._id, productSkuId: second.skus[0]._id, productName: second.name,
      sku: 'TEST-B', quantity: 1, unitPrice: 100000, subtotal: 100000
    } } });
    await post(completedPosOrder._id).expect(403);
    await post(pendingOrder._id).expect(403);
    await post(completedOnlineOrder._id).expect(201);
    const saved = await ProductReview.findOne({ productId: second._id });
    expect(String(saved.orderId)).toBe(String(completedOnlineOrder._id));
    const pub = (await request(app).get(path).expect(200)).body.data;
    expect(pub.reviews[0]).toMatchObject({ customerName: customerUser.fullName, rating: 4, comment: 'Màn hình rõ nét, pin tốt.' });
    expect((await request(app).get('/api/v1/reviews/product/' + first.productId)).body.data.summary.totalReviews).toBe(0);
    expect((await request(app).get('/api/v1/reviews/my-reviews').set('Authorization', auth)).body.data.reviews).toHaveLength(0);
  });

  it('denies pending and fully returned lines, permits a retained POS purchase', async () => {
    const path = '/api/v1/reviews/product/' + completedOnlineOrder.items[0].productId;
    const post = () => request(app).post(path).set('Authorization', 'Bearer ' + customerToken)
      .send({ rating: 3, comment: 'Máy chạy khá ổn.' });
    await Order.updateOne({ _id: completedOnlineOrder._id }, {
      orderStatus: ORDER_STATUS.PARTIALLY_RETURNED, 'items.0.returnedQuantity': 1
    });
    await Order.updateOne({ _id: completedPosOrder._id }, { orderStatus: ORDER_STATUS.PENDING });
    await post().expect(403);
    await Order.updateOne({ _id: completedPosOrder._id }, { orderStatus: ORDER_STATUS.COMPLETED });
    await post().expect(201);
  });
});
