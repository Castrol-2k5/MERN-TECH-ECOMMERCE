import { X, Ban } from 'lucide-react';

export default function CancelTransferModal({
  cancelTarget, setCancelTarget, cancelError, handleConfirmCancel,
  cancelReason, setCancelReason, cancelLoading
}) {
  return (
    cancelTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setCancelTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-400" />
              <span>Hủy phiếu chuyển {cancelTarget.transferCode}</span>
            </h2>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-slate-300">
            Hệ thống sẽ hoàn trả lại toàn bộ tồn kho và khôi phục trạng thái Serial về <strong>IN_STOCK</strong> tại chi nhánh xuất.
          </p>

          {cancelError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300">
              {cancelError}
            </div>
          )}

          <form onSubmit={handleConfirmCancel} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-bold mb-1">Lý do hủy phiếu:</label>
              <textarea
                rows="3"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="VD: Tạo nhầm chi nhánh nhận / Hủy xuất hàng trước khi giao..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-rose-500 focus:outline-none"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={cancelLoading}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-60"
              >
                {cancelLoading ? 'Đang hủy...' : 'Xác nhận Hủy & Hoàn kho'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
