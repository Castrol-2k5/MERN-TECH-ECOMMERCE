import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  RefreshCw,
  Download,
  Store,
  Layers,
  ArrowLeftRight,
  PackagePlus,
  Barcode,
  Wrench
} from 'lucide-react';
import {
  Badge,
  Button,
  Input,
  Modal,
  PageHeader,
  Select,
  Toast
} from '../../components/common/index.js';
import inventoryService from '../../features/inventory/services/inventoryService';
import branchService from '../../features/branches/services/branchService';
import BranchStockKpiCards from '../../features/inventory/components/BranchStockKpiCards';
import BranchStockTable from '../../features/inventory/components/BranchStockTable';
import SerialListDrawer from '../../features/inventory/components/SerialListDrawer';
import StockAdjustModal from '../../features/inventory/components/StockAdjustModal';
import StockTransferPage from './StockTransferPage';
import BranchStocktakePage from './BranchStocktakePage';

const INVENTORY_HUB_TABS = [
  { key: 'stock', label: 'Tồn kho & Quầy kệ', icon: Layers },
  { key: 'transfers', label: 'Điều chuyển kho', icon: ArrowLeftRight },
  { key: 'requests', label: 'Đề xuất cấp hàng', icon: PackagePlus },
  { key: 'stocktakes', label: 'Kiểm kho định kỳ', icon: Barcode },
  { key: 'rma', label: 'Hàng lỗi & RMA', icon: Wrench }
];

export const BranchInventoryPage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeHubTab = INVENTORY_HUB_TABS.some((t) => t.key === rawTab) ? rawTab : 'stock';
  const handleSelectHubTab = (tabKey) => {
    setSearchParams({ tab: tabKey });
  };

  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [transferBranchScope, setTransferBranchScope] = useState('ALL');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [, setSearch] = useState('');
  const [category, setCategory] = useState('TẤT CẢ');
  const [status, setStatus] = useState('ALL');

  const [activeSerialItem, setActiveSerialItem] = useState(null);
  const [activeAdjustItem, setActiveAdjustItem] = useState(null);
  const [activeShelfItem, setActiveShelfItem] = useState(null);
  const [shelfInput, setShelfInput] = useState('');
  const [savingShelf, setSavingShelf] = useState(false);
  const [shelfError, setShelfError] = useState('');
  const [toastMsg, setToastMsg] = useState(null);

  useEffect(() => {
    let ignore = false;
    branchService
      .getBranches()
      .then((list) => {
        if (!ignore && list && list.length > 0) {
          const sortedList = [...list].sort((a, b) => {
            const aHq = Boolean(a.isHeadquarter || a.branchCode === 'BR-HQ');
            const bHq = Boolean(b.isHeadquarter || b.branchCode === 'BR-HQ');
            return Number(bHq) - Number(aHq);
          });
          setBranches(sortedList);
          const hqBranch = sortedList.find((b) => b.isHeadquarter || b.branchCode === 'BR-HQ');
          const defaultBranchId =
            authUser?.branchId && sortedList.some((b) => b._id === authUser.branchId)
              ? authUser.branchId
              : hqBranch?._id || sortedList[0]._id;
          setSelectedBranchId(defaultBranchId);
        } else if (!ignore) {
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [authUser?.branchId]);

  const selectedBranch = branches.find((b) => b._id === selectedBranchId) || null;
  const canAdjustSelectedBranch =
    (authUser?.role === 'BRANCH_MANAGER' && String(authUser?.branchId) === String(selectedBranchId)) ||
    (authUser?.role === 'SUPER_ADMIN' &&
      Boolean(selectedBranch?.isHeadquarter || selectedBranch?.branchCode === 'BR-HQ'));

  const safeItems = Array.isArray(items) ? items : [];

  const handleExportCsv = () => {
    if (!safeItems || safeItems.length === 0) return;
    const headers = ['SKU', 'Tên sản phẩm', 'Danh mục', 'Vị trí kệ', 'Tồn thực tế', 'Tồn khả dụng', 'Số Serial'];
    const rows = safeItems.map((it) => [
      `"${it.sku || ''}"`,
      `"${String(it.productName || '').replace(/"/g, '""')}"`,
      `"${it.category || ''}"`,
      `"${it.shelfLocation || ''}"`,
      it.quantityPhysical || 0,
      it.quantityAvailable || 0,
      it.serials?.length || 0
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kiem-ke-kho-${selectedBranch?.branchCode || 'branch'}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const fetchInventory = useCallback(async () => {
    if (!selectedBranchId) return;
    setLoading(true);
    try {
      const data = await inventoryService.getBranchInventory(selectedBranchId);
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [selectedBranchId]);

  useEffect(() => {
    if (!selectedBranchId) return;
    let active = true;

    const loadInventory = async () => {
      try {
        const data = await inventoryService.getBranchInventory(selectedBranchId);
        if (active) {
          setItems(Array.isArray(data) ? data : []);
        }
      } catch {
        if (active) setItems([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInventory();
    return () => {
      active = false;
    };
  }, [selectedBranchId]);

  const handleAdjustSubmit = async (payload) => {
    const res = await inventoryService.adjustStock({
      ...payload,
      branchId: selectedBranchId
    });
    setToastMsg({
      type: 'success',
      message: res?.message || 'Cập nhật điều chỉnh tồn kho thành công!'
    });
    fetchInventory();
  };

  const handleShelfSubmit = async (e) => {
    e.preventDefault();
    const clean = shelfInput.trim();
    if (!clean) {
      setShelfError('Vui lòng nhập vị trí quầy kệ');
      return;
    }
    setSavingShelf(true);
    setShelfError('');
    try {
      await inventoryService.updateShelfLocation({
        branchId: selectedBranchId,
        productSkuId: activeShelfItem.productSkuId,
        shelfLocation: clean
      });
      setToastMsg({
        type: 'success',
        message: `Đã cập nhật vị trí kệ "${clean}" cho SKU ${activeShelfItem.sku}`
      });
      setActiveShelfItem(null);
      fetchInventory();
    } catch (err) {
      setShelfError(err?.response?.data?.message || err?.message || 'Không thể cập nhật vị trí kệ.');
    } finally {
      setSavingShelf(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        theme="dark"
        title="Tồn Kho Chi Nhánh"
        badge="Kho 5-in-1"
        badgeVariant="info"
        subtitle="Theo dõi tồn kho tại cửa hàng, vị trí quầy kệ, điều chuyển hàng, xin cấp hàng từ kho tổng, kiểm kê và trả hàng lỗi"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {branches.length > 0 &&
              (authUser?.role === 'SUPER_ADMIN' ? (
                <div className="w-60">
                  <Select
                    theme="dark"
                    aria-label="Chọn kho chi nhánh"
                    value={activeHubTab === 'transfers' ? transferBranchScope : selectedBranchId}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (activeHubTab === 'transfers') {
                        setTransferBranchScope(val);
                        if (val !== 'ALL') setSelectedBranchId(val);
                      } else {
                        setSelectedBranchId(val);
                        setTransferBranchScope(val);
                      }
                    }}
                    options={[
                      ...(activeHubTab === 'transfers'
                        ? [{ value: 'ALL', label: 'Tất cả chi nhánh (Toàn chuỗi)' }]
                        : []),
                      ...branches.map((b) => ({ value: b._id, label: b.branchName || b.name }))
                    ]}
                  />
                </div>
              ) : (
                <Badge theme="dark" variant="info" size="md" icon={Store}>
                  {selectedBranch?.branchName || selectedBranch?.name || authUser?.branch?.name || 'Chi nhánh trực thuộc'}
                </Badge>
              ))}

            {activeHubTab === 'stock' && (
              <>
                <Button
                  theme="dark"
                  variant="secondary"
                  size="md"
                  icon={RefreshCw}
                  disabled={loading}
                  onClick={fetchInventory}
                >
                  Làm mới
                </Button>
                <Button
                  theme="dark"
                  variant="primary"
                  size="md"
                  icon={Download}
                  disabled={safeItems.length === 0}
                  onClick={handleExportCsv}
                >
                  Xuất CSV Kiểm Kê
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Unified 5-Tab Warehouse Hub Navigation */}
      <div className="flex flex-wrap gap-1.5 bg-slate-900 border border-slate-800 rounded-2xl p-1.5">
        {INVENTORY_HUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeHubTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleSelectHubTab(tab.key)}
              className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeHubTab === 'transfers' && (
        <StockTransferPage
          embedded
          externalBranchId={authUser?.role === 'SUPER_ADMIN' ? transferBranchScope : authUser?.branchId}
        />
      )}
      {activeHubTab === 'requests' && (
        <BranchStocktakePage externalBranchId={selectedBranchId} key={selectedBranchId} embedded forcedTab="REQUESTS" />
      )}
      {activeHubTab === 'stocktakes' && (
        <BranchStocktakePage externalBranchId={selectedBranchId} key={selectedBranchId} embedded forcedTab="STOCKTAKE" />
      )}
      {activeHubTab === 'rma' && (
        <BranchStocktakePage externalBranchId={selectedBranchId} key={selectedBranchId} embedded forcedTab="RMA" />
      )}

      {activeHubTab === 'stock' && (
        <>
          <Toast toast={toastMsg} onClose={() => setToastMsg(null)} />

          <BranchStockKpiCards items={safeItems} />

          <BranchStockTable
            key={searchParams.get('search') || selectedBranchId}
            items={safeItems}
            loading={loading}
            canAdjust={canAdjustSelectedBranch}
            initialSearch={searchParams.get('search') || ''}
            onOpenSerials={(item) => setActiveSerialItem(item)}
            onOpenAdjust={(item) => setActiveAdjustItem(item)}
            onOpenShelfEdit={(item) => {
              setActiveShelfItem(item);
              setShelfInput(item.shelfLocation || '');
              setShelfError('');
            }}
            onSearch={setSearch}
            onFilterCategory={setCategory}
            onFilterStatus={setStatus}
            selectedCategory={category}
            selectedStatus={status}
          />

          <SerialListDrawer
            isOpen={Boolean(activeSerialItem)}
            onClose={() => setActiveSerialItem(null)}
            item={activeSerialItem}
            branchId={selectedBranchId}
          />

          <StockAdjustModal
            isOpen={Boolean(activeAdjustItem)}
            onClose={() => setActiveAdjustItem(null)}
            item={activeAdjustItem}
            onSubmit={handleAdjustSubmit}
          />

          <Modal
            isOpen={Boolean(activeShelfItem)}
            onClose={() => setActiveShelfItem(null)}
            title="Cập nhật Vị trí Quầy Kệ"
            subtitle={activeShelfItem ? `${activeShelfItem.productName} (${activeShelfItem.sku})` : undefined}
            size="sm"
            theme="dark"
          >
            {activeShelfItem && (
              <form onSubmit={handleShelfSubmit} className="space-y-4">
                <Input
                  theme="dark"
                  label="Vị trí lưu trữ tại cửa hàng"
                  value={shelfInput}
                  onChange={(e) => setShelfInput(e.target.value)}
                  placeholder="VD: Tủ kính A-01, Kệ B-02, Kho sau C-03..."
                  maxLength={60}
                  autoFocus
                  className="font-mono"
                  error={shelfError}
                />

                <div className="flex flex-wrap gap-1.5">
                  {['Tủ kính A-01', 'Kệ trưng bày B-01', 'Kho sau C-01', 'Kệ phụ kiện D-01'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setShelfInput(preset)}
                      className="h-8 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <Button theme="dark" variant="secondary" size="md" onClick={() => setActiveShelfItem(null)}>
                    Hủy
                  </Button>
                  <Button type="submit" theme="dark" variant="primary" size="md" isLoading={savingShelf}>
                    {savingShelf ? 'Đang lưu...' : 'Lưu vị trí kệ'}
                  </Button>
                </div>
              </form>
            )}
          </Modal>
        </>
      )}
    </div>
  );
};

export default BranchInventoryPage;
