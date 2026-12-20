import { formatVND } from '../../../utils/formatters.js';
import { X } from 'lucide-react';

export default function HandoverTicketModal({
  handingOverTicket, setHandingOverTicket, handleSubmitHandover, handoverPaymentMethod,
  setHandoverPaymentMethod, handoverNotes, setHandoverNotes, isActionLoading
}) {
  return (
    handingOverTicket && (() => {
      const isRejectedHandover = handingOverTicket.status === 'REPAIR_REJECTED';
      const payableAmount = isRejectedHandover ? 0 : (handingOverTicket.quotation?.totalCost || 0);
      return (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setHandingOverTicket(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
        >
          <form
            onSubmit={handleSubmitHandover}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-sm text-emerald-400">
                  {isRejectedHandover
                    ? 'Hoàn Trả Thiết Bị Nguyên Trạng (0₫)'
                    : 'Bàn Giao Thiết Bị & Xuất Hóa Đơn Trả Máy'}
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Phiếu: {handingOverTicket.ticketCode} • Khách:{' '}
                  {handingOverTicket.customerInfo?.fullName || 'Khách hàng'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHandingOverTicket(null)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isRejectedHandover && (
              <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs text-rose-200">
                Khách hàng đã từ chối báo giá sửa chữa. Hệ thống khóa cứng số tiền thu là <strong>0 ₫</strong>.
              </div>
            )}

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Thiết bị:</span>
                <span className="font-semibold text-slate-200">
                  {handingOverTicket.productId?.name || handingOverTicket.productName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Serial/IMEI:</span>
                <span className="font-mono text-cyan-300 font-bold">
                  {handingOverTicket.serialNumber}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-800/80">
                <span className="font-bold text-slate-300">Số tiền cần thu khách:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  {formatVND(payableAmount)}
                </span>
              </div>
            </div>

            {payableAmount > 0 && (
              <div className="space-y-2">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Hình thức thanh toán tại quầy:
                  </label>
                  <select
                    value={handoverPaymentMethod}
                    onChange={(e) => setHandoverPaymentMethod(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="CASH">Tiền mặt tại quầy (Vào Ca POS)</option>
                    <option value="TRANSFER">Chuyển khoản ngân hàng</option>
                    <option value="VNPAY">VNPAY QR</option>
                    <option value="CARD">Quẹt thẻ ngân hàng (POS)</option>
                  </select>
                </div>
                {handoverPaymentMethod === 'CASH' && (
                  <div className="p-2.5 rounded-lg bg-blue-950/30 border border-blue-500/30 text-[11px] text-blue-200">
                    Khoản tiền mặt này sẽ tự động lập <strong>Phiếu Thu dịch vụ (IN)</strong> cộng vào Ca POS đang mở của bạn.
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Ghi chú bàn giao &amp; nghiệm thu của khách:
              </label>
              <input
                type="text"
                value={handoverNotes}
                onChange={(e) => setHandoverNotes(e.target.value)}
                placeholder="Ví dụ: Khách đã kiểm tra đầy đủ chức năng, nhận đủ máy và phụ kiện..."
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-500/30 text-[11px] text-emerald-300">
              ✓ Khi xác nhận: Trạng thái chuyển RETURNED, hệ thống tự động hoàn Serial về trạng thái SOLD và mở biên bản bàn giao để in.
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHandingOverTicket(null)}
                className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isActionLoading}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
              >
                {isActionLoading ? 'Đang bàn giao...' : 'Xác nhận bàn giao & Đóng phiếu'}
              </button>
            </div>
          </form>
        </div>
      );
    })()
  );
}
