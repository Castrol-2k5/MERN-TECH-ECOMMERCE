import { CheckCircle2, X } from 'lucide-react';

export default function CompleteRmaModal({
  completeRmaTarget, setCompleteRmaTarget, handleConfirmCompleteRma, rmaResolutionType,
  setRmaResolutionType, rmaResolutionNote, setRmaResolutionNote, busy
}) {
  return (
    completeRmaTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setCompleteRmaTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Hoàn tất lô RMA {completeRmaTarget.rmaCode}</span>
            </h2>
            <button
              type="button"
              onClick={() => setCompleteRmaTarget(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleConfirmCompleteRma} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-bold mb-1">Kết quả xử lý từ Hãng / HQ:</label>
              <select
                value={rmaResolutionType}
                onChange={(e) => setRmaResolutionType(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="RETURNED_TO_STOCK">Đã sửa xong — Nhập lại kho bán (IN_STOCK)</option>
                <option value="REPLACED_OR_CREDITED">HQ / Hãng đã thu hồi / Bồi hoàn (Đóng lô)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 font-bold mb-1">Ghi chú kết quả:</label>
              <textarea
                rows="3"
                required
                value={rmaResolutionNote}
                onChange={(e) => setRmaResolutionNote(e.target.value)}
                placeholder="VD: Đã nhận lại máy thay màn hình từ Apple Care, test OK..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCompleteRmaTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang lưu...' : 'Xác nhận Hoàn tất'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
