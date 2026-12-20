import { LogIn, LogOut, ArrowLeftRight, Trash2, UserX } from 'lucide-react';

export default function RosterShiftModal({
  activeShiftModal, getShiftDisplayMeta, myUserId, setActiveShiftModal,
  ATT_META, busy, handleCheckIn, isManagerOrAdmin,
  setProxyActionTarget, setProxyReason, handleCheckOut, todayYmd,
  handleMarkAbsent, openSwapModal, handleRemoveShift
}) {
  return (
    activeShiftModal && (() => {
      const modalShiftMeta = getShiftDisplayMeta(activeShiftModal);
      const isModalMine = String(activeShiftModal.staffId?._id || activeShiftModal.staffId) === String(myUserId);
      return (
        <div
          onClick={() => setActiveShiftModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {modalShiftMeta.name} • {activeShiftModal.dateStr}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {modalShiftMeta.hours}
                </p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${ATT_META[activeShiftModal.attendanceStatus]?.cls}`}>
                {ATT_META[activeShiftModal.attendanceStatus]?.label}
              </span>
            </div>

            <div className="space-y-1.5 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-400">Nhân viên:</span>
                <span className="font-bold text-white">{activeShiftModal.staffId?.fullName}</span>
              </div>
              {activeShiftModal.actualCheckInAt && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Check-in thực tế:</span>
                  <span className="font-mono text-emerald-400">
                    {new Date(activeShiftModal.actualCheckInAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
              {activeShiftModal.actualCheckOutAt && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Check-out thực tế:</span>
                  <span className="font-mono text-blue-400">
                    {new Date(activeShiftModal.actualCheckOutAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
              {activeShiftModal.checkInMeta?.distanceMeters !== null &&
                activeShiftModal.checkInMeta?.distanceMeters !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Khoảng cách GPS lúc Check-in:</span>
                    <span className="font-mono text-cyan-300">
                      {activeShiftModal.checkInMeta.distanceMeters} m
                    </span>
                  </div>
                )}
              {activeShiftModal.proxyCheckInReason && (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400 shrink-0">Lý do Check-in hộ:</span>
                  <span className="text-amber-300 text-right">{activeShiftModal.proxyCheckInReason}</span>
                </div>
              )}
              {activeShiftModal.proxyCheckOutReason && (
                <div className="flex justify-between gap-3">
                  <span className="text-slate-400 shrink-0">Lý do Check-out hộ:</span>
                  <span className="text-amber-300 text-right">{activeShiftModal.proxyCheckOutReason}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {isModalMine && activeShiftModal.attendanceStatus === 'SCHEDULED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const ok = await handleCheckIn(activeShiftModal._id, false);
                    if (ok) setActiveShiftModal(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Check-in
                </button>
              )}
              {!isModalMine && isManagerOrAdmin && activeShiftModal.attendanceStatus === 'SCHEDULED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setProxyActionTarget({ schedule: activeShiftModal, action: 'CHECK_IN' });
                    setProxyReason('');
                    setActiveShiftModal(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Check-in hộ (Quản lý)
                </button>
              )}
              {isModalMine && ['CHECKED_IN', 'LATE'].includes(activeShiftModal.attendanceStatus) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const ok = await handleCheckOut(activeShiftModal._id, false);
                    if (ok) setActiveShiftModal(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Check-out
                </button>
              )}
              {!isModalMine && isManagerOrAdmin && ['CHECKED_IN', 'LATE'].includes(activeShiftModal.attendanceStatus) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setProxyActionTarget({ schedule: activeShiftModal, action: 'CHECK_OUT' });
                    setProxyReason('');
                    setActiveShiftModal(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-blue-700/80 hover:bg-blue-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Check-out hộ (Quản lý)
                </button>
              )}
              {isManagerOrAdmin &&
                activeShiftModal.attendanceStatus === 'SCHEDULED' &&
                activeShiftModal.dateStr <= todayYmd && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const ok = await handleMarkAbsent(activeShiftModal._id);
                      if (ok) setActiveShiftModal(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    Đánh dấu vắng (ABSENT)
                  </button>
                )}
              {isModalMine &&
                activeShiftModal.attendanceStatus === 'SCHEDULED' &&
                activeShiftModal.swapRequest?.status !== 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => {
                      openSwapModal(activeShiftModal);
                      setActiveShiftModal(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Xin đổi ca
                  </button>
                )}
              {isManagerOrAdmin && activeShiftModal.attendanceStatus === 'SCHEDULED' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    const ok = await handleRemoveShift(activeShiftModal._id);
                    if (ok) setActiveShiftModal(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Xóa ca
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveShiftModal(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      );
    })()
  );
}
