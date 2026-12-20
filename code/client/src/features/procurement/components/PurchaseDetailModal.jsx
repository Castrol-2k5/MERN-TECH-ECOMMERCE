import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { X, Printer } from 'lucide-react';

export default function PurchaseDetailModal({
  detailPo, setDetailPo, setPrintingPo
}) {
  return (
    detailPo && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDetailPo(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-white">Chi tiết Phiếu Nhập {detailPo.poCode}</h3>
              <p className="text-[11px] text-slate-400">
                NCC: {detailPo.vendorId?.name || '--'} • Kho: {detailPo.warehouseBranchId?.branchCode || 'BR-HQ'}
              </p>
            </div>
            <button type="button" onClick={() => setDetailPo(null)} className="cursor-pointer">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-slate-200">Danh sách mặt hàng</div>
            {(detailPo.items || []).map((it, idx) => (
              <div key={it.productSkuId || idx} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                <div className="flex justify-between">
                  <span className="font-bold text-white">
                    {it.productName} <span className="font-mono text-cyan-400">({it.sku})</span>
                  </span>
                  <span className="font-mono font-bold">{formatVnd(it.subtotal)}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Đặt: {it.orderedQty} • Thực nhận: {Number(it.receivedQty || 0)} • Đơn giá: {formatVnd(it.unitCost)}
                </div>
                {Array.isArray(it.serials) && it.serials.length > 0 && (
                  <div className="text-[10px] font-mono text-emerald-300 break-all">
                    Serial ({it.serials.length}): {it.serials.join(', ')}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">Lịch sử thanh toán công nợ</span>
              <span className="font-mono text-amber-300">
                Đã trả: {formatVnd(detailPo.paidAmount)} / {formatVnd(detailPo.totalAmount)}
              </span>
            </div>
            {(!detailPo.payments || detailPo.payments.length === 0) ? (
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-500 text-center">
                Chưa có giao dịch thanh toán nào cho phiếu này.
              </div>
            ) : (
              <div className="divide-y divide-slate-800 bg-slate-950 border border-slate-800 rounded-xl">
                {detailPo.payments.map((pm, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">{pm.note || 'Thanh toán công nợ'}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(pm.paidAt).toLocaleString('vi-VN')} • {pm.paidByName || 'Quản trị viên HQ'}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">+{formatVnd(pm.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                const target = detailPo;
                setDetailPo(null);
                setPrintingPo(target);
              }}
              className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In Phiếu Nhập</span>
            </button>
            <button type="button" onClick={() => setDetailPo(null)} className="px-4 py-1.5 bg-slate-800 rounded-xl cursor-pointer">
              Đóng
            </button>
          </div>
        </div>
      </div>
    )
  );
}
