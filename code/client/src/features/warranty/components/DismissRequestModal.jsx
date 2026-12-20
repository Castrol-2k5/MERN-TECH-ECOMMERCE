import { X } from 'lucide-react';

export default function DismissRequestModal({
  dismissingRequest, setDismissingRequest, handleSubmitDismissOnline, dismissReason,
  setDismissReason, isActionLoading
}) {
  return (
    dismissingRequest && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDismissingRequest(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <form
          onSubmit={handleSubmitDismissOnline}
          className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-amber-400">
                Đóng Yêu Cầu Bảo Hành Online
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Mã YC: {dismissingRequest.complaintCode} • Khách: {dismissingRequest.customerInfo?.fullName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDismissingRequest(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Lý do đóng yêu cầu <span className="text-rose-400">*</span>:
            </label>
            <textarea
              rows="2"
              required
              value={dismissReason}
              onChange={(e) => setDismissReason(e.target.value)}
              placeholder="Ví dụ: Đã liên hệ qua ĐT nhưng khách báo tự xử lý / quá hạn không mang máy tới..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDismissingRequest(null)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isActionLoading || !dismissReason.trim()}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {isActionLoading ? 'Đang đóng...' : 'Xác nhận đóng yêu cầu'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
