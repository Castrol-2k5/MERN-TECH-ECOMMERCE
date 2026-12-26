import { Fragment, useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Eye,
  EyeOff,
  ChevronRight,
  ChevronDown,
  Columns3,
  Edit3,
  Star
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  Input,
  Select
} from '../../../components/common/index.js';

import { formatVND as formatVnd } from '../../../utils/formatters.js';

const COLUMN_STORAGE_KEY = 'techone_admin_product_cols_v1';

const OPTIONAL_COLUMNS = [
  { key: 'category', label: 'Danh mục', defaultVisible: true },
  { key: 'brand', label: 'Thương hiệu', defaultVisible: true },
  { key: 'skus', label: 'Biến thể (SKU)', defaultVisible: true },
  { key: 'price', label: 'Giá bán', defaultVisible: true },
  { key: 'status', label: 'Trạng thái', defaultVisible: true },
  { key: 'unit', label: 'Đơn vị tính', defaultVisible: false },
  { key: 'costPrice', label: 'Giá vốn', defaultVisible: false },
  { key: 'slug', label: 'Đường dẫn (Slug)', defaultVisible: false },
  { key: 'serialManaged', label: 'Quản lý Serial', defaultVisible: false },
  { key: 'rating', label: 'Đánh giá', defaultVisible: false },
  { key: 'updatedAt', label: 'Ngày cập nhật', defaultVisible: false },
];

const getInitialColumns = () => {
  try {
    const saved = localStorage.getItem(COLUMN_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {
    // ignore
  }
  const defaults = {};
  OPTIONAL_COLUMNS.forEach((c) => {
    defaults[c.key] = c.defaultVisible;
  });
  return defaults;
};

export const ProductManagementTable = ({
  products = [],
  categories = [],
  selectedProductId,
  onSelectProduct,
  onToggleActive,
  onAddNewProduct,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [visibleCols, setVisibleCols] = useState(getInitialColumns);
  const [showColMenu, setShowColMenu] = useState(false);
  const [expandedProductIds, setExpandedProductIds] = useState(new Set());
  const colMenuRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    const handleOutside = (e) => {
      if (colMenuRef.current && !colMenuRef.current.contains(e.target)) {
        setShowColMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleColumn = (key) => {
    setVisibleCols((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(COLUMN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleExpandRow = (e, prodId) => {
    e.stopPropagation();
    setExpandedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(prodId)) next.delete(prodId);
      else next.add(prodId);
      return next;
    });
  };


  const formatPriceRange = (values = []) => {
    const nums = values.map((v) => Number(v || 0)).filter((v) => !Number.isNaN(v));
    if (nums.length === 0) return formatVnd(0);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    if (min === max) return formatVnd(min);
    return `${formatVnd(min)} – ${formatVnd(max)}`;
  };

  const flatTreeCategories = useMemo(() => {
    const map = new Map();
    categories.forEach((c) => map.set(String(c._id), { ...c, children: [] }));
    const roots = [];
    categories.forEach((c) => {
      const node = map.get(String(c._id));
      const pId = c.parentId ? String(c.parentId) : null;
      if (pId && map.has(pId)) map.get(pId).children.push(node);
      else roots.push(node);
    });
    const flattened = [];
    const walk = (nodes, depth = 0) => {
      nodes.forEach((n) => {
        flattened.push({ ...n, depth });
        if (n.children?.length) walk(n.children, depth + 1);
      });
    };
    walk(roots);
    return flattened;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = searchTerm.toLowerCase();
      const matchSearch =
        !q ||
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.skuCode && p.skuCode.toLowerCase().includes(q)) ||
        (p.brand && p.brand.toLowerCase().includes(q)) ||
        (Array.isArray(p.skus) && p.skus.some((s) => (s.sku || s.code || '').toLowerCase().includes(q)));

      const matchCategory =
        categoryFilter === 'ALL' ||
        String(p.categoryId) === String(categoryFilter) ||
        p.category?.toLowerCase() === String(categoryFilter).toLowerCase();

      const isActive = p.isActive !== false;
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && isActive) ||
        (statusFilter === 'INACTIVE' && !isActive);

      return matchSearch && matchCategory && matchStatus;
    });
  }, [products, searchTerm, categoryFilter, statusFilter]);

  const safeTotalPages = Math.ceil(filteredProducts.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, safeTotalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, safeCurrentPage, pageSize]);

  const visibleColCount =
    2 + OPTIONAL_COLUMNS.filter((c) => visibleCols[c.key]).length; // +2 for Product & Actions

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-xl text-slate-100">
      {/* Top Toolbar */}
      <div className="p-4 border-b border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-slate-950/60">
        <div>
          <h3 className="font-bold text-sm text-white">
            Danh mục sản phẩm hệ thống ({filteredProducts.length}/{products.length})
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Bấm vào huy hiệu SKU để xem nhanh các biến thể con, hoặc chọn &quot;Cột hiển thị&quot; để tùy biến bảng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-60">
            <Input
              theme="dark"
              icon={Search}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Tìm tên, hãng, mã SKU..."
            />
          </div>

          <div className="w-48">
            <Select
              theme="dark"
              aria-label="Lọc danh mục"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả danh mục' },
                ...flatTreeCategories.map((cat) => ({
                  value: cat._id,
                  label: cat.depth > 0 ? `${'— '.repeat(cat.depth)}${cat.name}` : cat.name
                }))
              ]}
            />
          </div>

          <div className="w-44">
            <Select
              theme="dark"
              aria-label="Lọc trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              options={[
                { value: 'ALL', label: 'Tất cả trạng thái' },
                { value: 'ACTIVE', label: 'Đang bán' },
                { value: 'INACTIVE', label: 'Đã ẩn' }
              ]}
            />
          </div>

          {/* Column Visibility Dropdown */}
          <div ref={colMenuRef} className="relative">
            <Button
              theme="dark"
              variant="secondary"
              size="md"
              icon={Columns3}
              onClick={() => setShowColMenu((prev) => !prev)}
            >
              Cột hiển thị
            </Button>

            {showColMenu && (
              <div className="absolute right-0 mt-1.5 w-56 p-2.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 space-y-1">
                <div className="text-xs font-bold text-slate-400 uppercase px-1.5 pb-1 border-b border-slate-800">
                  Chọn trường hiển thị
                </div>
                {OPTIONAL_COLUMNS.map((col) => (
                  <label
                    key={col.key}
                    className="flex items-center gap-2 px-1.5 py-1.5 rounded-lg hover:bg-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(visibleCols[col.key])}
                      onChange={() => toggleColumn(col.key)}
                      className="rounded accent-blue-500 cursor-pointer"
                    />
                    <span>{col.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <Button
            theme="dark"
            variant="primary"
            size="md"
            icon={Plus}
            onClick={onAddNewProduct}
          >
            Thêm sản phẩm
          </Button>
        </div>
      </div>

      {/* Full-width Table */}
      <div tabIndex={0} role="region" aria-label="Bảng quản lý sản phẩm" className="overflow-x-auto overflow-y-auto max-h-[68vh] scrollbar-thin">
        <table className="w-full text-left border-separate border-spacing-0 text-[13px]">
          <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-xs">
            <tr className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              <th className="py-3 px-4 border-b border-slate-800 whitespace-nowrap min-w-[260px]">Sản phẩm</th>
              {visibleCols.category && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap">Danh mục</th>}
              {visibleCols.brand && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap">Thương hiệu</th>}
              {visibleCols.skus && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-center">Biến thể</th>}
              {visibleCols.price && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-right">Giá bán</th>}
              {visibleCols.unit && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-center">ĐVT</th>}
              {visibleCols.costPrice && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-right">Giá vốn</th>}
              {visibleCols.slug && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap">Slug</th>}
              {visibleCols.serialManaged && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-center">Serial</th>}
              {visibleCols.rating && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-center">Đánh giá</th>}
              {visibleCols.updatedAt && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap">Cập nhật</th>}
              {visibleCols.status && <th className="py-3 px-3 border-b border-slate-800 whitespace-nowrap text-center">Trạng thái</th>}
              <th className="py-3 px-4 border-b border-slate-800 whitespace-nowrap text-right w-28">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {paginatedProducts.length === 0 ? (
              <tr>
                <td colSpan={visibleColCount}>
                  <EmptyState
                    theme="dark"
                    title="Không tìm thấy sản phẩm phù hợp"
                    description="Thử thay đổi từ khóa hoặc bộ lọc danh mục, trạng thái."
                  />
                </td>
              </tr>
            ) : (
              paginatedProducts.map((p) => {
                const isSelected = selectedProductId === p._id;
                const isActive = p.isActive !== false;
                const isExpanded = expandedProductIds.has(p._id);
                const skus = Array.isArray(p.skus) ? p.skus : [];
                const defaultSku = skus.find((s) => s.isDefault) || skus[0];
                const coverImg = p.images?.[0] || defaultSku?.images?.[0] || '';

                return (
                  <Fragment key={p._id}>
                    <tr
                      onClick={() => onSelectProduct(p)}
                      className={`transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-500/15'
                          : isActive
                          ? 'hover:bg-slate-800/50'
                          : 'opacity-70 hover:bg-slate-800/35'
                      }`}
                    >
                      {/* Product Info */}
                      <td className="py-3 px-4 border-b border-slate-800/70">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl border border-slate-700 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                            {coverImg ? (
                              <img src={coverImg} alt={p.name} className="w-full h-full object-contain p-0.5" />
                            ) : (
                              <span className="text-xs text-slate-500 font-bold">IMG</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-100 truncate max-w-[260px]" title={p.name}>{p.name}</p>
                            <p className="text-xs font-mono text-slate-400 mt-0.5 whitespace-nowrap">
                              Mặc định: <span className="text-slate-300">{defaultSku?.sku || p.skuCode || 'N/A'}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {visibleCols.category && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-slate-200 font-medium whitespace-nowrap">
                          {p.categoryName || p.category || '—'}
                        </td>
                      )}

                      {visibleCols.brand && (
                        <td className="py-3 px-3 border-b border-slate-800/70 whitespace-nowrap">
                          <Badge theme="dark" variant="neutral" size="sm">
                            {p.brand}
                          </Badge>
                        </td>
                      )}

                      {visibleCols.skus && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => toggleExpandRow(e, p._id)}
                            className={`inline-flex h-7 items-center gap-1 px-2.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                              isExpanded
                                ? 'bg-blue-600 text-white'
                                : 'bg-blue-500/15 text-blue-300 border border-blue-500/30 hover:bg-blue-500/25'
                            }`}
                          >
                            {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            <span>{skus.length} SKU</span>
                          </button>
                        </td>
                      )}

                      {visibleCols.price && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-right font-mono tabular-nums font-bold text-emerald-400 whitespace-nowrap">
                          {formatPriceRange(skus.length > 0 ? skus.map((s) => s.price) : [p.price])}
                        </td>
                      )}

                      {visibleCols.unit && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-center text-slate-300 font-medium whitespace-nowrap">
                          {p.unit || 'Cái'}
                        </td>
                      )}

                      {visibleCols.costPrice && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-right font-mono tabular-nums font-semibold text-amber-300 whitespace-nowrap">
                          {formatPriceRange(skus.map((s) => s.costPrice || 0))}
                        </td>
                      )}

                      {visibleCols.slug && (
                        <td className="py-3 px-3 border-b border-slate-800/70 font-mono text-xs text-slate-400 max-w-[160px] truncate" title={`/${p.slug}`}>
                          /{p.slug}
                        </td>
                      )}

                      {visibleCols.serialManaged && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-center whitespace-nowrap">
                          <Badge theme="dark" variant={p.isSerialManaged !== false ? 'info' : 'neutral'} size="sm">
                            {p.isSerialManaged !== false ? 'Theo Serial' : 'Số lượng'}
                          </Badge>
                        </td>
                      )}

                      {visibleCols.rating && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-center whitespace-nowrap tabular-nums">
                          <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                            <Star className="w-3.5 h-3.5 fill-amber-400" />
                            {Number(p.rating || 0).toFixed(1)} ({p.reviewsCount || 0})
                          </span>
                        </td>
                      )}

                      {visibleCols.updatedAt && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-slate-400 font-mono text-xs whitespace-nowrap">
                          {p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('vi-VN') : '—'}
                        </td>
                      )}

                      {visibleCols.status && (
                        <td className="py-3 px-3 border-b border-slate-800/70 text-center whitespace-nowrap">
                          <Badge theme="dark" variant={isActive ? 'success' : 'neutral'} size="sm" dot>
                            {isActive ? 'Đang bán' : 'Đã ẩn'}
                          </Badge>
                        </td>
                      )}

                      <td className="py-3 px-4 border-b border-slate-800/70 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            theme="dark"
                            variant="secondary"
                            size="iconSm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectProduct(p);
                            }}
                            title="Xem & Sửa sản phẩm"
                            aria-label={`Sửa ${p.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            theme="dark"
                            variant="secondary"
                            size="iconSm"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleActive(p._id, !isActive);
                            }}
                            title={isActive ? 'Tạm ẩn sản phẩm' : 'Kích hoạt hiển thị'}
                            aria-label={isActive ? `Ẩn ${p.name}` : `Hiện ${p.name}`}
                          >
                            {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </Button>
                        </div>
                      </td>
                    </tr>

                    {/* Expandable SKU Sub-rows */}
                    {isExpanded && skus.length > 0 && (
                      <tr className="bg-slate-950/75">
                        <td colSpan={visibleColCount} className="px-6 py-3 border-b border-slate-800">
                          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/80">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-800 text-slate-400 uppercase bg-slate-950/60">
                                  <th className="py-2.5 px-3 whitespace-nowrap">Mã SKU</th>
                                  <th className="py-2.5 px-3 whitespace-nowrap">Tổ hợp tùy chọn</th>
                                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Giá vốn</th>
                                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Giá bán</th>
                                  <th className="py-2.5 px-3 text-center whitespace-nowrap">Trạng thái</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/50">
                                {skus.map((s, sIdx) => {
                                  const optLabel =
                                    s.options && Object.keys(s.options).length > 0
                                      ? Object.entries(s.options)
                                          .map(([k, v]) => `${k}: ${v}`)
                                          .join(' • ')
                                      : 'Mặc định';

                                  return (
                                    <tr key={s._id || sIdx} className="hover:bg-slate-800/30">
                                      <td className="py-2.5 px-3 font-mono font-bold text-slate-200 whitespace-nowrap">
                                        {s.sku || s.code}
                                        {s.isDefault && (
                                          <Badge theme="dark" variant="info" size="sm" className="ml-2 font-sans">
                                            Tiêu chuẩn
                                          </Badge>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3 text-slate-300">{optLabel}</td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-300 whitespace-nowrap">
                                        {formatVnd(s.costPrice || 0)}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-emerald-400 whitespace-nowrap">
                                        {formatVnd(s.price || 0)}
                                      </td>
                                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                        <Badge
                                          theme="dark"
                                          variant={s.isActive !== false ? 'success' : 'neutral'}
                                          size="sm"
                                          dot
                                        >
                                          {s.isActive !== false ? 'Đang bán' : 'Ngừng bán'}
                                        </Badge>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {filteredProducts.length > 0 && (
        <DataTablePagination
          currentPage={safeCurrentPage}
          totalPages={safeTotalPages}
          totalItems={filteredProducts.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          variant="dark"
          itemName="sản phẩm"
        />
      )}
    </div>
  );
};

export default ProductManagementTable;
