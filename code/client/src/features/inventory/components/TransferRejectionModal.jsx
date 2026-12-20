import { XCircle, X } from 'lucide-react';

export default function TransferRejectionModal({
  rejectTarget, setRejectTarget, handleConfirmReject, rejectNote,
  setRejectNote, busy
}) {
  return (
    rejectTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setRejectTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl text-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              <span>Từ chối yêu cầu {rejectTarget.requestCode}</span>
            </h2>
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleConfirmReject} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-bold mb-1">Lý do từ chối:</label>
              <textarea
                rows="3"
                required
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                Xác nhận Từ chối
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
