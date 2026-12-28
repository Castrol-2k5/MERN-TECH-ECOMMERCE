import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Hash,
  SlidersHorizontal,
  Search,
  Filter,
  Store,
  Phone,
  Truck,
  ArrowRight,
  Edit3
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  Modal
} from '../../../components/common/index.js';
import inventoryService from '../services/inventoryService.js';
import { categoryService } from '../../categories/services/categoryService.js';

export const BranchStockTable = ({
  items = [],
  onOpenSerials,
  onOpenAdjust,
  onOpenShelfEdit,
  onSearch,
  onFilterCategory,
  onFilterStatus,
  selectedStatus = 'ALL',
  loading = false,
  canAdjust = true,
  initialSearch = ''
}) => {
  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const [searchTerm, setSearchTerm] = useState(initialSearch);

  const [allCategories, setAllCategories] = useState([]);
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]);
  const [crossBranchItem, setCrossBranchItem] = useState(null);
  const [crossBranchStocks, setCrossBranchStocks] = useState([]);
  const [loadingCrossBranch, setLoadingCrossBranch] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    let ignore = false;
    categoryService
      .getCategories()
      .then((list) => {
        if (!ignore && Array.isArray(list)) {
          setAllCategories(list);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const { childrenByParent, categoryLevels } = useMemo(() => {
    const map = new Map();
    const byId = new Map();
    for (const cat of allCategories) {
      if (!cat?._id) continue;
      byId.set(String(cat._id), cat);
      const pKey = cat.parentId ? String(cat.parentId) : 'ROOT';
      if (!map.has(pKey)) map.set(pKey, []);
      map.get(pKey).push(cat);
    }

    const activeSet = new Set();
    for (const it of safeItems) {
      let curId = it?.categoryId ? String(it.categoryId) : null;
      while (curId && byId.has(curId) && !activeSet.has(curId)) {
        activeSet.add(curId);
        const pId = byId.get(curId)?.parentId;
        curId = pId ? String(pId) : null;
      }
    }

    const filteredMap = new Map();
    for (const [k, list] of map.entries()) {
      const visible = (activeSet.size > 0 ? list.filter((c) => activeSet.has(String(c._id))) : list)
        .slice()
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));
      if (visible.length > 0) {
        filteredMap.set(k, visible);
      }
    }

    const levels = [];
    const roots = filteredMap.get('ROOT') || [];
    if (roots.length > 0) {
      levels.push({
        depth: 0,
        parentName: null,
        selectedId: selectedCategoryPath[0] || 'ALL',
        options: roots
      });
      for (let i = 0; i < selectedCategoryPath.length; i++) {
        const chosenId = selectedCategoryPath[i];
        const children = filteredMap.get(chosenId) || [];
        if (children.length === 0) break;
        levels.push({
          depth: i + 1,
          parentName: byId.get(chosenId)?.name || '',
          selectedId: selectedCategoryPath[i + 1] || 'ALL',
          options: children
        });
      }
    }

    return { childrenByParent: filteredMap, categoryLevels: levels };
  }, [allCategories, safeItems, selectedCategoryPath]);

  const activeCategoryDescendants = useMemo(() => {
    if (selectedCategoryPath.length === 0) return null;
    const targetId = selectedCategoryPath[selectedCategoryPath.length - 1];
    const ids = new Set([targetId]);
    const queue = [targetId];
    while (queue.length > 0) {
      const cur = queue.shift();
      const children = childrenByParent.get(cur) || [];
      for (const ch of children) {
        const chId = String(ch._id);
        if (!ids.has(chId)) {
          ids.add(chId);
          queue.push(chId);
        }
      }
    }
    return ids;
  }, [selectedCategoryPath, childrenByParent]);

  const changeStatus = (status) => {
    setCurrentPage(1);
    onFilterStatus?.(status);
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setCurrentPage(1);
    setSearchTerm(val);
    onSearch?.(val);
  };

  const handleOpenCrossBranchStock = async (item) => {
    setCrossBranchItem(item);
    setLoadingCrossBranch(true);
    try {
      const branches = await inventoryService.getBranchesWithSkuStock(item.productSkuId);
      setCrossBranchStocks(Array.isArray(branches) ? branches : []);
    } catch {
      setCrossBranchStocks([]);
    } finally {
      setLoadingCrossBranch(false);
    }
  };

  const { inStockCount, lowStockCount, outOfStockCount } = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;

    for (const it of safeItems) {
      const avail = it?.quantityAvailable || 0;
      const threshold = it?.lowStockThreshold || 3;
      if (avail <= 0) outOfStock++;
      else if (avail <= threshold) lowStock++;
      else inStock++;
    }

    return { inStockCount: inStock, lowStockCount: lowStock, outOfStockCount: outOfStock };
  }, [safeItems]);

  const filteredItems = useMemo(() => {
    return safeItems.filter((it) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        (it.productName && it.productName.toLowerCase().includes(q)) ||
        (it.sku && it.sku.toLowerCase().includes(q)) ||
        (it.shelfLocation && it.shelfLocation.toLowerCase().includes(q));

      const matchCategory =
        !activeCategoryDescendants ||
        (it.categoryId && activeCategoryDescendants.has(String(it.categoryId)));

      const avail = it.quantityAvailable || 0;
      const threshold = it.lowStockThreshold || 3;
      let matchStatus = true;
      if (selectedStatus === 'IN_STOCK') matchStatus = avail > threshold;
      else if (selectedStatus === 'LOW_STOCK') matchStatus = avail > 0 && avail <= threshold;
      else if (selectedStatus === 'OUT_OF_STOCK') matchStatus = avail <= 0;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [safeItems, searchTerm, activeCategoryDescendants, selectedStatus]);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredItems.length / pageSize) || 1;

  const columns = [
    {
      key: 'productName',
      header: 'Sản phẩm / SKU',
      truncate: true,
      maxWidth: 'max-w-[260px]',
      title: (item) => `${item.productName} (${item.sku})`,
      render: (item) => (
        <div className="min-w-0 leading-snug">
          <div className="font-semibold text-slate-100 truncate">{item.productName}</div>
          <div className="font-mono text-xs text-slate-400 truncate">{item.sku}</div>
        </div>
      )
    },
    {
      key: 'category',
      header: 'Danh mục',
      render: (item) => (
        <Badge theme="dark" variant="neutral" size="sm">
          {item.category || '—'}
        </Badge>
      )
    },
    {
      key: 'shelfLocation',
      header: 'Vị trí kệ',
      render: (item) =>
        canAdjust && onOpenShelfEdit ? (
          <button
            type="button"
            onClick={() => onOpenShelfEdit(item)}
            title="Bấm để cập nhật vị trí quầy kệ"
            className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border font-mono font-bold text-xs cursor-pointer transition-colors whitespace-nowrap ${
              item.shelfLocation
                ? 'border-slate-700 hover:border-blue-500/60 text-blue-300'
                : 'border-dashed border-slate-700 hover:border-blue-500/60 text-slate-400 hover:text-blue-300'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>{item.shelfLocation || 'Chưa gán kệ'}</span>
            <Edit3 className="w-3 h-3 opacity-50 group-hover:opacity-100" />
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-blue-300 font-mono font-bold text-xs whitespace-nowrap">
            <MapPin className="w-3.5 h-3.5" />
            <span>{item.shelfLocation || 'Chưa gán kệ'}</span>
          </span>
        )
    },
    {
      key: 'quantityPhysical',
      header: 'Thực tế',
      numeric: true,
      align: 'center',
      render: (item) => <span className="font-mono text-slate-200">{item.quantityPhysical}</span>
    },
    {
      key: 'quantityReserved',
      header: 'Tạm giữ',
      numeric: true,
      align: 'center',
      render: (item) => <span className="font-mono text-slate-400">{item.quantityReserved || 0}</span>
    },
    {
      key: 'quantityAvailable',
      header: 'Khả dụng',
      numeric: true,
      align: 'center',
      render: (item) => {
        const avail = item.quantityAvailable || 0;
        const threshold = item.lowStockThreshold || 3;
        const isOut = avail <= 0;
        const isLow = avail > 0 && avail <= threshold;
        return (
          <span
            className={`font-mono text-sm font-extrabold ${
              isOut ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {avail}
          </span>
        );
      }
    },
    {
      key: 'status',
      header: 'Trạng thái tồn',
      render: (item) => {
        const avail = item.quantityAvailable || 0;
        const threshold = item.lowStockThreshold || 3;
        if (avail <= 0) {
          return (
            <Badge theme="dark" variant="danger" size="sm" dot>
              Hết hàng
            </Badge>
          );
        }
        if (avail <= threshold) {
          return (
            <Badge theme="dark" variant="warning" size="sm" dot>
              Sắp hết (Còn {avail}
              {item.minStock > 0 ? ` / Min ${item.minStock}` : ''})
            </Badge>
          );
        }
        return (
          <Badge theme="dark" variant="success" size="sm" dot>
            Sẵn sàng ({avail})
          </Badge>
        );
      }
    },
    {
      key: 'serials',
      header: 'Serial / IMEI',
      align: 'center',
      render: (item) =>
        item.hasSerial ? (
          <Button
            theme="dark"
            variant="outlinePrimary"
            size="sm"
            icon={Hash}
            onClick={() => onOpenSerials(item)}
            className="font-mono"
          >
            {item.serials?.length || 0} Serials
          </Button>
        ) : (
          <span className="text-xs text-slate-400 italic">Theo số lượng</span>
        )
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (item) => {
        const avail = item.quantityAvailable || 0;
        const threshold = item.lowStockThreshold || 3;
        const isLowOrOut = avail <= threshold;

        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            <Button
              theme="dark"
              variant={isLowOrOut ? 'outlinePrimary' : 'secondary'}
              size="sm"
              icon={Store}
              onClick={() => handleOpenCrossBranchStock(item)}
              title="Tra cứu tồn kho SKU này tại các chi nhánh khác trong chuỗi (UC-ST09)"
            >
              {isLowOrOut ? 'Tìm nguồn hàng' : 'Tồn chuỗi'}
            </Button>

            {canAdjust && !item.hasSerial && (
              <Button
                theme="dark"
                variant="secondary"
                size="sm"
                icon={SlidersHorizontal}
                onClick={() => onOpenAdjust(item)}
                title="Kiểm kê / Điều chỉnh số lượng tồn (chỉ dành cho hàng quản lý theo số lượng)"
              >
                Điều chỉnh
              </Button>
            )}
          </div>
        );
      }
    }
  ];

  const bestSource = crossBranchStocks.find(
    (b) => b.quantity > 0 && crossBranchItem && String(b.branchId) !== String(crossBranchItem.branchId)
  );
  const crossBranchReqUrl = crossBranchItem
    ? `/portal/inventory?tab=requests&productId=${
        crossBranchItem.productId?._id || crossBranchItem.productId
      }&skuId=${crossBranchItem.productSkuId}${
        bestSource?.branchId ? `&sourceBranchId=${bestSource.branchId}` : ''
      }`
    : '/portal/inventory?tab=requests';

  return (
    <div className="space-y-4">
      {/* Status Tabs & Filters */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'ALL', label: 'Tất cả', count: safeItems.length, activeCls: 'bg-blue-600 text-white' },
              { key: 'IN_STOCK', label: 'Còn an toàn', count: inStockCount, activeCls: 'bg-emerald-600 text-white' },
              { key: 'LOW_STOCK', label: 'Sắp hết hàng', count: lowStockCount, activeCls: 'bg-amber-600 text-white' },
              { key: 'OUT_OF_STOCK', label: 'Đã hết hàng', count: outOfStockCount, activeCls: 'bg-rose-600 text-white' }
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => changeStatus(t.key)}
                className={`h-9 px-3.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer border whitespace-nowrap ${
                  selectedStatus === t.key
                    ? `${t.activeCls} border-transparent shadow-sm`
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <span>{t.label}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-white/15 font-mono tabular-nums text-xs">
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <Link
            to="/portal/inventory?tab=transfers"
            className="h-9 px-3.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/35 text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Truck className="w-4 h-4" />
            <span>Điều phối &amp; Chuyển kho</span>
            <ArrowRight className="w-3.5 h-3.5 opacity-80" />
          </Link>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="flex-1 max-w-md">
            <Input
              theme="dark"
              icon={Search}
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Tìm Tên sản phẩm, SKU, Vị trí kệ (A-01-03)..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categoryLevels.map((lvl) => (
              <div
                key={lvl.depth}
                className={`h-10 flex items-center gap-1.5 px-3 rounded-xl border text-xs ${
                  lvl.depth === 0
                    ? 'bg-slate-950 border-slate-700'
                    : 'bg-blue-950/40 border-blue-500/40'
                }`}
              >
                {lvl.depth === 0 ? (
                  <>
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-400">Danh mục:</span>
                  </>
                ) : (
                  <>
                    <span className="text-blue-400 font-bold">↳</span>
                    <span className="text-slate-300">Cấp {lvl.depth + 1}:</span>
                  </>
                )}
                <select
                  value={lvl.selectedId}
                  onChange={(e) => {
                    const val = e.target.value;
                    const nextPath =
                      val === 'ALL'
                        ? selectedCategoryPath.slice(0, lvl.depth)
                        : [...selectedCategoryPath.slice(0, lvl.depth), val];
                    setCurrentPage(1);
                    setSelectedCategoryPath(nextPath);
                    onFilterCategory?.(nextPath[nextPath.length - 1] || 'TẤT CẢ');
                  }}
                  className={`bg-transparent text-xs focus:outline-none cursor-pointer font-semibold ${
                    lvl.depth === 0 ? 'text-slate-100' : 'text-blue-300'
                  }`}
                >
                  <option value="ALL" className="bg-slate-900 text-slate-200">
                    {lvl.depth === 0 ? 'TẤT CẢ' : `Tất cả trong ${lvl.parentName}`}
                  </option>
                  {lvl.options.map((cat) => (
                    <option key={cat._id} value={cat._id} className="bg-slate-900 text-slate-200">
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Standardized DataTable */}
      <DataTable
        theme="dark"
        ariaLabel="Bảng tồn kho chi nhánh"
        columns={columns}
        data={paginatedItems}
        rowKey={(item) => item._id || item.sku}
        loading={loading}
        emptyTitle="Không tìm thấy mặt hàng SKU"
        emptyDescription="Không có sản phẩm nào khớp với bộ lọc tồn kho hiện tại."
        pagination={{
          currentPage,
          totalPages,
          totalItems: filteredItems.length,
          pageSize,
          onPageChange: setCurrentPage,
          onPageSizeChange: setPageSize,
          pageSizeOptions: [10, 20, 50],
          itemName: 'mặt hàng SKU'
        }}
      />

      {/* Cross-Branch Stock Inquiry Modal */}
      <Modal
        isOpen={Boolean(crossBranchItem)}
        onClose={() => setCrossBranchItem(null)}
        title="Tra Cứu Tồn Kho Liên Chi Nhánh (UC-ST09)"
        subtitle={crossBranchItem ? `${crossBranchItem.productName} • ${crossBranchItem.sku}` : undefined}
        size="md"
        theme="dark"
        footer={
          crossBranchItem && (
            <div className="w-full flex flex-wrap items-center justify-between gap-2.5">
              <Link
                to={crossBranchReqUrl}
                className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white inline-flex items-center gap-1.5"
              >
                <Truck className="w-4 h-4" />
                <span>Gửi yêu cầu xin cấp hàng ngay</span>
              </Link>
              <Button theme="dark" variant="secondary" size="sm" onClick={() => setCrossBranchItem(null)}>
                Đóng
              </Button>
            </div>
          )
        }
      >
        <div className="space-y-2.5">
          {loadingCrossBranch ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Đang kiểm tra tồn kho tại các chi nhánh trên toàn chuỗi...
            </div>
          ) : crossBranchStocks.length === 0 ? (
            <EmptyState
              theme="dark"
              icon={Store}
              title="Chưa có chi nhánh còn hàng"
              description="Hiện không có chi nhánh nào còn tồn kho khả dụng cho mã SKU này."
            />
          ) : (
            crossBranchStocks.map((b) => (
              <div
                key={b.branchId}
                className="p-3.5 rounded-xl border border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-bold text-slate-100 flex flex-wrap items-center gap-2">
                    <span>{b.branchName}</span>
                    {b.isHeadquarter && (
                      <Badge theme="dark" variant="info" size="sm">
                        Kho Trung Tâm (HQ)
                      </Badge>
                    )}
                  </div>
                  {b.address && (
                    <div className="text-xs text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{b.address}</span>
                    </div>
                  )}
                  {b.phone && (
                    <div className="text-xs text-slate-400 font-mono flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{b.phone}</span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge theme="dark" variant={b.quantity > 0 ? 'success' : 'danger'} size="sm" className="font-mono tabular-nums">
                    {b.statusLabel || `Còn ${b.quantity}`}
                  </Badge>
                  {b.quantity > 0 && crossBranchItem && String(b.branchId) !== String(crossBranchItem.branchId) && (
                    <Link
                      to={`/portal/inventory?tab=requests&productId=${
                        crossBranchItem.productId?._id || crossBranchItem.productId
                      }&skuId=${crossBranchItem.productSkuId}&sourceBranchId=${b.branchId}`}
                      className="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center transition-colors whitespace-nowrap"
                    >
                      Xin từ kho này
                    </Link>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
};

export default BranchStockTable;
