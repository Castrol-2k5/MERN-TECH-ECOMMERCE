export const WARRANTY_BADGES = {
  RECEIVED: {
    label: 'RECEIVED • Đã tiếp nhận tại quầy',
    className: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
  },
  DIAGNOSING: {
    label: 'DIAGNOSING • Đang kiểm tra kỹ thuật',
    className: 'bg-purple-500/20 text-purple-300 border-purple-500/30'
  },
  QUOTATION_PENDING: {
    label: 'QUOTATION • Chờ khách duyệt giá',
    className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
  },
  REPAIRING: {
    label: 'REPAIRING • Đang sửa chữa',
    className: 'bg-blue-500/20 text-blue-300 border-blue-500/30'
  },
  REPAIR_REJECTED: {
    label: 'REJECTED • Khách từ chối (Chờ trả)',
    className: 'bg-rose-500/20 text-rose-300 border-rose-500/30'
  },
  READY_FOR_PICKUP: {
    label: 'READY • Đã xong chờ khách nhận',
    className: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
  },
  RETURNED: {
    label: 'RETURNED • Đã bàn giao hoàn tất',
    className: 'bg-slate-700/60 text-slate-300 border-slate-600'
  },
  CANCELLED: {
    label: 'CANCELLED • Khách rút máy (0₫)',
    className: 'bg-slate-800 text-slate-400 border-slate-700'
  }
};

export const PUBLIC_WARRANTY_BADGES = {
  RECEIVED: { label: 'Đã tiếp nhận tại quầy', color: 'bg-amber-100 text-amber-800 border-amber-200' },
  DIAGNOSING: { label: 'Kỹ thuật đang kiểm tra', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  QUOTATION_PENDING: { label: 'Chờ bạn duyệt báo giá', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  REPAIRING: { label: 'Đang sửa chữa linh kiện', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  REPAIR_REJECTED: { label: 'Đã từ chối sửa (Chờ trả máy)', color: 'bg-rose-100 text-rose-800 border-rose-200' },
  READY_FOR_PICKUP: { label: 'Đã xong • Mời bạn đến nhận máy', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  RETURNED: { label: 'Đã bàn giao hoàn tất', color: 'bg-slate-100 text-slate-700 border-slate-200' },
  CANCELLED: { label: 'Đã hủy tiếp nhận (Khách rút máy 0₫)', color: 'bg-slate-100 text-slate-600 border-slate-300' }
};

export const PO_STATUS_BADGES = {
  DRAFT: 'bg-slate-700 text-slate-200',
  ORDERED: 'bg-blue-500/20 text-blue-300 border border-blue-500/40',
  PARTIALLY_RECEIVED: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
  RECEIVED: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
  CANCELLED: 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
};

export const PAYMENT_BADGES = {
  UNPAID: 'bg-rose-500/20 text-rose-300',
  PARTIAL: 'bg-amber-500/20 text-amber-300',
  PAID: 'bg-emerald-500/20 text-emerald-300'
};
