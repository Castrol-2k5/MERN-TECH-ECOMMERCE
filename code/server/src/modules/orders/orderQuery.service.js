import mongoose from 'mongoose';
import { Order, ORDER_TYPES, FULFILLMENT_METHODS, ORDER_STATUS } from './order.model.js';
import { BranchInventory } from '../inventory/inventory.model.js';
import { Serial } from '../serials/serial.model.js';
import { AppError } from '../../utils/appError.js';
import { User, USER_ROLES } from '../users/user.model.js';
import { DeliveryService } from '../delivery/delivery.service.js';
import { buildPhoneVariants } from '../../utils/phone.js';
import { stripOrderCostPrices } from './orderPresentation.js';

export class OrderQueryService {
  static buildPhoneVariants = buildPhoneVariants;

  static async buildCustomerOwnershipFilter(customerId) {
    const ownerConditions = [{ customerId }];
    if (customerId && mongoose.Types.ObjectId.isValid(customerId)) {
      const user = await User.findById(customerId).select('phone').lean();
      const phoneVariants = OrderQueryService.buildPhoneVariants(user?.phone);
      if (phoneVariants.length > 0) {
        // Chỉ liên kết bằng SĐT với đơn vãng lai/POS chưa gắn customerId (chặn chiếm đơn tài khoản khác)
        ownerConditions.push({ customerId: null, 'customerInfo.phone': { $in: phoneVariants } });
      }
    }

    return ownerConditions.length === 1 ? ownerConditions[0] : { $or: ownerConditions };
  }

  static async getMyOrders(customerId, query = {}) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const ownerFilter = await OrderQueryService.buildCustomerOwnershipFilter(customerId);
    const filter = { ...ownerFilter };
    if (query.orderType && Object.values(ORDER_TYPES).includes(query.orderType)) {
      filter.orderType = query.orderType;
    }
    if (query.fulfillmentMethod) {
      filter.fulfillmentMethod = query.fulfillmentMethod;
    }
    if (query.orderStatus && Object.values(ORDER_STATUS).includes(query.orderStatus)) {
      filter.orderStatus = query.orderStatus;
    }
    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('branchId', 'name branchCode address phone')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const allSerialNumbers = Array.from(
      new Set(
        orders.flatMap((ord) =>
          (ord.items || []).flatMap((it) =>
            Array.isArray(it.serialsAssigned) ? it.serialsAssigned : []
          )
        )
      )
    );

    const serialWarrantyMap = new Map();
    if (allSerialNumbers.length > 0) {
      const serialDocs = await Serial.find({ serialNumber: { $in: allSerialNumbers } })
        .select('serialNumber status soldAt warrantyEndDate')
        .lean();
      for (const s of serialDocs) {
        serialWarrantyMap.set(s.serialNumber, {
          status: s.status,
          soldAt: s.soldAt || null,
          warrantyEndDate: s.warrantyEndDate || null
        });
      }
    }

    const enrichedOrders = orders.map((ord) => {
      const serialWarranties = {};
      for (const it of ord.items || []) {
        for (const sn of it.serialsAssigned || []) {
          if (serialWarrantyMap.has(sn)) {
            serialWarranties[sn] = serialWarrantyMap.get(sn);
          }
        }
      }
      return stripOrderCostPrices({
        ...ord,
        serialWarranties
      });
    });

    return {
      orders: enrichedOrders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  static async getMyOrderDetail(orderIdOrCode, customerId) {
    if (!orderIdOrCode) {
      throw new AppError('Mã đơn hàng hoặc ID không được để trống.', 400, 'VALIDATION_ERROR');
    }

    const ownerFilter = await OrderQueryService.buildCustomerOwnershipFilter(customerId);
    const isMongoId = mongoose.Types.ObjectId.isValid(orderIdOrCode);
    const idOrCodeFilter = isMongoId
      ? { $or: [{ _id: orderIdOrCode }, { orderCode: orderIdOrCode.toUpperCase() }] }
      : { orderCode: orderIdOrCode.toUpperCase() };

    const order = await Order.findOne({ $and: [ownerFilter, idOrCodeFilter] })
      .populate('branchId', 'name branchCode address phone')
      .lean();

    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng của bạn.', 404, 'ORDER_NOT_FOUND');
    }

    const delivery = await DeliveryService.getPublicStatus(order._id);
    return stripOrderCostPrices({ ...order, delivery });
  }

  static async getBranchOrders(targetBranchId, query = {}) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (targetBranchId) {
      filter.branchId = targetBranchId;
    }
    if (query.orderStatus && query.orderStatus !== 'ALL') {
      const statuses = String(query.orderStatus)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (statuses.length > 1) {
        filter.orderStatus = { $in: statuses };
      } else if (statuses.length === 1) {
        filter.orderStatus = statuses[0];
      }
    } else if (query.excludeStatuses) {
      const excluded = String(query.excludeStatuses)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (excluded.length > 0) {
        filter.orderStatus = { $nin: excluded };
      }
    }
    if (query.orderType) {
      filter.orderType = query.orderType;
    }
    if (query.fulfillmentMethod && query.fulfillmentMethod !== 'ALL') {
      filter.fulfillmentMethod = query.fulfillmentMethod;
    }
    const andConditions = [];
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
    if (query.staffId) filter.staffId = query.staffId === 'UNASSIGNED' ? null : new mongoose.Types.ObjectId(query.staffId);
    if (query.from || query.to) {
      filter.createdAt = {};
      if (query.from) filter.createdAt.$gte = new Date(query.from + 'T00:00:00+07:00');
      if (query.to) filter.createdAt.$lte = new Date(query.to + 'T23:59:59.999+07:00');
    }
    if (query.missingSerialOnly === 'true') {
      filter.$expr = { $anyElementTrue: [{ $map: {
        input: '$items', as: 'line', in: { $lt: [{ $size: { $ifNull: ['$$line.serialsAssigned', []] } }, '$$line.quantity'] }
      } }] };
    }
    if (query.slaFilter === 'OVERDUE') {
      const slaCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
      filter.createdAt = { ...filter.createdAt, $lte: filter.createdAt?.$lte < slaCutoff ? filter.createdAt.$lte : slaCutoff };
      if (!query.orderStatus || query.orderStatus === 'ALL') {
        filter.orderStatus = { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] };
      }
    } else if (query.slaFilter === 'NO_COORDS') {
      filter.fulfillmentMethod = FULFILLMENT_METHODS.DELIVERY;
      if (!query.orderStatus || query.orderStatus === 'ALL') {
        filter.orderStatus = { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] };
      }
      andConditions.push({
        $or: [{ 'customerInfo.lat': null }, { 'customerInfo.lat': { $exists: false } }]
      });
    }
    if (query.search && String(query.search).trim()) {
      const q = String(query.search).trim();
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      andConditions.push({
        $or: [
          { orderCode: regex },
          { 'customerInfo.fullName': regex },
          { 'customerInfo.phone': regex },
          { 'items.serialsAssigned': regex }
        ]
      });
    }
    if (andConditions.length === 1) {
      filter.$or = andConditions[0].$or;
    } else if (andConditions.length > 1) {
      filter.$and = andConditions;
    }

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('branchId', 'name branchCode address')
      .populate('staffId', 'fullName email')
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    let stats;
    if (query.includeStats === 'true') {
      const scope = targetBranchId ? { branchId: new mongoose.Types.ObjectId(targetBranchId) } : {};
      const [counts] = await Order.aggregate([
        { $match: { ...filter, ...scope } },
        { $group: {
          _id: null, totalCount: { $sum: 1 },
          posCount: { $sum: { $cond: [{ $eq: ['$orderType', ORDER_TYPES.POS_STORE] }, 1, 0] } },
          b2cCount: { $sum: { $cond: [{ $eq: ['$orderType', ORDER_TYPES.B2C_ONLINE] }, 1, 0] } },
          totalRevenue: { $sum: { $cond: [{ $eq: ['$orderStatus', ORDER_STATUS.CANCELLED] }, 0, '$totalAmount'] } }
        } }
      ]);
      const staffIds = await Order.distinct('staffId', scope);
      const staff = await User.find({ _id: { $in: staffIds.filter(Boolean) } }).select('fullName').lean();
      stats = { totalCount: 0, posCount: 0, b2cCount: 0, totalRevenue: 0, ...counts, staff };
    }
    let summary = null;
    if (query.includeSummary === 'true') {
      const summaryExcluded = query.excludeStatuses
        ? String(query.excludeStatuses)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [ORDER_STATUS.CANCELLED, ORDER_STATUS.RETURNED];
      const summaryBase = {
        ...(targetBranchId ? { branchId: targetBranchId } : {}),
        ...(query.orderType ? { orderType: query.orderType } : {}),
        ...(query.fulfillmentMethod && query.fulfillmentMethod !== 'ALL'
          ? { fulfillmentMethod: query.fulfillmentMethod }
          : {}),
        orderStatus: { $nin: summaryExcluded }
      };
      const slaCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const [
        totalAll,
        pendingCount,
        packingCount,
        readyCount,
        needSerialCount,
        clickCollectReadyCount,
        overdueSlaCount,
        unlocatedCount,
        branchLoadAgg
      ] = await Promise.all([
        Order.countDocuments(summaryBase),
        Order.countDocuments({ ...summaryBase, orderStatus: ORDER_STATUS.PENDING }),
        Order.countDocuments({
          ...summaryBase,
          orderStatus: { $in: [ORDER_STATUS.PROCESSING] }
        }),
        Order.countDocuments({
          ...summaryBase,
          orderStatus: { $in: [ORDER_STATUS.READY_FOR_SHIPPING, ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.SHIPPING] }
        }),
        Order.countDocuments({
          ...summaryBase,
          orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] },
          $or: [
            { 'items.serialsAssigned': { $exists: false } },
            { 'items.serialsAssigned': { $size: 0 } }
          ]
        }),
        Order.countDocuments({
          ...summaryBase,
          fulfillmentMethod: FULFILLMENT_METHODS.CLICK_COLLECT,
          orderStatus: { $ne: ORDER_STATUS.COMPLETED }
        }),
        Order.countDocuments({
          ...summaryBase,
          orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] },
          createdAt: { $lte: slaCutoff }
        }),
        Order.countDocuments({
          ...summaryBase,
          fulfillmentMethod: FULFILLMENT_METHODS.DELIVERY,
          orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] },
          $or: [{ 'customerInfo.lat': null }, { 'customerInfo.lat': { $exists: false } }]
        }),
        Order.aggregate([
          {
            $match: {
              ...(targetBranchId
                ? {
                    branchId: mongoose.Types.ObjectId.isValid(targetBranchId)
                      ? new mongoose.Types.ObjectId(targetBranchId)
                      : targetBranchId
                  }
                : {}),
              orderType: ORDER_TYPES.B2C_ONLINE,
              orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] }
            }
          },
          { $group: { _id: '$branchId', count: { $sum: 1 } } }
        ])
      ]);
      const branchLoads = {};
      for (const row of branchLoadAgg || []) {
        if (row?._id) branchLoads[String(row._id)] = Number(row.count || 0);
      }
      summary = {
        totalAll,
        pendingCount,
        packingCount,
        readyCount,
        needSerialCount,
        clickCollectReadyCount,
        overdueSlaCount,
        unlocatedCount,
        branchLoads
      };
    }

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      ...(stats && { stats }),
      ...(summary ? { summary } : {})
    };
  }

  static async getBranchAlerts(targetBranchId) {
    const baseFilter = {
      orderType: ORDER_TYPES.B2C_ONLINE,
      orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING] }
    };

    if (targetBranchId) {
      baseFilter.branchId = targetBranchId;
    }

    const [pendingCount, newCount, processingCount, alerts] = await Promise.all([
      Order.countDocuments(baseFilter),
      Order.countDocuments({ ...baseFilter, orderStatus: ORDER_STATUS.PENDING }),
      Order.countDocuments({ ...baseFilter, orderStatus: ORDER_STATUS.PROCESSING }),
      Order.find(baseFilter)
        .select('orderCode orderStatus paymentStatus paymentMethod totalAmount customerInfo branchId items.productName items.quantity items.sku createdAt')
        .populate('branchId', 'name branchCode')
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .lean()
    ]);

    return {
      pendingCount,
      newCount,
      processingCount,
      alerts
    };
  }

  static async getPickPackSlip(orderId, currentUser) {
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      throw new AppError('Mã ID đơn hàng không hợp lệ.', 400, 'INVALID_ID');
    }

    const order = await Order.findById(orderId)
      .populate('branchId', 'name branchCode address phone')
      .populate('staffId', 'fullName phone')
      .lean();

    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng yêu cầu.', 404, 'ORDER_NOT_FOUND');
    }

    if (currentUser && (currentUser.role === USER_ROLES.STAFF || currentUser.role === USER_ROLES.BRANCH_MANAGER)) {
      const orderBranchId = order.branchId?._id?.toString() || order.branchId?.toString();
      if (orderBranchId !== currentUser.branchId?.toString()) {
        throw new AppError('Bạn không có quyền truy cập phiếu nhặt hàng của chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
      }
    }

    const branchObjId = order.branchId?._id || order.branchId;
    const skuIds = (order.items || []).map((it) => it.productSkuId).filter(Boolean);

    let shelfMap = new Map();
    if (branchObjId && skuIds.length > 0) {
      const inventories = await BranchInventory.find({
        branchId: branchObjId,
        productSkuId: { $in: skuIds }
      })
        .select('productSkuId shelfLocation quantity')
        .lean();

      shelfMap = new Map(inventories.map((inv) => [inv.productSkuId.toString(), inv]));
    }

    const items = (order.items || []).map((item) => {
      const inv = item.productSkuId ? shelfMap.get(item.productSkuId.toString()) : null;
      return {
        ...item,
        shelfLocation: inv?.shelfLocation || 'Quầy / Kho chung',
        branchStock: typeof inv?.quantity === 'number' ? inv.quantity : null
      };
    });

    return {
      ...order,
      items
    };
  }

  static async getOrderByCode(orderCode, currentUser) {
    if (!orderCode) {
      throw new AppError('Mã đơn hàng không được để trống.', 400, 'VALIDATION_ERROR');
    }

    const order = await Order.findOne({ orderCode: orderCode.trim().toUpperCase() })
      .populate('branchId', 'name branchCode address phone')
      .populate('staffId', 'fullName email phone')
      .lean();

    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng yêu cầu.', 404, 'ORDER_NOT_FOUND');
    }

    if (currentUser) {
      if (currentUser.role === USER_ROLES.CUSTOMER) {
        let isOwner = false;
        if (order.customerId) {
          isOwner = order.customerId.toString() === currentUser.id.toString();
        } else if (order.customerInfo?.phone) {
          const user = await User.findById(currentUser.id).select('phone').lean();
          const userVariants = OrderQueryService.buildPhoneVariants(user?.phone);
          const orderVariants = OrderQueryService.buildPhoneVariants(order.customerInfo.phone);
          isOwner = userVariants.some((p) => orderVariants.includes(p));
        }
        if (!isOwner) {
          throw new AppError('Bạn không có quyền xem đơn hàng này.', 403, 'FORBIDDEN');
        }
        return stripOrderCostPrices(order);
      } else if (currentUser.role === USER_ROLES.SHIPPER) {
        const canView = await DeliveryService.canShipperViewOrder(order._id, currentUser);
        if (!canView) {
          throw new AppError('Shipper chỉ được xem đơn hàng đang được phân công giao cho mình.', 403, 'FORBIDDEN');
        }
        return stripOrderCostPrices(order);
      } else if (currentUser.role === USER_ROLES.STAFF || currentUser.role === USER_ROLES.BRANCH_MANAGER) {
        const orderBranchId = order.branchId?._id?.toString() || order.branchId?.toString();
        if (!currentUser.branchId || orderBranchId !== currentUser.branchId.toString()) {
          throw new AppError('Bạn không có quyền xem đơn hàng của chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
        }
      }
    }

    return order;
  }

  static async trackOrderPublic(orderCode, phone) {
    if (!orderCode || !phone) {
      throw new AppError('Vui lòng cung cấp mã đơn hàng và số điện thoại đặt hàng.', 400, 'VALIDATION_ERROR');
    }

    const cleanOrderCode = orderCode.trim().toUpperCase();
    const cleanPhone = phone.trim().replace(/\s+/g, '');
    const standardInputPhone = cleanPhone.startsWith('+84') ? '0' + cleanPhone.substring(3) : cleanPhone;

    const order = await Order.findOne({ orderCode: cleanOrderCode })
      .populate('branchId', 'name branchCode address phone')
      .lean();

    if (!order) {
      throw new AppError('Không tìm thấy thông tin đơn hàng với mã và số điện thoại đã cung cấp.', 404, 'ORDER_NOT_FOUND');
    }

    const orderPhone = (order.customerInfo?.phone || '').trim().replace(/\s+/g, '');
    const standardOrderPhone = orderPhone.startsWith('+84') ? '0' + orderPhone.substring(3) : orderPhone;

    if (standardOrderPhone !== standardInputPhone) {
      throw new AppError('Số điện thoại không khớp với thông tin đơn hàng đã đặt.', 404, 'ORDER_NOT_FOUND');
    }

    const rawPhone = order.customerInfo?.phone || '';
    const maskedPhone =
      rawPhone.length >= 10
        ? `${rawPhone.substring(0, 3)}****${rawPhone.slice(-3)}`
        : rawPhone;

    return {
      orderCode: order.orderCode,
      orderType: order.orderType,
      orderStatus: order.orderStatus,
      fulfillmentMethod: order.fulfillmentMethod,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      delivery: await DeliveryService.getPublicStatus(order._id),
      totalAmount: order.totalAmount,
      customerInfo: {
        fullName: order.customerInfo?.fullName || 'Khách hàng',
        phone: maskedPhone,
        address: order.customerInfo?.address || ''
      },
      branch: order.branchId
        ? {
            name: order.branchId.name,
            branchCode: order.branchId.branchCode,
            address: order.branchId.address,
            phone: order.branchId.phone
          }
        : null,
      items: (order.items || []).map((it) => ({
        productId: it.productId,
        productSkuId: it.productSkuId,
        productName: it.productName,
        sku: it.sku,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        subtotal: it.subtotal,
        serialsAssigned: Array.isArray(it.serialsAssigned) ? it.serialsAssigned : []
      })),
      completedAt: order.completedAt || null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt
    };
  }

  static async updateMyShippingAddress(orderId, payload, currentUser) {
    const ownerFilter = await OrderQueryService.buildCustomerOwnershipFilter(currentUser.id);
    const order = await Order.findOne({ $and: [{ _id: orderId }, ownerFilter] });
    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng của bạn.', 404, 'ORDER_NOT_FOUND');
    }

    if (order.fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT) {
      throw new AppError('Đơn nhận tại cửa hàng (Click & Collect) không hỗ trợ đổi địa chỉ giao hàng.', 400, 'INVALID_FULFILLMENT_METHOD');
    }

    if (![ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING].includes(order.orderStatus)) {
      throw new AppError(
        'Chỉ có thể đổi địa chỉ giao hàng khi đơn chưa xuất kho (PENDING hoặc PROCESSING).',
        400,
        'CANNOT_UPDATE_SHIPPING_ADDRESS'
      );
    }

    Object.assign(order.customerInfo, {
      fullName: payload.fullName,
      phone: payload.phone,
      address: payload.address,
      lat: typeof payload.lat === 'number' ? payload.lat : null,
      lng: typeof payload.lng === 'number' ? payload.lng : null
    });

    await order.save();
    return order;
  }
}
