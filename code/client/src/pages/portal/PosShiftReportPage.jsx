import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  Coins,
  Filter,
  Calendar,
  Building2,
  Lock,
  Unlock,
  AlertCircle,
  CheckCircle2,
  User,
  Printer,
  Activity,
  ChevronDown,
  ChevronUp,
  CreditCard,
  ShoppingBag,
  ExternalLink
} from 'lucide-react';
import posShiftService from '../../features/pos/services/posShiftService.js';
import { branchService } from '../../features/branches/services/branchService.js';
import DataTablePagination from '../../components/common/DataTablePagination.jsx';
import ShiftHandoverPrintModal from '../../features/pos/components/ShiftHandoverPrintModal.jsx';

const formatVND = (val) => `${Number(val || 0).toLocaleString('vi-VN')} ₫`;

export const PosShiftReportPage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const isSuperAdmin = authUser?.role === 'SUPER_ADMIN';
  const isManagerOrAdmin = ['BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);

  const [shifts, setShifts] = useState([]);
  const [monitorData, setMonitorData] = useState(null);
  const [resolutionType, setResolutionType] = useState('CONFIRMED');
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolving, setResolving] = useState(false);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Pagination
  const [selectedBranchId, setSelectedBranchId] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Accordion Detail & Print Modals
  const [expandedShiftId, setExpandedShiftId] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [shiftDetail, setShiftDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [printShift, setPrintShift] = useState(null);

  // Load branches
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const list = await branchService.getAllBranches();
        setBranches(Array.isArray(list) ? list : []);
      } catch {
        setBranches([]);
      }
    };
    fetchBranches();
  }, []);

  const loadShifts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: currentPage,
        limit: pageSize
      };
      if (selectedBranchId !== 'ALL') params.branchId = selectedBranchId;
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (dateFrom) params.startDate = dateFrom;
      if (dateTo) params.endDate = dateTo;

      const data = await posShiftService.getShiftHistory(params);
      setShifts(data?.shifts || []);
      setTotalItems(data?.pagination?.total || 0);
      setTotalPages(data?.pagination?.totalPages || 1);

      if (isManagerOrAdmin) {
        const monParams = selectedBranchId !== 'ALL' ? { branchId: selectedBranchId } : {};
        const mon = await posShiftService.getLiveCashMonitor(monParams).catch(() => null);
        setMonitorData(mon);
      }
    } catch (err) {
      setError(err?.response?.data?.error?.message || err?.message || 'Không thể tải lịch sử ca thu ngân');
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, selectedBranchId, statusFilter, dateFrom, dateTo, isManagerOrAdmin]);

  const toggleExpandShift = async (shift) => {
    const targetId = shift?._id;
    if (!targetId) return;
    if (String(expandedShiftId) === String(targetId)) {
      setExpandedShiftId(null);
      setShiftDetail(null);
      return;
    }
    setExpandedShiftId(targetId);
    setShiftDetail(null);
    setLoadingDetail(true);
    try {
      const detail = await posShiftService.getShiftDetail(targetId);
      setShiftDetail(detail);
    } catch {
      setShiftDetail({ shift, orders: [], bankTransferSummary: { count: 0, totalAmount: 0 }, vnpaySummary: { count: 0, totalAmount: 0 }, cashOrdersSummary: { count: 0, totalAmount: 0 } });
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadShifts();
  }, [loadShifts]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedBranchId, statusFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalCashCollected = shifts.reduce((s, sh) => s + (Number(sh.cashSales) || 0), 0);
    const discrepancyCount = shifts.filter((sh) => Number(sh.discrepancy) !== 0).length;
    const totalDiscrepancyAmount = shifts.reduce((s, sh) => s + (Number(sh.discrepancy) || 0), 0);
    return { totalCashCollected, discrepancyCount, totalDiscrepancyAmount };
  }, [shifts]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-white flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            Báo Cáo Két Tiền & Ca Thu Ngân POS
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Theo dõi dòng tiền mặt tại từng quầy thu ngân, phát hiện chênh lệch quỹ và đối soát kiểm đếm ca chốt
          </p>
        </div>

        {/* Top Quick Stats */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-slate-900 border border-slate-800 text-right">
            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Tiền mặt thu tại quầy</span>
            <span className="font-mono font-black text-emerald-400 text-sm">{formatVND(stats.totalCashCollected)}</span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-slate-900 border border-slate-800 text-right">
            <span className="text-[10px] text-slate-400 block font-semibold uppercase">Ca có lệch két</span>
            <span className={`font-mono font-black text-sm ${stats.discrepancyCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {stats.discrepancyCount} ca
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      {isManagerOrAdmin && monitorData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-slate-900 border border-emerald-500/30 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-emerald-300 uppercase flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                Két tiền đang mở (Live)
              </span>
              <p className="text-xl font-black font-mono text-emerald-400 mt-1">
                {formatVND(monitorData.totalLiveCashInDrawers)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {monitorData.openShiftsCount} ca đang hoạt động tại quầy
              </p>
            </div>
            <Unlock className="w-6 h-6 text-emerald-400/70" />
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 md:col-span-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold text-amber-300 uppercase flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                Ca lệch tiền chưa lập biên bản xử lý
              </span>
              <p className="text-sm font-bold text-white mt-1">
                {monitorData.unresolvedDiscrepancyCount > 0
                  ? `${monitorData.unresolvedDiscrepancyCount} ca đóng quỹ có chênh lệch cần Quản lý xác nhận`
                  : 'Tất cả ca có chênh lệch đều đã được đối soát xong'}
              </p>
            </div>
            {monitorData.unresolvedShifts?.[0] && (
              <button
                type="button"
                onClick={() => {
                  toggleExpandShift(monitorData.unresolvedShifts[0]);
                  setResolutionType('CONFIRMED');
                  setResolutionNote('');
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                Xử lý ca {monitorData.unresolvedShifts[0].shiftCode}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Branch Filter (nếu là Super Admin) */}
          {isSuperAdmin && (
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              <select
                value={selectedBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
                className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả chi nhánh</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Status Filter */}
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-slate-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="OPEN">🟢 Đang mở ca</option>
              <option value="CLOSED">🔒 Đã chốt ca</option>
            </select>
          </div>

          {/* Date Range Filter */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
            <Calendar className="w-3.5 h-3.5 text-blue-400" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-200 text-xs focus:outline-none"
              title="Từ ngày"
            />
            <span className="text-slate-500">→</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-slate-200 text-xs focus:outline-none"
              title="Đến ngày"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="text-rose-400 hover:text-rose-300 text-[11px] font-semibold ml-1 cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>
        </div>

        <button
          onClick={loadShifts}
          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          Làm mới
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[11px] font-bold border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Mã Ca Trực</th>
                <th className="py-3.5 px-4">Chi Nhánh & Thu Ngân</th>
                <th className="py-3.5 px-4">Thời Gian Ca</th>
                <th className="py-3.5 px-4 text-right">Tiền Đầu Ca</th>
                <th className="py-3.5 px-4 text-right">Thu Tiền Mặt</th>
                <th className="py-3.5 px-4 text-right">Đã Rút Nộp</th>
                <th className="py-3.5 px-4 text-right">Đếm Thực Tế</th>
                <th className="py-3.5 px-4 text-center">Chênh Lệch Quỹ</th>
                <th className="py-3.5 px-4 text-center">Trạng Thái</th>
                <th className="py-3.5 px-4 text-right">Chi Tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 text-xs">
                    Đang tải danh sách ca thu ngân...
                  </td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500 text-xs">
                    Không có ca làm việc nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                shifts.map((shift) => {
                  const isOpen = shift.status === 'OPEN';
                  const discrepancy = Number(shift.discrepancy) || 0;
                  const totalDrops = (shift.cashDrops || []).reduce(
                    (s, d) => s + (Number(d.amount) || 0),
                    0
                  );

                  const isExpanded = String(expandedShiftId) === String(shift._id);

                  return (
                    <React.Fragment key={shift._id}>
                    <tr
                      onClick={() => toggleExpandShift(shift)}
                      className={`cursor-pointer transition-colors ${isExpanded ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'}`}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-400">
                        {shift.shiftCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{shift.branchId?.name || 'Showroom'}</div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <User className="w-3 h-3 text-slate-500" />
                          <span>{shift.cashierId?.fullName || 'Thu ngân'}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-[11px] text-slate-300">
                          Mở: {new Date(shift.openedAt).toLocaleString('vi-VN')}
                        </div>
                        {shift.closedAt && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            Đóng: {new Date(shift.closedAt).toLocaleString('vi-VN')}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-300">
                        {formatVND(shift.openingBalance)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                        +{formatVND(shift.cashSales)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-amber-400">
                        {totalDrops > 0 ? `-${formatVND(totalDrops)}` : '0 ₫'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-white">
                        {isOpen ? (
                          <span className="text-slate-400 font-normal italic">Đang hoạt động</span>
                        ) : (
                          formatVND(shift.actualEndingBalance)
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isOpen ? (
                          <span className="text-slate-400">—</span>
                        ) : discrepancy === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/80 text-emerald-400 border border-emerald-500/40">
                            <CheckCircle2 className="w-3 h-3" />
                            CÂN KHỚP
                          </span>
                        ) : discrepancy > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-950/80 text-amber-400 border border-amber-500/40">
                            +{formatVND(discrepancy)}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-950/80 text-rose-400 border border-rose-500/40">
                            {formatVND(discrepancy)}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isOpen ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-950/80 text-blue-400 border border-blue-500/40">
                            <Unlock className="w-3 h-3" />
                            ĐANG MỞ
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                            <Lock className="w-3 h-3" />
                            ĐÃ CHỐT
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintShift(shift)}
                            className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="In biên bản bàn giao ca"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>In</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleExpandShift(shift)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                            <span>{isExpanded ? 'Thu gọn' : 'Chi tiết'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-950/80">
                        <td colSpan={10} className="p-0 border-b border-blue-500/30">
                          <div className="p-5 space-y-4">
                            {loadingDetail ? (
                              <div className="py-6 text-center text-slate-400">Đang tải chi tiết đơn hàng &amp; đối soát ca...</div>
                            ) : (
                              <>
                                {/* 1. Cash Drawer vs Bank Transfer/VNPAY Summary */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                                    <h4 className="font-bold text-emerald-300 flex items-center gap-1.5 text-xs">
                                      <Coins className="w-4 h-4" />
                                      Đối Soát Két Tiền Mặt
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between"><span className="text-slate-400">Quỹ đầu ca:</span><span className="font-mono text-white">{formatVND(shift.openingBalance)}</span></div>
                                      <div className="flex justify-between"><span className="text-slate-400">Thu bán hàng tiền mặt:</span><span className="font-mono text-emerald-400">+{formatVND(shift.cashSales)}</span></div>
                                      <div className="flex justify-between"><span className="text-slate-400">Thu nội bộ (Cash In):</span><span className="font-mono text-emerald-300">+{formatVND(shift.cashInTotal)}</span></div>
                                      <div className="flex justify-between"><span className="text-slate-400">Chi nội bộ (Cash Out):</span><span className="font-mono text-rose-400">-{formatVND(shift.cashOutTotal)}</span></div>
                                      <div className="flex justify-between"><span className="text-slate-400">Hoàn trả tiền mặt:</span><span className="font-mono text-rose-400">-{formatVND(shift.cashRefunds)}</span></div>
                                      <div className="flex justify-between"><span className="text-slate-400">Nộp két an toàn:</span><span className="font-mono text-amber-400">-{formatVND(totalDrops)}</span></div>
                                      <div className="flex justify-between pt-2 border-t border-slate-800 font-bold">
                                        <span className="text-slate-200">Lý thuyết két mặt:</span>
                                        <span className="font-mono text-blue-400">{formatVND(shift.expectedEndingBalance)}</span>
                                      </div>
                                      {!isOpen && (
                                        <div className="flex justify-between font-bold">
                                          <span className="text-slate-200">Kiểm đếm thực tế (Chênh lệch):</span>
                                          <span className={`font-mono ${discrepancy === 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                                            {formatVND(shift.actualEndingBalance)} ({discrepancy >= 0 ? '+' : ''}{formatVND(discrepancy)})
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
                                    <h4 className="font-bold text-cyan-300 flex items-center gap-1.5 text-xs">
                                      <CreditCard className="w-4 h-4" />
                                      Doanh Thu Phi Tiền Mặt (Không vào két mặt)
                                    </h4>
                                    <div className="space-y-1.5 text-xs">
                                      <div className="flex justify-between">
                                        <span className="text-slate-400">Chuyển khoản VietQR ({shiftDetail?.bankTransferSummary?.count || 0} đơn):</span>
                                        <span className="font-mono font-bold text-cyan-300">{formatVND(shiftDetail?.bankTransferSummary?.totalAmount || 0)}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-slate-400">VNPAY QR ({shiftDetail?.vnpaySummary?.count || 0} đơn):</span>
                                        <span className="font-mono font-bold text-blue-300">{formatVND(shiftDetail?.vnpaySummary?.totalAmount || 0)}</span>
                                      </div>
                                      <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-800">
                                        * Tiền chuyển khoản / VNPAY đi thẳng vào tài khoản công ty nên không làm lệch tiền mặt trong két ca.
                                      </p>
                                    </div>

                                    {/* Giải trình chênh lệch nếu có */}
                                    {!isOpen && discrepancy !== 0 && isManagerOrAdmin && !shift.discrepancyResolution?.resolved && (
                                      <form
                                        onSubmit={async (e) => {
                                          e.preventDefault();
                                          setResolving(true);
                                          try {
                                            await posShiftService.resolveDiscrepancy(shift._id, {
                                              resolutionType,
                                              resolutionNote
                                            });
                                            setResolutionNote('');
                                            await loadShifts();
                                          } finally {
                                            setResolving(false);
                                          }
                                        }}
                                        className="pt-2 border-t border-amber-500/30 space-y-2"
                                      >
                                        <div className="text-[11px] font-bold text-amber-300">Xử lý chênh lệch ca:</div>
                                        <select
                                          value={resolutionType}
                                          onChange={(e) => setResolutionType(e.target.value)}
                                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                                        >
                                          <option value="CONFIRMED">Xác nhận khớp sau kiểm tra</option>
                                          <option value="DEDUCT_STAFF">Khấu trừ vào trách nhiệm thu ngân</option>
                                          <option value="BRANCH_EXPENSE">Hạch toán chi phí/hao hụt chi nhánh</option>
                                          <option value="FOUND_LATER">Đã tìm lại tiền / điều chỉnh bổ sung</option>
                                        </select>
                                        <div className="flex gap-2">
                                          <input
                                            type="text"
                                            required
                                            minLength={3}
                                            value={resolutionNote}
                                            onChange={(e) => setResolutionNote(e.target.value)}
                                            placeholder="Ghi chú đối soát..."
                                            className="flex-1 px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-100"
                                          />
                                          <button
                                            type="submit"
                                            disabled={resolving}
                                            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs cursor-pointer disabled:opacity-50"
                                          >
                                            {resolving ? 'Lưu...' : 'Xác nhận'}
                                          </button>
                                        </div>
                                      </form>
                                    )}
                                  </div>
                                </div>

                                {/* 2. Cash Vouchers & Drops */}
                                {(Array.isArray(shift.cashVouchers) && shift.cashVouchers.length > 0) ||
                                (Array.isArray(shift.cashDrops) && shift.cashDrops.length > 0) ? (
                                  <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
                                    <h4 className="font-bold text-slate-200 text-xs">
                                      Phiếu Thu / Chi nội bộ &amp; Nộp két an toàn
                                    </h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                      {(shift.cashVouchers || []).map((v, i) => (
                                        <div key={v._id || `v-${i}`} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                                          <div className="min-w-0">
                                            <span className={`font-bold mr-1.5 ${v.type === 'IN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                              [{v.type === 'IN' ? 'THU' : 'CHI'}]
                                            </span>
                                            <span className="text-slate-200">{v.reason}</span>
                                          </div>
                                          <span className={`font-mono font-bold shrink-0 ${v.type === 'IN' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {v.type === 'IN' ? '+' : '-'}{formatVND(v.amount)}
                                          </span>
                                        </div>
                                      ))}
                                      {(shift.cashDrops || []).map((d, i) => (
                                        <div key={d._id || `d-${i}`} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                                          <div className="min-w-0">
                                            <span className="font-bold mr-1.5 text-amber-400">[NỘP KÉT]</span>
                                            <span className="text-slate-200">{d.reason || 'Nộp két an toàn'}</span>
                                          </div>
                                          <span className="font-mono font-bold shrink-0 text-amber-400">
                                            -{formatVND(d.amount)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}

                                {/* 3. Orders in Shift */}
                                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                                  <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-bold text-slate-200">
                                    <span className="flex items-center gap-1.5">
                                      <ShoppingBag className="w-3.5 h-3.5 text-blue-400" />
                                      Đơn hàng phát sinh trong ca ({(shiftDetail?.orders || []).length})
                                    </span>
                                  </div>
                                  {(shiftDetail?.orders || []).length === 0 ? (
                                    <div className="p-4 text-center text-slate-500 text-xs">Chưa có đơn hàng nào phát sinh trong khung giờ ca này.</div>
                                  ) : (
                                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/70">
                                      {(shiftDetail?.orders || []).map((ord) => {
                                        const isOrdExpanded = String(expandedOrderId) === String(ord._id);
                                        const ordItems = Array.isArray(ord.items) ? ord.items : [];
                                        return (
                                          <div key={ord._id} className="bg-slate-900/30">
                                            <div
                                              onClick={() =>
                                                setExpandedOrderId((prev) =>
                                                  String(prev) === String(ord._id) ? null : ord._id
                                                )
                                              }
                                              className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-slate-800/40 transition-colors"
                                            >
                                              <div className="min-w-0 flex items-center gap-2">
                                                {isOrdExpanded ? (
                                                  <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                ) : (
                                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                )}
                                                <span className="font-mono font-bold text-blue-400">{ord.orderCode}</span>
                                                <span className="text-slate-300 truncate">{ord.customerInfo?.fullName || 'Khách lẻ'}</span>
                                                <span className="text-slate-500 font-mono text-[10px] shrink-0">
                                                  {new Date(ord.createdAt).toLocaleTimeString('vi-VN')}
                                                </span>
                                              </div>
                                              <div className="flex items-center gap-2 shrink-0">
                                                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                                                  {ord.paymentMethod}
                                                </span>
                                                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300">
                                                  {ord.orderStatus}
                                                </span>
                                                <span className="font-mono font-bold text-emerald-400">
                                                  {formatVND(ord.totalAmount)}
                                                </span>
                                                <Link
                                                  to={`/portal/branch/orders?search=${encodeURIComponent(ord.orderCode)}`}
                                                  onClick={(e) => e.stopPropagation()}
                                                  title="Mở đơn hàng này ở Quản lý Đơn hàng Chi nhánh"
                                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-[10px] font-semibold text-blue-300"
                                                >
                                                  <span>Chi tiết ĐH</span>
                                                  <ExternalLink className="w-2.5 h-2.5" />
                                                </Link>
                                              </div>
                                            </div>

                                            {isOrdExpanded && (
                                              <div className="px-8 pb-3 pt-1 bg-slate-950/70 border-t border-slate-800/60 space-y-1.5 text-[11px]">
                                                {ordItems.map((it, idx) => (
                                                  <div key={it._id || idx} className="flex items-start justify-between gap-3 py-1">
                                                    <div className="min-w-0">
                                                      <span className="font-semibold text-slate-200">{it.productName}</span>
                                                      <span className="text-slate-500 font-mono ml-2">({it.sku}) × {it.quantity}</span>
                                                      {Array.isArray(it.serialsAssigned) && it.serialsAssigned.length > 0 && (
                                                        <div className="text-[10px] font-mono text-cyan-300 mt-0.5">
                                                          S/N: {it.serialsAssigned.join(', ')}
                                                        </div>
                                                      )}
                                                    </div>
                                                    <span className="font-mono text-slate-300 shrink-0">
                                                      {formatVND(it.subtotal || (it.unitPrice || 0) * (it.quantity || 1))}
                                                    </span>
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <DataTablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={totalItems}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          variant="dark"
          itemName="ca thu ngân"
        />
      </div>

      {/* Handover Print Modal */}
      <ShiftHandoverPrintModal
        isOpen={Boolean(printShift)}
        onClose={() => setPrintShift(null)}
        shift={printShift}
      />
    </div>
  );
};

export default PosShiftReportPage;
