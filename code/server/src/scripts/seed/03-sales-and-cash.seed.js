import mongoose from 'mongoose';
import {
  Order,
  ORDER_TYPES,
  FULFILLMENT_METHODS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  ORDER_STATUS
} from '../../modules/orders/order.model.js';
import {
  PosShift,
  SHIFT_STATUS,
  VOUCHER_TYPES
} from '../../modules/shifts/posShift.model.js';
import {
  InterBranchSettlement,
  SETTLEMENT_TYPE,
  SETTLEMENT_STATUS
} from '../../modules/accounting/interBranchSettlement.model.js';
import { BranchInventory } from '../../modules/inventory/inventory.model.js';
import { Serial, SERIAL_STATUS } from '../../modules/serials/serial.model.js';
import { Delivery, DELIVERY_STATUS, COD_STATUS } from '../../modules/delivery/delivery.model.js';
import { Promotion, PromotionRedemption } from '../../modules/promotions/promotion.model.js';
import { LoyaltyAccount } from '../../modules/loyalty/loyalty.model.js';
import { BranchCashDeposit } from '../../modules/accounting/branchCashDeposit.model.js';

const atOffset = (daysAgo, hour = 10, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000);

export async function seedSalesAndCash({ branches, users, skuIndex, promotions, loyaltyRewards }) {
  console.log('💳 [Tầng 3] Seeding POS Shifts, 30-day Orders & Inter-Branch Settlements...');

  const orders = [];
  const shifts = [];

  const allocateStockForOrder = async (branchId, itemSpecs, orderId, soldAt) => {
    const orderItems = [];
    let totalAmount = 0;
    let totalCogs = 0;

    for (const spec of itemSpecs) {
      const skuInfo = skuIndex.get(spec.sku);
      if (!skuInfo) throw new Error(`Order missing SKU: ${spec.sku}`);
      const qty = spec.qty || 1;
      const unitPrice = skuInfo.salePrice;
      const subtotal = unitPrice * qty;
      totalAmount += subtotal;
      totalCogs += skuInfo.costPrice * qty;

      let serialsAssigned = [];
      if (spec.allocateStock !== false) {
        if (skuInfo.isSerialManaged) {
          // Lấy serial mới hơn trước (giữ lại lô dead-stock 45d ở Q1 không bị bán mất)
          const avail = await Serial.find({
            branchId,
            productSkuId: skuInfo.productSkuId,
            status: SERIAL_STATUS.IN_STOCK
          })
            .sort({ createdAt: -1 })
            .limit(qty);

          if (avail.length < qty) {
            throw new Error(
              `Không đủ Serial ${spec.sku} tại chi nhánh ${branchId} (cần ${qty}, có ${avail.length})`
            );
          }

          serialsAssigned = avail.map((s) => s.serialNumber);
          const warrantyEndDate = new Date(soldAt);
          warrantyEndDate.setFullYear(warrantyEndDate.getFullYear() + 1);

          await Serial.updateMany(
            { _id: { $in: avail.map((s) => s._id) } },
            {
              $set: {
                status: SERIAL_STATUS.SOLD,
                orderId,
                soldAt,
                warrantyEndDate
              }
            }
          );
          await BranchInventory.updateOne(
            { branchId, productSkuId: skuInfo.productSkuId },
            { $inc: { quantity: -qty } }
          );
        } else {
          const inv = await BranchInventory.findOne({
            branchId,
            productSkuId: skuInfo.productSkuId
          }).lean();
          if (!inv || inv.quantity < qty) {
            throw new Error(
              `Không đủ tồn số lượng ${spec.sku} tại chi nhánh ${branchId} (cần ${qty}, có ${inv?.quantity ?? 0})`
            );
          }
          await BranchInventory.updateOne(
            { branchId, productSkuId: skuInfo.productSkuId },
            { $inc: { quantity: -qty } }
          );
        }
      }

      orderItems.push({
        productId: skuInfo.productId,
        productSkuId: skuInfo.productSkuId,
        productName: skuInfo.productName,
        sku: skuInfo.skuCode,
        quantity: qty,
        unitPrice,
        costPrice: skuInfo.costPrice,
        subtotal,
        serialsAssigned
      });
    }

    return { orderItems, totalAmount, totalCogs };
  };

  const createOrder = async ({
    orderCode,
    orderType,
    fulfillmentMethod,
    branch,
    customer,
    staff = null,
    paymentMethod,
    paymentStatus,
    orderStatus,
    createdAt,
    completedAt = null,
    addressOverride = null,
    items,
    allocateStock = true,
    note = ''
  }) => {
    const orderId = new mongoose.Types.ObjectId();
    const { orderItems, totalAmount, totalCogs } = await allocateStockForOrder(
      branch._id,
      items.map((it) => ({ ...it, allocateStock })),
      orderId,
      completedAt || createdAt
    );

    const addr = addressOverride || customer.addresses?.[0] || {};
    const doc = await Order.create({
      _id: orderId,
      orderCode,
      orderType,
      fulfillmentMethod,
      customerId: customer._id,
      customerInfo: {
        fullName: addr.recipientName || customer.fullName,
        phone: addr.phone || customer.phone,
        email: customer.email,
        address: addr.address || customer.address || branch.address,
        lat: typeof addr.lat === 'number' ? addr.lat : null,
        lng: typeof addr.lng === 'number' ? addr.lng : null,
        note
      },
      branchId: branch._id,
      staffId: staff?._id || null,
      items: orderItems,
      totalAmount,
      paymentMethod,
      paymentStatus,
      orderStatus,
      completedAt,
      createdAt,
      updatedAt: completedAt || createdAt
    });

    orders.push({ doc, totalCogs });
    return { doc, totalCogs };
  };

  // Helper to create a PosShift + its exact POS orders inside [openedAt, closedAt]
  const createShiftWithOrders = async ({
    shiftCode,
    branch,
    cashier,
    approver,
    status,
    openedAt,
    closedAt = null,
    openingBalance = 5000000,
    cashDrops = [],
    cashVouchers = [],
    discrepancyOffset = 0,
    discrepancyNote = '',
    discrepancyResolution = { status: 'UNRESOLVED', resolutionType: '', note: '' },
    posOrdersSpec = []
  }) => {
    let cashSales = 0;
    const createdShiftOrders = [];

    for (const oSpec of posOrdersSpec) {
      const { doc } = await createOrder({
        orderCode: oSpec.orderCode,
        orderType: ORDER_TYPES.POS_STORE,
        fulfillmentMethod: FULFILLMENT_METHODS.CLICK_COLLECT,
        branch,
        customer: oSpec.customer,
        staff: cashier,
        paymentMethod: oSpec.paymentMethod,
        paymentStatus: PAYMENT_STATUS.PAID,
        orderStatus: ORDER_STATUS.COMPLETED,
        createdAt: oSpec.createdAt,
        completedAt: oSpec.createdAt,
        items: oSpec.items
      });
      createdShiftOrders.push(doc);
      if (oSpec.paymentMethod === PAYMENT_METHODS.CASH) {
        cashSales += doc.totalAmount;
      }
    }

    const dropsTotal = cashDrops.reduce((s, d) => s + Number(d.amount || 0), 0);
    const cashInTotal = cashVouchers
      .filter((v) => v.type === VOUCHER_TYPES.IN)
      .reduce((s, v) => s + Number(v.amount || 0), 0);
    const cashOutTotal = cashVouchers
      .filter((v) => v.type === VOUCHER_TYPES.OUT)
      .reduce((s, v) => s + Number(v.amount || 0), 0);

    const expectedEndingBalance =
      openingBalance + cashSales + cashInTotal - cashOutTotal - dropsTotal;
    const isClosed = status === SHIFT_STATUS.CLOSED;
    const actualEndingBalance = isClosed ? expectedEndingBalance + discrepancyOffset : null;
    const discrepancy = isClosed ? discrepancyOffset : 0;

    const shift = await PosShift.create({
      shiftCode,
      branchId: branch._id,
      cashierId: cashier._id,
      openedAt,
      closedAt,
      status,
      openingBalance,
      cashSales,
      cashRefunds: 0,
      cashInTotal,
      cashOutTotal,
      cashDrops,
      cashVouchers,
      expectedEndingBalance,
      actualEndingBalance,
      discrepancy,
      discrepancyNote,
      approvedById: isClosed ? approver._id : null,
      discrepancyResolution,
      totalOrdersCount: createdShiftOrders.length,
      createdAt: openedAt,
      updatedAt: closedAt || openedAt
    });

    shifts.push(shift);
    return { shift, orders: createdShiftOrders };
  };

  // 1. 5 Closed PosShifts + 1 Open Shift Today (SHF-TODAY-Q1-OPEN)
  await createShiftWithOrders({
    shiftCode: 'SHF-CLOSED-Q1-01',
    branch: branches.q1,
    cashier: users.staffQ1,
    approver: users.managerQ1,
    status: SHIFT_STATUS.CLOSED,
    openedAt: atOffset(18, 8, 0),
    closedAt: atOffset(18, 17, 0),
    openingBalance: 5000000,
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-Q1-001',
        customer: users.cusQ1,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(18, 10, 15),
        items: [{ sku: 'IP16PM-256GB-DESERT', qty: 1 }]
      },
      {
        orderCode: 'ORD-POS-Q1-002',
        customer: users.customer,
        paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
        createdAt: atOffset(18, 14, 30),
        items: [{ sku: 'LOGI-G502-HERO', qty: 2 }]
      }
    ]
  });

  await createShiftWithOrders({
    shiftCode: 'SHF-CLOSED-Q1-02',
    branch: branches.q1,
    cashier: users.staff2Q1,
    approver: users.managerQ1,
    status: SHIFT_STATUS.CLOSED,
    openedAt: atOffset(10, 8, 0),
    closedAt: atOffset(10, 17, 0),
    openingBalance: 4000000,
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-Q1-003',
        customer: users.cusQ1,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(10, 11, 0),
        items: [{ sku: 'SONY-WH1000XM5-BLK', qty: 1 }, { sku: 'LOGI-MX3S-GRAPHITE', qty: 1 }]
      },
      {
        orderCode: 'ORD-POS-Q1-004',
        customer: users.customer,
        paymentMethod: PAYMENT_METHODS.VNPAY,
        createdAt: atOffset(10, 15, 20),
        items: [{ sku: 'MBP16-M3MAX-36GB-SLV', qty: 1 }]
      }
    ]
  });

  await createShiftWithOrders({
    shiftCode: 'SHF-CLOSED-TDUC-DISC',
    branch: branches.tduc,
    cashier: users.staffTDuc,
    approver: users.managerTDuc,
    status: SHIFT_STATUS.CLOSED,
    openedAt: atOffset(6, 8, 0),
    closedAt: atOffset(6, 17, 0),
    openingBalance: 5000000,
    cashDrops: [
      {
        amount: 20000000,
        reason: 'Nộp két sắt an toàn giữa ca',
        performedAt: atOffset(6, 13, 0),
        performedById: users.staffTDuc._id
      }
    ],
    discrepancyOffset: -50000,
    discrepancyNote: 'Thiếu 50.000đ tiền lẻ khi kiểm đếm cuối ca',
    discrepancyResolution: { status: 'UNRESOLVED', resolutionType: '', note: '' },
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-TDUC-001',
        customer: users.customer,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(6, 10, 30),
        items: [{ sku: 'ROG-G16-16GB-GRY', qty: 1 }]
      },
      {
        orderCode: 'ORD-POS-TDUC-002',
        customer: users.customer,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(6, 14, 45),
        items: [{ sku: 'RAZER-DAV3-PRO-WHT', qty: 1 }]
      }
    ]
  });

  await createShiftWithOrders({
    shiftCode: 'SHF-CLOSED-TBINH-01',
    branch: branches.tbinh,
    cashier: users.staffTBinh,
    approver: users.managerTBinh,
    status: SHIFT_STATUS.CLOSED,
    openedAt: atOffset(4, 8, 0),
    closedAt: atOffset(4, 17, 0),
    openingBalance: 4000000,
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-TBINH-001',
        customer: users.cusTBinh,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(4, 11, 20),
        items: [{ sku: 'IP15-128GB-PNK', qty: 1 }]
      },
      {
        orderCode: 'ORD-POS-TBINH-002',
        customer: users.cusTBinh,
        paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
        createdAt: atOffset(4, 15, 10),
        items: [{ sku: 'KEYCHRON-Q1PRO-BRN', qty: 1 }]
      }
    ]
  });

  await createShiftWithOrders({
    shiftCode: 'SHF-CLOSED-HN-01',
    branch: branches.hn,
    cashier: users.staffHN,
    approver: users.managerHN,
    status: SHIFT_STATUS.CLOSED,
    openedAt: atOffset(3, 8, 0),
    closedAt: atOffset(3, 17, 0),
    openingBalance: 5000000,
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-HN-001',
        customer: users.cusHN,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: atOffset(3, 10, 40),
        items: [{ sku: 'IP16PM-256GB-DESERT', qty: 1 }]
      },
      {
        orderCode: 'ORD-POS-HN-002',
        customer: users.cusHN,
        paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
        createdAt: atOffset(3, 14, 15),
        items: [{ sku: 'LOGI-MX3S-GRAPHITE', qty: 1 }]
      }
    ]
  });

  // Open Shift Today at Q1 (contains ORD-POS-CUS-OMNI for customer@gmail.com & staff.q1 KPI)
  const { shift: openShiftQ1 } = await createShiftWithOrders({
    shiftCode: 'SHF-TODAY-Q1-OPEN',
    branch: branches.q1,
    cashier: users.staffQ1,
    approver: users.managerQ1,
    status: SHIFT_STATUS.OPEN,
    openedAt: hoursAgo(3),
    openingBalance: 5000000,
    cashVouchers: [
      {
        voucherCode: 'PT-TODAY-01',
        type: VOUCHER_TYPES.IN,
        category: 'Tiền lẻ bổ sung đầu ca',
        isOpex: false,
        amount: 500000,
        reason: 'Bổ sung tiền lẻ thối khách',
        performedAt: hoursAgo(2.5),
        performedById: users.staffQ1._id,
        performedByName: users.staffQ1.fullName
      },
      {
        voucherCode: 'PC-TODAY-01',
        type: VOUCHER_TYPES.OUT,
        category: 'Chi phí vận hành quầy',
        isOpex: true,
        amount: 250000,
        reason: 'Mua giấy in bill nhiệt K80 và văn phòng phẩm quầy',
        performedAt: hoursAgo(1.5),
        performedById: users.staffQ1._id,
        performedByName: users.staffQ1.fullName
      }
    ],
    posOrdersSpec: [
      {
        orderCode: 'ORD-POS-CUS-OMNI',
        customer: users.customer,
        paymentMethod: PAYMENT_METHODS.CASH,
        createdAt: hoursAgo(1),
        items: [{ sku: 'SONY-WF1000XM5-BLK', qty: 1 }, { sku: 'LOGI-G502-HERO', qty: 1 }]
      }
    ]
  });

  // 2. 18 B2C Online Orders spread across 30 days (all 4 retail branches, all statuses)
  // Note: staffId kept null (except explicitly outside closed shift hours) so PosShift.getShiftDetail never pulls online orders!
  const b2cCompletedSpecs = [
    { code: 'ORD-B2C-001', days: 28, branch: branches.q1, customer: users.customer, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'DELL-XPS13-16GB-PLT', qty: 1 }] },
    { code: 'ORD-B2C-002', days: 25, branch: branches.tduc, customer: users.customer, method: FULFILLMENT_METHODS.CLICK_COLLECT, pay: PAYMENT_METHODS.BANK_TRANSFER, items: [{ sku: 'IP16PM-256GB-DESERT', qty: 1 }] },
    { code: 'ORD-B2C-003', days: 22, branch: branches.tbinh, customer: users.cusTBinh, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'AIRPODS-MAX-STARLIGHT', qty: 1 }] },
    { code: 'ORD-B2C-004', days: 20, branch: branches.hn, customer: users.cusHN, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.CASH, items: [{ sku: 'ROG-G16-16GB-GRY', qty: 1 }] },
    { code: 'ORD-B2C-005', days: 16, branch: branches.q1, customer: users.cusQ1, method: FULFILLMENT_METHODS.CLICK_COLLECT, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'LG-27GR95QE-OLED', qty: 1 }] },
    { code: 'ORD-B2C-006', days: 14, branch: branches.tduc, customer: users.customer, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.BANK_TRANSFER, items: [{ sku: 'SS-S24U-256GB-GRY', qty: 1 }, { sku: 'LOGI-G502-HERO', qty: 1 }] },
    { code: 'ORD-B2C-007', days: 12, branch: branches.tbinh, customer: users.cusTBinh, method: FULFILLMENT_METHODS.CLICK_COLLECT, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'IPAD-M4-11-256-BLK', qty: 1 }] },
    { code: 'ORD-B2C-008', days: 9, branch: branches.hn, customer: users.cusHN, method: FULFILLMENT_METHODS.CLICK_COLLECT, pay: PAYMENT_METHODS.BANK_TRANSFER, items: [{ sku: 'SS-S24U-256GB-GRY', qty: 1 }] },
    { code: 'ORD-B2C-009', days: 7, branch: branches.q1, customer: users.customer, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'IP15-128GB-BLU', qty: 1 }] },
    { code: 'ORD-B2C-010', days: 5, branch: branches.tduc, customer: users.customer, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.CASH, items: [{ sku: 'KEYCHRON-Q1PRO-RED', qty: 1 }] },
    { code: 'ORD-B2C-011', days: 2, branch: branches.q1, customer: users.cusQ1, method: FULFILLMENT_METHODS.DELIVERY, pay: PAYMENT_METHODS.VNPAY, items: [{ sku: 'CORSAIR-K70-MAX', qty: 1 }] }
  ];

  const settlementCandidates = [];
  for (const spec of b2cCompletedSpecs) {
    const dt = atOffset(spec.days, 19, 30);
    const created = await createOrder({
      orderCode: spec.code,
      orderType: ORDER_TYPES.B2C_ONLINE,
      fulfillmentMethod: spec.method,
      branch: spec.branch,
      customer: spec.customer,
      staff: null,
      paymentMethod: spec.pay,
      paymentStatus: PAYMENT_STATUS.PAID,
      orderStatus: ORDER_STATUS.COMPLETED,
      createdAt: dt,
      completedAt: dt,
      items: spec.items
    });
    settlementCandidates.push({ ...created, branch: spec.branch, method: spec.method, createdAt: dt });
  }

  // Operational in-flight online orders for POS Pickup, Branch Fulfillment, Order Dispatch & Cancelled/Returned
  await createOrder({
    orderCode: 'ORD-B2C-PICKUP-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.CLICK_COLLECT,
    branch: branches.q1,
    customer: users.customer,
    paymentMethod: PAYMENT_METHODS.VNPAY,
    paymentStatus: PAYMENT_STATUS.PAID,
    orderStatus: ORDER_STATUS.READY_FOR_PICKUP,
    createdAt: hoursAgo(5),
    items: [{ sku: 'IP15-128GB-PNK', qty: 1 }]
  });

  await createOrder({
    orderCode: 'ORD-B2C-SHIP-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.tduc,
    customer: users.customer,
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.SHIPPING,
    createdAt: hoursAgo(6),
    items: [{ sku: 'DELL-U2724D-IPS', qty: 1 }]
  });

  // Helper: đưa Serial của đơn đang vận chuyển/chờ giao về RESERVED (chờ Shipper giao)
  const reserveOrderSerials = async (orderDoc) => {
    const allSn = (orderDoc.items || []).flatMap((it) => it.serialsAssigned || []);
    if (allSn.length > 0) {
      await Serial.updateMany(
        { orderId: orderDoc._id, serialNumber: { $in: allSn } },
        { $set: { status: SERIAL_STATUS.RESERVED, soldAt: null, warrantyEndDate: null } }
      );
    }
  };

  // Đồng bộ Serial RESERVED cho ORD-B2C-SHIP-01
  const ship01Order = orders.find((o) => o.doc.orderCode === 'ORD-B2C-SHIP-01')?.doc;
  if (ship01Order) await reserveOrderSerials(ship01Order);

  // Đơn B2C sẵn sàng gán Shipper (READY_FOR_SHIPPING) tại Q1
  const delivReadyOrder = await createOrder({
    orderCode: 'ORD-B2C-DELIV-READY-Q1',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.cusQ1,
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.READY_FOR_SHIPPING,
    createdAt: hoursAgo(4),
    items: [{ sku: 'SONY-WH1000XM5-SLV', qty: 1 }]
  });
  await reserveOrderSerials(delivReadyOrder.doc);

  // Đơn B2C đã gán Shipper (Delivery ASSIGNED) tại Q1
  const delivAssignedOrder = await createOrder({
    orderCode: 'ORD-B2C-DELIV-ASSIGNED-Q1',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.customer,
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.READY_FOR_SHIPPING,
    createdAt: hoursAgo(3.5),
    items: [{ sku: 'IPAD-M4-11-256-BLK', qty: 1 }]
  });
  await reserveOrderSerials(delivAssignedOrder.doc);

  // Đơn B2C giao thất bại (Delivery FAILED) tại Q1 chờ nhận hoàn hoặc điều phối lại
  const delivFailedOrder = await createOrder({
    orderCode: 'ORD-B2C-DELIV-FAILED-Q1',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.cusQ1,
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.SHIPPING,
    createdAt: hoursAgo(9),
    items: [{ sku: 'KEYCHRON-Q1PRO-RED', qty: 1 }]
  });
  await reserveOrderSerials(delivFailedOrder.doc);

  await createOrder({
    orderCode: 'ORD-B2C-PROC-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.tbinh,
    customer: users.cusTBinh,
    paymentMethod: PAYMENT_METHODS.VNPAY,
    paymentStatus: PAYMENT_STATUS.PAID,
    orderStatus: ORDER_STATUS.PROCESSING,
    createdAt: hoursAgo(2),
    items: [{ sku: 'SONY-WH1000XM5-SLV', qty: 1 }]
  });

  await createOrder({
    orderCode: 'ORD-B2C-DISP-LATE',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.customer,
    addressOverride: users.customer.addresses[2], // Địa chỉ Hà Nội nhưng đang gán Q1 -> ưu tiên điều phối sang BR-HN!
    paymentMethod: PAYMENT_METHODS.BANK_TRANSFER,
    paymentStatus: PAYMENT_STATUS.PAID,
    orderStatus: ORDER_STATUS.PENDING,
    createdAt: hoursAgo(3), // Quá hạn SLA 2h!
    allocateStock: false,
    items: [{ sku: 'MBP16-M3MAX-36GB-SLV', qty: 1 }]
  });

  await createOrder({
    orderCode: 'ORD-B2C-DISP-NEW',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.tduc,
    customer: users.cusNoGeo, // Địa chỉ chưa có tọa độ
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PENDING,
    createdAt: hoursAgo(0.4),
    allocateStock: false,
    items: [{ sku: 'LOGI-MX3S-GRAPHITE', qty: 2 }]
  });

  await createOrder({
    orderCode: 'ORD-B2C-CANCEL-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.hn,
    customer: users.cusHN,
    paymentMethod: PAYMENT_METHODS.CASH,
    paymentStatus: PAYMENT_STATUS.FAILED,
    orderStatus: ORDER_STATUS.CANCELLED,
    createdAt: atOffset(8, 12, 0),
    allocateStock: false,
    items: [{ sku: 'SONY-WH1000XM5-BLK', qty: 1 }]
  });

  await createOrder({
    orderCode: 'ORD-B2C-RET-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.cusQ1,
    paymentMethod: PAYMENT_METHODS.VNPAY,
    paymentStatus: PAYMENT_STATUS.REFUNDED,
    orderStatus: ORDER_STATUS.RETURNED,
    createdAt: atOffset(11, 14, 0),
    allocateStock: false,
    items: [{ sku: 'MARSHALL-STAN3-BLK', qty: 1 }]
  });

  // Đơn hoàn tất từ 14 tháng trước (~425 ngày) cho customer@gmail.com để test thiết bị đã HẾT HẠN bảo hành
  await createOrder({
    orderCode: 'ORD-B2C-CUS-EXPIRED-01',
    orderType: ORDER_TYPES.B2C_ONLINE,
    fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
    branch: branches.q1,
    customer: users.customer,
    paymentMethod: PAYMENT_METHODS.VNPAY,
    paymentStatus: PAYMENT_STATUS.PAID,
    orderStatus: ORDER_STATUS.COMPLETED,
    createdAt: atOffset(425, 11, 0),
    completedAt: atOffset(425, 16, 0),
    items: [{ sku: 'SONY-WF1000XM5-BLK', qty: 1 }]
  });

  // 3. Seed 5 InterBranchSettlements linked strictly to COMPLETED B2C orders (INV-08)
  const buildSettlement = (code, cand, status, extra = {}) => {
    const orderAmount = cand.doc.totalAmount;
    const cogsAmount = cand.totalCogs;
    const fulfillmentFee = Math.round(orderAmount * 0.03);
    const totalPayableToBranch = cogsAmount + fulfillmentFee;
    return {
      settlementCode: code,
      type:
        cand.method === FULFILLMENT_METHODS.CLICK_COLLECT
          ? SETTLEMENT_TYPE.CLICK_AND_COLLECT_PAYOUT
          : SETTLEMENT_TYPE.CROSS_BRANCH_DISPATCH,
      orderId: cand.doc._id,
      orderCode: cand.doc.orderCode,
      sourceBranchId: branches.hq._id,
      fulfillingBranchId: cand.branch._id,
      orderAmount,
      cogsAmount,
      fulfillmentFee,
      totalPayableToBranch,
      status,
      ...extra,
      createdAt: cand.createdAt,
      updatedAt: extra.clearedAt || cand.createdAt
    };
  };

  const settlements = await InterBranchSettlement.create([
    buildSettlement('STL-2026-001', settlementCandidates[0], SETTLEMENT_STATUS.SETTLED, {
      clearedAt: atOffset(26, 16, 0),
      clearedById: users.admin._id,
      bankTransferRef: 'VCB-FT2611-000101',
      notes: 'Đã tất toán bù trừ đơn giao hộ Quận 1',
      discrepancyReport: {
        isFlagged: true,
        note: 'Chi nhánh báo chưa nhận được khoản tiền theo mã FT2611-000101, cần Kế toán HQ rà soát',
        reportedById: users.managerQ1._id,
        reportedAt: atOffset(1, 10, 0)
      }
    }),
    buildSettlement('STL-2026-002', settlementCandidates[1], SETTLEMENT_STATUS.PENDING_CLEARING, {
      notes: 'Đơn Click & Collect trả trước HQ, xuất tại Thủ Đức'
    }),
    buildSettlement('STL-2026-003', settlementCandidates[2], SETTLEMENT_STATUS.SETTLED, {
      clearedAt: atOffset(20, 15, 0),
      clearedById: users.admin._id,
      bankTransferRef: 'ACB-FT2611-000202',
      notes: 'Đã chuyển khoản bù trừ Tân Bình'
    }),
    buildSettlement('STL-2026-004', settlementCandidates[4], SETTLEMENT_STATUS.PENDING_CLEARING, {
      notes: 'Chờ kế toán HQ duyệt chi kỳ đối soát tuần này'
    }),
    buildSettlement('STL-2026-005', settlementCandidates[7], SETTLEMENT_STATUS.SETTLED, {
      clearedAt: atOffset(7, 14, 0),
      clearedById: users.admin._id,
      bankTransferRef: 'BIDV-FT2612-000303',
      notes: 'Đã thanh toán bù trừ chi nhánh Hà Nội'
    })
  ]);

  // 4. Seed Deliveries covering all lifecycle states & COD statuses
  const orderByCode = Object.fromEntries(orders.map((o) => [o.doc.orderCode, o.doc]));
  const ordHn004 = orderByCode['ORD-B2C-004'];
  const ordTduc010 = orderByCode['ORD-B2C-010'];
  const ordQ1001 = orderByCode['ORD-B2C-001'];
  const ordQ1Ret = orderByCode['ORD-B2C-RET-01'];

  const deliveries = await Delivery.create([
    {
      orderId: delivAssignedOrder.doc._id,
      orderCode: delivAssignedOrder.doc.orderCode,
      trackingCode: 'DEL-Q1-001',
      branchId: branches.q1._id,
      shipperId: users.shipperQ1._id,
      status: DELIVERY_STATUS.ASSIGNED,
      codExpected: delivAssignedOrder.doc.totalAmount,
      codCollected: 0,
      codStatus: COD_STATUS.PENDING,
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: hoursAgo(3),
          actorId: users.staffQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Phân công Shipper Q1 đi giao trong ngày'
        }
      ]
    },
    {
      orderId: ship01Order._id,
      orderCode: ship01Order.orderCode,
      trackingCode: 'DEL-TDUC-001',
      branchId: branches.tduc._id,
      shipperId: users.shipperTDuc._id,
      status: DELIVERY_STATUS.IN_TRANSIT,
      codExpected: ship01Order.totalAmount,
      codCollected: 0,
      codStatus: COD_STATUS.PENDING,
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: hoursAgo(5.5),
          actorId: users.staffTDuc._id,
          shipperId: users.shipperTDuc._id,
          reason: 'Điều phối đơn giao tận nơi Thủ Đức'
        },
        {
          status: DELIVERY_STATUS.IN_TRANSIT,
          at: hoursAgo(4.5),
          actorId: users.shipperTDuc._id,
          shipperId: users.shipperTDuc._id,
          reason: ''
        }
      ]
    },
    {
      orderId: delivFailedOrder.doc._id,
      orderCode: delivFailedOrder.doc.orderCode,
      trackingCode: 'DEL-Q1-003',
      branchId: branches.q1._id,
      shipperId: users.shipperQ1._id,
      status: DELIVERY_STATUS.FAILED,
      attemptCount: 1,
      codExpected: delivFailedOrder.doc.totalAmount,
      codCollected: 0,
      codStatus: COD_STATUS.PENDING,
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: hoursAgo(8),
          actorId: users.staffQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Phân công giao hàng'
        },
        {
          status: DELIVERY_STATUS.IN_TRANSIT,
          at: hoursAgo(7),
          actorId: users.shipperQ1._id,
          shipperId: users.shipperQ1._id,
          reason: ''
        },
        {
          status: DELIVERY_STATUS.FAILED,
          at: hoursAgo(5),
          actorId: users.shipperQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Khách đi công tác đột xuất, hẹn hoàn về chi nhánh hoặc giao lại'
        }
      ]
    },
    {
      orderId: ordHn004._id,
      orderCode: ordHn004.orderCode,
      trackingCode: 'DEL-HN-001',
      branchId: branches.hn._id,
      shipperId: users.shipperHN._id,
      status: DELIVERY_STATUS.DELIVERED,
      codExpected: ordHn004.totalAmount,
      codCollected: ordHn004.totalAmount,
      codStatus: COD_STATUS.REMITTED,
      deliveredAt: atOffset(20, 18, 0),
      codRemitted: ordHn004.totalAmount,
      codRemittedAt: atOffset(20, 20, 0),
      codRemittedBy: users.managerHN._id,
      codReference: 'COD-HN-2026-001',
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: atOffset(20, 15, 0),
          actorId: users.staffHN._id,
          shipperId: users.shipperHN._id,
          reason: 'Phân công giao COD Hà Nội'
        },
        {
          status: DELIVERY_STATUS.IN_TRANSIT,
          at: atOffset(20, 16, 0),
          actorId: users.shipperHN._id,
          shipperId: users.shipperHN._id,
          reason: ''
        },
        {
          status: DELIVERY_STATUS.DELIVERED,
          at: atOffset(20, 18, 0),
          actorId: users.shipperHN._id,
          shipperId: users.shipperHN._id,
          reason: 'Đã giao và thu đủ COD'
        }
      ]
    },
    {
      orderId: ordTduc010._id,
      orderCode: ordTduc010.orderCode,
      trackingCode: 'DEL-TDUC-002',
      branchId: branches.tduc._id,
      shipperId: users.shipperTDuc._id,
      status: DELIVERY_STATUS.DELIVERED,
      codExpected: ordTduc010.totalAmount,
      codCollected: ordTduc010.totalAmount,
      codStatus: COD_STATUS.COLLECTED,
      deliveredAt: atOffset(5, 18, 30),
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: atOffset(5, 15, 0),
          actorId: users.staffTDuc._id,
          shipperId: users.shipperTDuc._id,
          reason: 'Phân công giao COD Thủ Đức'
        },
        {
          status: DELIVERY_STATUS.IN_TRANSIT,
          at: atOffset(5, 16, 30),
          actorId: users.shipperTDuc._id,
          shipperId: users.shipperTDuc._id,
          reason: ''
        },
        {
          status: DELIVERY_STATUS.DELIVERED,
          at: atOffset(5, 18, 30),
          actorId: users.shipperTDuc._id,
          shipperId: users.shipperTDuc._id,
          reason: 'Đã thu COD chờ nộp quản lý Thủ Đức'
        }
      ]
    },
    {
      orderId: ordQ1001._id,
      orderCode: ordQ1001.orderCode,
      trackingCode: 'DEL-Q1-002',
      branchId: branches.q1._id,
      shipperId: users.shipperQ1._id,
      status: DELIVERY_STATUS.DELIVERED,
      codExpected: 0,
      codCollected: 0,
      codStatus: COD_STATUS.NOT_REQUIRED,
      deliveredAt: atOffset(28, 18, 0),
      history: [
        {
          status: DELIVERY_STATUS.ASSIGNED,
          at: atOffset(28, 15, 0),
          actorId: users.staffQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Giao đơn đã thanh toán VNPay'
        },
        {
          status: DELIVERY_STATUS.DELIVERED,
          at: atOffset(28, 18, 0),
          actorId: users.shipperQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Giao thành công (không thu COD)'
        }
      ]
    },
    {
      orderId: ordQ1Ret._id,
      orderCode: ordQ1Ret.orderCode,
      trackingCode: 'DEL-Q1-004',
      branchId: branches.q1._id,
      shipperId: users.shipperQ1._id,
      status: DELIVERY_STATUS.RETURNED,
      attemptCount: 1,
      codExpected: 0,
      codCollected: 0,
      codStatus: COD_STATUS.NOT_REQUIRED,
      returnedAt: atOffset(11, 17, 0),
      history: [
        {
          status: DELIVERY_STATUS.FAILED,
          at: atOffset(11, 15, 30),
          actorId: users.shipperQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Khách đổi ý trước khi nhận hàng'
        },
        {
          status: DELIVERY_STATUS.RETURNED,
          at: atOffset(11, 17, 0),
          actorId: users.staffQ1._id,
          shipperId: users.shipperQ1._id,
          reason: 'Đã kiểm tra nguyên vẹn và hoàn nhập kho Q1'
        }
      ]
    }
  ]);

  // 5. Seed BranchCashDeposits (SAFE -> BANK) matching real SAFE balances
  const cashDeposits = await BranchCashDeposit.create([
    {
      depositCode: 'DEP-TDUC-001',
      branchId: branches.tduc._id,
      amount: 10000000,
      bankReference: 'VCB-SAFE-TDUC-001',
      note: 'Nộp bớt tiền két an toàn Thủ Đức về tài khoản ngân hàng công ty',
      depositedAt: atOffset(3, 16, 0),
      performedById: users.managerTDuc._id
    },
    {
      depositCode: 'DEP-HN-001',
      branchId: branches.hn._id,
      amount: 15000000,
      bankReference: 'BIDV-SAFE-HN-001',
      note: 'Nộp tiền thu hộ COD đã đối soát chi nhánh Hà Nội về ngân hàng',
      depositedAt: atOffset(19, 10, 30),
      performedById: users.managerHN._id
    }
  ]);

  // 6. Seed PromotionRedemptions & LoyaltyAccounts (EARN + REDEEM member voucher)
  const promotionRedemptions = [];
  if (promotions?.code200k && orderByCode['ORD-B2C-009']) {
    promotionRedemptions.push(
      await PromotionRedemption.create({
        promotionId: promotions.code200k._id,
        orderId: orderByCode['ORD-B2C-009']._id,
        branchId: orderByCode['ORD-B2C-009'].branchId,
        customerKey: `uid:${users.customer._id}`,
        status: 'COMMITTED',
        amount: 200000
      })
    );
  }
  if (promotions?.codeVip5 && orderByCode['ORD-B2C-011']) {
    promotionRedemptions.push(
      await PromotionRedemption.create({
        promotionId: promotions.codeVip5._id,
        orderId: orderByCode['ORD-B2C-011']._id,
        branchId: orderByCode['ORD-B2C-011'].branchId,
        customerKey: `uid:${users.cusQ1._id}`,
        status: 'COMMITTED',
        amount: 300000
      })
    );
  }

  // Tạo 1 voucher đổi điểm thành viên sẵn sàng sử dụng cho customer@gmail.com
  const reward200k = loyaltyRewards?.[0];
  let memberVoucherPromo = null;
  if (reward200k) {
    memberVoucherPromo = await Promotion.create({
      name: reward200k.name,
      trigger: 'CODE',
      code: 'LTY-SEED-200K',
      status: 'ACTIVE',
      discountType: 'FIXED',
      discountValue: reward200k.discountAmount,
      minOrderAmount: reward200k.minOrderAmount,
      maxUses: 1,
      maxUsesPerCustomer: 1,
      startsAt: atOffset(2, 9, 0),
      endsAt: new Date(Date.now() + 28 * 86400000),
      channels: ['ONLINE', 'POS'],
      ownerCustomerId: users.customer._id
    });
  }

  const loyaltyAccounts = [];
  const seedLoyaltyForUser = async (userDoc, { includeRedeem = false } = {}) => {
    const completedOrders = orders
      .map((o) => o.doc)
      .filter((o) => String(o.customerId) === String(userDoc._id) && o.orderStatus === ORDER_STATUS.COMPLETED)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

    let runningBalance = 0;
    const accruals = {};
    const entries = [];
    for (const ord of completedOrders) {
      const pts = Math.floor(Number(ord.totalAmount || 0) / 10000);
      if (pts <= 0) continue;
      runningBalance += pts;
      accruals[String(ord._id)] = { points: pts, amount: ord.totalAmount };
      entries.push({
        type: 'EARN',
        points: pts,
        balanceAfter: runningBalance,
        createdAt: ord.completedAt || ord.createdAt,
        orderId: ord._id,
        orderCode: ord.orderCode,
        branchId: ord.branchId,
        reason: `Tích điểm từ đơn hàng ${ord.orderCode}`
      });
    }

    if (includeRedeem && reward200k && memberVoucherPromo && runningBalance >= reward200k.pointsCost) {
      runningBalance -= reward200k.pointsCost;
      entries.push({
        type: 'REDEEM',
        points: -reward200k.pointsCost,
        balanceAfter: runningBalance,
        createdAt: atOffset(2, 9, 0),
        reason: `Đổi phần thưởng: ${reward200k.name}`,
        requestId: 'SEED-REDEEM-001',
        rewardId: reward200k._id,
        rewardName: reward200k.name,
        voucherCode: memberVoucherPromo.code,
        minOrderAmount: reward200k.minOrderAmount,
        discountAmount: reward200k.discountAmount,
        voucherExpiresAt: memberVoucherPromo.endsAt,
        voucherPublishedAt: atOffset(2, 9, 0)
      });
    }

    if (entries.length > 0) {
      loyaltyAccounts.push(
        await LoyaltyAccount.create({
          _id: userDoc._id,
          balance: runningBalance,
          version: entries.length,
          accruals,
          entries,
          reconciledAt: new Date()
        })
      );
    }
  };

  await seedLoyaltyForUser(users.customer, { includeRedeem: true });
  await seedLoyaltyForUser(users.cusQ1);
  await seedLoyaltyForUser(users.cusTBinh);
  await seedLoyaltyForUser(users.cusHN);

  console.log(
    `✓ [Tầng 3] ${shifts.length} ca POS, ${orders.length} đơn hàng, ${settlements.length} đối soát, ${deliveries.length} vận đơn, ${cashDeposits.length} phiếu nộp két SAFE->BANK, ${loyaltyAccounts.length} ví Loyalty.`
  );

  return {
    shifts,
    orders: orders.map((o) => o.doc),
    settlements,
    deliveries,
    cashDeposits,
    promotionRedemptions,
    loyaltyAccounts,
    openShiftQ1
  };
}
