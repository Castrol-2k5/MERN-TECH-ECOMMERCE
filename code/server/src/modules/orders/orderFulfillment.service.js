import { runMutation } from '../../config/transaction.js';
import { productsById } from '../products/productLookup.js';
import { Order, ORDER_TYPES, FULFILLMENT_METHODS, PAYMENT_STATUS, ORDER_STATUS, PAYMENT_METHODS } from './order.model.js';
import { BranchInventory } from '../inventory/inventory.model.js';
import { Serial, SERIAL_STATUS } from '../serials/serial.model.js';
import { Product } from '../products/product.model.js';
import { Branch } from '../branches/branch.model.js';
import { AppError } from '../../utils/appError.js';
import { USER_ROLES } from '../users/user.model.js';
import { PosShiftService } from '../shifts/posShift.service.js';
import { PosShift, SHIFT_STATUS } from '../shifts/posShift.model.js';
import { SettlementService } from '../accounting/settlement.service.js';
import { AuditLogService } from '../audit/auditLog.service.js';
import { AUDIT_ACTIONS } from '../audit/auditLog.model.js';
import { APPROVAL_THRESHOLDS } from '../approvals/approval.model.js';
import { Delivery } from '../delivery/delivery.model.js';
import { DeliveryService } from '../delivery/delivery.service.js';
import { resolveSkuUnitPrice, isSkuSerialManaged } from '../../utils/pricing.js';
import { changeSerials, serialsByNumber, releaseReserved, assignSerialsBySku } from './serialReservation.service.js';
import { OrderCheckoutService } from './orderCheckout.service.js';

export class OrderFulfillmentService {
  static async allocateOrder(orderId, branchId, currentUser) {
    return runMutation('order:' + orderId, async () => {
      if (currentUser && currentUser.role !== USER_ROLES.SUPER_ADMIN) {
        throw new AppError('Chỉ Trụ sở chính (SUPER_ADMIN) mới có quyền điều phối đơn sang chi nhánh khác.', 403, 'ACCESS_DENIED');
      }
      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Không tìm thấy đơn hàng cần điều phối.', 404, 'ORDER_NOT_FOUND');
      }
      if (![ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING].includes(order.orderStatus) ||
          await DeliveryService.hasActiveForOrder(order._id)) {
        throw new AppError('Chỉ điều phối đơn đang chờ xử lý và chưa giao vận.', 409, 'INVALID_ORDER_STATUS');
      }
      if (order.promotion && String(branchId) !== String(order.branchId)) {
        throw new AppError('Đơn đã giữ ưu đãi tại chi nhánh. Hãy xử lý tại chi nhánh ban đầu.', 409, 'PROMOTION_BRANCH_LOCKED');
      }
      if (order.fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT) {
        throw new AppError(
          'Đơn nhận tại cửa hàng (Click & Collect) do khách hàng tự chọn chi nhánh nên không thể điều phối sang chi nhánh khác.',
          400,
          'CLICK_COLLECT_ALLOCATION_FORBIDDEN'
        );
      }

      const branch = await Branch.findById(branchId).lean();
      if (!branch || !branch.isActive) {
        throw new AppError('Chi nhánh điều phối không tồn tại hoặc đã tạm dừng hoạt động.', 404, 'BRANCH_NOT_FOUND');
      }

      const oldBranchId = order.branchId?.toString();
      const newBranchId = branchId.toString();

      if (oldBranchId && oldBranchId !== newBranchId && Array.isArray(order.items) && order.items.length > 0) {
        const deductedNew = [];
        try {
          for (const item of order.items) {

            const updateRes = await BranchInventory.updateOne(
              {
                branchId: newBranchId,
                productSkuId: item.productSkuId,
                quantity: { $gte: item.quantity }
              },
              { $inc: { quantity: -item.quantity } }
            );

            if (updateRes.modifiedCount === 0) {
              throw new AppError(
                `Sản phẩm '${item.productName}' (${item.sku}) không đủ tồn kho tại chi nhánh điều phối mới.`,
                409,
                'PRODUCT_OUT_OF_STOCK'
              );
            }
            deductedNew.push({ branchId: newBranchId, productSkuId: item.productSkuId, quantity: item.quantity });
          }

          // Hoàn trả tồn kho cho chi nhánh cũ (nếu có bản ghi BranchInventory tại chi nhánh cũ)
          for (const item of order.items) {
            await BranchInventory.updateOne(
              { branchId: oldBranchId, productSkuId: item.productSkuId },
              { $inc: { quantity: item.quantity } }
            );
          }
        } catch (err) {
          for (const d of deductedNew) {
            await BranchInventory.updateOne(
              { branchId: d.branchId, productSkuId: d.productSkuId },
              { $inc: { quantity: d.quantity } }
            );
          }
          throw err;
        }
      }

      if (oldBranchId !== newBranchId) {
        await releaseReserved(order);
        for (const item of order.items) item.serialsAssigned = [];
      }
      order.branchId = branchId;
      order.orderStatus = ORDER_STATUS.PROCESSING;
      await order.save();

      await AuditLogService.record({
        actor: currentUser,
        action: AUDIT_ACTIONS.ORDER_ALLOCATE,
        target: {
          model: 'Order',
          entityId: order._id,
          code: order.orderCode,
          name: 'Điều phối đơn ' + order.orderCode + ' sang ' + branch.name
        },
        changes: {
          before: { branchId: oldBranchId || null },
          after: { branchId: newBranchId, orderStatus: order.orderStatus }
        }
      });

      return order;
    });
  }

  static async dispatchOrder(orderId, payload, currentUser) {
    return runMutation('order:' + orderId, async () => {
      const { serials, orderStatus } = payload;
      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Không tìm thấy đơn hàng cần đóng gói.', 404, 'ORDER_NOT_FOUND');
      }

      if (currentUser.role !== USER_ROLES.SUPER_ADMIN) {
        const orderBranchId = order.branchId?.toString();
        if (orderBranchId && orderBranchId !== currentUser.branchId?.toString()) {
          throw new AppError('Bạn không có quyền đóng gói đơn hàng thuộc chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
        }
      }

      if (![ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING].includes(order.orderStatus)) {
        throw new AppError(
          `Chỉ có thể đóng gói đơn hàng ở trạng thái PENDING hoặc PROCESSING (hiện tại: ${order.orderStatus}).`,
          400,
          'INVALID_ORDER_STATUS'
        );
      }

      const readyStatus = order.fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT
        ? ORDER_STATUS.READY_FOR_PICKUP
        : ORDER_STATUS.READY_FOR_SHIPPING;
      if (orderStatus && orderStatus !== readyStatus) {
        throw new AppError(
          'Trạng thái đóng gói phải phù hợp với phương thức nhận hàng của đơn.',
          400,
          'INVALID_ORDER_STATUS'
        );
      }

      if (Array.isArray(serials) && serials.length > 0) {
        const cleanSerials = serials.map((s) => String(s).trim().toUpperCase()).filter(Boolean);

        if (new Set(cleanSerials).size !== cleanSerials.length) {
          throw new AppError('Danh sách Serial gán vào đơn chứa mã trùng lặp.', 400, 'VALIDATION_ERROR');
        }

        const foundSerials = await Serial.find({ serialNumber: { $in: cleanSerials } }).lean();
        if (foundSerials.length !== cleanSerials.length) {
          throw new AppError('Một số mã Serial/IMEI không tồn tại trong hệ thống kho.', 400, 'SERIAL_NOT_FOUND');
        }

        const orderBranchId = order.branchId?.toString();
        for (const s of foundSerials) {
          if (s.status !== SERIAL_STATUS.IN_STOCK) {
            throw new AppError(
              `Mã Serial '${s.serialNumber}' không ở trạng thái khả dụng trong kho (Trạng thái: ${s.status}).`,
              400,
              'INVALID_SERIAL_STATUS'
            );
          }
          if (orderBranchId && s.branchId?.toString() !== orderBranchId) {
            throw new AppError(
              `Mã Serial '${s.serialNumber}' không thuộc kho của chi nhánh được giao xử lý đơn hàng này.`,
              400,
              'CROSS_BRANCH_ACCESS_DENIED'
            );
          }
        }

        assignSerialsBySku(order.items, foundSerials);

        // Kiểm tra mọi dòng quản lý theo Serial đã được gán đủ Serial trước khi giữ chỗ
        const dispatchProducts = await Product.find({
          _id: { $in: order.items.map((it) => it.productId).filter(Boolean) }
        }).select('_id isSerialManaged skus._id skus.isSerialManaged').lean();
        const dispatchProdMap = new Map(dispatchProducts.map((p) => [String(p._id), p]));
        for (const item of order.items) {
          const prod = dispatchProdMap.get(String(item.productId));
          const sku = prod?.skus?.find((s) => String(s._id) === String(item.productSkuId));
          const requiresSerial = isSkuSerialManaged(sku, prod);
          if (requiresSerial && (item.serialsAssigned?.length || 0) !== Number(item.quantity || 1)) {
            throw new AppError(
              `Sản phẩm '${item.productName}' quản lý theo Serial, cần gán đủ ${item.quantity} mã Serial trước khi đóng gói.`,
              400,
              'SERIAL_COUNT_MISMATCH'
            );
          }
        }

        // Giữ Serial ở trạng thái RESERVED cho đơn hàng; bảo hành chỉ kích hoạt khi COMPLETED
        await changeSerials(order, cleanSerials, { status: SERIAL_STATUS.IN_STOCK },
          {
            $set: {
              status: SERIAL_STATUS.RESERVED,
              orderId: order._id
            }
          }
        );
      } else {
        const dispatchProducts = await Product.find({
          _id: { $in: order.items.map((it) => it.productId).filter(Boolean) }
        }).select('_id isSerialManaged skus._id skus.isSerialManaged').lean();
        const dispatchProdMap = new Map(dispatchProducts.map((p) => [String(p._id), p]));
        for (const item of order.items) {
          const prod = dispatchProdMap.get(String(item.productId));
          const sku = prod?.skus?.find((s) => String(s._id) === String(item.productSkuId));
          const requiresSerial = isSkuSerialManaged(sku, prod);
          if (requiresSerial && (item.serialsAssigned?.length || 0) !== Number(item.quantity || 1)) {
            throw new AppError(
              `Sản phẩm '${item.productName}' quản lý theo Serial, cần gán đủ ${item.quantity} mã Serial trước khi đóng gói.`,
              400,
              'SERIAL_COUNT_MISMATCH'
            );
          }
        }
      }

      const previousStatus = order.orderStatus;
      order.orderStatus = readyStatus;
      await order.save();
      await AuditLogService.record({
        actor: { ...currentUser, branchId: order.branchId },
        action: AUDIT_ACTIONS.ORDER_DISPATCH,
        target: {
          model: 'Order',
          entityId: order._id,
          code: order.orderCode,
          name: `Đóng gói / bàn giao vận chuyển ${order.orderCode}`
        },
        changes: {
          before: { orderStatus: previousStatus },
          after: {
            orderStatus: order.orderStatus,
            assignedSerialCount: (order.items || []).reduce((sum, item) => sum + (item.serialsAssigned || []).length, 0)
          }
        },
        context: { notes: `Đơn được chuẩn bị giao theo phương thức ${order.fulfillmentMethod || 'N/A'}.` }
      });

      return order;
    });
  }

  static async applyCounterItemEdits(order, nextItemsPayload) {
    const branchId = order.branchId;
    const oldSerials = (order.items || []).flatMap((it) => it.serialsAssigned || []);
    const oldQtyMap = new Map();
    (order.items || []).forEach((it) => {
      const k = String(it.productSkuId);
      oldQtyMap.set(k, (oldQtyMap.get(k) || 0) + Number(it.quantity || 1));
    });

    const newQtyMap = new Map();
    const enrichedItems = [];
    const newSerialsAll = [];
    let calculatedTotal = 0;
    const byNumber = await serialsByNumber(nextItemsPayload);
    const products = await productsById(nextItemsPayload);
    for (const item of nextItemsPayload) {
      const product = products.get(String(item.productId));
      if (!product || !product.isActive) {
        throw new AppError('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.', 404, 'PRODUCT_NOT_FOUND');
      }
      const sku = product.skus?.find((s) => s._id.toString() === item.productSkuId.toString());
      if (!sku || !sku.isActive) {
        throw new AppError(`Biến thể SKU của '${product.name}' không tồn tại.`, 400, 'SKU_NOT_FOUND');
      }

      const isSerialManaged = isSkuSerialManaged(sku, product);
      const cleanSerials = Array.isArray(item.serialsAssigned)
        ? item.serialsAssigned.map((s) => String(s).trim().toUpperCase()).filter(Boolean)
        : [];

      if (isSerialManaged && cleanSerials.length !== item.quantity) {
        throw new AppError(
          `Sản phẩm '${product.name}' quản lý theo Serial, cần đủ ${item.quantity} mã Serial.`,
          400,
          'SERIAL_COUNT_MISMATCH'
        );
      }

      if (cleanSerials.length > 0) {
        if (new Set(cleanSerials).size !== cleanSerials.length) {
        throw new AppError('Danh sách Serial gán vào đơn chứa mã trùng lặp.', 400, 'VALIDATION_ERROR');
      }
        const foundSerials = cleanSerials.map(sn => byNumber.get(sn)).filter(Boolean);
        if (foundSerials.length !== cleanSerials.length) {
          throw new AppError('Một số mã Serial/IMEI không tồn tại trong kho.', 400, 'SERIAL_NOT_FOUND');
        }
        for (const s of foundSerials) {
          const belongsToThisOrder = s.orderId?.toString() === order._id.toString();
          const available = s.status === SERIAL_STATUS.IN_STOCK || (belongsToThisOrder && s.status === SERIAL_STATUS.RESERVED);
          if (!available || String(s.branchId) !== String(branchId) || String(s.productSkuId) !== String(sku._id)) {
            throw new AppError(`Mã Serial '${s.serialNumber}' không khả dụng tại chi nhánh này.`, 400, 'INVALID_SERIAL_STATUS');
          }
        }
        newSerialsAll.push(...cleanSerials);
      }

      const skuKey = String(sku._id);
      newQtyMap.set(skuKey, (newQtyMap.get(skuKey) || 0) + Number(item.quantity || 1));

      const unitPrice = resolveSkuUnitPrice(sku);
      const subtotal = unitPrice * Number(item.quantity || 1);
      calculatedTotal += subtotal;

      enrichedItems.push({
        productId: product._id,
        productSkuId: sku._id,
        productName: product.name,
        sku: sku.sku,
        quantity: Number(item.quantity || 1),
        unitPrice,
        costPrice: Math.max(0, Number(sku.costPrice || 0)),
        subtotal,
        serialsAssigned: cleanSerials
      });
    }

    if (new Set(newSerialsAll).size !== newSerialsAll.length) {
      throw new AppError('Một Serial chỉ được gán cho một dòng hàng.', 400, 'VALIDATION_ERROR');
    }
    const allSkuKeys = new Set([...oldQtyMap.keys(), ...newQtyMap.keys()]);
    const extraDeducted = [];
    try {
      for (const skuKey of allSkuKeys) {
        const delta = (newQtyMap.get(skuKey) || 0) - (oldQtyMap.get(skuKey) || 0);
        if (delta > 0) {
          const updatedInv = await BranchInventory.findOneAndUpdate(
            { branchId, productSkuId: skuKey, quantity: { $gte: delta } },
            { $inc: { quantity: -delta } },
            { new: true }
          );
          if (!updatedInv) {
            throw new AppError('Tồn kho chi nhánh không đủ cho sản phẩm vừa thêm/tăng số lượng.', 409, 'PRODUCT_OUT_OF_STOCK');
          }
          extraDeducted.push({ branchId, productSkuId: skuKey, quantity: delta });
        }
      }
      for (const skuKey of allSkuKeys) {
        const delta = (newQtyMap.get(skuKey) || 0) - (oldQtyMap.get(skuKey) || 0);
        if (delta < 0) {
          await BranchInventory.updateOne(
            { branchId, productSkuId: skuKey },
            { $inc: { quantity: Math.abs(delta) } }
          );
        }
      }
    } catch (err) {
      for (const d of extraDeducted) {
        await BranchInventory.updateOne(
          { branchId: d.branchId, productSkuId: d.productSkuId },
          { $inc: { quantity: d.quantity } }
        );
      }
      throw err;
    }

    // Nhả Serial cũ không còn nằm trong đơn mới
    const newSerialSet = new Set(newSerialsAll);
    const removedSerials = oldSerials.filter((sn) => !newSerialSet.has(String(sn).toUpperCase()));
    if (removedSerials.length > 0) {
      await changeSerials(order, removedSerials, { orderId: order._id, status: SERIAL_STATUS.RESERVED },
        { $set: { status: SERIAL_STATUS.IN_STOCK, soldAt: null, warrantyEndDate: null, orderId: null } }
      );
    }

    order.items = enrichedItems;
    order.totalAmount = calculatedTotal;
  }

  static async completeOrder(orderId, payload = {}, currentUser, options = {}) {
    return runMutation('order:' + orderId, async () => {
      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Không tìm thấy đơn hàng cần bàn giao.', 404, 'ORDER_NOT_FOUND');
      }

      if (currentUser.role !== USER_ROLES.SUPER_ADMIN) {
        const orderBranchId = order.branchId?.toString();
        if (orderBranchId && orderBranchId !== currentUser.branchId?.toString()) {
          throw new AppError('Bạn không có quyền bàn giao đơn hàng thuộc chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
        }
      }

      if (order.orderStatus === ORDER_STATUS.COMPLETED) {
        throw new AppError('Đơn hàng đã được hoàn tất trước đó.', 400, 'ORDER_ALREADY_COMPLETED');
      }

      if (order.orderStatus === ORDER_STATUS.CANCELLED) {
        throw new AppError('Không thể hoàn tất đơn hàng đã bị hủy.', 400, 'ORDER_ALREADY_CANCELLED');
      }

      if (!options.delivery && order.orderType === ORDER_TYPES.B2C_ONLINE &&
          order.fulfillmentMethod === FULFILLMENT_METHODS.DELIVERY) {
        throw new AppError('Vui lòng hoàn tất đơn trên màn hình giao hàng.', 409, 'DELIVERY_IN_PROGRESS');
      }
      if (order.paymentMethod !== PAYMENT_METHODS.CASH && order.paymentStatus !== PAYMENT_STATUS.PAID) {
        throw new AppError('Vui lòng chờ ghi nhận thanh toán VNPay trước khi bàn giao.', 409, 'ORDER_PAYMENT_PENDING');
      }

      if (order.fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT && order.branchId) {
        const openShift = await PosShift.findOne({ branchId: order.branchId, status: SHIFT_STATUS.OPEN }).lean();
        if (!openShift) {
          throw new AppError('Vui lòng mở ca bán hàng trước khi bàn giao đơn Click & Collect tại quầy.', 400, 'SHIFT_NOT_OPEN');
        }
      }

      const previousStatus = order.orderStatus;
      const previousPaymentStatus = order.paymentStatus;
      const previousTotal = Number(order.totalAmount || 0);
      const wasPaidOnline = order.paymentStatus === PAYMENT_STATUS.PAID;
      let { serials, items: nextItemsPayload } = payload;
      const { paymentMethod } = payload;
      if (order.promotion && nextItemsPayload?.length) {
        const sameItems = order.items.length === nextItemsPayload.length && order.items.every((item, index) => {
          const next = nextItemsPayload[index];
          return String(item.productSkuId) === String(next.productSkuId) && item.quantity === next.quantity;
        });
        if (!sameItems) {
          throw new AppError('Đơn có ưu đãi giữ nguyên mặt hàng đã đặt. Hãy bán hàng mua thêm trên hóa đơn riêng.', 409, 'PROMOTION_ITEMS_LOCKED');
        }
        serials = nextItemsPayload.flatMap((item) => item.serialsAssigned || []);
        nextItemsPayload = undefined;
      }
      if (
        wasPaidOnline &&
        currentUser?.role === USER_ROLES.STAFF &&
        Array.isArray(nextItemsPayload) &&
        nextItemsPayload.length > 0
      ) {
        let estimatedNewTotal = 0;
        const products = await productsById(nextItemsPayload);
        for (const nextIt of nextItemsPayload) {
          const p = products.get(String(nextIt.productId));
          const s = p?.skus?.find((sk) => sk._id.toString() === String(nextIt.productSkuId));
          if (s) {
            estimatedNewTotal += Number(s.salePrice || s.price || 0) * Number(nextIt.quantity || 1);
          }
        }
        const estimatedDelta = estimatedNewTotal - previousTotal;
        if (estimatedDelta < -APPROVAL_THRESHOLDS.HIGH_VALUE_RETURN_VND) {
          throw new AppError(
            `Số tiền hoàn chênh lệch ${Math.abs(estimatedDelta).toLocaleString('vi-VN')} ₫ vượt ngưỡng ${APPROVAL_THRESHOLDS.HIGH_VALUE_RETURN_VND.toLocaleString('vi-VN')} ₫, cần Quản lý Chi nhánh phê duyệt.`,
            403,
            'APPROVAL_REQUIRED'
          );
        }
      }
      let previousReservation;
      if (Array.isArray(nextItemsPayload) && nextItemsPayload.length > 0) {
        await OrderFulfillmentService.applyCounterItemEdits(order, nextItemsPayload);
      } else if (Array.isArray(serials) && serials.length > 0) {
        const cleanSerials = serials.map((s) => String(s).trim().toUpperCase()).filter(Boolean);
        if (new Set(cleanSerials).size !== cleanSerials.length) {
          throw new AppError('Danh sách Serial gán vào đơn chứa mã trùng lặp.', 400, 'VALIDATION_ERROR');
        }
        const foundSerials = await Serial.find({ serialNumber: { $in: cleanSerials } });

        if (foundSerials.length !== cleanSerials.length) {
          throw new AppError('Một số mã Serial/IMEI không tồn tại trong hệ thống kho.', 400, 'SERIAL_NOT_FOUND');
        }

        for (const s of foundSerials) {
          if (order.branchId && s.branchId?.toString() !== order.branchId.toString()) {
            throw new AppError(
              `Mã Serial '${s.serialNumber}' không thuộc kho của chi nhánh xử lý đơn hàng.`,
              400,
              'CROSS_BRANCH_ACCESS_DENIED'
            );
          }
          if (s.status !== SERIAL_STATUS.IN_STOCK && !(s.status === SERIAL_STATUS.RESERVED && String(s.orderId) === String(order._id))) {
            throw new AppError(`Mã Serial '${s.serialNumber}' không khả dụng để xuất bán.`, 400, 'INVALID_SERIAL_STATUS');
          }
        }

        previousReservation = order.toObject();
        assignSerialsBySku(order.items, foundSerials);
      }

      const itemProdIds = (order.items || []).map((it) => it.productId).filter(Boolean);
      const itemProdDocs = await Product.find({ _id: { $in: itemProdIds } }).select('_id isSerialManaged skus._id skus.isSerialManaged name').lean();
      const itemProdMap = new Map(itemProdDocs.map((pr) => [String(pr._id), pr]));
      for (const item of order.items || []) {
        const prod = itemProdMap.get(String(item.productId));
        const sku = prod?.skus?.find(({ _id }) => String(_id) === String(item.productSkuId));
        const isSerialManaged = isSkuSerialManaged(sku, prod);
        const assignedLen = Array.isArray(item.serialsAssigned) ? item.serialsAssigned.length : 0;
        const reqQty = Number(item.quantity || 1);
        if (isSerialManaged && assignedLen !== reqQty) {
          throw new AppError(
            `Sản phẩm '${item.productName || prod?.name || ''}' quản lý theo Serial, cần gán đủ ${reqQty} mã Serial trước khi bàn giao.`,
            400,
            'SERIAL_COUNT_MISMATCH'
          );
        }
      }

      const allAssignedSerials = (order.items || []).flatMap((it) => it.serialsAssigned || []);
      if (previousReservation) await releaseReserved(previousReservation, allAssignedSerials);
      if (allAssignedSerials.length > 0) {
        const now = new Date();
        const warrantyEndDate = new Date(now);
        warrantyEndDate.setFullYear(warrantyEndDate.getFullYear() + 1);

        await changeSerials(order, allAssignedSerials, {
          $or: [{ status: SERIAL_STATUS.IN_STOCK }, { status: SERIAL_STATUS.RESERVED, orderId: order._id }]
        },
          {
            $set: {
              status: SERIAL_STATUS.SOLD,
              soldAt: now,
              warrantyEndDate,
              orderId: order._id
            }
          }
        );
      }

      const prepaidAmount = wasPaidOnline ? previousTotal : 0;
      const netDelta = Number(order.totalAmount || 0) - prepaidAmount;
      order.orderStatus = ORDER_STATUS.COMPLETED;
      order.paymentStatus = PAYMENT_STATUS.PAID;
      if (paymentMethod && !wasPaidOnline) {
        order.paymentMethod = paymentMethod;
      }
      if (!options.delivery) {
        order.staffId = currentUser.id || currentUser._id;
      }
      order.completedAt = new Date();
      if (!options.delivery && netDelta !== 0) {
        order.paymentEntries.push({
          amount: netDelta,
          at: order.completedAt,
          method: paymentMethod || order.paymentMethod,
          actorId: currentUser.id || currentUser._id
        });
      }
      await order.save();

      if (!options.delivery && (paymentMethod || order.paymentMethod) === PAYMENT_METHODS.CASH && netDelta !== 0) {
        try {
          if (netDelta > 0) {
            await PosShiftService.recordCashSale(
              order.branchId,
              currentUser.id || currentUser._id,
              netDelta
            );
          } else {
            await PosShiftService.recordCashRefund(
              order.branchId,
              currentUser.id || currentUser._id,
              Math.abs(netDelta)
            );
          }
        } catch (shiftErr) {
          console.warn('Could not record pickup cash delta to POS shift:', shiftErr.message);
        }
      }

      if (wasPaidOnline && order.paymentEntries.some((entry) => entry.method === PAYMENT_METHODS.VNPAY && entry.amount > 0)) {
        try {
          await SettlementService.recordOrderSettlement(order);
        } catch (settleErr) {
          console.warn('Could not record order settlement:', settleErr.message);
        }
      }
      await OrderCheckoutService.syncCompletedBenefits(order);
      await AuditLogService.record({
        actor: { ...currentUser, branchId: order.branchId },
        action: AUDIT_ACTIONS.ORDER_COMPLETE,
        target: { model: 'Order', entityId: order._id, code: order.orderCode },
        changes: {
          before: { orderStatus: previousStatus, paymentStatus: previousPaymentStatus },
          after: { orderStatus: order.orderStatus, totalAmount: order.totalAmount, paymentStatus: order.paymentStatus }
        },
        context: { notes: "Chênh lệch thanh toán: " + netDelta }
      });

      const populated = await Order.findById(order._id)
        .populate('branchId', 'name branchCode address phone')
        .populate('staffId', 'fullName email phone')
        .lean();

      return populated || order;
    });
  }

  static async shipOrder(orderId, currentUser) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng.', 404, 'ORDER_NOT_FOUND');
    }

    if (currentUser.role !== USER_ROLES.SUPER_ADMIN) {
      const orderBranchId = order.branchId?.toString();
      if (orderBranchId && orderBranchId !== currentUser.branchId?.toString()) {
        throw new AppError('Bạn không có quyền thao tác đơn hàng thuộc chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
      }
    }

    if (order.fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT) {
      throw new AppError('Đơn nhận tại cửa hàng không dùng trạng thái đang giao (SHIPPING).', 400, 'INVALID_FULFILLMENT_METHOD');
    }

    if (![ORDER_STATUS.READY_FOR_SHIPPING, ORDER_STATUS.SHIPPING].includes(order.orderStatus)) {
      throw new AppError(
        `Chỉ có thể chuyển sang Đang giao khi đơn ở trạng thái READY_FOR_SHIPPING (hiện tại: ${order.orderStatus}).`,
        400,
        'INVALID_ORDER_STATUS'
      );
    }

    const shipment = await Delivery.findOne({ orderId: order._id, branchId: order.branchId }).select('_id').lean();
    if (!shipment) {
      throw new AppError('Đơn hàng chưa được phân công giao vận.', 409, 'DELIVERY_ASSIGNMENT_REQUIRED');
    }
    await DeliveryService.start(shipment._id, currentUser);
    return Order.findById(order._id);
  }

  static async exchangeSku(orderId, payload, currentUser) {
    return runMutation('order:' + orderId, async () => {
      const { oldProductSkuId, newProductSkuId, newSerialNumber, paymentMethod = 'CASH', note } = payload;
      if (currentUser?.role !== USER_ROLES.SUPER_ADMIN) {
        const targetOrd = await Order.findById(orderId).select('branchId').lean();
        const orderBranchId = targetOrd?.branchId?.toString();
        if (orderBranchId && orderBranchId !== currentUser?.branchId?.toString()) {
          throw new AppError('Bạn không có quyền đổi SKU cho đơn hàng thuộc chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
        }
      }

      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Không tìm thấy đơn hàng cần đổi SKU.', 404, 'ORDER_NOT_FOUND');
      }
      if (order.promotion || await DeliveryService.hasActiveForOrder(order._id)) {
        throw new AppError('Đơn có ưu đãi hoặc đang giao vận cần xử lý qua luồng đổi/trả.', 409, 'ORDER_ITEMS_LOCKED');
      }

      if ([ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED, ORDER_STATUS.RETURNED, ORDER_STATUS.PARTIALLY_RETURNED].includes(order.orderStatus)) {
        throw new AppError(
          `Không thể đổi SKU cho đơn hàng ở trạng thái ${order.orderStatus}.`,
          400,
          'INVALID_ORDER_STATUS'
        );
      }

      // 1. Kiểm tra item cũ trong đơn
      const itemIndex = (order.items || []).findIndex(
        (it) => it.productSkuId.toString() === oldProductSkuId.toString()
      );
      if (itemIndex === -1) {
        throw new AppError('SKU cũ không tồn tại trong đơn hàng này.', 404, 'OLD_SKU_NOT_IN_ORDER');
      }
      const oldItem = order.items[itemIndex];

      // 2. Tìm sản phẩm và SKU mới
      const targetProduct = await Product.findOne({ 'skus._id': newProductSkuId }).lean();
      if (!targetProduct?.isActive) {
        throw new AppError('Không tìm thấy sản phẩm chứa SKU mới yêu cầu.', 404, 'TARGET_SKU_NOT_FOUND');
      }
      const targetSku = targetProduct.skus.find((s) => s._id.toString() === newProductSkuId.toString());
      if (!targetSku?.isActive) {
        throw new AppError('Không tìm thấy SKU mới trong hệ thống.', 404, 'TARGET_SKU_NOT_FOUND');
      }

      // 3. Kiểm tra tồn kho SKU mới tại chi nhánh
      const branchId = order.branchId;
      if (!branchId) {
        throw new AppError('Đơn hàng chưa được gắn với chi nhánh cụ thể.', 400, 'ORDER_NO_BRANCH');
      }

      // 3. Pre-flight validate mã Serial mới (nếu có) trước khi thay đổi tồn kho
      let newSerials = [];
      let serialDocToReserve = null;
      if (newSerialNumber && newSerialNumber.trim()) {
        const cleanSerial = newSerialNumber.trim().toUpperCase();
        serialDocToReserve = await Serial.findOne({
          serialNumber: cleanSerial,
          productSkuId: newProductSkuId,
          branchId
        });
        if (!serialDocToReserve) {
          throw new AppError(
            `Mã Serial/IMEI ${cleanSerial} không tồn tại hoặc không thuộc chi nhánh này.`,
            400,
            'INVALID_SERIAL'
          );
        }
        if (serialDocToReserve.status !== SERIAL_STATUS.IN_STOCK) {
          throw new AppError(
            `Mã Serial ${cleanSerial} đang ở trạng thái ${serialDocToReserve.status}, không thể gán.`,
            400,
            'SERIAL_NOT_AVAILABLE'
          );
        }
        newSerials = [cleanSerial];
      }

      const oldTotal = Number(oldItem.unitPrice || 0) * Number(oldItem.quantity || 1);
      const newUnitPrice = resolveSkuUnitPrice(targetSku);
      const newTotal = newUnitPrice * Number(oldItem.quantity || 1);
      const priceDifference = newTotal - oldTotal;
      const oldTotalAmount = Number(order.totalAmount || 0);
      const paid = order.paymentStatus === PAYMENT_STATUS.PAID;
      if (currentUser.role === USER_ROLES.STAFF && Math.abs(priceDifference) >= APPROVAL_THRESHOLDS.HIGH_VALUE_RETURN_VND) {
        throw new AppError('Cần quản lý duyệt chênh lệch đổi SKU.', 403, 'APPROVAL_REQUIRED');
      }
      if (paid && priceDifference && paymentMethod === 'NONE') {
        throw new AppError('Thiếu phương thức thanh toán chênh lệch.', 400, 'INVALID_PAYMENT_METHOD');
      }
      if (paid && priceDifference && !await PosShift.exists({ branchId, status: SHIFT_STATUS.OPEN })) {
        throw new AppError('Vui lòng mở ca bán hàng.', 409, 'SHIFT_NOT_OPEN');
      }
      const updatedNewInv = await BranchInventory.findOneAndUpdate(
        { branchId, productSkuId: newProductSkuId, quantity: { $gte: oldItem.quantity } },
        { $inc: { quantity: -oldItem.quantity } },
        { new: true }
      );
      if (!updatedNewInv) {
        const curInv = await BranchInventory.findOne({ branchId, productSkuId: newProductSkuId }).lean();
        throw new AppError(
          `Chi nhánh hiện không đủ tồn kho SKU mới (${targetSku.sku}). Số lượng tồn khả dụng: ${curInv?.quantity || 0}.`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }

      // 5. Hoàn trả tồn kho và Serial của SKU cũ
      await BranchInventory.updateOne(
        { branchId, productSkuId: oldItem.productSkuId },
        { $inc: { quantity: oldItem.quantity } }
      );

      if (oldItem.serialsAssigned && oldItem.serialsAssigned.length > 0) {
        await changeSerials(order, oldItem.serialsAssigned, { orderId: order._id, status: SERIAL_STATUS.RESERVED },
          {
            $set: {
              status: SERIAL_STATUS.IN_STOCK,
              orderId: null,
              orderItemId: null,
              soldAt: null,
              warrantyEndDate: null
            }
          }
        );
      }

      // 6. Giữ Serial mới ở trạng thái RESERVED cho đơn hàng
      if (serialDocToReserve) {
        const reserved = await Serial.updateOne(
          { _id: serialDocToReserve._id, branchId, productSkuId: newProductSkuId, status: SERIAL_STATUS.IN_STOCK },
          {
            $set: {
              status: SERIAL_STATUS.RESERVED,
              orderId: order._id,
              orderItemId: oldItem._id
            }
          }
        );
        if (!reserved.modifiedCount) throw new AppError('Serial đã được sử dụng.', 409, 'INVALID_SERIAL_STATUS');
      }

      // 7. Tính toán chênh lệch giá

      // Chuẩn hóa phương thức thanh toán chênh lệch cho paymentEntries & PosShift
      const normalizeExchangeMethod = (method) => {
        if (method === PAYMENT_METHODS.CASH) return PAYMENT_METHODS.CASH;
        if (method === PAYMENT_METHODS.VNPAY) return PAYMENT_METHODS.VNPAY;
        if (method === PAYMENT_METHODS.STRIPE) return PAYMENT_METHODS.STRIPE;
        if (['TRANSFER', 'CARD', PAYMENT_METHODS.BANK_TRANSFER].includes(method)) {
          return PAYMENT_METHODS.BANK_TRANSFER;
        }
        return PAYMENT_METHODS.CASH;
      };
      const resolvedMethod = paid && priceDifference !== 0 ? normalizeExchangeMethod(paymentMethod) : 'NONE';

      // 8. Cập nhật order.items
      order.items[itemIndex] = {
        _id: oldItem._id,
        productId: targetProduct._id,
        productSkuId: targetSku._id,
        productName: `${targetProduct.name} - ${targetSku.sku}`,
        sku: targetSku.sku,
        quantity: oldItem.quantity,
        unitPrice: newUnitPrice,
        costPrice: Math.max(0, Number(targetSku.costPrice || 0)),
        subtotal: newTotal,
        serialsAssigned: newSerials
      };

      order.totalAmount = Math.max(0, oldTotalAmount + priceDifference);

      // 9. Ghi vết lịch sử đổi SKU & dòng tiền thu bù / hoàn chênh lệch
      if (!order.exchangeHistory) order.exchangeHistory = [];
      order.exchangeHistory.push({
        exchangedAt: new Date(),
        exchangedBy: currentUser?.id || currentUser?._id,
        oldProductSkuId: oldItem.productSkuId,
        oldSku: oldItem.sku,
        oldProductName: oldItem.productName,
        newProductSkuId: targetSku._id,
        newSku: targetSku.sku,
        newProductName: `${targetProduct.name} - ${targetSku.sku}`,
        oldUnitPrice: oldItem.unitPrice,
        newUnitPrice,
        priceDifference,
        paymentMethod: resolvedMethod,
        note: note || 'Đổi SKU theo yêu cầu của khách tại quầy'
      });

      if (paid && priceDifference !== 0) {
        if (!order.paymentEntries) order.paymentEntries = [];
        order.paymentEntries.push({
          method: resolvedMethod,
          amount: priceDifference,
          at: new Date(),
          actorId: currentUser?.id || currentUser?._id || null,
          reference: `EXCHANGE:${oldItem.sku}->${targetSku.sku}`
        });
      }

      await order.save();

      if (paid && priceDifference !== 0 && resolvedMethod === PAYMENT_METHODS.CASH) {
        const cashierId = currentUser.id || currentUser._id;
        const shift = priceDifference > 0
          ? await PosShiftService.recordCashSale(order.branchId, cashierId, priceDifference)
          : await PosShiftService.recordCashRefund(order.branchId, cashierId, -priceDifference);
        if (!shift) throw new AppError('Ca bán hàng đã đóng.', 409, 'SHIFT_NOT_OPEN');
      }

      await AuditLogService.record({
        actor: currentUser,
        action: AUDIT_ACTIONS.ORDER_EXCHANGE_SKU,
        target: {
          model: 'Order',
          entityId: order._id,
          code: order.orderCode,
          name: `Đổi SKU đơn ${order.orderCode}`
        },
        changes: {
          before: {
            sku: oldItem.sku,
            unitPrice: oldItem.unitPrice,
            totalAmount: oldTotalAmount
          },
          after: {
            sku: targetSku.sku,
            unitPrice: newUnitPrice,
            totalAmount: order.totalAmount,
            priceDifference,
            paymentMethod: resolvedMethod
          }
        },
        context: {
          reason: note || 'Đổi SKU theo yêu cầu của khách tại quầy'
        }
      });

      const populated = await Order.findById(order._id)
        .populate('branchId', 'name branchCode address phone')
        .populate('staffId', 'fullName email')
        .populate('exchangeHistory.exchangedBy', 'fullName email')
        .lean();

      return {
        order: populated || order,
        priceDifference,
        actionRequired: priceDifference > 0 ? 'COLLECT_MORE' : priceDifference < 0 ? 'REFUND_CUSTOMER' : 'EQUAL_EXCHANGE'
      };
    });
  }
}
