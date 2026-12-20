import { runMutation } from '../../config/transaction.js';
import { Order, ORDER_TYPES, PAYMENT_STATUS, ORDER_STATUS, PAYMENT_METHODS } from './order.model.js';
import { BranchInventory } from '../inventory/inventory.model.js';
import { SERIAL_STATUS } from '../serials/serial.model.js';
import { AppError } from '../../utils/appError.js';
import { USER_ROLES } from '../users/user.model.js';
import { withTransactionIfSupported } from '../../config/transaction.js';
import { PosShiftService } from '../shifts/posShift.service.js';
import { SettlementService } from '../accounting/settlement.service.js';
import { AuditLogService } from '../audit/auditLog.service.js';
import { AUDIT_ACTIONS } from '../audit/auditLog.model.js';
import { PromotionService } from '../promotions/promotion.service.js';
import { DeliveryService } from '../delivery/delivery.service.js';
import { changeSerials } from './serialReservation.service.js';
import { OrderCheckoutService } from './orderCheckout.service.js';
import { OrderQueryService } from './orderQuery.service.js';

export class OrderCancelService {
  static async cancelOrder(orderId, payload, currentUser, options = {}) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng cần hủy.', 404, 'ORDER_NOT_FOUND');
    }

    if (currentUser.role !== USER_ROLES.SUPER_ADMIN) {
      const orderBranchId = order.branchId?.toString();
      if (orderBranchId && orderBranchId !== currentUser.branchId?.toString()) {
        throw new AppError('Bạn không có quyền hủy đơn hàng thuộc chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
      }
    }

    if ([ORDER_STATUS.COMPLETED, ORDER_STATUS.PARTIALLY_RETURNED, ORDER_STATUS.RETURNED].includes(order.orderStatus)) {
      throw new AppError('Không thể hủy đơn hàng đã hoàn tất bàn giao.', 400, 'CANNOT_CANCEL_COMPLETED_ORDER');
    }

    if (order.orderStatus === ORDER_STATUS.CANCELLED) {
      throw new AppError('Đơn hàng này đã bị hủy trước đó.', 400, 'ORDER_ALREADY_CANCELLED');
    }
    if (!options.deliveryReturn && await DeliveryService.hasActiveForOrder(order._id)) {
      throw new AppError('Vui lòng xác nhận hoàn hàng ở màn hình giao hàng.', 409, 'DELIVERY_IN_PROGRESS');
    }

    const operation = (session) => OrderCancelService.cancelReservedOrder({
      _id: order._id,
      branchId: order.branchId,
      orderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      updatedAt: order.updatedAt
    }, {
      reason: payload.reason || 'Khách không đến nhận hoặc yêu cầu hủy',
      cancelledAt: new Date(),
      actor: currentUser,
      deliveryReturn: Boolean(options.deliveryReturn),
      damagedReturn: Boolean(options.damagedReturn),
      session
    });
    const cancelled = await withTransactionIfSupported(operation);
    if (!cancelled) {
      throw new AppError('Đơn hàng vừa thay đổi. Vui lòng tải lại trước khi hủy.', 409, 'ORDER_CHANGED');
    }
    return cancelled;
  }

  static async cancelReservedOrder(filter, { reason, cancelledAt, actor, deliveryReturn = false, damagedReturn = false, session }) {
    if (!deliveryReturn && filter._id && await DeliveryService.hasActiveForOrder(filter._id, session)) {
      throw new AppError('Vui lòng xác nhận hoàn hàng ở màn hình giao hàng.', 409, 'DELIVERY_IN_PROGRESS');
    }
    const previous = await Order.findOneAndUpdate(filter, {
      $set: {
        orderStatus: ORDER_STATUS.CANCELLED,
        cancellationReason: reason,
        cancelledBy: actor?.id || actor?._id || null,
        cancelledAt
      }
    }, { session });
    if (!previous) return null;
    if (!damagedReturn) {
      for (const item of previous.items) {
        await BranchInventory.updateOne(
          { branchId: previous.branchId, productSkuId: item.productSkuId },
          { $inc: { quantity: item.quantity } },
          { session }
        );
      }
    }
    await changeSerials(previous, previous.items.flatMap((item) => item.serialsAssigned),
      { orderId: previous._id, status: SERIAL_STATUS.RESERVED },
      { $set: { status: damagedReturn ? SERIAL_STATUS.DEFECTIVE : SERIAL_STATUS.IN_STOCK, soldAt: null, warrantyEndDate: null, orderId: null, orderItemId: null } });
    if (previous.promotion?.promotionId) await PromotionService.releaseVoided(previous._id, session);
    await SettlementService.cancelOrderSettlement(previous._id, reason, session);
    await AuditLogService.record({
      actor: { ...actor, branchId: previous.branchId },
      action: AUDIT_ACTIONS.ORDER_CANCEL,
      target: { model: 'Order', entityId: previous._id, code: previous.orderCode },
      changes: { before: { orderStatus: previous.orderStatus }, after: { orderStatus: ORDER_STATUS.CANCELLED, damagedReturn } },
      context: {
        reason,
        notes: damagedReturn
          ? 'Hàng hoàn hư hỏng: chuyển Serial sang kho DEFECTIVE, không cộng tồn bán'
          : 'Hoàn lại tồn kho và giải phóng Serial đang giữ'
      },
      session
    });
    return Order.findById(previous._id).session(session);
  }

  static async cancelMyOrder(orderId, payload = {}, currentUser) {
    const ownerFilter = await OrderQueryService.buildCustomerOwnershipFilter(currentUser.id);
    const order = await Order.findOne({ $and: [{ _id: orderId }, ownerFilter] });
    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng của bạn.', 404, 'ORDER_NOT_FOUND');
    }
    if (order.orderStatus !== ORDER_STATUS.PENDING) {
      throw new AppError(
        'Chỉ có thể tự hủy đơn khi đơn đang ở trạng thái Chờ xử lý (PENDING). Vui lòng liên hệ chi nhánh để được hỗ trợ.',
        400,
        'CANNOT_CANCEL_NON_PENDING_ORDER'
      );
    }
    const reason = payload.reason || 'Khách hàng chủ động hủy đơn trên hệ thống';
    const paidOnline = order.paymentStatus === PAYMENT_STATUS.PAID && order.paymentMethod !== PAYMENT_METHODS.CASH;
    const cancelled = await withTransactionIfSupported((session) => OrderCancelService.cancelReservedOrder({
      _id: order._id,
      orderStatus: ORDER_STATUS.PENDING,
      updatedAt: order.updatedAt,
      $and: [ownerFilter]
    }, {
      reason: paidOnline ? reason + ' (Đã thanh toán trực tuyến — chờ kế toán hoàn tiền)' : reason,
      cancelledAt: new Date(),
      actor: currentUser,
      session
    }));
    if (!cancelled) {
      throw new AppError('Đơn hàng vừa thay đổi. Vui lòng tải lại trước khi hủy.', 409, 'ORDER_CHANGED');
    }
    return cancelled;
  }

  static async voidCompletedPosOrder(orderId, payload, currentUser, options = {}) {
    return runMutation('order:' + orderId, async () => {
      const order = await Order.findById(orderId);
      if (!order) {
        throw new AppError('Không tìm thấy đơn hàng cần hủy.', 404, 'ORDER_NOT_FOUND');
      }

      if (
        !options.bypassApproval &&
        (!currentUser || ![USER_ROLES.BRANCH_MANAGER, USER_ROLES.SUPER_ADMIN].includes(currentUser.role))
      ) {
        throw new AppError(
          'Hủy hóa đơn POS đã hoàn tất bắt buộc phải có Quản lý Chi nhánh phê duyệt.',
          403,
          'APPROVAL_REQUIRED'
        );
      }

      if (currentUser?.role === USER_ROLES.BRANCH_MANAGER) {
        const orderBranchId = order.branchId?.toString();
        if (orderBranchId && orderBranchId !== currentUser.branchId?.toString()) {
          throw new AppError('Bạn không có quyền hủy hóa đơn của chi nhánh khác.', 403, 'CROSS_BRANCH_ACCESS_DENIED');
        }
      }

      if (order.orderType !== ORDER_TYPES.POS_STORE) {
        throw new AppError('Chỉ áp dụng hủy hóa đơn POS cho đơn bán tại quầy.', 400, 'INVALID_ORDER_TYPE');
      }

      if (order.orderStatus !== ORDER_STATUS.COMPLETED) {
        throw new AppError(
          `Chỉ có thể hủy hóa đơn POS đang ở trạng thái COMPLETED (hiện tại: ${order.orderStatus}).`,
          400,
          'INVALID_ORDER_STATUS'
        );
      }

      for (const item of order.items || []) {
        await BranchInventory.updateOne(
          { branchId: order.branchId, productSkuId: item.productSkuId },
          { $inc: { quantity: item.quantity } }
        );
      }

      const allAssignedSerials = (order.items || []).flatMap((it) => it.serialsAssigned || []);
      if (allAssignedSerials.length > 0) {
        await changeSerials(order, allAssignedSerials, { orderId: order._id, status: SERIAL_STATUS.SOLD },
          {
            $set: {
              status: SERIAL_STATUS.IN_STOCK,
              soldAt: null,
              warrantyEndDate: null,
              orderId: null,
              orderItemId: null
            }
          }
        );
      }

      let shiftAdjusted = false;
      if (order.paymentMethod === PAYMENT_METHODS.CASH && order.totalAmount > 0) {
        const actorId = currentUser?.id || currentUser?._id || order.staffId;
        const updatedShift = await PosShiftService.recordCashRefund(
          order.branchId,
          actorId,
          Number(order.totalAmount)
        );
        shiftAdjusted = Boolean(updatedShift);
      }

      order.orderStatus = ORDER_STATUS.CANCELLED;
      order.paymentStatus = PAYMENT_STATUS.REFUNDED;
      order.refundedAmount = Number(order.totalAmount || 0);
      order.cancellationReason = payload.reason || 'Hủy hóa đơn POS đã hoàn tất theo phê duyệt Quản lý';
      order.cancelledBy = currentUser?.id || currentUser?._id || null;
      order.cancelledAt = new Date();
      await order.save();
      if (order.promotion?.promotionId) {
        await PromotionService.releaseVoided(order._id);
      }
      await OrderCheckoutService.syncLoyalty(order);

      await AuditLogService.record({
        actor: currentUser,
        action: AUDIT_ACTIONS.ORDER_VOID,
        target: {
          model: 'Order',
          entityId: order._id,
          code: order.orderCode,
          name: `Hủy hóa đơn POS ${order.orderCode}`
        },
        changes: {
          before: { orderStatus: ORDER_STATUS.COMPLETED, paymentStatus: PAYMENT_STATUS.PAID },
          after: {
            orderStatus: ORDER_STATUS.CANCELLED,
            paymentStatus: PAYMENT_STATUS.REFUNDED,
            refundedAmount: order.refundedAmount
          }
        },
        context: {
          reason: order.cancellationReason,
          notes: `Hoàn kho ${order.items?.length || 0} dòng sản phẩm & ${allAssignedSerials.length} Serial${shiftAdjusted ? ' | Đã trừ quỹ tiền mặt ca POS' : ''}`
        }
      });

      return { order, shiftAdjusted };
    });
  }

  static async expireUnpaidCheckouts(now = new Date()) {
    const eligible = {
      orderType: ORDER_TYPES.B2C_ONLINE,
      orderStatus: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING, ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.READY_FOR_SHIPPING] },
      paymentMethod: { $ne: PAYMENT_METHODS.CASH },
      paymentStatus: { $in: [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.FAILED] },
      holdExpiresAt: { $type: 'date', $lte: now }
    };
    const candidates = await Order.find(eligible).sort({ holdExpiresAt: 1 }).limit(50).select('_id').lean();
    for (const { _id } of candidates) {
      try {
        await withTransactionIfSupported((session) => OrderCancelService.cancelReservedOrder({ ...eligible, _id }, {
          reason: 'Hết thời gian giữ hàng chờ thanh toán',
          cancelledAt: now,
          session
        }));
      } catch (error) {
        console.error('Không thể giải phóng đơn', _id, error.message);
      }
    }
  }
}
