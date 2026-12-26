import { PO_STATUS_BADGES, PAYMENT_BADGES } from '../../../utils/statusBadges.js';
import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { CheckCircle2, Printer, Ban, Eye } from 'lucide-react';
import { EmptyState } from '../../../components/common/index.js';

const PO_STATUS_LABELS = {
  DRAFT: 'Bản nháp',
  ORDERED: 'Chờ nhận hàng',
  PARTIALLY_RECEIVED: 'Nhận một phần',
  RECEIVED: 'Đã nhập kho',
  CANCELLED: 'Đã hủy'
};

const PO_PAYMENT_LABELS = {
  UNPAID: 'Chưa thanh toán',
  PARTIAL: 'Trả một phần',
  PAID: 'Đã thanh toán'
};

export default function PurchaseOrdersTab({
  activeTab, filteredPurchaseOrders, setDetailPo, getPoDueBadge,
  openReceiveModal, setConfirmCancelPo, setPrintingPo
}) {
  return (
    activeTab === 'PO' && (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
            <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
              <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Mã PO</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Nhà cung cấp / Kho</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Tóm tắt hàng hóa</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Tổng tiền</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Trạng thái</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Thanh toán</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredPurchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-4">
                    <EmptyState
                      title="Không có phiếu nhập kho HQ"
                      description="Chưa có phiếu nhập kho HQ nào phù hợp với bộ lọc."
                      theme="dark"
                    />
                  </td>
                </tr>
              ) : (
                filteredPurchaseOrders.map((po) => {
                  const items = Array.isArray(po.items) ? po.items : [];
                  const skuCount = items.length;
                  const totalOrdered = items.reduce((sum, it) => sum + Number(it.orderedQty || 0), 0);
                  const totalReceived = items.reduce((sum, it) => sum + Number(it.receivedQty || 0), 0);
                  const progressPct = totalOrdered > 0 ? Math.min(100, Math.round((totalReceived / totalOrdered) * 100)) : 0;
                  const isComplete = totalOrdered > 0 && totalReceived >= totalOrdered;
                  const previewItems = items.slice(0, 2);
                  const hiddenCount = Math.max(0, skuCount - previewItems.length);
                  const previewText = previewItems
                    .map((it) => `${it.sku} (${Number(it.receivedQty || 0)}/${it.orderedQty})`)
                    .join(', ');
                  const due = getPoDueBadge(po);

                  return (
                    <tr
                      key={po._id}
                      onClick={() => setDetailPo(po)}
                      className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-cyan-400 whitespace-nowrap tabular-nums">
                        <div>{po.poCode}</div>
                        <div className="text-[11px] text-slate-400 font-sans font-normal">
                          {new Date(po.createdAt).toLocaleDateString('vi-VN')}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-white truncate max-w-[200px]" title={po.vendorId?.name || '--'}>
                          {po.vendorId?.name || '--'}
                        </div>
                        <div className="text-[11px] text-slate-400 whitespace-nowrap">
                          Kho nhận: {po.warehouseBranchId?.branchCode || 'BR-HQ'}
                        </div>
                      </td>

                      <td className="py-3 px-4 min-w-[260px] max-w-[360px]">
                        {skuCount === 0 ? (
                          <span className="text-slate-500 italic">Không có mặt hàng</span>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-2 whitespace-nowrap tabular-nums">
                              <div className="flex items-center gap-1.5 text-xs">
                                <span className="font-semibold text-slate-100">{skuCount} SKU</span>
                                <span className="text-slate-600">•</span>
                                <span className="text-slate-300">
                                  Nhận{' '}
                                  <strong className={isComplete ? 'text-emerald-400' : 'text-amber-300'}>
                                    {totalReceived}/{totalOrdered}
                                  </strong>{' '}
                                  sp
                                </span>
                              </div>
                              <div
                                className="w-14 h-1.5 rounded-full bg-slate-800 overflow-hidden shrink-0"
                                title={`Tiến độ nhập kho: ${progressPct}%`}
                              >
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    isComplete ? 'bg-emerald-500' : progressPct > 0 ? 'bg-amber-400' : 'bg-slate-600'
                                  }`}
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1 min-w-0">
                              <span
                                title={previewText}
                                className="truncate text-[11px] font-mono text-cyan-300/90 tabular-nums"
                              >
                                {previewText}
                              </span>
                              {hiddenCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-blue-500/15 border border-blue-500/35 text-blue-300 text-[11px] font-bold leading-none whitespace-nowrap shrink-0 tabular-nums">
                                  +{hiddenCount} SKU
                                </span>
                              )}
                            </div>
                          </>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono font-bold text-white whitespace-nowrap tabular-nums">
                        {formatVnd(po.totalAmount)}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-bold whitespace-nowrap ${PO_STATUS_BADGES[po.status] || ''}`}>
                          {PO_STATUS_LABELS[po.status] || po.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${PAYMENT_BADGES[po.paymentStatus] || ''}`}>
                            {PO_PAYMENT_LABELS[po.paymentStatus] || po.paymentStatus}
                          </span>
                          {due && (
                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[11px] font-semibold whitespace-nowrap ${due.cls}`}>
                              {due.text}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-1">
                          {formatVnd(po.paidAmount)} / {formatVnd(po.totalAmount)}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED'].includes(po.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openReceiveModal(po)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{po.status === 'PARTIALLY_RECEIVED' ? 'Nhận tiếp' : 'Nhận hàng'}</span>
                              </button>
                              {po.status !== 'PARTIALLY_RECEIVED' && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelPo(po)}
                                  className="px-2 py-1.5 bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 text-rose-300 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="Hủy phiếu nhập"
                                >
                                  <Ban className="w-3 h-3" />
                                  <span>Hủy</span>
                                </button>
                              )}
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailPo(po)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg cursor-pointer shrink-0"
                            title="Xem chi tiết phiếu nhập"
                            aria-label={`Xem chi tiết ${po.poCode}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPrintingPo(po)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg cursor-pointer shrink-0"
                            title="In Phiếu Nhập Kho"
                            aria-label={`In ${po.poCode}`}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  );
}
