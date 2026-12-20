import request from 'supertest';

import app from '../../src/app.js';
import { setupTestDB } from '../setup.js';
import { validateProductionEnv } from '../../src/config/environment.js';
import { hasValidImageMagicBytes, escapeRegex } from '../../src/utils/validators.js';
import { User, USER_ROLES } from '../../src/modules/users/user.model.js';
import { Session } from '../../src/modules/auth/session.model.js';
import { Branch } from '../../src/modules/branches/branch.model.js';
import { Category } from '../../src/modules/categories/category.model.js';
import { Product } from '../../src/modules/products/product.model.js';
import { Serial, SERIAL_STATUS } from '../../src/modules/serials/serial.model.js';
import {
  Order,
  ORDER_TYPES,
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS
} from '../../src/modules/orders/order.model.js';
import { WarrantyTicket, WARRANTY_STATUS } from '../../src/modules/warranty/warranty.model.js';
import { PosShift, SHIFT_STATUS } from '../../src/modules/shifts/posShift.model.js';
import { APPROVAL_TYPES } from '../../src/modules/approvals/approval.model.js';

setupTestDB();

describe('Phase 1 Security Hardening: Config, Proxy, IDOR, PII, Injection & Approvals', () => {
  let branchA;
  let branchB;
  let adminUser;
  let managerA;
  let staffA;
  let shipperA;
  let staffB;
  let customerA;
  let customerB;
  let adminToken;
  let managerAToken;
  let staffAToken;
  let customerAToken;
  let product;
  let sku;

  beforeEach(async () => {
    branchA = await Branch.create({
      branchCode: 'BR-SEC-A',
      name: 'Showroom Q1 Sec',
      address: '100 Lê Lợi, Q1',
      phone: '0901000001',
      location: { type: 'Point', coordinates: [106.7, 10.77] },
      monthlyRevenueTarget: 500000000,
      bankInfo: {
        bankBin: '970436',
        bankName: 'Vietcombank',
        accountNumber: '0071001234567',
        accountName: 'CONG TY TECHONE'
      },
      isActive: true
    });

    branchB = await Branch.create({
      branchCode: 'BR-SEC-B',
      name: 'Showroom Q7 Sec',
      address: '200 Nguyễn Văn Linh, Q7',
      phone: '0901000002',
      location: { type: 'Point', coordinates: [106.72, 10.73] },
      monthlyRevenueTarget: 350000000,
      isActive: true
    });

    await Branch.create({
      branchCode: 'BR-SEC-INACTIVE',
      name: 'Showroom Closed',
      address: '99 Closed St',
      phone: '0901000003',
      location: { type: 'Point', coordinates: [106.71, 10.75] },
      isActive: false
    });

    adminUser = await User.create({
      fullName: 'Super Admin Sec',
      email: 'admin.sec@techstore.com',
      phone: '0908000001',
      passwordHash: 'Pass@123',
      role: USER_ROLES.SUPER_ADMIN,
      isActive: true
    });

    managerA = await User.create({
      fullName: 'Manager A Sec',
      email: 'manager.a.sec@techstore.com',
      phone: '0908000002',
      passwordHash: 'Pass@123',
      role: USER_ROLES.BRANCH_MANAGER,
      branchId: branchA._id,
      isActive: true
    });

    staffA = await User.create({
      fullName: 'Staff A Sec',
      email: 'staff.a.sec@techstore.com',
      phone: '0908000003',
      passwordHash: 'Pass@123',
      role: USER_ROLES.STAFF,
      branchId: branchA._id,
      isActive: true
    });

    shipperA = await User.create({
      fullName: 'Shipper A Sec',
      email: 'shipper.a.sec@techstore.com',
      phone: '0908000004',
      passwordHash: 'Pass@123',
      role: USER_ROLES.SHIPPER,
      branchId: branchA._id,
      isActive: true
    });

    staffB = await User.create({
      fullName: 'Staff B Sec',
      email: 'staff.b.sec@techstore.com',
      phone: '0908000005',
      passwordHash: 'Pass@123',
      role: USER_ROLES.STAFF,
      branchId: branchB._id,
      isActive: true
    });

    customerA = await User.create({
      fullName: 'Nguyễn Văn An',
      email: 'cust.a.sec@techstore.com',
      phone: '0912345678',
      passwordHash: 'Pass@123',
      role: USER_ROLES.CUSTOMER,
      isActive: true
    });

    customerB = await User.create({
      fullName: 'Trần Thị Bình',
      email: 'cust.b.sec@techstore.com',
      phone: '0987654321',
      passwordHash: 'Pass@123',
      role: USER_ROLES.CUSTOMER,
      isActive: true
    });

    const loginAs = async (identifier) => {
      const res = await request(app).post('/api/v1/auth/login').send({ identifier, password: 'Pass@123' });
      return res.body.data.accessToken;
    };

    adminToken = await loginAs(adminUser.email);
    managerAToken = await loginAs(managerA.email);
    staffAToken = await loginAs(staffA.email);
    customerAToken = await loginAs(customerA.email);

    const cat = await Category.create({ name: 'Laptop Sec', slug: 'laptop-sec', isActive: true });
    product = await Product.create({
      name: 'MacBook Pro Sec',
      slug: 'macbook-pro-sec',
      brand: 'Apple',
      categoryId: cat._id,
      skus: [
        {
          sku: 'MBP-SEC-01',
          price: 30000000,
          salePrice: 28000000,
          costPrice: 22000000,
          isDefault: true,
          isActive: true
        }
      ],
      isActive: true
    });
    sku = product.skus[0];
  });

  describe('1. Infrastructure, Env Validation, Validators & Error Handling', () => {
    it('validateProductionEnv fails fast on weak defaults and passes on strong production config', () => {
      expect(() =>
        validateProductionEnv({
          NODE_ENV: 'production',
          MONGODB_URI: 'mongodb://localhost:27017/mern_omnichannel_db',
          JWT_SECRET: 'short',
          CLIENT_URL: 'http://localhost:5173',
          VNPAY_HASH_SECRET: 'SECRETKEYVNPAY2026',
          CLOUDINARY_CLOUD_NAME: '',
          CLOUDINARY_API_KEY: '',
          CLOUDINARY_API_SECRET: ''
        })
      ).toThrow(/ENV VALIDATION FAILED/);

      expect(() =>
        validateProductionEnv({
          NODE_ENV: 'production',
          MONGODB_URI: 'mongodb+srv://user:pass@cluster0.mongodb.net/prod',
          JWT_SECRET: 'a_very_strong_random_jwt_secret_key_with_over_32_characters',
          CLIENT_URL: 'https://techone.vercel.app',
          VNPAY_HASH_SECRET: 'CUSTOM_LIVE_VNPAY_SECRET_2026',
          CLOUDINARY_CLOUD_NAME: 'demo-cloud',
          CLOUDINARY_API_KEY: '123456',
          CLOUDINARY_API_SECRET: 'secret-key'
        })
      ).not.toThrow();
    });

    it('hasValidImageMagicBytes validates JPEG/PNG/WebP and rejects spoofed HTML payloads', () => {
      const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
      const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
      const webpBuf = Buffer.from('RIFF\x00\x00\x00\x00WEBP', 'binary');
      const fakeHtml = Buffer.from('<script>alert(1)</script>');

      expect(hasValidImageMagicBytes(jpegBuf)).toBe(true);
      expect(hasValidImageMagicBytes(pngBuf)).toBe(true);
      expect(hasValidImageMagicBytes(webpBuf)).toBe(true);
      expect(hasValidImageMagicBytes(fakeHtml)).toBe(false);
      expect(escapeRegex('a+b(c)[d]*?')).toBe('a\\+b\\(c\\)\\[d\\]\\*\\?');
    });

    it('Configures trust proxy=1, returns connected health status, and rejects malformed JSON with 400', async () => {
      expect(app.get('trust proxy')).toBe(1);

      const healthRes = await request(app).get('/api/v1/health');
      expect(healthRes.status).toBe(200);
      expect(healthRes.body.dbStatus).toBe('connected');

      const badJsonRes = await request(app)
        .post('/api/v1/auth/login')
        .set('Content-Type', 'application/json')
        .send('{"identifier": "broken"');
      expect(badJsonRes.status).toBe(400);
      expect(badJsonRes.body.errorCode).toBe('INVALID_JSON');
    });

    it('Rejects non-string refreshToken body with 401 instead of 500', async () => {
      const res = await request(app)
        .post('/api/v1/auth/refresh-token')
        .send({ refreshToken: { $ne: '' } });
      expect(res.status).toBe(401);
      expect(res.body.errorCode).toBe('REFRESH_TOKEN_REQUIRED');
    });
  });

  describe('2. Password Change Revocation & User/Branch Scoping', () => {
    it('Revokes active sessions and invalidates old access tokens after password change', async () => {
      const beforeSessions = await Session.countDocuments({ userId: customerA._id });
      expect(beforeSessions).toBeGreaterThan(0);

      // Sleep > 1s so passwordChangedAt > old token iat + tolerance
      await new Promise((resolve) => setTimeout(resolve, 1150));

      const changeRes = await request(app)
        .put('/api/v1/users/profile/change-password')
        .set('Authorization', `Bearer ${customerAToken}`)
        .send({ currentPassword: 'Pass@123', newPassword: 'NewPass@456' });
      expect(changeRes.status).toBe(200);

      const afterSessions = await Session.countDocuments({ userId: customerA._id });
      expect(afterSessions).toBe(0);

      const oldTokenRes = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${customerAToken}`);
      expect(oldTokenRes.status).toBe(401);
      expect(oldTokenRes.body.errorCode).toBe('TOKEN_INVALIDATED');
    });

    it('Blocks cross-branch getUserById IDOR and allows BRANCH_MANAGER to see branch SHIPPERs', async () => {
      const listRes = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(listRes.status).toBe(200);
      const ids = listRes.body.data.users.map((u) => String(u._id));
      expect(ids).toContain(String(shipperA._id));
      expect(ids).not.toContain(String(staffB._id));

      const crossUserRes = await request(app)
        .get(`/api/v1/users/${staffB._id}`)
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(crossUserRes.status).toBe(403);

      const adminReadRes = await request(app)
        .get(`/api/v1/users/${adminUser._id}`)
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(adminReadRes.status).toBe(403);

      const ownShipperRes = await request(app)
        .get(`/api/v1/users/${shipperA._id}`)
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(ownShipperRes.status).toBe(200);
    });

    it('Blocks cross-branch revenue-benchmark and strips internal fields on public GET /branches', async () => {
      const crossBench = await request(app)
        .get(`/api/v1/branches/${branchB._id}/revenue-benchmark`)
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(crossBench.status).toBe(403);
      expect(crossBench.body.errorCode).toBe('CROSS_BRANCH_FORBIDDEN');

      const publicList = await request(app).get('/api/v1/branches?includeInactive=true&search=[bad(regex');
      expect(publicList.status).toBe(200);

      const publicAll = await request(app).get('/api/v1/branches?includeInactive=true');
      expect(publicAll.status).toBe(200);
      expect(publicAll.body.data.branches.every((b) => b.isActive === true)).toBe(true);
      const firstBranch = publicAll.body.data.branches[0];
      expect(firstBranch.monthlyRevenueTarget).toBeUndefined();
      expect(firstBranch.stockCount).toBeUndefined();
      expect(firstBranch.managerName).toBeUndefined();
      expect(firstBranch.bankInfo).toBeUndefined();

      // Staff still receives bankInfo for POS VietQR
      const staffList = await request(app)
        .get('/api/v1/branches')
        .set('Authorization', `Bearer ${staffAToken}`);
      expect(staffList.status).toBe(200);
      const staffBranchA = staffList.body.data.branches.find((b) => String(b._id) === String(branchA._id));
      expect(staffBranchA.bankInfo?.accountNumber).toBe('0071001234567');
      expect(staffBranchA.monthlyRevenueTarget).toBeUndefined();
    });
  });

  describe('3. Order IDOR, CostPrice Redaction, NoSQL Query Validation & Public PII Masking', () => {
    it('Blocks CUSTOMER from reading guest POS orders via getOrderByCode and hides costPrice', async () => {
      const guestOrder = await Order.create({
        orderCode: 'ORD-SEC-GUEST-01',
        orderType: ORDER_TYPES.POS_STORE,
        branchId: branchA._id,
        staffId: staffA._id,
        customerId: null,
        customerInfo: { fullName: 'Khách Vãng Lai', phone: '0933445566', address: '123 Secret Rd' },
        items: [
          {
            productId: product._id,
            productSkuId: sku._id,
            productName: product.name,
            sku: sku.sku,
            quantity: 1,
            unitPrice: 28000000,
            costPrice: 22000000,
            subtotal: 28000000
          }
        ],
        totalAmount: 28000000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PAID,
        orderStatus: ORDER_STATUS.COMPLETED
      });

      const ownOrder = await Order.create({
        orderCode: 'ORD-SEC-OWN-01',
        orderType: ORDER_TYPES.B2C_ONLINE,
        branchId: branchA._id,
        customerId: customerA._id,
        customerInfo: { fullName: customerA.fullName, phone: customerA.phone, address: '10 Q1' },
        items: [
          {
            productId: product._id,
            productSkuId: sku._id,
            productName: product.name,
            sku: sku.sku,
            quantity: 1,
            unitPrice: 28000000,
            costPrice: 22000000,
            subtotal: 28000000
          }
        ],
        totalAmount: 28000000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PENDING,
        orderStatus: ORDER_STATUS.PENDING
      });

      // Customer A trying to read guest order with different phone -> 403
      const guestReadRes = await request(app)
        .get(`/api/v1/orders/${guestOrder.orderCode}`)
        .set('Authorization', `Bearer ${customerAToken}`);
      expect(guestReadRes.status).toBe(403);

      // Customer A reading own order -> 200 without costPrice
      const ownReadRes = await request(app)
        .get(`/api/v1/orders/${ownOrder.orderCode}`)
        .set('Authorization', `Bearer ${customerAToken}`);
      expect(ownReadRes.status).toBe(200);
      expect(ownReadRes.body.data.order.items[0].costPrice).toBeUndefined();

      const myOrdersRes = await request(app)
        .get('/api/v1/orders/my-orders')
        .set('Authorization', `Bearer ${customerAToken}`);
      expect(myOrdersRes.status).toBe(200);
      expect(myOrdersRes.body.data.orders[0].items[0].costPrice).toBeUndefined();
    });

    it('Blocks NoSQL query operator injection on complaints and masks PII on public warranty/serial lookups', async () => {
      const nosqlRes = await request(app)
        .get('/api/v1/complaints?status[$ne]=CLOSED')
        .set('Authorization', `Bearer ${managerAToken}`);
      expect(nosqlRes.status).toBe(400);
      expect(nosqlRes.body.errorCode).toBe('VALIDATION_ERROR');

      const orderForWarranty = await Order.create({
        orderCode: 'ORD-SEC-WAR-01',
        orderType: ORDER_TYPES.POS_STORE,
        branchId: branchA._id,
        customerId: customerB._id,
        customerInfo: { fullName: 'Trần Thị Bình', phone: '0987654321', address: '88 Private Street' },
        items: [
          {
            productId: product._id,
            productSkuId: sku._id,
            productName: product.name,
            sku: sku.sku,
            quantity: 1,
            unitPrice: 28000000,
            subtotal: 28000000,
            serialsAssigned: ['SN-SEC-WAR-01']
          }
        ],
        totalAmount: 28000000,
        paymentMethod: PAYMENT_METHODS.CASH,
        paymentStatus: PAYMENT_STATUS.PAID,
        orderStatus: ORDER_STATUS.COMPLETED
      });

      const serialDoc = await Serial.create({
        serialNumber: 'SN-SEC-WAR-01',
        productId: product._id,
        productSkuId: sku._id,
        branchId: branchA._id,
        status: SERIAL_STATUS.SOLD,
        orderId: orderForWarranty._id,
        soldAt: new Date(),
        warrantyEndDate: new Date(Date.now() + 365 * 86400 * 1000)
      });

      await WarrantyTicket.create({
        ticketCode: 'RMA-SEC-001',
        branchId: branchA._id,
        serialNumber: serialDoc.serialNumber,
        productId: product._id,
        productSkuId: sku._id,
        staffId: staffA._id,
        customerInfo: { fullName: 'Trần Thị Bình', phone: '0987654321', address: '88 Private Street' },
        devicePassword: 'PIN-9999-SECRET',
        issueDescription: 'Màn hình bị sọc',
        status: WARRANTY_STATUS.RECEIVED
      });

      // 1-digit endsWith bypass MUST be rejected
      const bypassRes = await request(app).get('/api/v1/warranty/track?ticketCode=RMA-SEC-001&phone=1');
      expect(bypassRes.status).toBe(403);
      expect(bypassRes.body.errorCode).toBe('PHONE_MISMATCH');

      // Exact match succeeds but strips devicePassword, staff email, and masks phone/address
      const validTrack = await request(app).get('/api/v1/warranty/track?ticketCode=RMA-SEC-001&phone=+84987654321');
      expect(validTrack.status).toBe(200);
      expect(validTrack.body.data.devicePassword).toBeUndefined();
      expect(validTrack.body.data.staffId?.email).toBeUndefined();
      expect(validTrack.body.data.customerInfo.phone).toBe('098****321');
      expect(validTrack.body.data.customerInfo.address).toBeUndefined();

      // Public serial verify masks customer PII
      const verifyRes = await request(app).get('/api/v1/serials/verify/SN-SEC-WAR-01');
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.customer.phone).toBe('098****321');
      expect(verifyRes.body.data.customer.address).toBe('');
      expect(verifyRes.body.data.customer.fullName).toBe('Trần *** Bình');
    });

    it('Blocks cross-branch serial scan spoof and blocks BRANCH_MANAGER self-approval', async () => {
      await Serial.create({
        serialNumber: 'SN-SEC-BRANCH-B',
        productId: product._id,
        productSkuId: sku._id,
        branchId: branchB._id,
        status: SERIAL_STATUS.IN_STOCK
      });

      const scanSpoof = await request(app)
        .get(`/api/v1/serials/scan/SN-SEC-BRANCH-B?branchId=${branchB._id}`)
        .set('Authorization', `Bearer ${staffAToken}`);
      expect(scanSpoof.status).toBe(403);
      expect(scanSpoof.body.errorCode).toBe('CROSS_BRANCH_ACCESS_DENIED');

      const managerShift = await PosShift.create({
        shiftCode: 'SHF-SEC-MGR-01',
        branchId: branchA._id,
        cashierId: managerA._id,
        status: SHIFT_STATUS.OPEN,
        openingBalance: 5000000,
        expectedEndingBalance: 5000000
      });

      const selfReq = await request(app)
        .post('/api/v1/approvals')
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({
          type: APPROVAL_TYPES.LARGE_CASH_OUT,
          targetId: managerShift._id.toString(),
          reason: 'Manager tự tạo phiếu chi để tự duyệt',
          payload: { category: 'Khác', amount: 2000000 }
        });
      expect(selfReq.status).toBe(201);

      const selfApproveRes = await request(app)
        .patch(`/api/v1/approvals/${selfReq.body.data.request._id}/approve`)
        .set('Authorization', `Bearer ${managerAToken}`)
        .send({ reviewNote: 'Tự duyệt' });
      expect(selfApproveRes.status).toBe(403);
      expect(selfApproveRes.body.errorCode).toBe('SELF_APPROVAL_FORBIDDEN');
    });

    it('Rejects spoofed HTML payload uploaded as image/jpeg via magic-bytes verification', async () => {
      const res = await request(app)
        .post('/api/v1/products/upload-images')
        .set('Authorization', `Bearer ${adminToken}`)
        .attach('images', Buffer.from('<html><script>alert(1)</script></html>'), {
          filename: 'evil.jpg',
          contentType: 'image/jpeg'
        });
      expect(res.status).toBe(400);
      expect(res.body.errorCode).toBe('INVALID_IMAGE_SIGNATURE');
    });
  });
});
