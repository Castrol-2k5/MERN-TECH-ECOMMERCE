import { formatVND } from '../../utils/formatters.js';
import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import {
  TrendingUp,
  ShoppingBag,
  Receipt,
  Wrench,
  RefreshCw,
  Award,
  Layers
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { analyticsService } from '../../features/analytics/services/analyticsService.js';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  KpiCard,
  PageHeader,
  StatusBadge
} from '../../components/common/index.js';


const RANGE_OPTIONS = [
  { id: 'today', label: 'Hôm nay' },
  { id: '7d', label: '7 ngày qua' },
  { id: '30d', label: '30 ngày qua' },
  { id: 'month', label: 'Theo Tháng' },
  { id: 'quarter', label: 'Theo Quý' }
];

export const MyPerformancePage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const nowDt = new Date();
  const [range, setRange] = useState('7d');
  const [selectedMonth, setSelectedMonth] = useState(
    `${nowDt.getFullYear()}-${String(nowDt.getMonth() + 1).padStart(2, '0')}`
  );
  const [selectedQuarter, setSelectedQuarter] = useState(Math.floor(nowDt.getMonth() / 3) + 1);
  const [selectedYear, setSelectedYear] = useState(nowDt.getFullYear());
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const requestKey = `${range}:${selectedMonth}:${selectedQuarter}:${selectedYear}:${refreshTick}`;
  const isLoading = loadedKey !== requestKey;

  useEffect(() => {
    let cancelled = false;
    const extraParams = {};
    if (range === 'month') extraParams.month = selectedMonth;
    if (range === 'quarter') {
      extraParams.quarter = selectedQuarter;
      extraParams.year = selectedYear;
    }
    analyticsService
      .getMyPerformance(range, extraParams)
      .then((res) => {
        if (!cancelled) {
          setData(res);
          setErrorMsg('');
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(err?.response?.data?.message || err?.message || 'Không thể tải báo cáo doanh số cá nhân.');
          setLoadedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [range, selectedMonth, selectedQuarter, selectedYear, requestKey]);

  const kpis = data?.kpis || {
    totalRevenue: 0,
    completedOrders: 0,
    posOrdersCount: 0,
    avgOrderValue: 0,
    shiftCount: 0,
    warrantyCount: 0
  };
  const dailyChart = data?.dailyChart || [];
  const categoryBreakdown = data?.categoryBreakdown || [];
  const recentOrders = useMemo(() => data?.recentOrders || [], [data]);

  const totalPages = Math.max(1, Math.ceil(recentOrders.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = recentOrders.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-6 font-sans text-slate-100">
      {/* Header */}
      <PageHeader
        title={`Doanh Số & Thưởng Cá Nhân — ${authUser?.fullName || 'Nhân viên'}`}
        subtitle="Thống kê doanh thu, đơn hàng, ca trực và phiếu bảo hành do tài khoản của bạn thực hiện."
        badge="Hiệu Suất & Hoa Hồng Cá Nhân"
        badgeVariant="info"
        actions={
          <>
            <div className="inline-flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setRange(opt.id);
                    setCurrentPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    range === opt.id
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {range === 'month' && (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 h-9 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 [color-scheme:dark]"
              />
            )}

            {range === 'quarter' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedQuarter}
                  onChange={(e) => setSelectedQuarter(Number(e.target.value))}
                  className="px-2.5 h-9 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none [color-scheme:dark]"
                >
                  <option value={1}>Quý 1</option>
                  <option value={2}>Quý 2</option>
                  <option value={3}>Quý 3</option>
                  <option value={4}>Quý 4</option>
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="px-2.5 h-9 bg-slate-900 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none [color-scheme:dark]"
                >
                  {[nowDt.getFullYear(), nowDt.getFullYear() - 1, nowDt.getFullYear() - 2].map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            <Button
              type="button"
              variant="secondary"
              theme="dark"
              size="sm"
              leftIcon={RefreshCw}
              loading={isLoading}
              disabled={isLoading}
              onClick={() => setRefreshTick((t) => t + 1)}
            >
              Làm mới
            </Button>
          </>
        }
      />

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Doanh số thuần cá nhân"
          value={formatVND(kpis.totalRevenue)}
          subtitle="Đã trừ giá trị hàng trả/hoàn"
          icon={TrendingUp}
          tone="success"
        />
        <KpiCard
          title="Đơn hoàn tất đã lập"
          value={kpis.completedOrders}
          subtitle={`Trong đó ${kpis.posOrdersCount} đơn bán tại quầy POS`}
          icon={ShoppingBag}
          tone="info"
        />
        <KpiCard
          title="Giá trị đơn trung bình"
          value={formatVND(kpis.avgOrderValue)}
          subtitle="Trung bình mỗi hóa đơn hoàn tất"
          icon={Receipt}
          tone="purple"
        />
        <KpiCard
          title="Ca trực & Phiếu bảo hành"
          value={`${kpis.shiftCount} ca • ${kpis.warrantyCount} phiếu`}
          subtitle="Số ca đã mở & máy đã tiếp nhận"
          icon={Wrench}
          tone="warning"
        />
      </div>

      {/* KPI Target Progress, Estimated Commission & Returns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-indigo-500/30 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-semibold text-slate-300">Tiến độ Mục tiêu KPI Tháng</span>
            <span className="font-mono font-bold text-indigo-300">
              {kpis.monthlyKpiTarget > 0 ? `${kpis.kpiAchievementPercent || 0}%` : 'Chưa giao chỉ tiêu'}
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Number(kpis.kpiAchievementPercent || 0))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
            <span>Đạt: {formatVND(kpis.totalRevenue)}</span>
            <span>Mục tiêu: {kpis.monthlyKpiTarget > 0 ? formatVND(kpis.monthlyKpiTarget) : '—'}</span>
          </div>
        </div>

        <KpiCard
          title={`Hoa hồng tạm tính (${kpis.commissionRate ?? 0.5}%)`}
          value={formatVND(kpis.estimatedCommission || 0)}
          subtitle="Tính trực tiếp trên doanh thu thuần"
          icon={Award}
          tone="success"
        />

        <KpiCard
          title="Đơn & Giá trị Trả hàng"
          value={`${kpis.returnedOrdersCount || 0} đơn • ${formatVND(kpis.returnedAmount || 0)}`}
          subtitle="Đã khấu trừ khỏi doanh số thuần"
          icon={Layers}
          tone="danger"
        />
      </div>

      {/* Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Daily Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-white">Biểu đồ doanh số cá nhân theo ngày</h2>
              <p className="text-xs text-slate-400">Tổng doanh thu thuần từng ngày trong kỳ lọc</p>
            </div>
          </div>

          {dailyChart.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-xs text-slate-500">
              Chưa có doanh số hoàn tất nào trong khoảng thời gian đã chọn.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyChart} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.45} vertical={false} />
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    tickFormatter={(v) => `${Math.round(v / 1000000)}tr`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                      color: '#f8fafc'
                    }}
                    formatter={(value) => [formatVND(value), 'Doanh số']}
                  />
                  <Bar dataKey="revenue" fill="#06b6d4" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Layers className="w-4 h-4 text-blue-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Tỷ trọng theo danh mục</h2>
              <p className="text-xs text-slate-400">Top nhóm sản phẩm bạn chốt đơn tốt nhất</p>
            </div>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              Chưa có dữ liệu danh mục sản phẩm.
            </div>
          ) : (
            <div className="space-y-3.5">
              {categoryBreakdown.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200 truncate">{cat.name}</span>
                    <span className="font-mono text-cyan-400 font-bold shrink-0">
                      {formatVND(cat.revenue)} ({cat.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${Math.min(100, Math.max(4, cat.percentage))}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 tabular-nums">{cat.units} sản phẩm đã bán</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Personal Recent Orders Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white">Danh sách hóa đơn cá nhân gần nhất</h2>
            <p className="text-xs text-slate-400">Hiển thị tối đa 20 giao dịch bạn vừa lập trong kỳ</p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">{recentOrders.length} hóa đơn</span>
        </div>

        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
            <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
              <tr className="text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Mã hóa đơn</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Khách hàng</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Sản phẩm chính</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Kênh / PTTT</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-center whitespace-nowrap">Trạng thái</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Doanh số thuần</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-4">
                    <EmptyState
                      icon={ShoppingBag}
                      title="Chưa có giao dịch cá nhân"
                      description="Chưa có giao dịch nào do tài khoản của bạn lập trong kỳ này."
                      theme="dark"
                    />
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((ord) => {
                  const netRev = Math.max(0, Number(ord.totalAmount || 0) - Number(ord.refundedAmount || 0));
                  const firstItem = ord.items?.[0]?.productName || 'Sản phẩm';
                  const extraItems = (ord.items?.length || 0) - 1;

                  return (
                    <tr key={ord._id || ord.orderCode} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-400 whitespace-nowrap">{ord.orderCode}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-200 truncate max-w-[160px]" title={ord.customerInfo?.fullName || 'Khách vãng lai'}>
                          {ord.customerInfo?.fullName || 'Khách vãng lai'}
                        </div>
                        <div className="text-xs font-mono text-slate-400 whitespace-nowrap tabular-nums">{ord.customerInfo?.phone || '---'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-200 max-w-xs truncate" title={`${firstItem}${extraItems > 0 ? ` (+${extraItems} sản phẩm)` : ''}`}>
                        {firstItem}{extraItems > 0 ? ` (+${extraItems} sản phẩm)` : ''}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge variant="neutral" theme="dark" size="sm" dot={false}>
                          {ord.orderType === 'POS_STORE' ? 'POS' : 'B2C'} • {ord.paymentMethod}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <StatusBadge domain="order" status={ord.orderStatus} theme="dark" size="sm" />
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400 whitespace-nowrap tabular-nums">
                        {formatVND(netRev)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {ord.createdAt ? new Date(ord.createdAt).toLocaleString('vi-VN') : '---'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <DataTablePagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={recentOrders.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          pageSizeOptions={[5, 10, 20]}
          variant="dark"
          itemName="hóa đơn"
        />
      </div>
    </div>
  );
};

export default MyPerformancePage;
