import { Fragment, useMemo, useState } from 'react';
import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { Printer, Search, X, ChevronDown, ChevronUp, Hash, Package, History } from 'lucide-react';
import Modal from '../../../components/common/Modal.jsx';

function PurchaseDetailContent({ detailPo }) {
  const [tab, setTab] = useState('ITEMS'); // 'ITEMS' | 'PAYMENTS'
  const [query, setQuery] = useState('');
  const [expandedKeys, setExpandedKeys] = useState({});

  const items = useMemo(() => (Array.isArray(detailPo.items) ? detailPo.items : []), [detailPo.items]);
  const payments = useMemo(() => (Array.isArray(detailPo.payments) ? detailPo.payments : []), [detailPo.payments]);

  const totalOrdered = items.reduce((s, it) => s + Number(it.orderedQty || 0), 0);
  const totalReceived = items.reduce((s, it) => s + Number(it.receivedQty || 0), 0);
  const remainingDebt = Math.max(0, Number(detailPo.totalAmount || 0) - Number(detailPo.paidAmount || 0));
  const serialItemKeys = useMemo(
    () =>
      items
        .map((it, idx) => (Array.isArray(it.serials) && it.serials.length > 0 ? String(it.productSkuId || idx) : null))
        .filter(Boolean),
    [items]
  );
  const allExpanded = serialItemKeys.length > 0 && serialItemKeys.every((k) => expandedKeys[k]);

  const cleanQuery = query.trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!cleanQuery) return items.map((it, idx) => ({ it, idx, matchedSerial: false }));
    return items
      .map((it, idx) => {
        const nameMatch = it.productName?.toLowerCase().includes(cleanQuery);
        const skuMatch = it.sku?.toLowerCase().includes(cleanQuery);
        const serialMatch =
          Array.isArray(it.serials) && it.serials.some((sn) => String(sn).toLowerCase().includes(cleanQuery));
        if (!nameMatch && !skuMatch && !serialMatch) return null;
        return { it, idx, matchedSerial: serialMatch };
      })
      .filter(Boolean);
  }, [items, cleanQuery]);

  const toggleExpand = (key) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllSerials = () => {
    if (allExpanded) {
      setExpandedKeys({});
    } else {
      const next = {};
      serialItemKeys.forEach((k) => {
        next[k] = true;
      });
      setExpandedKeys(next);
    }
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 4-Tile KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-[11px] font-semibold text-slate-400">Số mặt hàng</div>
          <div className="text-base font-black font-mono text-white mt-0.5 tabular-nums">{items.length} SKU</div>
        </div>
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-[11px] font-semibold text-slate-400">Tiến độ nhận</div>
          <div
            className={`text-base font-black font-mono mt-0.5 tabular-nums ${
              totalOrdered > 0 && totalReceived >= totalOrdered ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {totalReceived} / {totalOrdered} sp
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-[11px] font-semibold text-slate-400">Tổng giá trị</div>
          <div className="text-base font-black font-mono text-cyan-300 mt-0.5 tabular-nums">
            {formatVnd(detailPo.totalAmount)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div className="text-[11px] font-semibold text-slate-400">Còn phải trả</div>
          <div
            className={`text-base font-black font-mono mt-0.5 tabular-nums ${
              remainingDebt > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatVnd(remainingDebt)}
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
            Đã trả: {formatVnd(detailPo.paidAmount)}
          </div>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setTab('ITEMS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'ITEMS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Danh sách mặt hàng ({items.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('PAYMENTS')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              tab === 'PAYMENTS' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử thanh toán ({payments.length})</span>
          </button>
        </div>

        {tab === 'ITEMS' && (
          <div className="flex items-center gap-2 flex-1 sm:flex-none justify-end">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên SP, mã SKU hoặc Serial..."
                className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {serialItemKeys.length > 0 && (
              <button
                type="button"
                onClick={toggleAllSerials}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 whitespace-nowrap cursor-pointer"
              >
                {allExpanded ? 'Thu gọn Serial' : 'Mở tất cả Serial'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Tab 1: Items Table with Collapsible Serial Chips */}
      {tab === 'ITEMS' ? (
        <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-x-auto overflow-y-auto scrollbar-thin max-h-[52vh]">
          <table className="w-full border-separate border-spacing-0 text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-900/95 backdrop-blur-sm text-slate-400 uppercase text-[11px] font-bold">
              <tr>
                <th className="border-b border-slate-800 py-2.5 px-3 text-center w-10">#</th>
                <th className="border-b border-slate-800 py-2.5 px-3">Sản phẩm &amp; SKU</th>
                <th className="border-b border-slate-800 py-2.5 px-3 text-center whitespace-nowrap">Đặt / Nhận</th>
                <th className="border-b border-slate-800 py-2.5 px-3 text-right whitespace-nowrap">Đơn giá</th>
                <th className="border-b border-slate-800 py-2.5 px-3 text-right whitespace-nowrap">Thành tiền</th>
                <th className="border-b border-slate-800 py-2.5 px-3 text-right whitespace-nowrap">Serial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 text-center text-slate-500">
                    Không tìm thấy mặt hàng hoặc mã Serial khớp từ khóa.
                  </td>
                </tr>
              ) : (
                filteredItems.map(({ it, idx, matchedSerial }) => {
                  const rowKey = String(it.productSkuId || idx);
                  const serials = Array.isArray(it.serials) ? it.serials : [];
                  const isExpanded = Boolean(expandedKeys[rowKey] || matchedSerial);
                  const qtyDone = Number(it.receivedQty || 0) >= Number(it.orderedQty || 0);

                  return (
                    <Fragment key={rowKey}>
                      <tr className="hover:bg-slate-900/60 transition-colors">
                        <td className="py-2.5 px-3 text-center font-mono text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 min-w-[220px]">
                          <div className="font-semibold text-slate-100 leading-snug">{it.productName}</div>
                          <div className="font-mono text-[11px] text-cyan-400 mt-0.5">{it.sku}</div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono whitespace-nowrap tabular-nums">
                          <span className={qtyDone ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                            {Number(it.receivedQty || 0)}
                          </span>
                          <span className="text-slate-500"> / {it.orderedQty}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-300 whitespace-nowrap tabular-nums">
                          {formatVnd(it.unitCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-white whitespace-nowrap tabular-nums">
                          {formatVnd(it.subtotal)}
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          {serials.length > 0 ? (
                            <button
                              type="button"
                              onClick={() => toggleExpand(rowKey)}
                              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap tabular-nums transition-colors ${
                                isExpanded
                                  ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                                  : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/35 text-emerald-300'
                              }`}
                            >
                              <Hash className="w-3 h-3 shrink-0" />
                              <span>{serials.length} Serial</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3 h-3 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3 h-3 shrink-0" />
                              )}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">Theo SL</span>
                          )}
                        </td>
                      </tr>
                      {isExpanded && serials.length > 0 && (
                        <tr className="bg-slate-900/70">
                          <td colSpan="6" className="px-4 py-2.5 border-t border-slate-800/60">
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <span className="text-[11px] font-semibold text-slate-400">
                                Danh sách mã Serial / IMEI ({serials.length})
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto scrollbar-thin pr-1">
                              {serials.map((sn) => {
                                const highlight = cleanQuery && String(sn).toLowerCase().includes(cleanQuery);
                                return (
                                  <span
                                    key={sn}
                                    className={`px-2 py-0.5 rounded border font-mono text-[11px] whitespace-nowrap ${
                                      highlight
                                        ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                                        : 'bg-slate-950 border-emerald-500/30 text-emerald-300'
                                    }`}
                                  >
                                    {sn}
                                  </span>
                                );
                              })}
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
      ) : (
        /* Tab 2: Payment History */
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs px-1">
            <span className="font-semibold text-slate-300">Giao dịch thanh toán công nợ</span>
            <span className="font-mono text-amber-300 tabular-nums">
              Đã trả: {formatVnd(detailPo.paidAmount)} / {formatVnd(detailPo.totalAmount)}
            </span>
          </div>
          {payments.length === 0 ? (
            <div className="p-6 bg-slate-950 border border-slate-800 rounded-xl text-slate-500 text-center">
              Chưa có giao dịch thanh toán nào cho phiếu này.
            </div>
          ) : (
            <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
              {payments.map((pm, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-white">{pm.note || 'Thanh toán công nợ'}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      {new Date(pm.paidAt).toLocaleString('vi-VN')} • {pm.paidByName || 'Quản trị viên HQ'}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 whitespace-nowrap tabular-nums">
                    +{formatVnd(pm.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function PurchaseDetailModal({ detailPo, setDetailPo, setPrintingPo }) {
  return (
    <Modal
      isOpen={Boolean(detailPo)}
      onClose={() => setDetailPo(null)}
      theme="dark"
      size="xl"
      title={detailPo ? `Chi tiết Phiếu Nhập ${detailPo.poCode}` : ''}
      subtitle={
        detailPo
          ? `NCC: ${detailPo.vendorId?.name || '--'} • Kho nhận: ${detailPo.warehouseBranchId?.branchCode || 'BR-HQ'} • Ngày tạo: ${new Date(detailPo.createdAt).toLocaleDateString('vi-VN')}`
          : ''
      }
      footer={
        detailPo && (
          <>
            <button
              type="button"
              onClick={() => {
                const target = detailPo;
                setDetailPo(null);
                setPrintingPo(target);
              }}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In Phiếu Nhập</span>
            </button>
            <button
              type="button"
              onClick={() => setDetailPo(null)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl cursor-pointer"
            >
              Đóng
            </button>
          </>
        )
      }
    >
      {detailPo && <PurchaseDetailContent key={detailPo._id} detailPo={detailPo} />}
    </Modal>
  );
}
