import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  Store,
  TrendingUp,
  PackagePlus,
  AlertTriangle
} from 'lucide-react';
import RevenueChart from '../../features/analytics/components/RevenueChart';
import BranchPerformanceTable from '../../features/analytics/components/BranchPerformanceTable.jsx';
import PnlBranchDetailDrawer from '../../features/analytics/components/PnlBranchDetailDrawer.jsx';
import ChannelBreakdownPie from '../../features/analytics/components/ChannelBreakdownPie';
import TopProductsTable from '../../features/analytics/components/TopProductsTable';
import { branchService } from '../../features/branches/services/branchService.js';
import {
  analyticsService,
  emptyAnalyticsOverview
} from '../../features/analytics/services/analyticsService.js';
import { hqService } from '../../features/hq/services/hqService.js';

const URGENCY_BADGES = {
  CRITICAL: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
  WARNING: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
  HEALTHY: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
};

const currentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const monthRange = (startMonth, endMonth = startMonth) => {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth || '') || !/^\d{4}-(0[1-9]|1[0-2])$/.test(endMonth || '') || startMonth > endMonth) return null;
  const [startYear, startMonthNumber] = startMonth.split('-').map(Number);
  const [endYear, endMonthNumber] = endMonth.split('-').map(Number);
  const lastDay = new Date(endYear, endMonthNumber, 0).getDate();
  return {
    startDate: `${startYear}-${String(startMonthNumber).padStart(2, '0')}-01`,
    endDate: `${endYear}-${String(endMonthNumber).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
    label: startMonth === endMonth ? startMonth : `${startMonth} → ${endMonth}`
  };
};

const resolvePeriod = ({ type, month, quarter, year, startMonth, endMonth }) => {
  if (type === 'ALL') return { label: 'Toàn bộ lịch sử' };
  if (type === 'MONTH') return monthRange(month);
  if (type === 'QUARTER' && /^[1-4]$/.test(String(quarter)) && /^\d{4}$/.test(String(year))) {
    const firstMonth = String((Number(quarter) - 1) * 3 + 1).padStart(2, '0');
    const lastMonth = String(Number(firstMonth) + 2).padStart(2, '0');
    const prefix = String(year);
    return { ...monthRange(`${prefix}-${firstMonth}`, `${prefix}-${lastMonth}`), label: `Quý ${quarter}/${year}` };
  }
  if (type === 'YEAR' && /^\d{4}$/.test(String(year))) return { ...monthRange(`${year}-01`, `${year}-12`), label: `Năm ${year}` };
  if (type === 'QUARTER' || type === 'YEAR') return null;
  return monthRange(startMonth, endMonth);
};

export const AdminAnalyticsPage = () => {
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.auth?.user);
  const isSuperAdmin = authUser?.role === 'SUPER_ADMIN';

  const [activeTab, setActiveTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'FORECAST'
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [periodType, setPeriodType] = useState('ALL');
  const [periodMonth, setPeriodMonth] = useState(currentMonthKey);
  const [periodQuarter, setPeriodQuarter] = useState(String(Math.floor(new Date().getMonth() / 3) + 1));
  const [periodYear, setPeriodYear] = useState(String(new Date().getFullYear()));
  const [customStartMonth, setCustomStartMonth] = useState(currentMonthKey);
  const [customEndMonth, setCustomEndMonth] = useState(currentMonthKey);
  const [appliedPeriodLabel, setAppliedPeriodLabel] = useState('Toàn bộ lịch sử');
  const [appliedPeriod, setAppliedPeriod] = useState({ label: 'Toàn bộ lịch sử' });
  const [branches, setBranches] = useState([]);
  const [analyticsData, setAnalyticsData] = useState(emptyAnalyticsOverview);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Demand Forecast state (SUPER_ADMIN)
  const [daysWindow, setDaysWindow] = useState(30);
  const [targetCoverDays, setTargetCoverDays] = useState(21);
  const [forecastData, setForecastData] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [pnlData, setPnlData] = useState(null);
  const [selectedPnlBranch, setSelectedPnlBranch] = useState(null);
  const [hqOpexForm, setHqOpexForm] = useState({ monthKey: currentMonthKey(), items: [{ category: 'RENT', amount: '', description: '' }] });
  const [hqOpexSaving, setHqOpexSaving] = useState(false);
  const [hqOpexFeedback, setHqOpexFeedback] = useState(null);

  const loadReports = useCallback(async ({ branchId = selectedBranch, period = { label: 'Toàn bộ lịch sử' } } = {}) => {
    setIsLoading(true);
    setErrorMsg('');
    try {
      const params = {
        branchId,
        startDate: period.startDate,
        endDate: period.endDate
      };
      const [overview, pnl] = await Promise.all([
        analyticsService.getOverview(params),
        hqService.getConsolidatedPnl(params)
      ]);
      setAnalyticsData(overview);
      setPnlData(pnl);
      setAppliedPeriodLabel(period.label || 'Toàn bộ lịch sử');
      setAppliedPeriod(period);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || err.message || 'Không thể tải dữ liệu phân tích.');
      setAnalyticsData(emptyAnalyticsOverview);
      setPnlData(null);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBranch]);

  const fetchForecast = useCallback(
    async (win = daysWindow, cover = targetCoverDays) => {
      if (!isSuperAdmin) return;
      setForecastLoading(true);
      try {
        const res = await hqService.getDemandForecast({
          daysWindow: win,
          targetCoverDays: cover
        });
        setForecastData(res);
      } catch (err) {
        setErrorMsg(err.response?.data?.message || err.message || 'Không thể tải dữ liệu dự báo.');
      } finally {
        setForecastLoading(false);
      }
    },
    [daysWindow, targetCoverDays, isSuperAdmin]
  );

  useEffect(() => {
    let ignore = false;
    branchService.getBranches().then((list) => {
      if (!ignore && list) {
        setBranches(list);
      }
    }).catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      analyticsService.getOverview({ branchId: 'ALL' }),
      hqService.getConsolidatedPnl({ branchId: 'ALL' })
    ]).then(([overview, pnl]) => {
      if (!ignore) {
        setAnalyticsData(overview);
        setPnlData(pnl);
      }
    }).catch((err) => {
      if (!ignore) setErrorMsg(err.response?.data?.message || err.message || 'Không thể tải dữ liệu phân tích.');
    });
    return () => { ignore = true; };
  }, []);

  useEffect(() => {
    if (!isSuperAdmin || activeTab !== 'FORECAST') return;
    let ignore = false;
    hqService
      .getDemandForecast({ daysWindow, targetCoverDays })
      .then((res) => {
        if (!ignore) setForecastData(res);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, [isSuperAdmin, activeTab, daysWindow, targetCoverDays]);

  const handleCreatePoFromForecast = (itemsToOrder) => {
    if (!itemsToOrder || itemsToOrder.length === 0) return;
    navigate('/portal/hq/procurement', {
      state: { prefillItems: itemsToOrder }
    });
  };

  const handleApplyFilters = () => {
    const period = resolvePeriod({ type: periodType, month: periodMonth, quarter: periodQuarter, year: periodYear, startMonth: customStartMonth, endMonth: customEndMonth });
    if (!period) {
      setErrorMsg('Tháng bắt đầu phải nhỏ hơn hoặc bằng tháng kết thúc.');
      return;
    }
    loadReports({ branchId: selectedBranch, period });
  };

  const hqBranch = branches.find((branch) => branch.isHeadquarter || branch.branchCode === 'BR-HQ');

  const updateHqOpexItem = (index, field, value) => {
    setHqOpexForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item)
    }));
  };

  const addHqOpexItem = () => {
    setHqOpexForm((current) => ({ ...current, items: [...current.items, { category: 'OTHER', amount: '', description: '' }] }));
  };

  const removeHqOpexItem = (index) => {
    setHqOpexForm((current) => ({ ...current, items: current.items.filter((_, itemIndex) => itemIndex !== index) }));
  };

  const handleCreateHqOpex = async (event) => {
    event.preventDefault();
    if (!hqBranch?._id) return;
    setHqOpexSaving(true);
    setHqOpexFeedback(null);
    try {
      const result = await hqService.createExpense({
        branchId: hqBranch._id,
        monthKey: hqOpexForm.monthKey,
        items: hqOpexForm.items.map((item) => ({
          category: item.category,
          amount: Number(item.amount),
          description: item.description.trim()
        }))
      });
      const expense = result?.expense || result?.data?.expense;
      setHqOpexFeedback({
        type: 'success',
        message: expense?.status === 'APPROVED'
          ? `Đã tạo và tự duyệt phiếu OPEX ${expense.expenseCode || ''} cho trụ sở chính.`
          : 'Đã tạo phiếu OPEX cho trụ sở chính.'
      });
      setHqOpexForm((current) => ({ ...current, items: [{ category: 'RENT', amount: '', description: '' }] }));
      await loadReports({ branchId: selectedBranch, period: appliedPeriod });
    } catch (err) {
      setHqOpexFeedback({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Không thể tạo phiếu OPEX trụ sở chính.'
      });
    } finally {
      setHqOpexSaving(false);
    }
  };

  const operationalRowsByBranch = new Map((analyticsData.branchPerformance || []).map((row) => [String(row.branchId), row]));
  const branchPerformanceRows = (pnlData?.branchPnl || []).map((row) => {
    const operational = operationalRowsByBranch.get(String(row.branchId)) || {};
    return {
      ...row,
      growth: operational.growth,
      returnOrderRate: operational.returnOrderRate,
      refundValueRate: operational.refundValueRate,
      cancelRate: operational.cancelRate,
      targetAchievementPct: operational.targetAchievementPct,
      aovRaw: operational.aovRaw,
      ordersCount: operational.ordersRaw ?? row.ordersCount
    };
  });

  const pnlTotals = pnlData?.totals || {};
  const summaryMetrics = [
    { label: 'Doanh thu thuần', value: pnlTotals.netRevenue },
    { label: 'Lợi nhuận gộp', value: pnlTotals.grossProfit },
    { label: 'OPEX + Hoa hồng', value: Number(pnlTotals.totalOpex || 0) + Number(pnlTotals.estimatedCommission || 0) },
    { label: 'Lợi nhuận ròng (ước tính)', value: pnlTotals.netProfit }
  ];

  const forecastItems = forecastData?.items || [];
  const forecastSummary = forecastData?.summary || {};
  const restockableItems = forecastItems.filter((i) => i.recommendedOrderQty > 0);

  return (
    <div className="space-y-5 select-none font-sans text-slate-100">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-400 uppercase tracking-wider mb-1">
            <BarChart3 className="w-4 h-4" />
            <span>Phân Tích Kinh Doanh • Business Intelligence &amp; Forecasting</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 mt-0.5">
            <h1 className="text-xl font-black text-slate-100 tracking-tight">
              Phân Tích Hiệu Quả Chi Nhánh &amp; Dự Báo Nhập Hàng
            </h1>
            <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-full text-[11px] font-bold">
              Dữ liệu thực tế • P&amp;L ước tính
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            So sánh doanh thu, lợi nhuận và chỉ số vận hành theo chi nhánh • Dự báo nhập hàng Run-rate &amp; Days of Cover
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isSuperAdmin && (
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('OVERVIEW')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  activeTab === 'OVERVIEW' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Hiệu Quả Chi Nhánh
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('FORECAST')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer ${
                  activeTab === 'FORECAST' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Dự Báo Nhập Hàng</span>
              </button>
            </div>
          )}

        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {activeTab === 'OVERVIEW' && (
        <>
          {/* Filter Bar */}
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <select value={periodType} onChange={(e) => setPeriodType(e.target.value)} className="rounded-md bg-slate-950 px-2 py-1 text-slate-200 focus:outline-none [color-scheme:dark]">
                <option className="bg-slate-900 text-slate-200" value="ALL">Toàn bộ lịch sử</option>
                <option className="bg-slate-900 text-slate-200" value="MONTH">Tháng</option>
                <option className="bg-slate-900 text-slate-200" value="QUARTER">Quý</option>
                <option className="bg-slate-900 text-slate-200" value="YEAR">Năm</option>
                <option className="bg-slate-900 text-slate-200" value="CUSTOM">Khoảng tháng</option>
              </select>
              {periodType === 'MONTH' && <input type="month" value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)} className="rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]" />}
              {periodType === 'QUARTER' && (
                <>
                  <select value={periodQuarter} onChange={(e) => setPeriodQuarter(e.target.value)} className="rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]">
                    <option className="bg-slate-900 text-slate-200" value="1">Quý 1</option><option className="bg-slate-900 text-slate-200" value="2">Quý 2</option><option className="bg-slate-900 text-slate-200" value="3">Quý 3</option><option className="bg-slate-900 text-slate-200" value="4">Quý 4</option>
                  </select>
                  <input type="number" min="2000" max="2100" value={periodYear} onChange={(e) => setPeriodYear(e.target.value)} className="w-20 rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]" />
                </>
              )}
              {periodType === 'YEAR' && <input type="number" min="2000" max="2100" value={periodYear} onChange={(e) => setPeriodYear(e.target.value)} className="w-20 rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]" />}
              {periodType === 'CUSTOM' && (
                <>
                  <input type="month" aria-label="Tháng bắt đầu" value={customStartMonth} onChange={(e) => setCustomStartMonth(e.target.value)} className="rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]" />
                  <span className="text-slate-500">đến</span>
                  <input type="month" aria-label="Tháng kết thúc" value={customEndMonth} onChange={(e) => setCustomEndMonth(e.target.value)} className="rounded-md bg-slate-950 px-2 py-1 text-slate-200 [color-scheme:dark]" />
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-700">
              <Store className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="rounded-md bg-slate-950 px-2 py-1 text-xs text-slate-200 focus:outline-none cursor-pointer [color-scheme:dark]"
              >
                <option value="ALL" className="bg-slate-900">
                  Chi nhánh: Toàn chuỗi ({branches.length > 0 ? `${branches.length} điểm` : 'Tất cả'})
                </option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id} className="bg-slate-900">
                    {b.branchName || b.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleApplyFilters}
              disabled={isLoading}
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              {isLoading ? 'Đang tải...' : 'Áp dụng'}
            </button>
          </div>

          {isSuperAdmin && (
            <form onSubmit={handleCreateHqOpex} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div>
                <h2 className="text-sm font-bold text-white">Phiếu OPEX trụ sở chính</h2>
                <p className="mt-1 text-[11px] text-slate-400">
                  {hqBranch
                    ? `Chi nhánh hạch toán: ${hqBranch.branchCode} · ${hqBranch.branchName || hqBranch.name}. Admin tạo phiếu sẽ tự duyệt; ngưỡng Executive của phiếu chi nhánh tính trên tổng các khoản.`
                    : 'Chưa tìm thấy chi nhánh trụ sở chính BR-HQ; hiện chưa thể tạo phiếu.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs text-slate-400">Tháng hạch toán</label>
                <input type="month" required value={hqOpexForm.monthKey} onChange={(event) => setHqOpexForm((current) => ({ ...current, monthKey: event.target.value }))} className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white [color-scheme:dark]" />
              </div>
              <div className="space-y-2">
                {hqOpexForm.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2 xl:grid-cols-[1.2fr_1fr_2fr_auto]">
                    <select required value={item.category} onChange={(event) => updateHqOpexItem(index, 'category', event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white [color-scheme:dark]">
                      <option value="RENT">Thuê mặt bằng</option><option value="UTILITIES">Điện / Nước / Internet</option><option value="PAYROLL">Quỹ lương cố định</option><option value="MARKETING">Marketing</option><option value="MAINTENANCE">Sửa chữa &amp; Bảo trì</option><option value="OTHER">Chi phí khác</option>
                    </select>
                    <input type="number" min="1000" required value={item.amount} onChange={(event) => updateHqOpexItem(index, 'amount', event.target.value)} placeholder="Số tiền (₫)" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white" />
                    <input required minLength="2" maxLength="400" value={item.description} onChange={(event) => updateHqOpexItem(index, 'description', event.target.value)} placeholder="Diễn giải / chứng từ khoản chi" className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-white" />
                    <button type="button" disabled={hqOpexForm.items.length === 1} onClick={() => removeHqOpexItem(index)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40">Xóa dòng</button>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" onClick={addHqOpexItem} disabled={hqOpexForm.items.length >= 30} className="rounded-lg border border-indigo-500/40 px-3 py-2 text-xs font-semibold text-indigo-300 disabled:opacity-40">+ Thêm khoản chi</button>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">Tổng phiếu</span>
                  <strong className="font-mono text-sm text-white">{hqOpexForm.items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0).toLocaleString('vi-VN')} ₫</strong>
                  <button type="submit" disabled={hqOpexSaving || !hqBranch} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                    {hqOpexSaving ? 'Đang lưu...' : 'Tạo & tự duyệt OPEX'}
                  </button>
                </div>
              </div>
              {hqOpexFeedback && (
                <p className={`text-xs ${hqOpexFeedback.type === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {hqOpexFeedback.message}
                </p>
              )}
            </form>
          )}

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {summaryMetrics.map((metric) => (
              <div key={metric.label} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
                <div className="text-[11px] uppercase text-slate-400">{metric.label}</div>
                <div className="mt-1 text-xl font-black text-white">{isLoading || !pnlData ? '—' : `${Number(metric.value || 0).toLocaleString('vi-VN')} ₫`}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-12">
              <RevenueChart data={analyticsData.revenueOverTime} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-5">
              <ChannelBreakdownPie data={analyticsData.channelData} />
            </div>
            <div className="lg:col-span-7">
              <TopProductsTable data={analyticsData.topProducts} />
            </div>
          </div>

          <BranchPerformanceTable
            rows={branchPerformanceRows}
            periodLabel={appliedPeriodLabel}
            growthLabel={appliedPeriodLabel === 'Toàn bộ lịch sử' ? 'Tăng trưởng 30 ngày' : 'Tăng trưởng kỳ'}
            loading={isLoading || !pnlData}
            onSelectRow={setSelectedPnlBranch}
          />
          <p className="text-[11px] text-slate-500">P&L dùng OPEX đã duyệt và phiếu OUT POS được phân loại là chi phí; không ghi lại cùng khoản chi ở cả hai nguồn.</p>
        </>
      )}

      {/* Tab 2: Demand Forecasting */}
      {activeTab === 'FORECAST' && isSuperAdmin && (
        <div className="space-y-4">
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <span className="text-slate-400 mr-2">Cửa sổ lịch sử bán:</span>
                <select
                  value={daysWindow}
                  onChange={(e) => setDaysWindow(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
                >
                  <option value={14}>14 ngày gần nhất</option>
                  <option value={30}>30 ngày gần nhất</option>
                  <option value={60}>60 ngày gần nhất</option>
                </select>
              </div>
              <div>
                <span className="text-slate-400 mr-2">Mục tiêu tồn dự trữ:</span>
                <select
                  value={targetCoverDays}
                  onChange={(e) => setTargetCoverDays(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
                >
                  <option value={14}>14 ngày (2 tuần)</option>
                  <option value={21}>21 ngày (3 tuần)</option>
                  <option value={30}>30 ngày (1 tháng)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => fetchForecast(daysWindow, targetCoverDays)}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg font-bold cursor-pointer"
              >
                {forecastLoading ? 'Đang tính...' : 'Tính lại dự báo'}
              </button>
            </div>

            {restockableItems.length > 0 && (
              <button
                type="button"
                onClick={() => handleCreatePoFromForecast(restockableItems.slice(0, 10))}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                <span>Tạo PO Nhập Hàng ({restockableItems.length} SKU thiếu)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-semibold text-rose-300 uppercase flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Nguy cấp (&lt; 7 ngày bán)</span>
              </div>
              <div className="text-2xl font-black text-rose-400 mt-1">{forecastSummary.criticalCount ?? 0} SKU</div>
            </div>
            <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-semibold text-amber-300 uppercase">Cảnh báo (&lt; 14 ngày bán)</div>
              <div className="text-2xl font-black text-amber-400 mt-1">{forecastSummary.warningCount ?? 0} SKU</div>
            </div>
            <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl p-4">
              <div className="text-[11px] font-semibold text-cyan-300 uppercase">Tổng SKU đề xuất đặt NCC</div>
              <div className="text-2xl font-black text-cyan-400 mt-1">{forecastSummary.skusNeedingRestock ?? 0} SKU</div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead>
                <tr className="bg-slate-950 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase">
                  <th className="py-3 px-4">Sản phẩm / SKU</th>
                  <th className="py-3 px-4 text-right">Bán ({daysWindow}d)</th>
                  <th className="py-3 px-4 text-right">Tốc độ/ngày</th>
                  <th className="py-3 px-4 text-right">Tồn toàn chuỗi</th>
                  <th className="py-3 px-4 text-right">PO đang về</th>
                  <th className="py-3 px-4 text-right">Đủ bán (Ngày)</th>
                  <th className="py-3 px-4 text-right">Đề xuất nhập</th>
                  <th className="py-3 px-4">Mức độ</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {forecastItems.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-8 text-center text-slate-500">
                      Chưa có đủ dữ liệu bán hàng và tồn kho để tính dự báo.
                    </td>
                  </tr>
                ) : (
                  forecastItems.map((it) => (
                    <tr key={it.productSkuId} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4">
                        <div className="font-bold text-white">{it.productName}</div>
                        <div className="text-[10px] font-mono text-cyan-400">{it.sku} • {it.brand}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{it.soldQtyWindow}</td>
                      <td className="py-3 px-4 text-right font-mono text-cyan-300">{it.dailyRunRate}/ngày</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white">{it.availableStock}</td>
                      <td className="py-3 px-4 text-right font-mono text-amber-300">{it.incomingPoQty}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        {it.daysOfCover >= 999 ? '999+' : `${it.daysOfCover} ngày`}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-emerald-400">
                        {it.recommendedOrderQty > 0 ? `+${it.recommendedOrderQty} máy` : 'Đủ hàng'}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${URGENCY_BADGES[it.urgency] || ''}`}>
                          {it.urgency}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {it.recommendedOrderQty > 0 && (
                          <button
                            type="button"
                            onClick={() => handleCreatePoFromForecast([it])}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                          >
                            Tạo PO
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {selectedPnlBranch && (
        <PnlBranchDetailDrawer
          branch={selectedPnlBranch}
          period={appliedPeriod}
          scopeBranchId={selectedBranch}
          onClose={() => setSelectedPnlBranch(null)}
        />
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
