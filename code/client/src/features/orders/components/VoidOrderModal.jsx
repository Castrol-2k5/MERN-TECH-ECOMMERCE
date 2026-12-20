import { formatVND } from '../../../utils/formatters.js';
import approvalService from '../../approvals/services/approvalService.js';
import { Ban } from 'lucide-react';

export default function VoidOrderModal({
  voidTargetOrder, setVoidTargetOrder, setActionLoading, voidReason,
  showToast, setVoidReason, actionLoading
}) {
  return (
    voidTargetOrder && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setVoidTargetOrder(null);
        }}
        className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Ban className="w-4 h-4 text-amber-400" />
            Gửi yêu cầu hủy hóa đơn POS {voidTargetOrder.orderCode}
          </h3>
          <p className="text-xs text-slate-400">
            Hóa đơn POS đã hoàn tất ({formatVND(voidTargetOrder.totalAmount)}) cần Quản lý Chi nhánh phê duyệt trước khi hủy &amp; hoàn kho/Serial.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setActionLoading(true);
              try {
                const req = await approvalService.createRequest({
                  type: 'VOID_POS_ORDER',
                  targetId: voidTargetOrder._id,
                  reason: voidReason.trim()
                });
                showToast(
                  'success',
                  'Đã gửi yêu cầu hủy hóa đơn',
                  `Mã yêu cầu ${req?.requestCode || ''} đang chờ Quản lý phê duyệt.`
                );
                setVoidTargetOrder(null);
                setVoidReason('');
              } catch (err) {
                showToast(
                  'error',
                  'Không thể gửi yêu cầu',
                  err?.response?.data?.message || err?.message || 'Lỗi gửi phê duyệt'
                );
              } finally {
                setActionLoading(false);
              }
            }}
            className="space-y-3"
          >
            <textarea
              rows={3}
              required
              minLength={2}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Nhập lý do chi tiết (VD: Xuất nhầm hình thức thanh toán / Khách đổi ý tại quầy)..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoidTargetOrder(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {actionLoading ? 'Đang gửi...' : 'Gửi Quản Lý Duyệt'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
