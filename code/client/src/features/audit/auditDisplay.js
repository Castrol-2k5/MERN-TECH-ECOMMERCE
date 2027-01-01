export const LEVELS = { INFO: 'Thông thường', WARNING: 'Cảnh báo', CRITICAL: 'Nghiêm trọng' };

const roles = {
  SUPER_ADMIN: 'Quản trị chuỗi', BRANCH_MANAGER: 'Quản lý chi nhánh', STAFF: 'Nhân viên',
  SHIPPER: 'Nhân viên giao hàng', CUSTOMER: 'Khách hàng', SYSTEM: 'Hệ thống'
};
export const roleName = role => roles[role] || 'Chưa xác định';

const targets = {
  User: 'Tài khoản', Order: 'Đơn hàng', BranchInventory: 'Tồn kho chi nhánh', PosShift: 'Ca thu ngân',
  Delivery: 'Vận đơn', ApprovalRequest: 'Yêu cầu phê duyệt', Stocktake: 'Phiếu kiểm kê',
  WorkSchedule: 'Lịch làm việc', BranchCashDeposit: 'Phiếu nộp ngân hàng', Product: 'Sản phẩm',
  PurchaseOrder: 'Phiếu nhập hàng', Branch: 'Chi nhánh', Vendor: 'Nhà cung cấp', Promotion: 'Khuyến mãi'
};

export function targetName(log) {
  const { model, name, code } = log.target || {};
  if (log.action === 'API_MUTATION' || model === 'ApiRequest') {
    const path = code || name || '';
    if (path.includes('/auth/login')) return 'Đăng nhập';
    if (path.includes('/auth/logout')) return 'Đăng xuất';
    if (path.includes('/cashflow/deposits')) return 'Nộp tiền ngân hàng';
    if (path.includes('/shifts')) return 'Ca thu ngân';
    if (path.includes('/orders')) return 'Đơn hàng';
    if (path.includes('/inventory')) return 'Quản lý kho';
    return 'Yêu cầu hệ thống';
  }
  return name || targets[model] || 'Hoạt động khác';
}

export function targetCode(log) {
  const code = log.target?.code;
  if (log.action === 'API_MUTATION' || log.target?.model === 'ApiRequest' || !code || code === log.target?.name) return '';
  return code;
}

export function note(log) {
  if (log.action !== 'API_MUTATION') return log.context?.reason || log.context?.notes || '—';
  const status = log.changes?.after?.statusCode;
  if (status === 403) return 'Không đủ quyền thực hiện';
  if (status === 401) return 'Xác thực thất bại';
  return log.status === 'FAILURE' ? 'Yêu cầu thất bại' : 'Đã xử lý';
}

const fields = {
  expectedEndingBalance: 'Số dư dự kiến tại quầy', actualEndingBalance: 'Số tiền thực đếm',
  dropAmount: 'Tiền nộp két', openingBalance: 'Tiền đầu ca', discrepancy: 'Chênh lệch',
  amount: 'Số tiền', totalAmount: 'Tổng tiền', estimatedAmount: 'Số tiền dự kiến',
  bankReference: 'Mã chứng từ ngân hàng', depositedAt: 'Ngày nộp', reference: 'Mã tham chiếu',
  status: 'Trạng thái', orderStatus: 'Trạng thái đơn', paymentStatus: 'Tình trạng thanh toán',
  paymentMethod: 'Phương thức thanh toán', quantity: 'Số lượng', isActive: 'Đang hoạt động',
  promotion: 'Khuyến mãi', damagedReturn: 'Hàng hoàn bị hỏng', assignedSerialCount: 'Số sê-ri đã gán',
  codExpected: 'COD cần thu', codCollected: 'COD đã thu', codStatus: 'Trạng thái COD',
  attemptCount: 'Số lần giao', attendanceStatus: 'Chấm công', expectedCount: 'Số lượng hệ thống',
  scannedCount: 'Đã quét', matchedCount: 'Khớp', missingCount: 'Thiếu', surplusCount: 'Thừa',
  quantitySkuCount: 'Số SKU', quantityExpectedTotal: 'Tổng số lượng hệ thống',
  quantityCountedTotal: 'Tổng số lượng thực đếm', quantityDiscrepancyCount: 'Số SKU chênh lệch',
  price: 'Giá bán', refundAmount: 'Tiền hoàn', balance: 'Số dư', role: 'Vai trò', name: 'Tên',
  minStock: 'Tồn tối thiểu', maxStock: 'Tồn tối đa', enabled: 'Đang bật', points: 'Điểm',
  discountAmount: 'Tiền giảm', reason: 'Lý do', sku: 'SKU', code: 'Mã', note: 'Ghi chú'
};
const values = {
  ...roles, CASH: 'Tiền mặt', BANK_TRANSFER: 'Chuyển khoản', VNPAY: 'VNPAY', PAID: 'Đã thanh toán',
  PENDING: 'Đang chờ', UNPAID: 'Chưa thanh toán', COMPLETED: 'Hoàn tất', APPROVED: 'Đã duyệt',
  CANCELLED: 'Đã hủy', REJECTED: 'Đã từ chối', REMITTED: 'Đã nộp', COLLECTED: 'Đã thu',
  NOT_REQUIRED: 'Không cần thu', ASSIGNED: 'Đã phân công', DELIVERED: 'Đã giao',
  IN_TRANSIT: 'Đang giao', RETURNED: 'Đã trả', FAILED: 'Thất bại', OPEN: 'Đang mở', CLOSED: 'Đã đóng'
};

export function changeRows(before, after, diff) {
  const keys = new Set([before, after, diff].flatMap(data => Object.keys(data || {})));
  return [...keys].filter(key => Object.hasOwn(fields, key)).map(key => {
    const format = value => {
      if (value == null) return '—';
      if (typeof value === 'boolean') return value ? 'Có' : 'Không';
      if (typeof value === 'number') {
        const money = /Amount$|Balance$|^(amount|price|codExpected|codCollected|discrepancy)$/.test(key);
        return value.toLocaleString('vi-VN') + (money ? ' ₫' : '');
      }
      if (typeof value === 'object') return Array.isArray(value) ? value.length + ' mục' : 'Có dữ liệu';
      if (key === 'depositedAt') return new Date(value).toLocaleString('vi-VN');
      return Object.hasOwn(values, value) ? values[value] : value;
    };
    return [fields[key], ...[before, after, diff].map(data => format(data?.[key]))];
  });
}
