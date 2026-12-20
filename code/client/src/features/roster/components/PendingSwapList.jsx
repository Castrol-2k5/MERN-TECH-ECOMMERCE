import { ArrowLeftRight } from 'lucide-react';

export default function PendingSwapList({
  isManagerOrAdmin, pendingSwaps, SHIFT_LABEL, busy,
  handleReviewSwap, setRejectSwapTarget, setRejectSwapNote
}) {
  return (
    isManagerOrAdmin && pendingSwaps.length > 0 && (
      <div className="bg-amber-950/20 border border-amber-500/40 rounded-2xl p-4 space-y-2">
        <p className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
          <ArrowLeftRight className="w-4 h-4" />
          Yêu cầu đổi ca / xin phép chờ duyệt ({pendingSwaps.length})
        </p>
        <div className="space-y-2">
          {pendingSwaps.map((sw) => (
            <div
              key={sw._id}
              className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <span className="font-bold text-white">{sw.staffId?.fullName}</span>
                <span className="text-slate-400">
                  {' '}• {sw.dateStr} ({SHIFT_LABEL[sw.shiftType]?.name})
                </span>
                <p className="text-slate-300 mt-0.5">
                  Lý do: {sw.swapRequest?.requestedNote}
                  {sw.swapRequest?.mode === 'SWAP_WITH_SHIFT' && sw.swapRequest?.targetScheduleId ? (
                    <span className="text-cyan-300 font-semibold">
                      {' '}↔ Đổi chéo với ca của {sw.swapRequest.targetScheduleId.staffId?.fullName || sw.swapRequest?.targetStaffId?.fullName} ({sw.swapRequest.targetScheduleId.dateStr} • {SHIFT_LABEL[sw.swapRequest.targetScheduleId.shiftType]?.name})
                    </span>
                  ) : sw.swapRequest?.mode === 'CHANGE_SLOT' && sw.swapRequest?.desiredDateStr ? (
                    <span className="text-cyan-300 font-semibold">
                      {' '}→ Chuyển sang: {sw.swapRequest.desiredDateStr} ({SHIFT_LABEL[sw.swapRequest.desiredShiftType]?.name})
                    </span>
                  ) : sw.swapRequest?.targetStaffId?.fullName ? (
                    <span className="text-cyan-300 font-semibold">
                      {' '}→ Chuyển ca cho: {sw.swapRequest.targetStaffId.fullName}
                    </span>
                  ) : null}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleReviewSwap(sw._id, 'APPROVED')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  Duyệt
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setRejectSwapTarget(sw);
                    setRejectSwapNote('');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold cursor-pointer"
                >
                  Từ chối
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  );
}
