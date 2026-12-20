import { X, ShieldCheck } from 'lucide-react';

export default function ResolveTransferModal({
  resolveTarget, setResolveTarget, resolveError, handleConfirmResolveDiscrepancy,
  resolutionNote, setResolutionNote, resolveLoading
}) {
  return (
    resolveTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setResolveTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Xử lý sai lệch phiếu {resolveTarget.transferCode}</span>
            </h2>
            <button
              type="button"
              onClick={() => setResolveTarget(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-200 space-y-1">
            <p className="font-bold text-[11px] uppercase text-rose-300">Biên bản sai lệch đã ghi nhận:</p>
            <p>{resolveTarget.discrepancyReport || 'Thiếu hàng khi kiểm đếm thực tế'}</p>
          </div>

          {resolveError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300">
              {resolveError}
            </div>
          )}

          <form onSubmit={handleConfirmResolveDiscrepancy} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-bold mb-1">
                Phương án &amp; Kết quả xử lý đối soát:
              </label>
              <textarea
                rows="3"
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="VD: Đã đối soát với tài xế & HQ duyệt xuất bù 1 máy / Đã lập biên bản bồi thường..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-amber-500 focus:outline-none"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setResolveTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={resolveLoading}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer disabled:opacity-60"
              >
                {resolveLoading ? 'Đang lưu...' : 'Xác nhận đã xử lý'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
