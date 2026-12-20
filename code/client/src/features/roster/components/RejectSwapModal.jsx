export default function RejectSwapModal({
  rejectSwapTarget, setRejectSwapTarget, getShiftDisplayMeta, rejectSwapNote,
  setRejectSwapNote, busy, handleReviewSwap
}) {
  return (
    rejectSwapTarget && (
      <div
        onClick={() => setRejectSwapTarget(null)}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 text-xs"
        >
          <div>
            <h3 className="text-sm font-bold text-white">Từ chối yêu cầu đổi ca</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Nhân viên: <strong className="text-slate-200">{rejectSwapTarget.staffId?.fullName}</strong> •{' '}
              {rejectSwapTarget.dateStr} ({getShiftDisplayMeta(rejectSwapTarget).name})
            </p>
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              Lý do từ chối (gửi cho nhân viên):
            </label>
            <textarea
              rows={3}
              value={rejectSwapNote}
              onChange={(e) => setRejectSwapNote(e.target.value)}
              placeholder="VD: Ca ngày mai đã đủ nhân sự trực hoặc cần giữ nguyên vị trí..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectSwapTarget(null)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleReviewSwap(rejectSwapTarget._id, 'REJECTED', rejectSwapNote.trim())}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              Xác nhận từ chối
            </button>
          </div>
        </div>
      </div>
    )
  );
}
