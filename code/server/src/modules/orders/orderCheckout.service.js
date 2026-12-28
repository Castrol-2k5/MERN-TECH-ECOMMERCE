import { productsById } from '../products/productLookup.js';
import mongoose from 'mongoose';
import { Order, ORDER_TYPES, FULFILLMENT_METHODS, PAYMENT_STATUS, ORDER_STATUS, PAYMENT_METHODS } from './order.model.js';
import { BranchInventory } from '../inventory/inventory.model.js';
import { Serial, SERIAL_STATUS } from '../serials/serial.model.js';
import { Branch } from '../branches/branch.model.js';
import { AppError } from '../../utils/appError.js';
import { User, USER_ROLES } from '../users/user.model.js';
import { withTransactionIfSupported } from '../../config/transaction.js';
import { PosShiftService } from '../shifts/posShift.service.js';
import { PosShift, SHIFT_STATUS } from '../shifts/posShift.model.js';
import { AuditLogService } from '../audit/auditLog.service.js';
import { AUDIT_ACTIONS } from '../audit/auditLog.model.js';
import { sendOrderConfirmationEmail } from '../../utils/mailer.js';
import { PromotionService } from '../promotions/promotion.service.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import { Cart } from '../cart/cart.model.js';
import { resolveSkuUnitPrice, isSkuSerialManaged } from '../../utils/pricing.js';
import { docCode, retryDuplicateCode } from '../../utils/docCode.js';
import { changeSerials, serialsByNumber } from './serialReservation.service.js';
import { stripOrderCostPrices } from './orderPresentation.js';
import { guestToken } from './guestToken.js';
import { OrderQueryService } from './orderQuery.service.js';

export class OrderCheckoutService {
  static generateOrderCode() {
    return docCode('ORD');
  }

  static async syncCompletedBenefits(order) {
    if (order.promotion?.promotionId) await PromotionService.commit(order._id);
    await OrderCheckoutService.syncLoyalty(order);
  }

  static async syncLoyalty(order) {
    try {
      await LoyaltyService.syncOrder(order);
    } catch (error) {
      console.error('[Loyalty] Chưa đồng bộ điểm của đơn', order.orderCode, error.message);
    }
  }

  static async persistCheckout(data, quote, serialNumbers = []) {
    const save = async (session = null) => {
      const order = new Order(data);
      const { branchId, items } = order;
      const deducted = [];
      try {
        if (quote.applied) {
          await PromotionService.reserve({
            quote,
            orderId: order._id,
            customerId: order.customerId,
            phone: order.customerInfo?.phone,
            session
          });
        }

        for (const item of items) {
          const result = await BranchInventory.updateOne(
            { branchId, productSkuId: item.productSkuId, quantity: { $gte: item.quantity } },
            { $inc: { quantity: -item.quantity } },
            { session }
          );
          if (result.modifiedCount !== 1) {
            throw new AppError(`Sản phẩm '${item.productName}' (${item.sku}) không đủ tồn tại chi nhánh.`, 409, 'PRODUCT_OUT_OF_STOCK');
          }
          deducted.push(item);
        }

        if (serialNumbers.length > 0) {
          const soldAt = order.completedAt;
          const warrantyEndDate = new Date(soldAt);
          warrantyEndDate.setFullYear(warrantyEndDate.getFullYear() + 1);
          await changeSerials(order, serialNumbers, { status: SERIAL_STATUS.IN_STOCK },
            { $set: { status: SERIAL_STATUS.SOLD, soldAt, warrantyEndDate, orderId: order._id } });
        }

        await order.save({ session });
        if (order.orderType === ORDER_TYPES.B2C_ONLINE && order.customerId) {
          await Cart.updateOne(
            { customerId: order.customerId },
            { $pull: { items: { productSkuId: { $in: order.items.map((item) => item.productSkuId) } } } },
            { session }
          );
        }
        if (quote.applied && order.orderType === ORDER_TYPES.POS_STORE) {
          await PromotionService.commit(order._id, session);
        }
      } catch (error) {
        if (!session && !order.isNew) {
          // Remove only this newly inserted checkout before compensating its inventory.
          const removed = await Order.deleteOne({ _id: order._id, __v: order.__v, orderStatus: order.orderStatus, paymentStatus: order.paymentStatus });
          if (removed.deletedCount !== 1) throw error;
        }
        if (!session) await Promise.all([
          ...(quote.applied ? [PromotionService.releaseVoided(order._id)] : []),
          ...deducted.map((item) => BranchInventory.updateOne(
            { branchId, productSkuId: item.productSkuId },
            { $inc: { quantity: item.quantity } }
          )),
          ...(serialNumbers.length ? [Serial.updateMany(
          { orderId: order._id, branchId, productSkuId: { $in: items.map((i) => i.productSkuId) }, status: SERIAL_STATUS.SOLD },
            { $set: { status: SERIAL_STATUS.IN_STOCK, soldAt: null, warrantyEndDate: null, orderId: null } }
          )] : [])
        ]);
        throw error;
      }
      return order;
    };
    return retryDuplicateCode('orderCode', (attempt) => {
      if (attempt) data.orderCode = OrderCheckoutService.generateOrderCode();
      return withTransactionIfSupported(save);
    });
  }

  static async createPosOrder(payload, currentUser, options = {}) {
    let branchId = payload.branchId;

    if (currentUser.role === USER_ROLES.STAFF || currentUser.role === USER_ROLES.BRANCH_MANAGER) {
      if (!currentUser.branchId) {
        throw new AppError('Nhân sự chưa được gắn với chi nhánh nào.', 403, 'BRANCH_NOT_ASSIGNED');
      }
      branchId = currentUser.branchId.toString();
    }

    if (!branchId) {
      throw new AppError('Chi nhánh bán hàng (branchId) là bắt buộc.', 400, 'VALIDATION_ERROR');
    }

    // Xác thực chi nhánh tồn tại
    const branch = await Branch.findById(branchId).lean();
    if (!branch || !branch.isActive) {
      throw new AppError('Chi nhánh không tồn tại hoặc đã tạm dừng hoạt động.', 404, 'BRANCH_NOT_FOUND');
    }

    if (!options.skipShiftCheck) {
      const openShift = await PosShift.findOne({ branchId, status: SHIFT_STATUS.OPEN }).lean();
      if (!openShift) {
        throw new AppError('Vui lòng mở ca bán hàng trước khi thực hiện thanh toán tại quầy POS.', 400, 'SHIFT_NOT_OPEN');
      }
    }

    const enrichedItems = [];
    const allAssignedSerials = [];
    let calculatedTotal = 0;

    const byNumber = await serialsByNumber(payload.items);
    const products = await productsById(payload.items);
    for (const item of payload.items) {
      const product = products.get(String(item.productId));
      if (!product || !product.isActive) {
        throw new AppError('Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng kinh doanh.', 404, 'PRODUCT_NOT_FOUND');
      }

      const sku = product.skus?.find((s) => s._id.toString() === item.productSkuId.toString());
      if (!sku || !sku.isActive) {
        throw new AppError('Biến thể SKU không tồn tại hoặc đã ngừng kinh doanh.', 400, 'SKU_NOT_FOUND');
      }

      const unitPrice = resolveSkuUnitPrice(sku);
      const subtotal = unitPrice * item.quantity;
      calculatedTotal += subtotal;

      const cleanSerials = (item.serialsAssigned || []).map((s) => s.trim().toUpperCase());

      // Nghiệp vụ E2: Bắt buộc gán đủ Serial nếu sản phẩm có quản lý Serial/IMEI
      const isSerialManaged = isSkuSerialManaged(sku, product);
      if (isSerialManaged) {
        if (!cleanSerials || cleanSerials.length !== item.quantity) {
          throw new AppError(
            `Sản phẩm '${product.name}' (${sku.sku}) yêu cầu quản lý Serial/IMEI. Số lượng Serial gán (${cleanSerials.length}) không khớp với số lượng mua (${item.quantity}).`,
            400,
            'SERIAL_COUNT_MISMATCH'
          );
        }
      }

      if (cleanSerials.length > 0) {
        // Kiểm tra trùng lặp nội bộ trong danh sách serial
        if (new Set(cleanSerials).size !== cleanSerials.length) {
          throw new AppError('Danh sách Serial/IMEI chứa mã trùng lặp.', 400, 'VALIDATION_ERROR');
        }

        // Truy vấn collection serials kiểm tra tính khả dụng
        const foundSerials = cleanSerials.map(sn => byNumber.get(sn)).filter(Boolean);

        if (foundSerials.length !== cleanSerials.length) {
          throw new AppError('Một số mã Serial/IMEI không tồn tại trên hệ thống.', 400, 'SERIAL_NOT_FOUND');
        }

        for (const s of foundSerials) {
          if (s.status !== SERIAL_STATUS.IN_STOCK) {
            throw new AppError(
              `Mã Serial/IMEI '${s.serialNumber}' không ở trạng thái khả dụng để bán (Hiện tại: ${s.status}).`,
              400,
              'INVALID_SERIAL_STATUS'
            );
          }

          if (s.branchId.toString() !== branchId.toString()) {
            throw new AppError(
              `Mã Serial/IMEI '${s.serialNumber}' thuộc chi nhánh khác, không được phép xuất bán tại quầy này.`,
              400,
              'CROSS_BRANCH_ACCESS_DENIED'
            );
          }
          if (String(s.productSkuId) !== String(sku._id)) {
            throw new AppError('Serial không thuộc SKU đang bán.', 400, 'SERIAL_SKU_MISMATCH');
          }
        }

        allAssignedSerials.push(...cleanSerials);
      }

      enrichedItems.push({
        productId: product._id,
        productSkuId: sku._id,
        categoryId: product.categoryId,
        productName: product.name,
        sku: sku.sku,
        quantity: item.quantity,
        unitPrice,
        costPrice: Math.max(0, Number(sku.costPrice || 0)),
        subtotal,
        serialsAssigned: cleanSerials
      });
    }

    const rawDiscount = Number(payload.discountAmount || 0);
    if (rawDiscount < 0 || rawDiscount > calculatedTotal) {
      throw new AppError('Số tiền giảm giá vượt quá tổng giá trị đơn hàng', 400, 'INVALID_DISCOUNT');
    }
    if (currentUser.role === USER_ROLES.STAFF) {
      const maxStaffDiscount = Math.min(500000, Math.floor(calculatedTotal * 0.05));
      if (rawDiscount > maxStaffDiscount) {
        throw new AppError(
          `Thu ngân chỉ được giảm giá tối đa ${maxStaffDiscount.toLocaleString('vi-VN')}đ (5% hoặc 500.000đ)`,
          403,
          'DISCOUNT_LIMIT_EXCEEDED'
        );
      }
    }

    let linkedCustomerId = null;
    const rawPhone = payload.customerInfo?.phone?.trim();
    if (rawPhone) {
      const phoneVariants = OrderQueryService.buildPhoneVariants(rawPhone);
      if (phoneVariants.length > 0) {
        const matchedCustomer = await User.findOne({ phone: { $in: phoneVariants }, role: USER_ROLES.CUSTOMER }).select('_id').lean();
        if (matchedCustomer) {
          linkedCustomerId = matchedCustomer._id;
        }
      }
    }
    const orderCode = OrderCheckoutService.generateOrderCode();

    if (new Set(allAssignedSerials).size !== allAssignedSerials.length) {
      throw new AppError('Một Serial chỉ được gán cho một dòng hàng.', 400, 'VALIDATION_ERROR');
    }
    const quote = options.skipAutoPromotions
      ? {
          branchId,
          subtotal: calculatedTotal,
          discountAmount: 0,
          totalAmount: calculatedTotal,
          lineDiscounts: enrichedItems.map(() => 0),
          applied: null
        }
      : await PromotionService.quote({
          items: enrichedItems,
          branchId,
          channel: 'POS',
          couponCode: payload.couponCode,
          customerId: linkedCustomerId,
          phone: rawPhone,
          allowPrivateRewards: false
        });
    if (rawDiscount && quote.applied) {
      throw new AppError('Đơn đang có ưu đãi. Hãy bỏ chiết khấu nhập tay trước khi thanh toán.', 400, 'DISCOUNT_COMBINATION_NOT_ALLOWED');
    }
    const finalTotal = Math.max(0, quote.totalAmount - rawDiscount);
    if (payload.expectedTotal != null && payload.expectedTotal !== finalTotal) {
      throw new AppError('Giá hoặc ưu đãi đã thay đổi. Vui lòng kiểm tra lại tổng tiền.', 409, 'PRICE_CHANGED');
    }
    const now = new Date();
    const method = payload.paymentMethod || PAYMENT_METHODS.CASH;
    const actorId = currentUser.id || currentUser._id;
    const order = await OrderCheckoutService.persistCheckout({
      orderCode,
      orderType: ORDER_TYPES.POS_STORE,
      branchId,
      staffId: actorId,
      customerId: linkedCustomerId,
      discountAmount: rawDiscount + quote.discountAmount,
      promotion: quote.applied,
      customerInfo: payload.customerInfo || {},
      items: enrichedItems.map((item, index) => ({ ...item, promotionDiscountAmount: quote.lineDiscounts[index] || 0 })),
      totalAmount: finalTotal,
      paymentMethod: method,
      paymentStatus: PAYMENT_STATUS.PAID,
      orderStatus: ORDER_STATUS.COMPLETED,
      completedAt: now,
      paymentEntries: [{ amount: finalTotal, method, at: now, actorId }]
    }, quote, allAssignedSerials);

    if (!options.skipShiftRecord && order.paymentMethod === PAYMENT_METHODS.CASH) {
      try {
        await PosShiftService.recordCashSale(branchId, currentUser.id || currentUser._id, finalTotal);
      } catch (shiftErr) {
        console.warn('Could not record cash sale to POS shift:', shiftErr.message);
      }
    }

    await OrderCheckoutService.syncLoyalty(order);

    await AuditLogService.record({
      actor: currentUser,
      action: AUDIT_ACTIONS.ORDER_POS_CHECKOUT,
      target: {
        model: 'Order',
        entityId: order._id,
        code: order.orderCode,
        name: `Đơn bán POS ${order.orderCode}`
      },
      changes: {
        after: {
          totalAmount: order.totalAmount,
          paymentMethod: order.paymentMethod,
          itemsCount: order.items?.length || 0,
          status: order.orderStatus
        }
      },
      context: {
        notes: `Bán hàng tại quầy chi nhánh: ${order.totalAmount?.toLocaleString('vi-VN')} đ`
      }
    });

    return order;
  }

  static async getDeliveryBranches({ branchId, items, shippingAddress }) {
    const requiredBySku = new Map();
    for (const item of items) {
      const skuId = String(item.productSkuId);
      requiredBySku.set(skuId, (requiredBySku.get(skuId) || 0) + item.quantity);
    }

    const activeBranches = await Branch.find({ isActive: true })
      .sort({ isHeadquarter: 1, createdAt: 1 })
      .lean();

    if (activeBranches.length === 0) {
      throw new AppError('Hiện không có chi nhánh nào đang hoạt động.', 404, 'BRANCH_NOT_FOUND');
    }

    const retailBranches = activeBranches.filter((b) => !b.isHeadquarter && b.branchCode !== 'BR-HQ');
    const hqBranches = activeBranches.filter((b) => b.isHeadquarter || b.branchCode === 'BR-HQ');
    const hasShippingCoords =
      typeof shippingAddress?.lat === 'number' &&
      typeof shippingAddress?.lng === 'number' &&
      Number.isFinite(shippingAddress.lat) &&
      Number.isFinite(shippingAddress.lng);

    const calcHaversineKm = (lat1, lng1, lat2, lng2) => {
      const toRad = (deg) => (deg * Math.PI) / 180;
      const R = 6371;
      const dLat = toRad(lat2 - lat1);
      const dLng = toRad(lng2 - lng1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    };

    let orderedRetail;
    if (hasShippingCoords) {
      orderedRetail = [...retailBranches].sort((a, b) => {
        const aCoords = a.location?.coordinates;
        const bCoords = b.location?.coordinates;
        const aDist =
          Array.isArray(aCoords) && aCoords.length >= 2
            ? calcHaversineKm(shippingAddress.lat, shippingAddress.lng, Number(aCoords[1]), Number(aCoords[0]))
            : Infinity;
        const bDist =
          Array.isArray(bCoords) && bCoords.length >= 2
            ? calcHaversineKm(shippingAddress.lat, shippingAddress.lng, Number(bCoords[1]), Number(bCoords[0]))
            : Infinity;
        return aDist - bDist;
      });
    } else {
      const preferredBranch = branchId
        ? retailBranches.find((b) => b._id.toString() === branchId.toString())
        : null;
      orderedRetail = [
        ...(preferredBranch ? [preferredBranch] : []),
        ...retailBranches.filter((b) => !preferredBranch || b._id.toString() !== preferredBranch._id.toString())
      ];
    }

    const orderedCandidates = [...orderedRetail, ...hqBranches];

    const skuObjectIds = Array.from(requiredBySku.keys()).map((id) => new mongoose.Types.ObjectId(id));
    const invRows = await BranchInventory.find({
      branchId: { $in: orderedCandidates.map((b) => b._id) },
      productSkuId: { $in: skuObjectIds }
    })
      .select('branchId productSkuId quantity')
      .lean();

    const invByBranch = new Map();
    for (const row of invRows) {
      const bKey = row.branchId.toString();
      if (!invByBranch.has(bKey)) invByBranch.set(bKey, new Map());
      invByBranch.get(bKey).set(row.productSkuId.toString(), Number(row.quantity || 0));
    }

    return orderedCandidates.filter((b) => {
      const branchStock = invByBranch.get(b._id.toString());
      if (!branchStock) return false;
      for (const [skuKey, reqQty] of requiredBySku.entries()) {
        if ((branchStock.get(skuKey) || 0) < reqQty) return false;
      }
      return true;
    });
  }

  static async createB2cOrder(payload, currentUser) {
    if (currentUser && currentUser.role !== USER_ROLES.CUSTOMER) {
      throw new AppError(
        'Tài khoản nhân sự nội bộ không được đặt hàng trực tuyến. Vui lòng đăng xuất hoặc sử dụng tài khoản Khách hàng.',
        403,
        'INTERNAL_ROLE_B2C_FORBIDDEN'
      );
    }

    const { branchId, items, shippingAddress, paymentMethod, fulfillmentMethod = FULFILLMENT_METHODS.DELIVERY } = payload;

    // 1. Validate sản phẩm & biến thể SKU trước
    const enrichedItems = [];

    const products = await productsById(items);
    for (const item of items) {
      const product = products.get(String(item.productId));
      if (!product || !product.isActive) {
        throw new AppError('Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng kinh doanh.', 404, 'PRODUCT_NOT_FOUND');
      }
      const sku = product.skus?.find((candidate) => candidate._id.toString() === item.productSkuId.toString());
      if (!sku || !sku.isActive) {
        throw new AppError('Biến thể SKU không tồn tại hoặc đã ngừng kinh doanh.', 400, 'SKU_NOT_FOUND');
      }
      const unitPrice = resolveSkuUnitPrice(sku);
      enrichedItems.push({
        productId: product._id,
        productSkuId: sku._id,
        categoryId: product.categoryId,
        productName: product.name,
        sku: sku.sku,
        quantity: item.quantity,
        unitPrice,
        costPrice: Math.max(0, Number(sku.costPrice || 0)),
        subtotal: unitPrice * item.quantity,
        serialsAssigned: []
      });
    }

    let candidates;
    if (fulfillmentMethod === FULFILLMENT_METHODS.CLICK_COLLECT) {
      const branch = await Branch.findById(branchId).lean();
      if (!branch || !branch.isActive || branch.isHeadquarter || branch.branchCode === 'BR-HQ') {
        throw new AppError('Chi nhánh nhận đơn không tồn tại hoặc đã tạm dừng hoạt động.', 404, 'BRANCH_NOT_FOUND');
      }
      candidates = [branch];
    } else {
      candidates = await OrderCheckoutService.getDeliveryBranches({ branchId, items: enrichedItems, shippingAddress });
    }
    if (candidates.length === 0) {
      throw new AppError('Một số sản phẩm trong giỏ hàng hiện không đủ tồn kho trên toàn hệ thống.', 409, 'PRODUCT_OUT_OF_STOCK');
    }

    const customerId = currentUser?.role === USER_ROLES.CUSTOMER ? currentUser.id || currentUser._id : null;

    const orderCode = OrderCheckoutService.generateOrderCode();

    let order;
    let stockError;
    let quoteError;
    for (const candidate of candidates) {
      let quote;
      try {
        quote = await PromotionService.quote({
          items: enrichedItems,
          branchId: candidate._id,
          channel: 'ONLINE',
          couponCode: payload.couponCode,
          customerId,
          phone: shippingAddress.phone
        });
      } catch (err) {
        if (err.errorCode !== 'COUPON_NOT_APPLICABLE') throw err;
        quoteError ??= err;
        continue;
      }
      if (payload.expectedTotal != null && payload.expectedTotal !== quote.totalAmount) {
        quoteError ??= new AppError('Giá hoặc ưu đãi đã thay đổi. Vui lòng kiểm tra lại tổng tiền.', 409, 'PRICE_CHANGED');
        continue;
      }
      try {
        order = await OrderCheckoutService.persistCheckout({
          orderCode,
          orderType: ORDER_TYPES.B2C_ONLINE,
          fulfillmentMethod,
          branchId: candidate._id,
          customerId,
          customerInfo: {
            fullName: shippingAddress.fullName,
            phone: shippingAddress.phone,
            address: shippingAddress.address,
            lat: typeof shippingAddress?.lat === 'number' ? shippingAddress.lat : null,
            lng: typeof shippingAddress?.lng === 'number' ? shippingAddress.lng : null
          },
          items: enrichedItems.map((item, index) => ({ ...item, promotionDiscountAmount: quote.lineDiscounts[index] || 0 })),
          promotion: quote.applied,
          discountAmount: quote.discountAmount,
          totalAmount: quote.totalAmount,
          paymentMethod,
          paymentStatus: quote.totalAmount === 0 ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING,
          holdExpiresAt: paymentMethod !== PAYMENT_METHODS.CASH && quote.totalAmount > 0
            ? new Date(Date.now() + 30 * 60 * 1000)
            : null,
          orderStatus: ORDER_STATUS.PENDING
        }, quote);
        break;
      } catch (err) {
        if (err.errorCode !== 'PRODUCT_OUT_OF_STOCK') throw err;
        stockError = err;
      }
    }
    if (!order) throw stockError ?? quoteError;

    await AuditLogService.record({
      actor: { ...currentUser, branchId: order.branchId },
      action: AUDIT_ACTIONS.ORDER_ONLINE_CREATE,
      target: { model: 'Order', entityId: order._id, code: order.orderCode },
      changes: { after: { totalAmount: order.totalAmount, promotion: order.promotion, paymentMethod } }
    });

    // Cache tọa độ geocode vào Sổ địa chỉ của khách hàng (nếu khớp địa chỉ chưa có tọa độ)
    const customerUserId = customerId;
    if (
      customerUserId &&
      typeof shippingAddress?.lat === 'number' &&
      typeof shippingAddress?.lng === 'number' &&
      shippingAddress?.address
    ) {
      User.updateOne(
        {
          _id: customerUserId,
          addresses: {
            $elemMatch: {
              address: shippingAddress.address.trim(),
              $or: [{ lat: null }, { lat: { $exists: false } }]
            }
          }
        },
        {
          $set: {
            'addresses.$.lat': shippingAddress.lat,
            'addresses.$.lng': shippingAddress.lng
          }
        }
      ).catch(() => {});
    }

    // Gửi email xác nhận đơn hàng bất đồng bộ (không block luồng đặt hàng)
    (async () => {
      try {
        let recipientEmail = shippingAddress?.email?.trim() || '';
        if (!recipientEmail && customerUserId) {
          const cus = await User.findById(customerUserId).select('email').lean();
          recipientEmail = cus?.email || '';
        }
        if (recipientEmail) {
          const resolvedBranch = await Branch.findById(order.branchId).select('name address').lean();
          await sendOrderConfirmationEmail({
            to: recipientEmail,
            order,
            branch: resolvedBranch
          });
        }
      } catch {
        // ignore mail errors
      }
    })();

    const result = stripOrderCostPrices(order);
    if (!customerId && paymentMethod === PAYMENT_METHODS.VNPAY) result.paymentToken = guestToken(order);
    return result;
  }
}
