import MoneyInput from '../../../components/common/MoneyInput.jsx';
import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { X, AlertCircle } from 'lucide-react';

export default function PayVendorModal({
  payingVendor, setPayingVendor, modalError, handleRecordPayment,
  paymentForm, setPaymentForm, purchaseOrders
}) {
  return (
    payingVendor && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setPayingVendor(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white">Thanh toán công nợ: {payingVendor.name}</h3>
            <button type="button" onClick={() => setPayingVendor(null)} className="cursor-pointer">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {modalError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{modalError}</span>
            </div>
          )}

          <form onSubmit={handleRecordPayment} className="space-y-3 text-xs">
            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl flex justify-between">
              <span className="text-slate-400">Công nợ hiện tại:</span>
              <span className="font-mono font-bold text-rose-400">{formatVnd(payingVendor.outstandingDebt)}</span>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Gắn theo phiếu PO (tùy chọn)</label>
              <select
                value={paymentForm.purchaseOrderId}
                onChange={(e) => {
                  const poId = e.target.value;
                  if (!poId) {
                    setPaymentForm({
                      ...paymentForm,
                      purchaseOrderId: '',
                      amount: String(payingVendor.outstandingDebt || '')
                    });
                  } else {
                    const targetPo = purchaseOrders.find((p) => String(p._id) === String(poId));
                    const remaining = targetPo
                      ? Math.max(0, Number(targetPo.receivedTotalAmount || targetPo.totalAmount || 0) - Number(targetPo.paidAmount || 0))
                      : payingVendor.outstandingDebt;
                    setPaymentForm({
                      ...paymentForm,
                      purchaseOrderId: poId,
                      amount: String(remaining)
                    });
                  }
                }}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
              >
                <option value="">-- Thanh toán công nợ tổng (Tự động gạch nợ FIFO) --</option>
                {purchaseOrders
                  .filter(
                    (p) =>
                      String(p.vendorId?._id || p.vendorId) === String(payingVendor._id) &&
                      ['RECEIVED', 'PARTIALLY_RECEIVED'].includes(p.status) &&
                      p.paymentStatus !== 'PAID'
                  )
                  .map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.poCode} (Còn nợ {formatVnd(Math.max(0, Number(p.receivedTotalAmount || p.totalAmount) - Number(p.paidAmount || 0)))})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Số tiền thanh toán (VND) *</label>
              <MoneyInput
                min="1000"
                max={payingVendor.outstandingDebt}
                required
                value={paymentForm.amount}
                onValueChange={(raw) => setPaymentForm({ ...paymentForm, amount: raw })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono text-emerald-400"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Ghi chú ủy nhiệm chi</label>
              <input
                value={paymentForm.note}
                onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayingVendor(null)} className="px-4 py-1.5 bg-slate-800 rounded-xl cursor-pointer">
                Hủy
              </button>
              <button type="submit" className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold cursor-pointer">
                Xác nhận Thanh Toán
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
