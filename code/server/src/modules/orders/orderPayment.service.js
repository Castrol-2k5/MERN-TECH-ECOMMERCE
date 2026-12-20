import { runMutation } from '../../config/transaction.js';
import crypto from 'crypto';
import { Order, ORDER_TYPES, PAYMENT_STATUS, ORDER_STATUS, PAYMENT_METHODS } from './order.model.js';
import { Branch } from '../branches/branch.model.js';
import { AppError } from '../../utils/appError.js';
import { USER_ROLES } from '../users/user.model.js';
import { VnpayService } from './vnpay.service.js';
import { env } from '../../config/environment.js';
import { withTransactionIfSupported } from '../../config/transaction.js';
import { AuditLogService } from '../audit/auditLog.service.js';
import { AUDIT_ACTIONS } from '../audit/auditLog.model.js';
import { PromotionService } from '../promotions/promotion.service.js';
import { guestToken } from './guestToken.js';

export class OrderPaymentService {
  static async recordCancelledRefund(orderId, reference, actor) {
    const scope = {
      _id: orderId,
      orderType: ORDER_TYPES.B2C_ONLINE,
      ...(actor.role !== USER_ROLES.SUPER_ADMIN && { branchId: actor.branchId })
    };
    if (actor.role !== USER_ROLES.SUPER_ADMIN && !actor.branchId) {
      throw new AppError('Tài khoản chưa được gắn chi nhánh.', 403, 'BRANCH_NOT_ASSIGNED');
    }
    const order = await Order.findOne(scope);
    if (!order) throw new AppError('Không tìm thấy đơn cần hoàn tiền.', 404, 'ORDER_NOT_FOUND');
    const wasRecorded = () => Order.findOne({
      ...scope, paymentStatus: PAYMENT_STATUS.REFUNDED,
      paymentEntries: { $elemMatch: { amount: { $lt: 0 }, reference } }
    });
    if (order.paymentStatus === PAYMENT_STATUS.REFUNDED) {
      const recorded = await wasRecorded();
      if (recorded) return recorded;
    }
    if (order.orderStatus !== ORDER_STATUS.CANCELLED || order.paymentStatus !== PAYMENT_STATUS.PAID ||
        order.paymentMethod === PAYMENT_METHODS.CASH || order.totalAmount <= 0) {
      throw new AppError('Chỉ xác nhận hoàn tiền cho đơn online đã trả trước và đã hủy.', 409, 'REFUND_NOT_ELIGIBLE');
    }
    const at = new Date();
    const actorId = actor.id || actor._id;
    const entries = order.paymentEntries.some((payment) => payment.amount > 0) ? [] : [
      { amount: order.totalAmount, method: order.paymentMethod, at: order.createdAt }
    ];
    entries.push({ amount: -order.totalAmount, method: PAYMENT_METHODS.BANK_TRANSFER, at, reference, actorId });
    const updated = await withTransactionIfSupported(async (session) => {
      const refund = await Order.findOneAndUpdate(
        { ...scope, orderStatus: ORDER_STATUS.CANCELLED, paymentStatus: PAYMENT_STATUS.PAID },
        { $set: { paymentStatus: PAYMENT_STATUS.REFUNDED, refundedAmount: order.totalAmount }, $push: { paymentEntries: { $each: entries } } },
        { new: true, session }
      );
      if (refund) await AuditLogService.record({
        actor: { ...actor, branchId: order.branchId },
        action: AUDIT_ACTIONS.ORDER_RETURN,
        target: { model: 'Order', entityId: order._id, code: order.orderCode },
        changes: {
          before: { paymentStatus: PAYMENT_STATUS.PAID },
          after: { paymentStatus: refund.paymentStatus, amount: order.totalAmount, reference }
        },
        session
      });
      return refund;
    });
    if (!updated) {
      const recorded = await wasRecorded();
      if (recorded) return recorded;
      throw new AppError('Khoản hoàn đã được xác nhận bởi thao tác khác.', 409, 'REFUND_ALREADY_RECORDED');
    }
    return updated;
  }

  static async createVnpayPaymentUrl(orderId, ipAddr, user, paymentToken) {
    const order = await Order.findById(orderId);
    if (!order) {
      throw new AppError('Không tìm thấy đơn hàng cần thanh toán.', 404, 'ORDER_NOT_FOUND');
    }
    if (order.customerId ? String(order.customerId) !== String(user?.id || user?._id) :
      typeof paymentToken !== 'string' || !/^[a-f0-9]{64}$/.test(paymentToken) ||
      !crypto.timingSafeEqual(Buffer.from(paymentToken), Buffer.from(guestToken(order)))) {
      throw new AppError('Bạn không có quyền thanh toán đơn này.', 403, 'ACCESS_DENIED');
    }
    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      throw new AppError('Đơn hàng này đã được thanh toán hoàn tất trước đó.', 400, 'ORDER_ALREADY_PAID');
    }
    if (order.paymentMethod !== PAYMENT_METHODS.VNPAY || order.orderStatus === ORDER_STATUS.CANCELLED ||
        (order.holdExpiresAt && order.holdExpiresAt <= new Date())) {
      throw new AppError('Đơn này không còn chờ thanh toán VNPay.', 409, 'ORDER_PAYMENT_CLOSED');
    }

    const paymentUrl = VnpayService.createPaymentUrl(order, ipAddr);
    return paymentUrl;
  }

  static async handleVnpayReturn(queryParams) {
    const { redirect } = await OrderPaymentService.applyVnpayCallback(queryParams);
    return `${env.CLIENT_URL}/checkout/success?${new URLSearchParams(redirect)}`;
  }

  static async applyVnpayCallback(queryParams) {
    const verification = VnpayService.verifyReturnUrl(queryParams);
    const failure = (RspCode, Message, error) => ({ RspCode, Message, redirect: { error } });
    if (!verification.isValid || !verification.orderCode) {
      return failure('97', 'Invalid checksum', 'invalid_payment_result');
    }
    return runMutation('payment:' + verification.orderCode, async () => {
      const order = await Order.findOne({ orderCode: verification.orderCode });
      if (!order || order.paymentMethod !== PAYMENT_METHODS.VNPAY) {
        return failure('01', 'Order not found', 'order_not_found');
      }
      if (!/^\d+$/.test(queryParams.vnp_Amount) || Number(queryParams.vnp_Amount) !== Math.round(order.totalAmount * 100)) {
        return failure('04', 'Invalid amount', 'payment_amount_mismatch');
      }
      if (verification.isSuccess && !verification.transactionNo) {
        return failure('99', 'Invalid transaction', 'invalid_payment_result');
      }
      let changed = false;
      const pending = {
        _id: order._id,
        orderStatus: order.orderStatus,
        totalAmount: order.totalAmount,
        paymentStatus: { $in: [PAYMENT_STATUS.PENDING, PAYMENT_STATUS.FAILED] }
      };
      if ([
        ORDER_STATUS.PENDING, ORDER_STATUS.PROCESSING,
        ORDER_STATUS.READY_FOR_PICKUP, ORDER_STATUS.READY_FOR_SHIPPING, ORDER_STATUS.CANCELLED
      ].includes(order.orderStatus)) {
        const updated = verification.isSuccess
          ? await Order.findOneAndUpdate(pending, {
            $set: {
              paymentStatus: PAYMENT_STATUS.PAID,
              orderStatus: order.orderStatus === ORDER_STATUS.PENDING ? ORDER_STATUS.PROCESSING : order.orderStatus
            },
            $push: { paymentEntries: {
              amount: verification.amount,
              method: PAYMENT_METHODS.VNPAY,
              at: new Date(),
              reference: verification.transactionNo
            } }
          }, { new: true })
          : await Order.findOneAndUpdate({ ...pending, paymentStatus: PAYMENT_STATUS.PENDING }, { $set: { paymentStatus: PAYMENT_STATUS.FAILED } }, { new: true });

        if (updated) {
          changed = true;
          if (verification.isSuccess && updated.promotion?.promotionId && updated.orderStatus !== ORDER_STATUS.CANCELLED) {
            await PromotionService.commit(updated._id);
          }
          await AuditLogService.record({
            actor: { branchId: order.branchId },
            action: AUDIT_ACTIONS.ORDER_PAYMENT_UPDATE,
            target: { model: 'Order', entityId: order._id, code: order.orderCode },
            changes: { after: { paymentStatus: updated.paymentStatus, amount: verification.amount, reference: verification.transactionNo } }
          });
        }
      }
      const payment = await Order.findById(order._id).select('paymentStatus orderStatus').lean();
      const branch = await Branch.findById(order.branchId).select('name').lean();
      const redirect = {
        orderCode: order.orderCode, fulfillmentMethod: order.fulfillmentMethod, branchName: branch?.name || '',
        vnp_ResponseCode: payment?.paymentStatus === PAYMENT_STATUS.PAID ? '00' : '99',
        vnp_TransactionNo: verification.transactionNo, vnp_BankCode: verification.bankCode, vnp_Amount: verification.amount
      };
      if (payment?.orderStatus === ORDER_STATUS.CANCELLED || payment?.paymentStatus === PAYMENT_STATUS.REFUNDED) {
        redirect.error = 'payment_needs_review';
      }
      return changed ? { RspCode: '00', Message: 'Confirm Success', redirect }
        : { RspCode: '02', Message: 'Order already confirmed', redirect };
    });
  }
}
