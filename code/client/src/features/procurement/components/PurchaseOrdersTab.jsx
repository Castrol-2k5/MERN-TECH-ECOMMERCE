import { PO_STATUS_BADGES, PAYMENT_BADGES } from '../../../utils/statusBadges.js';
import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { CheckCircle2, Printer, Ban } from 'lucide-react';

export default function PurchaseOrdersTab({
  activeTab, filteredPurchaseOrders, setDetailPo, getPoDueBadge,
  openReceiveModal, setConfirmCancelPo, setPrintingPo
}) {
  return (
    activeTab === 'PO' && (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead>
            <tr className="bg-slate-950/90 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Mã PO</th>
              <th className="py-3 px-4">Nhà cung cấp / Kho</th>
              <th className="py-3 px-4">Danh sách hàng</th>
              <th className="py-3 px-4 text-right">Tổng tiền</th>
              <th className="py-3 px-4">Trạng thái</th>
              <th className="py-3 px-4">Thanh toán</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredPurchaseOrders.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-500">
                  Không có phiếu nhập kho HQ nào phù hợp.
                </td>
              </tr>
            ) : (
              filteredPurchaseOrders.map((po) => (
                <tr
                  key={po._id}
                  onClick={() => setDetailPo(po)}
                  className="hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-bold text-cyan-400">
                    <div>{po.poCode}</div>
                    <div className="text-[10px] text-slate-400 font-sans">
                      {new Date(po.createdAt).toLocaleDateString('vi-VN')}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-white">{po.vendorId?.name || '--'}</div>
                    <div className="text-[10px] text-slate-400">
                      Kho nhận: {po.warehouseBranchId?.branchCode || 'BR-HQ'}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {(po.items || []).map((it) => (
                      <div key={it.productSkuId} className="text-[11px]">
                        <span className="font-mono text-cyan-300">{it.sku}</span> • SL:{' '}
                        <strong>{Number(it.receivedQty || 0)} / {it.orderedQty} đã nhận</strong> @{' '}
                        {formatVnd(it.unitCost)}
                      </div>
                    ))}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-white">
                    {formatVnd(po.totalAmount)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${PO_STATUS_BADGES[po.status] || ''}`}>
                      {po.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 space-y-1">
                    <div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${PAYMENT_BADGES[po.paymentStatus] || ''}`}>
                        {po.paymentStatus} ({formatVnd(po.paidAmount)}/{formatVnd(po.totalAmount)})
                      </span>
                    </div>
                    {(() => {
                      const due = getPoDueBadge(po);
                      return due ? (
                        <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold ${due.cls}`}>
                          {due.text}
                        </span>
                      ) : null;
                    })()}
                  </td>
                  <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5 flex-wrap">
                      {['DRAFT', 'ORDERED', 'PARTIALLY_RECEIVED'].includes(po.status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => openReceiveModal(po)}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{po.status === 'PARTIALLY_RECEIVED' ? 'Nhận tiếp' : 'Nhận hàng'}</span>
                          </button>
                          {po.status !== 'PARTIALLY_RECEIVED' && <button
                            type="button"
                            onClick={() => setConfirmCancelPo(po)}
                            className="px-2 py-1.5 bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 text-rose-300 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            title="Hủy phiếu nhập"
                          >
                            <Ban className="w-3 h-3" />
                            <span>Hủy</span>
                          </button>}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setPrintingPo(po)}
                        className="p-1.5 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-lg cursor-pointer"
                        title="In Phiếu Nhập Kho"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )
  );
}
