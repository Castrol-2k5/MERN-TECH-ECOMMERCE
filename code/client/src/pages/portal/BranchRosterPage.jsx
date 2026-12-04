import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  Calendar,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  LogIn,
  LogOut,
  ArrowLeftRight,
  Trash2,
  RefreshCw
} from 'lucide-react';
import rosterService from '../../features/roster/services/rosterService.js';
import { getCurrentPositionOptional } from '../../utils/geoHelper.js';

const SHIFT_LABEL = {
  MORNING: {
    name: 'Ca Sáng',
    hours: '08:00 - 14:00',
    startHour: 8,
    endHour: 14,
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    blockCls: 'bg-sky-950/85 border-sky-500/50 hover:border-sky-400'
  },
  AFTERNOON: {
    name: 'Ca Chiều',
    hours: '14:00 - 22:00',
    startHour: 14,
    endHour: 22,
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    blockCls: 'bg-indigo-950/85 border-indigo-500/50 hover:border-indigo-400'
  },
  SPLIT: {
    name: 'Ca Gãy',
    hours: '10:00 - 20:00',
    startHour: 10,
    endHour: 20,
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    blockCls: 'bg-amber-950/80 border-amber-500/50 hover:border-amber-400'
  }
};

const CALENDAR_START_HOUR = 7;
const CALENDAR_END_HOUR = 23;
const HOUR_HEIGHT_PX = 42;
const CALENDAR_HOURS = Array.from(
  { length: CALENDAR_END_HOUR - CALENDAR_START_HOUR },
  (_, idx) => CALENDAR_START_HOUR + idx
);

function getWeekOffsetForDateStr(targetDateStr) {
  if (!targetDateStr) return 0;
  const target = new Date(`${targetDateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 0;
  const thisMonday = getMondayOfWeek(0);
  const targetDay = target.getDay();
  const diffToMon = targetDay === 0 ? -6 : 1 - targetDay;
  const targetMonday = new Date(target);
  targetMonday.setDate(target.getDate() + diffToMon);
  targetMonday.setHours(0, 0, 0, 0);
  return Math.round((targetMonday.getTime() - thisMonday.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

const ATT_META = {
  SCHEDULED: { label: 'Đã xếp lịch', cls: 'bg-slate-800 text-slate-300' },
  CHECKED_IN: { label: 'Đang trực', cls: 'bg-emerald-500/20 text-emerald-300' },
  LATE: { label: 'Đi muộn', cls: 'bg-amber-500/20 text-amber-300' },
  COMPLETED: { label: 'Hoàn tất', cls: 'bg-blue-500/20 text-blue-300' }
};

function getMondayOfWeek(offsetWeeks = 0) {
  const now = new Date();
  const day = now.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(now);
  mon.setDate(now.getDate() + diffToMon + offsetWeeks * 7);
  mon.setHours(0, 0, 0, 0);
  return mon;
}

function toYmd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const BranchRosterPage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const myUserId = authUser?._id || authUser?.id || '';
  const isManagerOrAdmin = ['BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);
  const myBranchId =
    typeof authUser?.branchId === 'object' ? authUser?.branchId?._id || '' : authUser?.branchId || '';

  const [weekOffset, setWeekOffset] = useState(0);
  const [jumpDate, setJumpDate] = useState(() => toYmd(new Date()));
  const [staffFilter, setStaffFilter] = useState('ALL'); // ALL | MINE | <staffId>
  const [shiftTypeFilter, setShiftTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [activeShiftModal, setActiveShiftModal] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [toast, setToast] = useState(null);

  // Assign form state
  const [assignStaffId, setAssignStaffId] = useState('');
  const [assignDate, setAssignDate] = useState(() => toYmd(new Date()));
  const [assignShiftType, setAssignShiftType] = useState('MORNING');

  // Swap modal state
  const [swapTargetShift, setSwapTargetShift] = useState(null);
  const [swapMode, setSwapMode] = useState('SWAP_WITH_SHIFT'); // SWAP_WITH_SHIFT | HANDOVER_TO_STAFF | CHANGE_SLOT
  const [swapTargetScheduleId, setSwapTargetScheduleId] = useState('');
  const [swapDesiredDate, setSwapDesiredDate] = useState('');
  const [swapDesiredShiftType, setSwapDesiredShiftType] = useState('MORNING');
  const [swapNote, setSwapNote] = useState('');
  const [swapReplacementId, setSwapReplacementId] = useState('');

  const [busy, setBusy] = useState(false);

  const weekDays = useMemo(() => {
    const mon = getMondayOfWeek(weekOffset);
    const labels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    return labels.map((lbl, idx) => {
      const dt = new Date(mon);
      dt.setDate(mon.getDate() + idx);
      return {
        label: lbl,
        dateStr: toYmd(dt),
        displayDate: `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`
      };
    });
  }, [weekOffset]);

  const startDate = weekDays[0].dateStr;
  const endDate = weekDays[6].dateStr;
  const requestKey = `${startDate}:${endDate}:${refreshTick}`;
  const isLoading = loadedKey !== requestKey;

  const notify = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    rosterService
      .getColleagues(myBranchId ? { branchId: myBranchId } : {})
      .then((list) => {
        if (!active) return;
        const staffOnly = list || [];
        setStaffList(staffOnly);
        if (isManagerOrAdmin && staffOnly[0]) {
          setAssignStaffId((prev) => prev || staffOnly[0]._id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isManagerOrAdmin, myBranchId]);

  useEffect(() => {
    let cancelled = false;
    rosterService
      .getWeeklyRoster({ startDate, endDate })
      .then((list) => {
        if (!cancelled) {
          setSchedules(list);
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setToast({
            type: 'error',
            message: err?.response?.data?.message || err?.message || 'Lỗi tải lịch phân ca.'
          });
          setLoadedKey(requestKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [startDate, endDate, requestKey]);

  const handleAssignShift = async (e) => {
    e.preventDefault();
    if (!assignStaffId) return;
    setBusy(true);
    try {
      await rosterService.assignShift({
        staffId: assignStaffId,
        dateStr: assignDate,
        shiftType: assignShiftType
      });
      notify('success', 'Đã xếp ca làm việc thành công.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể xếp ca.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckIn = async (id) => {
    setBusy(true);
    try {
      const geo = await getCurrentPositionOptional();
      await rosterService.checkInShift(id, geo);
      notify('success', 'Check-in vào ca thành công!');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Lỗi Check-in.');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async (id) => {
    setBusy(true);
    try {
      await rosterService.checkOutShift(id);
      notify('success', 'Check-out kết ca thành công!');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Lỗi Check-out.');
    } finally {
      setBusy(false);
    }
  };

  const openSwapModal = (shift) => {
    setSwapTargetShift(shift);
    const hasCoworkerShift = schedules.some(
      (s) =>
        s._id !== shift._id &&
        s.attendanceStatus === 'SCHEDULED' &&
        String(s.staffId?._id || s.staffId) !== String(myUserId) &&
        !(s.dateStr === shift.dateStr && s.shiftType === shift.shiftType)
    );
    setSwapMode(hasCoworkerShift ? 'SWAP_WITH_SHIFT' : 'HANDOVER_TO_STAFF');
    setSwapTargetScheduleId('');
    setSwapReplacementId('');
    setSwapDesiredDate(shift.dateStr || '');
    setSwapDesiredShiftType(shift.shiftType === 'MORNING' ? 'AFTERNOON' : 'MORNING');
    setSwapNote('');
  };

  const handleSubmitSwap = async (e) => {
    e.preventDefault();
    if (!swapTargetShift) return;
    if (swapMode === 'SWAP_WITH_SHIFT' && !swapTargetScheduleId) {
      notify('error', 'Vui lòng chọn ca của đồng nghiệp muốn đổi chéo.');
      return;
    }
    if (swapMode === 'HANDOVER_TO_STAFF' && !swapReplacementId) {
      notify('error', 'Vui lòng chọn đồng nghiệp trực thay.');
      return;
    }
    if (swapMode === 'CHANGE_SLOT' && (!swapDesiredDate || !swapDesiredShiftType)) {
      notify('error', 'Vui lòng chọn ngày và ca muốn chuyển sang.');
      return;
    }
    setBusy(true);
    try {
      await rosterService.requestSwap(swapTargetShift._id, {
        mode: swapMode,
        requestedNote: swapNote.trim(),
        targetScheduleId: swapMode === 'SWAP_WITH_SHIFT' ? swapTargetScheduleId : null,
        targetStaffId: swapMode === 'HANDOVER_TO_STAFF' ? swapReplacementId : null,
        desiredDateStr: swapMode === 'CHANGE_SLOT' ? swapDesiredDate : null,
        desiredShiftType: swapMode === 'CHANGE_SLOT' ? swapDesiredShiftType : null
      });
      setSwapTargetShift(null);
      setSwapNote('');
      setSwapReplacementId('');
      setSwapTargetScheduleId('');
      notify('success', 'Đã gửi yêu cầu đổi ca tới Quản lý.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể gửi đổi ca.');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewSwap = async (id, decision) => {
    setBusy(true);
    try {
      await rosterService.reviewSwap(id, { decision });
      notify('success', decision === 'APPROVED' ? 'Đã duyệt yêu cầu đổi ca.' : 'Đã từ chối đổi ca.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Lỗi duyệt đổi ca.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveShift = async (id) => {
    setBusy(true);
    try {
      await rosterService.removeShift(id);
      notify('success', 'Đã xóa ca trực.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể xóa ca.');
    } finally {
      setBusy(false);
    }
  };

  const pendingSwaps = schedules.filter((s) => s.swapRequest?.status === 'PENDING');

  const filteredSchedules = useMemo(() => {
    return schedules.filter((sh) => {
      const shStaffId = String(sh.staffId?._id || sh.staffId || '');
      if (staffFilter === 'MINE' && shStaffId !== String(myUserId)) return false;
      if (staffFilter !== 'ALL' && staffFilter !== 'MINE' && shStaffId !== staffFilter) return false;
      if (shiftTypeFilter !== 'ALL' && sh.shiftType !== shiftTypeFilter) return false;
      if (statusFilter !== 'ALL' && sh.attendanceStatus !== statusFilter) return false;
      return true;
    });
  }, [schedules, staffFilter, shiftTypeFilter, statusFilter, myUserId]);

  const nowDt = new Date();
  const todayYmd = toYmd(nowDt);
  const nowHoursFloat = nowDt.getHours() + nowDt.getMinutes() / 60;
  const showNowLine =
    nowHoursFloat >= CALENDAR_START_HOUR &&
    nowHoursFloat <= CALENDAR_END_HOUR &&
    weekDays.some((d) => d.dateStr === todayYmd);

  return (
    <div className="space-y-4 font-sans text-slate-100">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400 mb-1">
            <Calendar className="w-4 h-4" />
            <span>Phân Ca &amp; Chấm Công • UC-BM-09</span>
          </div>
          <h1 className="text-xl font-black text-white">
            Lịch Phân Ca Tuần &amp; Chấm Công (Google Calendar View)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Tuần từ <strong className="text-slate-200">{weekDays[0].displayDate}</strong> đến{' '}
            <strong className="text-slate-200">{weekDays[6].displayDate}</strong> ({startDate} → {endDate})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 cursor-pointer"
            title="Tuần trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setWeekOffset(0);
              setJumpDate(todayYmd);
            }}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-bold text-white cursor-pointer"
          >
            Tuần này
          </button>
          <button
            type="button"
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-300 cursor-pointer"
            title="Tuần sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <input
            type="date"
            value={jumpDate}
            onChange={(e) => {
              setJumpDate(e.target.value);
              setWeekOffset(getWeekOffsetForDateStr(e.target.value));
            }}
            title="Nhảy nhanh tới tuần chứa ngày này"
            className="px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={isLoading}
            className="px-3 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Flexible Filter Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={staffFilter}
            onChange={(e) => setStaffFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">Tất cả nhân viên</option>
            <option value="MINE">Chỉ ca của tôi</option>
            {staffList.map((s) => (
              <option key={s._id} value={s._id}>
                {s.fullName}
              </option>
            ))}
          </select>

          <select
            value={shiftTypeFilter}
            onChange={(e) => setShiftTypeFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">Mọi khung ca</option>
            <option value="MORNING">Ca Sáng (08:00 - 14:00)</option>
            <option value="AFTERNOON">Ca Chiều (14:00 - 22:00)</option>
            <option value="SPLIT">Ca Gãy (10:00 - 20:00)</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="SCHEDULED">Đã xếp lịch</option>
            <option value="CHECKED_IN">Đang trực</option>
            <option value="LATE">Đi muộn</option>
            <option value="COMPLETED">Hoàn tất</option>
          </select>

          {(staffFilter !== 'ALL' || shiftTypeFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setStaffFilter('ALL');
                setShiftTypeFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-sky-500/60" /> Ca Sáng (08-14h)</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-indigo-500/60" /> Ca Chiều (14-22h)</span>
          <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-500/60" /> Ca Gãy (10-20h)</span>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Manager Quick Assign Bar */}
      {isManagerOrAdmin && (
        <form
          onSubmit={handleAssignShift}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Nhân viên:</label>
            <select
              value={assignStaffId}
              onChange={(e) => setAssignStaffId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
            >
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.fullName} ({s.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Ngày trực:</label>
            <input
              type="date"
              required
              value={assignDate}
              onChange={(e) => setAssignDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Khung ca:</label>
            <select
              value={assignShiftType}
              onChange={(e) => setAssignShiftType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white"
            >
              <option value="MORNING">Ca Sáng (08:00 - 14:00)</option>
              <option value="AFTERNOON">Ca Chiều (14:00 - 22:00)</option>
              <option value="SPLIT">Ca Gãy (10:00 - 20:00)</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={busy || !assignStaffId}
            className="py-2 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>Xếp Ca Làm Việc</span>
          </button>
        </form>
      )}

      {/* Pending Swap Requests */}
      {isManagerOrAdmin && pendingSwaps.length > 0 && (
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
                    onClick={() => handleReviewSwap(sw._id, 'REJECTED')}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-300 font-bold cursor-pointer"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Google Calendar Style Time-Grid (Vertical: Hours 07:00-23:00, Horizontal: Mon-Sun) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <div className="min-w-[1020px]">
            {/* Sticky Day Header */}
            <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-slate-800 bg-slate-950/90">
              <div className="py-3 px-2 text-center text-[10px] font-bold text-slate-500 border-r border-slate-800">
                GIỜ
              </div>
              {weekDays.map((day) => {
                const isToday = day.dateStr === todayYmd;
                const count = filteredSchedules.filter((s) => s.dateStr === day.dateStr).length;
                return (
                  <div
                    key={day.dateStr}
                    onClick={() => isManagerOrAdmin && setAssignDate(day.dateStr)}
                    title={isManagerOrAdmin ? `Bấm để chọn ngày ${day.displayDate} vào thanh Xếp ca` : undefined}
                    className={`py-2.5 px-2 text-center border-r border-slate-800 last:border-r-0 ${
                      isToday ? 'bg-cyan-950/30' : ''
                    } ${isManagerOrAdmin ? 'cursor-pointer hover:bg-slate-800/50' : ''}`}
                  >
                    <div className={`text-xs font-black ${isToday ? 'text-cyan-400' : 'text-white'}`}>
                      {day.label}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 flex items-center justify-center gap-1 mt-0.5">
                      <span>{day.displayDate}</span>
                      {count > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-[10px] text-slate-300">
                          {count}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Time Grid Body */}
            <div
              className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] relative"
              style={{ height: `${CALENDAR_HOURS.length * HOUR_HEIGHT_PX}px` }}
            >
              {/* Left Hour Axis */}
              <div className="border-r border-slate-800 bg-slate-950/60 relative select-none">
                {CALENDAR_HOURS.map((hr, idx) => (
                  <div
                    key={hr}
                    style={{ top: `${idx * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                    className="absolute inset-x-0 border-b border-slate-800/60 px-2 pt-1 text-right font-mono text-[10px] text-slate-500"
                  >
                    {String(hr).padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDays.map((day) => {
                const dayShifts = filteredSchedules
                  .filter((s) => s.dateStr === day.dateStr)
                  .sort((a, b) => (SHIFT_LABEL[a.shiftType]?.startHour || 8) - (SHIFT_LABEL[b.shiftType]?.startHour || 8));
                const isToday = day.dateStr === todayYmd;

                return (
                  <div
                    key={day.dateStr}
                    className={`relative border-r border-slate-800 last:border-r-0 ${
                      isToday ? 'bg-cyan-950/10' : ''
                    }`}
                  >
                    {/* Hourly horizontal grid lines */}
                    {CALENDAR_HOURS.map((hr, idx) => (
                      <div
                        key={hr}
                        onClick={() => {
                          if (!isManagerOrAdmin) return;
                          setAssignDate(day.dateStr);
                          setAssignShiftType(hr < 11 ? 'MORNING' : hr < 15 ? 'SPLIT' : 'AFTERNOON');
                        }}
                        style={{ top: `${idx * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                        className={`absolute inset-x-0 border-b border-slate-800/50 ${
                          isManagerOrAdmin ? 'hover:bg-slate-800/20 cursor-pointer' : ''
                        }`}
                      />
                    ))}

                    {/* Current Time Indicator */}
                    {isToday && showNowLine && (
                      <div
                        style={{ top: `${(nowHoursFloat - CALENDAR_START_HOUR) * HOUR_HEIGHT_PX}px` }}
                        className="absolute inset-x-0 z-20 pointer-events-none flex items-center"
                      >
                        <span className="w-2 h-2 rounded-full bg-rose-500 -ml-1" />
                        <div className="flex-1 h-[2px] bg-rose-500/80" />
                      </div>
                    )}

                    {/* Shift Blocks positioned by hour */}
                    {dayShifts.map((sh, sIdx) => {
                      const sMeta = SHIFT_LABEL[sh.shiftType] || SHIFT_LABEL.MORNING;
                      const attMeta = ATT_META[sh.attendanceStatus] || ATT_META.SCHEDULED;
                      const isMine = String(sh.staffId?._id || sh.staffId) === String(myUserId);
                      const topPx = (sMeta.startHour - CALENDAR_START_HOUR) * HOUR_HEIGHT_PX + 2;
                      const heightPx = Math.max(54, (sMeta.endHour - sMeta.startHour) * HOUR_HEIGHT_PX - 4);
                      const colCount = Math.min(3, dayShifts.length);
                      const colIndex = sIdx % colCount;
                      const widthPct = 100 / colCount;
                      const leftPct = colIndex * widthPct;

                      return (
                        <div
                          key={sh._id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveShiftModal(sh);
                          }}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                            left: `calc(${leftPct}% + 2px)`,
                            width: `calc(${widthPct}% - 4px)`
                          }}
                          className={`absolute z-10 rounded-xl border p-2 flex flex-col justify-between overflow-hidden cursor-pointer transition-all shadow-md ${sMeta.blockCls}`}
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold truncate ${sMeta.badge}`}>
                                {sMeta.name}
                              </span>
                              <span className={`px-1 py-0.2 rounded text-[9px] font-bold truncate ${attMeta.cls}`}>
                                {attMeta.label}
                              </span>
                            </div>
                            <p className="text-[11px] font-bold text-white truncate">
                              {sh.staffId?.fullName || 'Nhân viên'}
                            </p>
                            <p className="text-[10px] font-mono text-slate-300/80 truncate">{sMeta.hours}</p>
                            {sh.swapRequest?.status === 'PENDING' && (
                              <span className="block text-[9px] text-amber-300 font-semibold truncate">
                                • Chờ đổi ca
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1 pt-1" onClick={(e) => e.stopPropagation()}>
                            {(isMine || isManagerOrAdmin) && sh.attendanceStatus === 'SCHEDULED' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleCheckIn(sh._id)}
                                className="px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[9px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <LogIn className="w-2.5 h-2.5" />
                                Check-in
                              </button>
                            )}
                            {isMine && sh.attendanceStatus === 'SCHEDULED' && sh.swapRequest?.status !== 'PENDING' && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => openSwapModal(sh)}
                                className="px-1.5 py-0.5 rounded bg-amber-600/80 hover:bg-amber-500 text-white text-[9px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <ArrowLeftRight className="w-2.5 h-2.5" />
                                Đổi ca
                              </button>
                            )}
                            {(isMine || isManagerOrAdmin) &&
                              ['CHECKED_IN', 'LATE'].includes(sh.attendanceStatus) && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleCheckOut(sh._id)}
                                  className="px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <LogOut className="w-2.5 h-2.5" />
                                  Check-out
                                </button>
                              )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Shift Quick Detail & Actions Modal (when clicking a block on Calendar) */}
      {activeShiftModal && (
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
                  {SHIFT_LABEL[activeShiftModal.shiftType]?.name} • {activeShiftModal.dateStr}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {SHIFT_LABEL[activeShiftModal.shiftType]?.hours}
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
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {(String(activeShiftModal.staffId?._id || activeShiftModal.staffId) === String(myUserId) ||
                isManagerOrAdmin) &&
                activeShiftModal.attendanceStatus === 'SCHEDULED' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      handleCheckIn(activeShiftModal._id);
                      setActiveShiftModal(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Check-in
                  </button>
                )}
              {(String(activeShiftModal.staffId?._id || activeShiftModal.staffId) === String(myUserId) ||
                isManagerOrAdmin) &&
                ['CHECKED_IN', 'LATE'].includes(activeShiftModal.attendanceStatus) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      handleCheckOut(activeShiftModal._id);
                      setActiveShiftModal(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Check-out
                  </button>
                )}
              {String(activeShiftModal.staffId?._id || activeShiftModal.staffId) === String(myUserId) &&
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
                  onClick={() => {
                    handleRemoveShift(activeShiftModal._id);
                    setActiveShiftModal(null);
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
      )}

      {/* Swap Request Modal */}
      {swapTargetShift && (() => {
        const coworkerShifts = schedules.filter(
          (s) =>
            s._id !== swapTargetShift._id &&
            s.attendanceStatus === 'SCHEDULED' &&
            String(s.staffId?._id || s.staffId) !== String(myUserId) &&
            !(s.dateStr === swapTargetShift.dateStr && s.shiftType === swapTargetShift.shiftType)
        );
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Xin đổi ca ngày {swapTargetShift.dateStr} ({SHIFT_LABEL[swapTargetShift.shiftType]?.name})
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Chọn phương án đổi cụ thể để Quản lý duyệt là lịch tự cập nhật ngay.
                </p>
              </div>

              {/* 3 Mode Selector */}
              <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setSwapMode('SWAP_WITH_SHIFT')}
                  className={`py-2 px-2 rounded-xl border cursor-pointer transition-all ${
                    swapMode === 'SWAP_WITH_SHIFT'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Đổi chéo ca
                </button>
                <button
                  type="button"
                  onClick={() => setSwapMode('HANDOVER_TO_STAFF')}
                  className={`py-2 px-2 rounded-xl border cursor-pointer transition-all ${
                    swapMode === 'HANDOVER_TO_STAFF'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Nhờ trực thay
                </button>
                <button
                  type="button"
                  onClick={() => setSwapMode('CHANGE_SLOT')}
                  className={`py-2 px-2 rounded-xl border cursor-pointer transition-all ${
                    swapMode === 'CHANGE_SLOT'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Đổi ngày / giờ
                </button>
              </div>

              <form onSubmit={handleSubmitSwap} className="space-y-3 text-xs">
                {swapMode === 'SWAP_WITH_SHIFT' && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Chọn ca của đồng nghiệp muốn đổi chéo:
                    </label>
                    <select
                      required
                      value={swapTargetScheduleId}
                      onChange={(e) => setSwapTargetScheduleId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                    >
                      <option value="">-- Chọn ca muốn đổi chéo --</option>
                      {coworkerShifts.map((cs) => (
                        <option key={cs._id} value={cs._id}>
                          {cs.staffId?.fullName} • {cs.dateStr} ({SHIFT_LABEL[cs.shiftType]?.name})
                        </option>
                      ))}
                    </select>
                    {coworkerShifts.length === 0 && (
                      <p className="text-[11px] text-amber-400 mt-1">
                        Tuần này chưa có ca khả dụng của đồng nghiệp khác để đổi chéo.
                      </p>
                    )}
                  </div>
                )}

                {swapMode === 'HANDOVER_TO_STAFF' && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                      Chọn đồng nghiệp trực thay ca này:
                    </label>
                    <select
                      required
                      value={swapReplacementId}
                      onChange={(e) => setSwapReplacementId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                    >
                      <option value="">-- Chọn đồng nghiệp trực thay --</option>
                      {staffList
                        .filter((s) => String(s._id) !== String(myUserId))
                        .map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.fullName}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                {swapMode === 'CHANGE_SLOT' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                        Ngày muốn chuyển tới:
                      </label>
                      <input
                        type="date"
                        required
                        value={swapDesiredDate}
                        onChange={(e) => setSwapDesiredDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                        Khung giờ mới:
                      </label>
                      <select
                        value={swapDesiredShiftType}
                        onChange={(e) => setSwapDesiredShiftType(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                      >
                        <option value="MORNING">Ca Sáng (08:00 - 14:00)</option>
                        <option value="AFTERNOON">Ca Chiều (14:00 - 22:00)</option>
                        <option value="SPLIT">Ca Gãy (10:00 - 20:00)</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                    Lý do xin đổi ca:
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={2}
                    value={swapNote}
                    onChange={(e) => setSwapNote(e.target.value)}
                    placeholder="Nhập lý do xin đổi ca (VD: Đã trao đổi với đồng nghiệp do bận việc gia đình)..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSwapTargetShift(null)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    Gửi Yêu Cầu
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default BranchRosterPage;
