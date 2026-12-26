import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  SlidersHorizontal,
  Zap,
  RefreshCw,
  Save,
  Boxes,
  Search,
  ShoppingCart,
  PackageCheck,
  TrendingUp,
  PackagePlus
} from 'lucide-react';
import { hqService } from '../../features/hq/services/hqService.js';
import { branchService } from '../../features/branches/services/branchService.js';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  KpiCard,
  Modal,
  PageHeader
} from '../../components/common/index.js';

export const HqSupplyChainPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => location.state?.activeTab || 'REPLENISH');
  const [replenishments, setReplenishments] = useState([]);
  const [deadStocks, setDeadStocks] = useState([]);
  const [thresholds, setThresholds] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [replenishSourceFilter, setReplenishSourceFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRepKeys, setSelectedRepKeys] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editedMap, setEditedMap] = useState({});
  const [confirmTransfer, setConfirmTransfer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [toastMsg, setToastMsg] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [forecastError, setForecastError] = useState('');
  const [forecastSelection, setForecastSelection] = useState([]);
  const [daysWindow, setDaysWindow] = useState(30);
  const [targetCoverDays, setTargetCoverDays] = useState(21);
  const [leadTimeDays, setLeadTimeDays] = useState(14);
  const [safetyDays, setSafetyDays] = useState(7);

  const showToast = (type, message) => {
    setToastMsg({ type, message });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const fetchForecast = useCallback(async () => {
    setForecastLoading(true);
    setCurrentPage(1);
    setForecastError('');
    try {
      const result = await hqService.getDemandForecast({ daysWindow, targetCoverDays, leadTimeDays, safetyDays });
      setForecastData(result);
      setForecastSelection([]);
    } catch (err) {
      setForecastError(err.response?.data?.message || err.message || 'Không tải được kế hoạch nhập hàng.');
    } finally {
      setForecastLoading(false);
    }
  }, [daysWindow, targetCoverDays, leadTimeDays, safetyDays]);

  useEffect(() => {
    if (activeTab !== 'DEMAND' || forecastData) return undefined;
    const timer = setTimeout(() => fetchForecast(), 0);
    return () => clearTimeout(timer);
  }, [activeTab, forecastData, fetchForecast]);

  const fetchAll = useCallback(async (bId = branchFilter, search = searchTerm) => {
    setLoading(true);
    try {
      const [repRes, deadRes, thrRes, brList] = await Promise.all([
        hqService.getReplenishmentSuggestions(),
        hqService.getDeadStockSuggestions(30),
        hqService.getThresholds({ branchId: bId, search }),
        branchService.getBranches()
      ]);
      setReplenishments(repRes?.suggestions || []);
      setDeadStocks(deadRes?.suggestions || []);
      setThresholds(thrRes?.items || []);
      setBranches(brList || []);
      setEditedMap({});
      setSelectedRepKeys([]);
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message || 'Lỗi tải dữ liệu điều phối chuỗi cung ứng.');
    } finally {
      setLoading(false);
    }
  }, [branchFilter, searchTerm]);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      hqService.getReplenishmentSuggestions(),
      hqService.getDeadStockSuggestions(30),
      hqService.getThresholds({ branchId: 'ALL' }),
      branchService.getBranches()
    ])
      .then(([repRes, deadRes, thrRes, brList]) => {
        if (ignore) return;
        setReplenishments(repRes?.suggestions || []);
        setDeadStocks(deadRes?.suggestions || []);
        setThresholds(thrRes?.items || []);
        setBranches(brList || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const executeConfirmedTransfer = async () => {
    if (!confirmTransfer) return;
    const { mode, data } = confirmTransfer;
    setBusyKey('confirm-modal');
    try {
      if (mode === 'SINGLE') {
        const res = await hqService.executeAutoReplenishment({
          sourceBranchId: data.sourceBranchId,
          destinationBranchId: data.destinationBranchId,
          productId: data.productId,
          productSkuId: data.productSkuId,
          quantity: data.recommendedQty
        });
        const code = res?.transfer?.transferCode || '';
        showToast('success', `Đã tạo lệnh chờ soạn & quét xuất ${data.recommendedQty} máy (${data.sku}) -> ${data.destinationBranchCode} (${code}).`);
      } else if (mode === 'BATCH') {
        const byDest = new Map();
        for (const item of data.items) {
          const destId = String(item.destinationBranchId);
          if (!byDest.has(destId)) {
            byDest.set(destId, {
              sourceBranchId: item.sourceBranchId,
              destinationBranchId: destId,
              destinationBranchCode: item.destinationBranchCode,
              items: []
            });
          }
          byDest.get(destId).items.push({
            productId: item.productId,
            productSkuId: item.productSkuId,
            quantity: item.recommendedQty
          });
        }

        const createdCodes = [];
        for (const group of byDest.values()) {
          const res = await hqService.executeBatchReplenishment({
            sourceBranchId: group.sourceBranchId,
            destinationBranchId: group.destinationBranchId,
            items: group.items
          });
          if (res?.transfer?.transferCode) {
            createdCodes.push(`${group.destinationBranchCode}: ${res.transfer.transferCode}`);
          }
        }
        showToast(
          'success',
          `Đã tạo ${byDest.size} lệnh chờ soạn & quét xuất gộp ${data.items.length} SKU (${createdCodes.join(', ')}).`
        );
      } else if (mode === 'REBALANCE') {
        const res = await hqService.executeDeadStockRebalance({
          sourceBranchId: data.sourceBranchId,
          destinationBranchId: data.destinationBranchId,
          productId: data.productId,
          productSkuId: data.productSkuId,
          quantity: data.recommendedQty
        });
        const code = res?.transfer?.transferCode || '';
        showToast('success', `Đã tạo lệnh chờ soạn luân chuyển ${data.recommendedQty} máy từ ${data.sourceBranchCode} -> ${data.destinationBranchCode} (${code}).`);
      }

      setConfirmTransfer(null);
      await fetchAll();
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message || 'Không thể tạo lệnh điều chuyển kho.');
    } finally {
      setBusyKey('');
    }
  };

  const handleReplenish = (sug) => {
    setConfirmTransfer({
      mode: 'SINGLE',
      title: 'Xác nhận Lệnh Cấp Hàng từ Kho Tổng HQ',
      sourceLabel: `${sug.sourceBranchCode || 'BR-HQ'} (Kho Tổng)`,
      destLabel: `${sug.destinationBranchCode} - ${sug.destinationBranchName}`,
      items: [{ productName: sug.productName, sku: sug.sku, quantity: sug.recommendedQty }],
      data: sug
    });
  };

  const handleRebalance = (pair) => {
    setConfirmTransfer({
      mode: 'REBALANCE',
      title: 'Xác nhận Lệnh Luân Chuyển Hàng Tồn Chậm',
      sourceLabel: `${pair.sourceBranchCode} (Chi nhánh dư tồn)`,
      destLabel: `${pair.destinationBranchCode} - ${pair.destinationBranchName}`,
      items: [{ productName: pair.productName, sku: pair.sku, quantity: pair.recommendedQty }],
      data: pair
    });
  };

  const handleCreateForecastPo = (items) => {
    if (!items?.length) return;
    navigate('/portal/hq/procurement', {
      state: { prefillItems: items, source: 'DEMAND_FORECAST' }
    });
  };

  const handleBatchReplenish = (targetItems) => {
    if (!targetItems || targetItems.length === 0) return;
    const destCodes = Array.from(new Set(targetItems.map((i) => i.destinationBranchCode)));
    setConfirmTransfer({
      mode: 'BATCH',
      title: `Xác nhận Xuất Gộp ${targetItems.length} SKU từ Kho Tổng HQ`,
      sourceLabel: `${targetItems[0]?.sourceBranchCode || 'BR-HQ'} (Kho Tổng)`,
      destLabel: destCodes.join(', '),
      items: targetItems.map((i) => ({
        productName: `${i.productName} (${i.destinationBranchCode})`,
        sku: i.sku,
        quantity: i.recommendedQty
      })),
      data: { items: targetItems }
    });
  };

  const handleThresholdEdit = (row, field, value) => {
    const k = `${row.branchId}-${row.productSkuId}`;
    const num = Math.max(0, parseInt(value, 10) || 0);
    const curr = editedMap[k] || {
      branchId: row.branchId,
      productId: row.productId,
      productSkuId: row.productSkuId,
      minStock: row.minStock,
      maxStock: row.maxStock
    };
    setEditedMap({
      ...editedMap,
      [k]: { ...curr, [field]: num }
    });
  };

  const hasInvalidThreshold = Object.values(editedMap).some(
    (it) => Number(it.maxStock) > 0 && Number(it.maxStock) < Number(it.minStock)
  );

  const handleSaveThresholds = async () => {
    const items = Object.values(editedMap);
    if (items.length === 0) return;
    if (hasInvalidThreshold) {
      showToast('error', 'Có dòng cấu hình Max Stock nhỏ hơn Min Stock. Vui lòng kiểm tra lại.');
      return;
    }
    setBusyKey('save-thresholds');
    try {
      await hqService.updateThresholds(items);
      showToast('success', `Đã cập nhật định mức Min/Max cho ${items.length} dòng tồn kho.`);
      await fetchAll();
    } catch (err) {
      showToast('error', err.response?.data?.errors?.[0]?.message || err.response?.data?.message || err.message);
    } finally {
      setBusyKey('');
    }
  };

  const editedCount = Object.keys(editedMap).length;

  const filteredReplenishments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return replenishments.filter((sug) => {
      if (branchFilter !== 'ALL' && String(sug.destinationBranchId) !== String(branchFilter)) return false;
      if (replenishSourceFilter === 'HQ_AVAILABLE' && !sug.canFulfillFromHq) return false;
      if (replenishSourceFilter === 'NEED_PO' && sug.canFulfillFromHq) return false;
      if (!q) return true;
      return (
        sug.productName?.toLowerCase().includes(q) ||
        sug.sku?.toLowerCase().includes(q) ||
        sug.destinationBranchCode?.toLowerCase().includes(q) ||
        sug.destinationBranchName?.toLowerCase().includes(q)
      );
    });
  }, [replenishments, branchFilter, replenishSourceFilter, searchTerm]);

  const filteredDeadStocks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return deadStocks.filter((pair) => {
      if (
        branchFilter !== 'ALL' &&
        String(pair.sourceBranchId) !== String(branchFilter) &&
        String(pair.destinationBranchId) !== String(branchFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        pair.productName?.toLowerCase().includes(q) ||
        pair.sku?.toLowerCase().includes(q) ||
        pair.sourceBranchCode?.toLowerCase().includes(q) ||
        pair.destinationBranchCode?.toLowerCase().includes(q)
      );
    });
  }, [deadStocks, branchFilter, searchTerm]);

  const filteredThresholds = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return thresholds.filter((row) => {
      if (branchFilter !== 'ALL' && String(row.branchId) !== String(branchFilter)) return false;
      if (!q) return true;
      return (
        row.productName?.toLowerCase().includes(q) ||
        row.sku?.toLowerCase().includes(q) ||
        row.branchCode?.toLowerCase().includes(q)
      );
    });
  }, [thresholds, branchFilter, searchTerm]);

  const filteredForecastItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (forecastData?.items || []).filter((item) => !q || item.productName?.toLowerCase().includes(q) || item.sku?.toLowerCase().includes(q));
  }, [forecastData, searchTerm]);
  const restockableForecastItems = useMemo(
    () => filteredForecastItems.filter((item) => item.recommendedOrderQty > 0),
    [filteredForecastItems]
  );
  const selectedForecastItems = useMemo(() => {
    const selected = new Set(forecastSelection);
    return restockableForecastItems.filter((item) => selected.has(String(item.productSkuId)));
  }, [restockableForecastItems, forecastSelection]);

  const activeTotalItems =
    activeTab === 'REPLENISH'
      ? filteredReplenishments.length
      : activeTab === 'DEAD_STOCK'
      ? filteredDeadStocks.length
      : activeTab === 'THRESHOLDS'
      ? filteredThresholds.length
      : filteredForecastItems.length;

  const paginatedReplenishments = filteredReplenishments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const paginatedDeadStocks = filteredDeadStocks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const paginatedThresholds = filteredThresholds.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const paginatedForecastItems = filteredForecastItems.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const selectedRepItems = useMemo(() => {
    const keySet = new Set(selectedRepKeys);
    return filteredReplenishments.filter(
      (sug) => sug.canFulfillFromHq && keySet.has(`rep-${sug.destinationBranchId}-${sug.productSkuId}`)
    );
  }, [filteredReplenishments, selectedRepKeys]);

  const fulfillableInFilter = useMemo(
    () => filteredReplenishments.filter((sug) => sug.canFulfillFromHq),
    [filteredReplenishments]
  );

  return (
    <div className="space-y-5 font-sans text-slate-100">
      {/* Header */}
      <PageHeader
        title="Điều Phối & Dự Báo Nhập Hàng"
        subtitle="Cân đối tồn kho theo định mức Min/Max, luân chuyển hàng tồn chậm và lập kế hoạch đặt hàng từ nhà cung cấp."
        badge="Điều Phối Tồn Kho Toàn Chuỗi"
        badgeVariant="info"
        actions={
          <Button
            type="button"
            variant="secondary"
            theme="dark"
            size="sm"
            loading={loading || forecastLoading}
            disabled={loading || forecastLoading}
            leftIcon={RefreshCw}
            onClick={() => activeTab === 'DEMAND' ? fetchForecast() : fetchAll()}
          >
            {activeTab === 'DEMAND' ? 'Tính lại kế hoạch' : 'Quét lại chuỗi cung ứng'}
          </Button>
        }
      />

      {toastMsg && (
        <div
          className={`fixed top-6 right-6 z-[100] max-w-md shadow-lg p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            toastMsg.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/70 border-rose-500/40 text-rose-300'
          }`}
        >
          <span>{toastMsg.message}</span>
          <button type="button" onClick={() => setToastMsg(null)}>
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 w-fit">
        <button
          type="button"
          onClick={() => {
            setActiveTab('REPLENISH');
            setCurrentPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'REPLENISH' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Cấp hàng Tự động Min/Max ({replenishments.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('DEAD_STOCK');
            setCurrentPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'DEAD_STOCK' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          <span>Luân chuyển Tồn chậm &gt;30d ({deadStocks.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('THRESHOLDS');
            setCurrentPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'THRESHOLDS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Cấu hình Min/Max ({thresholds.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('DEMAND');
            setCurrentPage(1);
          }}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'DEMAND' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Kế hoạch nhập nhà cung cấp ({forecastData?.summary?.skusNeedingRestock ?? '…'})</span>
        </button>
      </div>

      {/* Shared Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {activeTab !== 'DEMAND' && <select
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 cursor-pointer"
          >
            <option value="ALL">Tất cả chi nhánh</option>
            {branches
              .filter((b) => activeTab === 'THRESHOLDS' || (!b.isHeadquarter && b.branchCode !== 'BR-HQ'))
              .map((b) => (
                <option key={b._id} value={b._id}>
                  {b.branchCode} - {b.name}
                </option>
              ))}
          </select>}

          {activeTab === 'REPLENISH' && (
            <select
              value={replenishSourceFilter}
              onChange={(e) => {
                setReplenishSourceFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 cursor-pointer"
            >
              <option value="ALL">Mọi nguồn xử lý</option>
              <option value="HQ_AVAILABLE">Đủ hàng xuất từ HQ</option>
              <option value="NEED_PO">HQ hết hàng (Cần đặt nhà cung cấp)</option>
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={activeTab === 'DEMAND' ? 'Tìm theo SKU hoặc tên sản phẩm...' : 'Tìm theo SKU, tên sản phẩm, chi nhánh...'}
              className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-xs text-slate-200 w-64 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'REPLENISH' && selectedRepItems.length > 0 && (
            <button
              type="button"
              disabled={busyKey === 'batch-replenish'}
              onClick={() => handleBatchReplenish(selectedRepItems)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>
                {busyKey === 'batch-replenish'
                  ? 'Đang xuất gộp...'
                  : `Xuất gộp ${selectedRepItems.length} SKU đã chọn -> 1 phiếu`}
              </span>
            </button>
          )}

          {activeTab === 'REPLENISH' && branchFilter !== 'ALL' && fulfillableInFilter.length > 1 && (
            <button
              type="button"
              disabled={busyKey === 'batch-replenish'}
              onClick={() => handleBatchReplenish(fulfillableInFilter)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Xuất gộp tất cả ({fulfillableInFilter.length} SKU)</span>
            </button>
          )}

          {activeTab === 'THRESHOLDS' && editedCount > 0 && (
            <button
              type="button"
              disabled={busyKey === 'save-thresholds' || hasInvalidThreshold}
              onClick={handleSaveThresholds}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>
                {hasInvalidThreshold ? 'Có dòng Max < Min' : `Lưu ${editedCount} thay đổi Min/Max`}
              </span>
            </button>
          )}
          {activeTab === 'DEMAND' && selectedForecastItems.length > 0 && (
            <button
              type="button"
              onClick={() => handleCreateForecastPo(selectedForecastItems)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>Chuyển {selectedForecastItems.length} SKU sang tạo PO</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: Auto-Replenishment */}
      {activeTab === 'REPLENISH' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
              <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
                <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="border-b border-slate-800 py-3.5 px-4 w-10 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={
                        fulfillableInFilter.length > 0 &&
                        fulfillableInFilter.every((s) =>
                          selectedRepKeys.includes(`rep-${s.destinationBranchId}-${s.productSkuId}`)
                        )
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedRepKeys(
                            fulfillableInFilter.map((s) => `rep-${s.destinationBranchId}-${s.productSkuId}`)
                          );
                        } else {
                          setSelectedRepKeys([]);
                        }
                      }}
                      className="rounded accent-blue-500 cursor-pointer"
                      title="Chọn tất cả SKU đủ hàng tại HQ"
                    />
                  </th>
                  <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Chi nhánh cần bổ sung</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Sản phẩm / SKU</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Tồn CN / Min / Max</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Khả dụng HQ</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Đề xuất xuất</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedReplenishments.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-4">
                      <EmptyState
                        icon={Boxes}
                        title="Tồn kho cân đối"
                        description="Không có chi nhánh nào tụt dưới ngưỡng Min Stock phù hợp bộ lọc."
                        theme="dark"
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedReplenishments.map((sug) => {
                    const k = `rep-${sug.destinationBranchId}-${sug.productSkuId}`;
                    const isChecked = selectedRepKeys.includes(k);
                    return (
                      <tr key={k} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <input
                            type="checkbox"
                            disabled={!sug.canFulfillFromHq}
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedRepKeys((prev) => [...prev, k]);
                              } else {
                                setSelectedRepKeys((prev) => prev.filter((item) => item !== k));
                              }
                            }}
                            className="rounded accent-blue-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          />
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-white">{sug.destinationBranchName}</div>
                          <div className="text-xs font-mono text-cyan-400">{sug.destinationBranchCode}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-100 truncate max-w-[220px]" title={sug.productName}>{sug.productName}</div>
                          <div className="text-xs font-mono text-amber-300 whitespace-nowrap">{sug.sku}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap tabular-nums">
                          <span className="text-rose-400 font-bold">{sug.currentStock}</span>
                          {sug.inTransitQty > 0 && (
                            <span className="text-cyan-400 text-xs ml-1">(+{sug.inTransitQty} đi)</span>
                          )}{' '}
                          / {sug.minStock} / {sug.maxStock || '--'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-emerald-400 font-bold whitespace-nowrap tabular-nums">
                          {sug.hqAvailable}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-cyan-300 whitespace-nowrap tabular-nums">
                          {sug.recommendedQty} máy
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          {sug.canFulfillFromHq ? (
                            <Button
                              type="button"
                              variant="primary"
                              theme="dark"
                              size="sm"
                              disabled={busyKey === k}
                              onClick={() => handleReplenish(sug)}
                            >
                              {busyKey === k ? 'Đang xuất...' : '1-Click Chuyển Từ HQ'}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              variant="secondary"
                              theme="dark"
                              size="sm"
                              leftIcon={ShoppingCart}
                              onClick={() =>
                                navigate('/portal/hq/procurement', {
                                  state: {
                                    prefillItems: [
                                      {
                                        productId: sug.productId,
                                        productSkuId: sug.productSkuId,
                                        recommendedOrderQty: Math.max(5, sug.neededQty || 5),
                                        costPrice: sug.costPrice || 0
                                      }
                                    ]
                                  }
                                })
                              }
                              className="!border-amber-500/40 !bg-amber-500/15 !text-amber-300"
                            >
                              Đặt mua NCC
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Dead Stock Balancing */}
      {activeTab === 'DEAD_STOCK' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
              <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
                <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Sản phẩm / SKU</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Chi nhánh thừa (tồn &gt;30 ngày)</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Chi nhánh thiếu / bán chạy</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Số lượng tồn lâu</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Đề xuất điều chuyển</th>
                  <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedDeadStocks.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-4">
                      <EmptyState
                        icon={ArrowLeftRight}
                        title="Không có cặp luân chuyển"
                        description="Chưa phát hiện cặp chi nhánh cần luân chuyển hàng tồn chậm > 30 ngày phù hợp bộ lọc."
                        theme="dark"
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedDeadStocks.map((pair) => {
                    const k = `reb-${pair.sourceBranchId}-${pair.destinationBranchId}-${pair.productSkuId}`;
                    return (
                      <tr key={k} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-white truncate max-w-[220px]" title={pair.productName}>{pair.productName}</div>
                          <div className="text-xs font-mono text-cyan-400 whitespace-nowrap">{pair.sku}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-amber-300">{pair.sourceBranchCode}</div>
                          <div className="text-xs text-slate-400">Bán 30d: {pair.salesAtSource30d} máy</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <div className="font-semibold text-emerald-400">{pair.destinationBranchCode}</div>
                          <div className="text-xs text-slate-400">
                            Tồn: {pair.destQty} • Min: {pair.destMinStock} • Bán 30d: {pair.salesAtTarget30d}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-rose-400 font-bold whitespace-nowrap tabular-nums">
                          {pair.agedCount} máy
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-cyan-300 font-bold whitespace-nowrap tabular-nums">
                          {pair.recommendedQty} máy
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Button
                            type="button"
                            variant="primary"
                            theme="dark"
                            size="sm"
                            disabled={busyKey === k}
                            onClick={() => handleRebalance(pair)}
                            className="!bg-amber-600 hover:!bg-amber-500 !border-amber-500"
                          >
                            {busyKey === k ? 'Đang chuyển...' : 'Điều chuyển chéo'}
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Configure Min/Max Thresholds */}
      {activeTab === 'THRESHOLDS' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
              <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
                <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="border-b border-slate-800 py-3 px-4 whitespace-nowrap">Chi nhánh</th>
                  <th className="border-b border-slate-800 py-3 px-4 whitespace-nowrap">Sản phẩm / SKU</th>
                  <th className="border-b border-slate-800 py-3 px-4 text-right whitespace-nowrap">Tồn hiện tại</th>
                  <th className="border-b border-slate-800 py-3 px-4 text-right w-32 whitespace-nowrap">Min Stock</th>
                  <th className="border-b border-slate-800 py-3 px-4 text-right w-32 whitespace-nowrap">Max Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {paginatedThresholds.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-4">
                      <EmptyState
                        icon={SlidersHorizontal}
                        title="Không có định mức"
                        description="Không có dòng định mức tồn kho nào phù hợp bộ lọc."
                        theme="dark"
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedThresholds.map((row) => {
                    const k = `${row.branchId}-${row.productSkuId}`;
                    const edited = editedMap[k];
                    const minVal = edited ? edited.minStock : row.minStock;
                    const maxVal = edited ? edited.maxStock : row.maxStock;
                    const isInvalid = Number(maxVal) > 0 && Number(maxVal) < Number(minVal);
                    return (
                      <tr key={k} className="hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap">{row.branchCode}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-white truncate max-w-[260px]" title={row.productName}>{row.productName}</div>
                          <div className="text-xs font-mono text-slate-400 whitespace-nowrap">{row.sku}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold whitespace-nowrap tabular-nums">
                          <span className={minVal > 0 && row.quantity < minVal ? 'text-rose-400' : 'text-emerald-400'}>
                            {row.quantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums">
                          <input
                            type="number"
                            min="0"
                            value={minVal}
                            onChange={(e) => handleThresholdEdit(row, 'minStock', e.target.value)}
                            className={`w-24 px-2 py-1 bg-slate-950 border rounded-lg font-mono text-right ${
                              isInvalid ? 'border-rose-500 text-rose-300' : 'border-slate-700'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap tabular-nums">
                          <input
                            type="number"
                            min="0"
                            value={maxVal}
                            onChange={(e) => handleThresholdEdit(row, 'maxStock', e.target.value)}
                            className={`w-24 px-2 py-1 bg-slate-950 border rounded-lg font-mono text-right ${
                              isInvalid ? 'border-rose-500 text-rose-300' : 'border-slate-700'
                            }`}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'DEMAND' && (
        <div className="space-y-4">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="mb-3">
              <h2 className="text-sm font-bold text-white">Nhu cầu mua từ nhà cung cấp</h2>
              <p className="mt-1 text-xs text-slate-400">
                Tồn chi nhánh được giữ tới mức mục tiêu; hàng dư nội bộ, điều chuyển đang đi và PO đã đặt được tính trước. PO nháp không được xem là hàng đang về.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-xs text-slate-400">
                Lịch sử bán
                <select value={daysWindow} onChange={(event) => setDaysWindow(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white [color-scheme:dark]">
                  <option value={14}>14 ngày</option><option value={30}>30 ngày</option><option value={60}>60 ngày</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs text-slate-400">
                Mục tiêu tồn chi nhánh
                <select value={targetCoverDays} onChange={(event) => setTargetCoverDays(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white [color-scheme:dark]">
                  <option value={14}>14 ngày</option><option value={21}>21 ngày</option><option value={30}>30 ngày</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs text-slate-400">
                Thời gian giao dự kiến
                <select value={leadTimeDays} onChange={(event) => setLeadTimeDays(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white [color-scheme:dark]">
                  <option value={7}>7 ngày</option><option value={14}>14 ngày</option><option value={21}>21 ngày</option><option value={30}>30 ngày</option>
                </select>
              </label>
              <label className="grid gap-1 text-xs text-slate-400">
                Dự trữ an toàn tại HQ
                <select value={safetyDays} onChange={(event) => setSafetyDays(Number(event.target.value))} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white [color-scheme:dark]">
                  <option value={0}>0 ngày</option><option value={7}>7 ngày</option><option value={14}>14 ngày</option>
                </select>
              </label>
              <Button type="button" variant="secondary" theme="dark" size="sm" onClick={fetchForecast} disabled={forecastLoading}>
                {forecastLoading ? 'Đang tính...' : 'Tính lại kế hoạch'}
              </Button>
            </div>
          </section>

          {forecastError && <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-300">{forecastError}</div>}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Nguy cơ thiếu trước khi hàng về"
              value={forecastLoading ? '—' : (forecastData?.summary?.criticalCount ?? 0)}
              tone="danger"
              icon={Zap}
            />
            <KpiCard
              title="Cần theo dõi"
              value={forecastLoading ? '—' : (forecastData?.summary?.warningCount ?? 0)}
              tone="warning"
              icon={TrendingUp}
            />
            <KpiCard
              title="Thiếu ròng tại chi nhánh"
              value={forecastLoading ? '—' : (forecastData?.summary?.branchShortageQty ?? 0)}
              tone="info"
              icon={Boxes}
            />
            <KpiCard
              title="SKU cần mua từ NCC"
              value={forecastLoading ? '—' : (forecastData?.summary?.skusNeedingRestock ?? 0)}
              tone="success"
              icon={PackagePlus}
            />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 overflow-hidden shadow-xs">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-left text-xs text-slate-300">
                <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm text-xs font-bold uppercase text-slate-400">
                  <tr>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-center whitespace-nowrap">
                      <input type="checkbox" checked={restockableForecastItems.length > 0 && restockableForecastItems.every((item) => forecastSelection.includes(String(item.productSkuId)))} onChange={(event) => {
                        const visibleIds = restockableForecastItems.map((item) => String(item.productSkuId));
                        setForecastSelection((current) => event.target.checked
                          ? [...new Set([...current, ...visibleIds])]
                          : current.filter((id) => !visibleIds.includes(id)));
                      }} aria-label="Chọn tất cả SKU cần mua trong kết quả lọc" />
                    </th>
                    <th className="border-b border-slate-800 px-3 py-3.5 whitespace-nowrap">Sản phẩm / SKU</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Bán ({daysWindow} ngày)</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Tốc độ / ngày</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Tồn hiện tại</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Đang điều chuyển</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">PO đã đặt đang về</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Mục tiêu toàn chuỗi</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Đủ bán theo pipeline</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Chi nhánh thiếu / dư</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 text-right whitespace-nowrap">Đề xuất mua</th>
                    <th className="border-b border-slate-800 px-3 py-3.5 whitespace-nowrap">Mức độ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {forecastLoading ? (
                    <tr><td colSpan={12} className="px-4 py-10 text-center text-slate-400">Đang tính nhu cầu theo tồn kho, đơn bán và hàng đang về…</td></tr>
                  ) : paginatedForecastItems.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-4">
                        <EmptyState
                          icon={TrendingUp}
                          title="Không có dữ liệu dự báo"
                          description="Không có SKU phù hợp với bộ lọc hiện tại."
                          theme="dark"
                        />
                      </td>
                    </tr>
                  ) : paginatedForecastItems.map((item) => (
                    <tr key={item.productSkuId} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-3 text-center whitespace-nowrap">
                        <input type="checkbox" disabled={item.recommendedOrderQty <= 0} checked={forecastSelection.includes(String(item.productSkuId))} onChange={(event) => setForecastSelection((current) => event.target.checked
                          ? [...new Set([...current, String(item.productSkuId)])]
                          : current.filter((id) => id !== String(item.productSkuId)))} aria-label={`Chọn ${item.sku} để tạo PO`} />
                      </td>
                      <td className="px-3 py-3"><div className="font-semibold text-white truncate max-w-[200px]" title={item.productName}>{item.productName}</div><div className="font-mono text-xs text-cyan-300 whitespace-nowrap">{item.sku} · {item.brand}</div></td>
                      <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums">{item.soldQtyWindow}</td>
                      <td className="px-3 py-3 text-right font-mono text-cyan-300 whitespace-nowrap tabular-nums">{item.dailyRunRate}</td>
                      <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums">{item.availableStock}</td>
                      <td className="px-3 py-3 text-right font-mono text-cyan-300 whitespace-nowrap tabular-nums">{item.incomingTransferQty}</td>
                      <td className="px-3 py-3 text-right font-mono text-amber-300 whitespace-nowrap tabular-nums">{item.incomingPoQty}</td>
                      <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums">{item.targetStock}</td>
                      <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums">{item.daysOfCover >= 999 ? '999+' : `${item.daysOfCover} ngày`}</td>
                      <td className="px-3 py-3 text-right font-mono whitespace-nowrap tabular-nums"><div>{item.branchShortageCount} thiếu · {item.branchSurplusQty} dư</div><div className="text-xs text-slate-400">thiếu ròng {item.branchShortageAfterSurplus}</div></td>
                      <td className="px-3 py-3 text-right font-mono font-bold text-emerald-300 whitespace-nowrap tabular-nums">{item.recommendedOrderQty > 0 ? `${item.recommendedOrderQty} chiếc` : 'Không cần'}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <Badge
                          variant={
                            item.urgency === 'CRITICAL'
                              ? 'danger'
                              : item.urgency === 'WARNING'
                              ? 'warning'
                              : item.urgency === 'PLANNING'
                              ? 'info'
                              : 'success'
                          }
                          theme="dark"
                          size="sm"
                        >
                          {item.urgency === 'CRITICAL'
                            ? 'Nguy cấp'
                            : item.urgency === 'WARNING'
                            ? 'Cần theo dõi'
                            : item.urgency === 'PLANNING'
                            ? 'Lên kế hoạch'
                            : 'Ổn định'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-slate-400">Số lượng mua là đề xuất sau khi giữ tồn mục tiêu tại chi nhánh và trừ PO đã xác nhận/điều chuyển đang đi. Kiểm tra các chi nhánh dư hàng trong tab Luân chuyển trước khi xác nhận PO.</p>
        </div>
      )}

      <DataTablePagination
        currentPage={currentPage}
        totalPages={Math.max(1, Math.ceil(activeTotalItems / pageSize))}
        pageSize={pageSize}
        totalItems={activeTotalItems}
        onPageChange={setCurrentPage}
        onPageSizeChange={(newSize) => {
          setPageSize(newSize);
          setCurrentPage(1);
        }}
        variant="dark"
        itemName={
          activeTab === 'REPLENISH'
            ? 'đề xuất cấp hàng'
            : activeTab === 'DEAD_STOCK'
            ? 'cặp luân chuyển'
            : activeTab === 'THRESHOLDS'
            ? 'định mức'
            : 'SKU kế hoạch nhập'
        }
      />

      {/* Preview & Confirm Transfer Modal */}
      <Modal
        isOpen={Boolean(confirmTransfer)}
        onClose={() => setConfirmTransfer(null)}
        title={confirmTransfer?.title || ''}
        size="md"
        theme="dark"
      >
        {confirmTransfer && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Kho nguồn:</span>
                <span className="font-bold text-amber-300">{confirmTransfer.sourceLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Chi nhánh nhận:</span>
                <span className="font-bold text-emerald-400">{confirmTransfer.destLabel}</span>
              </div>
            </div>

            <div className="max-h-56 overflow-y-auto scrollbar-thin divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl text-xs">
              {confirmTransfer.items.map((it, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100 truncate">{it.productName}</div>
                    <div className="text-xs font-mono text-cyan-400">{it.sku}</div>
                  </div>
                  <span className="font-mono font-bold text-white shrink-0 whitespace-nowrap tabular-nums">{it.quantity} máy</span>
                </div>
              ))}
            </div>

            <p className="text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-2.5">
              Hệ thống sẽ tạo lệnh chờ soạn hàng (<strong className="font-mono">PENDING_PICK</strong>). Thủ kho / Quản lý tại kho nguồn sẽ quét đúng mã Serial thực tế trước khi xuất hàng đi (<strong className="font-mono">IN_TRANSIT</strong>).
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={() => setConfirmTransfer(null)}
              >
                Hủy
              </Button>
              <Button
                type="button"
                variant="primary"
                theme="dark"
                size="sm"
                loading={busyKey === 'confirm-modal'}
                disabled={busyKey === 'confirm-modal'}
                onClick={executeConfirmedTransfer}
              >
                Xác nhận tạo lệnh xuất
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default HqSupplyChainPage;
