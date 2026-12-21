import {
  Promotion,
  LoyaltyProgram,
  LoyaltyReward,
  Delivery,
  ORDER_TYPES,
  FULFILLMENT_METHODS,
  ORDER_STATUS,
  PAYMENT_METHODS
} from '../../models/index.js';
import { LOYALTY_PROGRAM_ID } from '../../modules/loyalty/loyalty.model.js';
import { DELIVERY_STATUS, COD_STATUS } from '../../modules/delivery/delivery.model.js';
import { LoyaltyService } from '../../modules/loyalty/loyalty.service.js';

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

/**
 * Tầng 6: Khuyến mãi (Promotions), Tích điểm đổi thưởng (Loyalty) & Vận đơn giao hàng (Deliveries)
 */
export async function seedGrowthAndDelivery({ branches, users, categories, orders }) {
  const now = new Date();

  const catList = Array.isArray(categories)
    ? categories
    : Array.isArray(categories?.all)
      ? categories.all
      : Object.values(categories || {}).flat().filter(Boolean);
  const catLaptop = catList.find((c) => c?.slug === 'laptop');
  const catGamingGear = catList.find((c) => c?.slug === 'phu-kien');

  // 1. Khuyến mãi (Mã giảm giá + Chiến dịch tự động)
  const promotions = await Promotion.create([
    {
      name: 'Mã chào mừng thành viên mới - Giảm 200.000đ',
      trigger: 'CODE',
      code: 'TECHONE200K',
      status: 'ACTIVE',
      discountType: 'FIXED',
      discountValue: 200000,
      minOrderAmount: 2000000,
      maxUses: 500,
      maxUsesPerCustomer: 2,
      startsAt: daysFromNow(-15),
      endsAt: daysFromNow(90),
      channels: ['ONLINE', 'POS']
    },
    {
      name: 'Ưu đãi đặt hàng Online - Giảm 5% tối đa 1.000.000đ',
      trigger: 'CODE',
      code: 'WELCOME5',
      status: 'ACTIVE',
      discountType: 'PERCENT',
      discountValue: 5,
      maxDiscountAmount: 1000000,
      minOrderAmount: 5000000,
      maxUses: 300,
      maxUsesPerCustomer: 1,
      startsAt: daysFromNow(-10),
      endsAt: daysFromNow(60),
      channels: ['ONLINE']
    },
    {
      name: 'Mã VIP đơn lớn - Giảm 500.000đ cho đơn từ 20 triệu',
      trigger: 'CODE',
      code: 'VIP500K',
      status: 'ACTIVE',
      discountType: 'FIXED',
      discountValue: 500000,
      minOrderAmount: 20000000,
      maxUses: 100,
      maxUsesPerCustomer: 2,
      startsAt: daysFromNow(-7),
      endsAt: daysFromNow(45),
      channels: ['ONLINE', 'POS']
    },
    {
      name: 'Tuần lễ Laptop & MacBook - Giảm tự động 3% (tối đa 1.500.000đ)',
      trigger: 'AUTOMATIC',
      status: 'ACTIVE',
      discountType: 'PERCENT',
      discountValue: 3,
      maxDiscountAmount: 1500000,
      minOrderAmount: 15000000,
      startsAt: daysFromNow(-5),
      endsAt: daysFromNow(30),
      channels: ['ONLINE', 'POS'],
      categoryIds: catLaptop ? [catLaptop._id] : []
    },
    {
      name: 'Ưu đãi Gaming Gear - Giảm ngay 100.000đ đơn từ 1.5 triệu',
      trigger: 'AUTOMATIC',
      status: 'ACTIVE',
      discountType: 'FIXED',
      discountValue: 100000,
      minOrderAmount: 1500000,
      startsAt: daysFromNow(-5),
      endsAt: daysFromNow(30),
      channels: ['ONLINE', 'POS'],
      categoryIds: catGamingGear ? [catGamingGear._id] : []
    }
  ]);

  // 2. Chương trình Tích điểm đổi thưởng (Loyalty Program & Rewards)
  const policyStartedAt = daysFromNow(-45);
  const program = await LoyaltyProgram.create({
    _id: LOYALTY_PROGRAM_ID,
    enabled: true,
    spendPerPoint: 10000, // 10.000đ = 1 điểm
    minOrderAmount: 500000,
    startedAt: policyStartedAt,
    policies: [
      {
        startedAt: policyStartedAt,
        endedAt: null,
        spendPerPoint: 10000,
        minOrderAmount: 500000
      }
    ]
  });

  const rewards = await LoyaltyReward.create([
    {
      name: 'Voucher TechOne 100.000đ',
      description: 'Áp dụng cho đơn hàng từ 1.000.000đ trên toàn hệ thống.',
      pointsCost: 200,
      discountAmount: 100000,
      minOrderAmount: 1000000,
      validityDays: 30,
      enabled: true
    },
    {
      name: 'Voucher TechOne 250.000đ',
      description: 'Áp dụng cho đơn hàng từ 3.000.000đ trên Online và tại quầy POS.',
      pointsCost: 450,
      discountAmount: 250000,
      minOrderAmount: 3000000,
      validityDays: 45,
      enabled: true
    },
    {
      name: 'Voucher TechOne 500.000đ',
      description: 'Áp dụng cho đơn hàng từ 8.000.000đ khi mua Laptop, Điện thoại, Tablet.',
      pointsCost: 850,
      discountAmount: 500000,
      minOrderAmount: 8000000,
      validityDays: 60,
      enabled: true
    },
    {
      name: 'Voucher VIP 1.000.000đ',
      description: 'Đặc quyền thành viên thân thiết cho đơn từ 18.000.000đ.',
      pointsCost: 1600,
      discountAmount: 1000000,
      minOrderAmount: 18000000,
      validityDays: 60,
      enabled: true
    }
  ]);

  // Đồng bộ tích điểm tự động cho toàn bộ khách hàng từ lịch sử đơn COMPLETED
  const customerList = [users.customer, users.cusQ1, users.cusTBinh, users.cusHN, users.cusNoGeo].filter(Boolean);
  for (const cus of customerList) {
    await LoyaltyService.reconcile(cus._id, program);
  }

  // 3. Vận đơn giao hàng (Deliveries) gắn với các đơn B2C_ONLINE + DELIVERY
  const shipperByBranchId = new Map([
    [String(branches.q1._id), users.shipperQ1],
    [String(branches.tduc._id), users.shipperTDuc],
    [String(branches.tbinh._id), users.shipperTBinh],
    [String(branches.hn._id), users.shipperHN]
  ]);
  const managerByBranchId = new Map([
    [String(branches.q1._id), users.managerQ1],
    [String(branches.tduc._id), users.managerTDuc],
    [String(branches.tbinh._id), users.managerTBinh],
    [String(branches.hn._id), users.managerHN]
  ]);

  const deliveryOrders = (orders || []).filter(
    (o) =>
      o.orderType === ORDER_TYPES.B2C_ONLINE &&
      o.fulfillmentMethod === FULFILLMENT_METHODS.DELIVERY &&
      [ORDER_STATUS.SHIPPING, ORDER_STATUS.COMPLETED].includes(o.orderStatus)
  );

  const deliveryDocs = [];
  let seq = 1;
  for (const ord of deliveryOrders) {
    const branchKey = String(ord.branchId);
    const shipper = shipperByBranchId.get(branchKey) || users.shipperQ1;
    const manager = managerByBranchId.get(branchKey) || users.managerQ1;
    const isCod = ord.paymentMethod === PAYMENT_METHODS.CASH;
    const codExpected = isCod ? Number(ord.totalAmount || 0) : 0;
    const trackingCode = `DLV-${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}-${String(seq++).padStart(4, '0')}`;

    const assignedAt = new Date(new Date(ord.createdAt || now).getTime() + 30 * 60 * 1000);
    const transitAt = new Date(assignedAt.getTime() + 20 * 60 * 1000);

    if (ord.orderStatus === ORDER_STATUS.SHIPPING) {
      deliveryDocs.push({
        orderId: ord._id,
        orderCode: ord.orderCode,
        trackingCode,
        branchId: ord.branchId,
        shipperId: shipper._id,
        status: DELIVERY_STATUS.IN_TRANSIT,
        attemptCount: 1,
        codExpected,
        codCollected: 0,
        codStatus: isCod ? COD_STATUS.PENDING : COD_STATUS.NOT_REQUIRED,
        history: [
          { status: DELIVERY_STATUS.ASSIGNED, at: assignedAt, actorId: manager._id, shipperId: shipper._id, reason: 'Điều phối giao hàng nội thành' },
          { status: DELIVERY_STATUS.IN_TRANSIT, at: transitAt, actorId: shipper._id, shipperId: shipper._id, reason: 'Shipper đã nhận hàng xuất kho' }
        ]
      });
    } else if (ord.orderStatus === ORDER_STATUS.COMPLETED) {
      const deliveredAt = ord.completedAt ? new Date(ord.completedAt) : new Date(transitAt.getTime() + 90 * 60 * 1000);
      const remittedAt = new Date(deliveredAt.getTime() + 45 * 60 * 1000);
      deliveryDocs.push({
        orderId: ord._id,
        orderCode: ord.orderCode,
        trackingCode,
        branchId: ord.branchId,
        shipperId: shipper._id,
        status: DELIVERY_STATUS.DELIVERED,
        attemptCount: 1,
        codExpected,
        codCollected: codExpected,
        codStatus: isCod ? COD_STATUS.REMITTED : COD_STATUS.NOT_REQUIRED,
        deliveredAt,
        codRemitted: codExpected,
        codRemittedAt: isCod ? remittedAt : undefined,
        codRemittedBy: isCod ? manager._id : undefined,
        codReference: isCod ? `COD-${trackingCode}` : '',
        history: [
          { status: DELIVERY_STATUS.ASSIGNED, at: assignedAt, actorId: manager._id, shipperId: shipper._id, reason: 'Điều phối giao hàng' },
          { status: DELIVERY_STATUS.IN_TRANSIT, at: transitAt, actorId: shipper._id, shipperId: shipper._id, reason: 'Đang giao đến khách' },
          { status: DELIVERY_STATUS.DELIVERED, at: deliveredAt, actorId: shipper._id, shipperId: shipper._id, reason: 'Khách đã kiểm tra máy & nhận hàng' }
        ]
      });
    }
  }

  const deliveries = deliveryDocs.length > 0 ? await Delivery.insertMany(deliveryDocs) : [];

  console.log(
    `✓ [Tầng 6] ${promotions.length} khuyến mãi, ${rewards.length} phần thưởng tích điểm (${customerList.length} tài khoản đã đồng bộ điểm), ${deliveries.length} vận đơn giao hàng.`
  );

  return { promotions, program, rewards, deliveries };
}
