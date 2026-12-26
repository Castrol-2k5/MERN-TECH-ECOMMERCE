// Centralized semantic badge definitions for TechOne (Light & Dark themes)

export const BADGE_TONES = {
  neutral: {
    light: 'bg-slate-100 text-slate-700 border-slate-200',
    dark: 'bg-slate-800/90 text-slate-200 border-slate-700',
    dot: 'bg-slate-400'
  },
  info: {
    light: 'bg-blue-50 text-blue-700 border-blue-200',
    dark: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    dot: 'bg-blue-500'
  },
  success: {
    light: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dot: 'bg-emerald-500'
  },
  warning: {
    light: 'bg-amber-50 text-amber-800 border-amber-200',
    dark: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dot: 'bg-amber-500'
  },
  danger: {
    light: 'bg-rose-50 text-rose-700 border-rose-200',
    dark: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-500'
  },
  purple: {
    light: 'bg-violet-50 text-violet-700 border-violet-200',
    dark: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    dot: 'bg-violet-400'
  }
};

export const ORDER_STATUS_BADGES = {
  PENDING: { label: 'Chờ xác nhận', tone: 'warning' },
  PROCESSING: { label: 'Đang xử lý', tone: 'info' },
  READY_FOR_PICKUP: { label: 'Sẵn sàng nhận tại quầy', tone: 'purple' },
  READY_FOR_SHIPPING: { label: 'Chờ giao vận', tone: 'info' },
  SHIPPING: { label: 'Đang giao hàng', tone: 'info' },
  COMPLETED: { label: 'Hoàn tất', tone: 'success' },
  PARTIALLY_RETURNED: { label: 'Trả 1 phần', tone: 'warning' },
  RETURNED: { label: 'Đã trả hàng', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' }
};

export const PAYMENT_STATUS_BADGES = {
  PENDING: { label: 'Chờ thanh toán', tone: 'warning' },
  UNPAID: { label: 'Chưa thanh toán', tone: 'danger' },
  PARTIAL: { label: 'Thanh toán một phần', tone: 'warning' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
  FAILED: { label: 'Thanh toán thất bại', tone: 'danger' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'purple' }
};

export const TRANSFER_STATUS_BADGES = {
  PENDING_PICK: { label: 'Chờ xuất kho', tone: 'warning' },
  IN_TRANSIT: { label: 'Đang vận chuyển', tone: 'info' },
  COMPLETED: { label: 'Đã nhận đủ', tone: 'success' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
  DISCREPANCY: { label: 'Chênh lệch kiểm đếm', tone: 'danger' }
};

export const COMPLAINT_STATUS_BADGES = {
  OPEN: { label: 'Mới tiếp nhận', tone: 'warning' },
  INVESTIGATING: { label: 'Đang xác minh', tone: 'info' },
  IN_PROGRESS: { label: 'Đang xử lý', tone: 'info' },
  RESOLVED: { label: 'Đã giải quyết', tone: 'success' },
  CLOSED: { label: 'Đã đóng', tone: 'neutral' },
  REJECTED: { label: 'Từ chối', tone: 'danger' }
};

export const APPROVAL_STATUS_BADGES = {
  PENDING: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' }
};

export const DELIVERY_STATUS_BADGES = {
  READY: { label: 'Chờ phân công', tone: 'warning' },
  ASSIGNED: { label: 'Chờ nhận hàng', tone: 'info' },
  IN_TRANSIT: { label: 'Đang giao', tone: 'warning' },
  FINALIZING_DELIVERY: { label: 'Đang xác nhận giao thành công', tone: 'warning' },
  DELIVERED: { label: 'Đã giao', tone: 'success' },
  FAILED: { label: 'Giao thất bại', tone: 'danger' },
  FINALIZING_RETURN: { label: 'Đang xác nhận hàng hoàn', tone: 'warning' },
  RETURNED: { label: 'Đã hoàn về cửa hàng', tone: 'neutral' }
};

export const PROMOTION_STATUS_BADGES = {
  ACTIVE: { label: 'Đang chạy', tone: 'success' },
  DRAFT: { label: 'Bản nháp', tone: 'neutral' },
  PAUSED: { label: 'Tạm dừng', tone: 'warning' },
  SCHEDULED: { label: 'Đã lên lịch', tone: 'info' },
  ENDED: { label: 'Đã kết thúc', tone: 'neutral' },
  EXHAUSTED: { label: 'Hết lượt', tone: 'danger' }
};

export const USER_ROLE_BADGES = {
  SUPER_ADMIN: { label: 'SUPER_ADMIN', tone: 'purple' },
  BRANCH_MANAGER: { label: 'BRANCH_MANAGER', tone: 'info' },
  STAFF: { label: 'STAFF', tone: 'neutral' },
  SHIPPER: { label: 'SHIPPER', tone: 'warning' },
  CUSTOMER: { label: 'CUSTOMER', tone: 'success' }
};

export const SERIAL_STATUS_BADGES = {
  IN_STOCK: { label: 'Trong kho', tone: 'success' },
  RESERVED: { label: 'Đang giữ chỗ', tone: 'warning' },
  TRANSIT: { label: 'Đang điều chuyển', tone: 'info' },
  SOLD: { label: 'Đã bán', tone: 'neutral' },
  WARRANTY: { label: 'Đang bảo hành', tone: 'purple' },
  DEFECTIVE: { label: 'Lỗi / Hỏng', tone: 'danger' },
  RETURNED: { label: 'Đã trả hàng', tone: 'neutral' }
};

export const SHIFT_STATUS_BADGES = {
  OPEN: { label: 'Đang mở ca', tone: 'info' },
  CLOSED: { label: 'Đã chốt ca', tone: 'neutral' },
  BALANCED: { label: 'Cân khớp', tone: 'success' },
  DISCREPANCY: { label: 'Lệch két', tone: 'danger' }
};

// Legacy exports kept compatible with existing consumers (normalized to unified tint/border contrast)
export const WARRANTY_BADGES = {
  RECEIVED: {
    label: 'Đã tiếp nhận tại quầy',
    tone: 'warning',
    className: BADGE_TONES.warning.dark
  },
  DIAGNOSING: {
    label: 'Đang kiểm tra kỹ thuật',
    tone: 'purple',
    className: BADGE_TONES.purple.dark
  },
  QUOTATION_PENDING: {
    label: 'Chờ khách duyệt giá',
    tone: 'warning',
    className: BADGE_TONES.warning.dark
  },
  REPAIRING: {
    label: 'Đang sửa chữa',
    tone: 'info',
    className: BADGE_TONES.info.dark
  },
  REPAIR_REJECTED: {
    label: 'Khách từ chối (Chờ trả)',
    tone: 'danger',
    className: BADGE_TONES.danger.dark
  },
  READY_FOR_PICKUP: {
    label: 'Đã xong chờ khách nhận',
    tone: 'success',
    className: BADGE_TONES.success.dark
  },
  RETURNED: {
    label: 'Đã bàn giao hoàn tất',
    tone: 'neutral',
    className: BADGE_TONES.neutral.dark
  },
  CANCELLED: {
    label: 'Khách rút máy (0₫)',
    tone: 'neutral',
    className: BADGE_TONES.neutral.dark
  }
};

export const PUBLIC_WARRANTY_BADGES = {
  RECEIVED: { label: 'Đã tiếp nhận tại quầy', tone: 'warning', color: BADGE_TONES.warning.light },
  DIAGNOSING: { label: 'Kỹ thuật đang kiểm tra', tone: 'purple', color: BADGE_TONES.purple.light },
  QUOTATION_PENDING: { label: 'Chờ bạn duyệt báo giá', tone: 'warning', color: BADGE_TONES.warning.light },
  REPAIRING: { label: 'Đang sửa chữa linh kiện', tone: 'info', color: BADGE_TONES.info.light },
  REPAIR_REJECTED: { label: 'Đã từ chối sửa (Chờ trả máy)', tone: 'danger', color: BADGE_TONES.danger.light },
  READY_FOR_PICKUP: { label: 'Đã xong • Mời bạn đến nhận máy', tone: 'success', color: BADGE_TONES.success.light },
  RETURNED: { label: 'Đã bàn giao hoàn tất', tone: 'neutral', color: BADGE_TONES.neutral.light },
  CANCELLED: { label: 'Đã hủy tiếp nhận (Khách rút máy 0₫)', tone: 'neutral', color: BADGE_TONES.neutral.light }
};

export const PO_STATUS_BADGES = {
  DRAFT: BADGE_TONES.neutral.dark,
  ORDERED: BADGE_TONES.info.dark,
  PARTIALLY_RECEIVED: BADGE_TONES.warning.dark,
  RECEIVED: BADGE_TONES.success.dark,
  CANCELLED: BADGE_TONES.danger.dark
};

export const PAYMENT_BADGES = {
  UNPAID: BADGE_TONES.danger.dark,
  PARTIAL: BADGE_TONES.warning.dark,
  PAID: BADGE_TONES.success.dark
};

export const BADGE_DOMAIN_MAPS = {
  order: ORDER_STATUS_BADGES,
  payment: PAYMENT_STATUS_BADGES,
  transfer: TRANSFER_STATUS_BADGES,
  complaint: COMPLAINT_STATUS_BADGES,
  approval: APPROVAL_STATUS_BADGES,
  delivery: DELIVERY_STATUS_BADGES,
  promotion: PROMOTION_STATUS_BADGES,
  role: USER_ROLE_BADGES,
  serial: SERIAL_STATUS_BADGES,
  shift: SHIFT_STATUS_BADGES,
  warranty: WARRANTY_BADGES,
  publicWarranty: PUBLIC_WARRANTY_BADGES
};

export function getBadgeMeta(domainOrMap, status, fallbackLabel) {
  const map = typeof domainOrMap === 'string' ? BADGE_DOMAIN_MAPS[domainOrMap] : domainOrMap;
  const entry = map?.[status];
  if (entry && typeof entry === 'object') {
    return {
      label: entry.label || fallbackLabel || String(status || '—'),
      tone: entry.tone || 'neutral'
    };
  }
  return {
    label: fallbackLabel || String(status || '—'),
    tone: 'neutral'
  };
}
