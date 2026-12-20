import { X, XCircle } from 'lucide-react';

export default function CancelOrderModal({
  cancelTargetOrder, setCancelTargetOrder, handleConfirmCancelOrder, setCancelReason,
  cancelReason, actionLoading
}) {
  return (
    cancelTargetOrder && (
      <div
        onClick={() => setCancelTargetOrder(null)}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <form
          onSubmit={handleConfirmCancelOrder}
          onClick={(e) => e.stopPropagation()}
          className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-rose-400" />
                Hủy đơn &amp; Hoàn kho ({cancelTargetOrder.orderCode})
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tồn kho &amp; Serial giữ chỗ của đơn sẽ tự động hoàn về IN_STOCK.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCancelTargetOrder(null)}
              className="p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 block">Chọn nhanh lý do:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Khách quá hạn giữ hàng không đến nhận (No-show)',
                'Khách liên hệ báo hủy đơn trước khi giao',
                'Sản phẩm hết hàng đột xuất tại chi nhánh'
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCancelReason(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] border border-slate-700 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">Lý do hủy đơn:</label>
            <textarea
              rows={3}
              required
              minLength={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTargetOrder(null)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={actionLoading}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50"
            >
              {actionLoading ? 'Đang hủy...' : 'Xác nhận hủy & hoàn kho'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
