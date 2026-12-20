import { X } from 'lucide-react';

export default function CancelTicketModal({
  cancellingTicket, setCancellingTicket, handleSubmitCancelTicket, cancelReason,
  setCancelReason, isActionLoading
}) {
  return (
    cancellingTicket && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setCancellingTicket(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <form
          onSubmit={handleSubmitCancelTicket}
          className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-rose-400">
                Khách Rút Máy / Hủy Tiếp Nhận (0₫)
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Phiếu: {cancellingTicket.ticketCode} • Serial: {cancellingTicket.serialNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCancellingTicket(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Lý do khách rút máy <span className="text-rose-400">*</span>:
            </label>
            <textarea
              rows="2"
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ví dụ: Khách cần máy gấp đi công tác, xin nhận lại nguyên trạng..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-rose-500"
            />
          </div>
          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancellingTicket(null)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={isActionLoading || !cancelReason.trim()}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {isActionLoading ? 'Đang xử lý...' : 'Xác nhận trả máy (0₫)'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
