import { Barcode, X, AlertCircle } from 'lucide-react';

export default function DispatchTransferModal({
  dispatchTarget, setDispatchTarget, dispatchError, handleConfirmDispatch,
  getTransferItems, dispatchAvailableSerials, dispatchSerialInputs, parseSerialText,
  setDispatchSerialInputs, dispatchLoading
}) {
  return (
    dispatchTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDispatchTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto text-xs">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Barcode className="w-4 h-4 text-cyan-400" />
              <div>
                <h3 className="font-bold text-sm text-white">
                  Soạn hàng &amp; Quét xuất kho: {dispatchTarget.transferCode}
                </h3>
                <p className="text-[11px] text-slate-400">
                  Từ {dispatchTarget.sourceBranchId?.name || 'Kho nguồn'} → {dispatchTarget.destinationBranchId?.name || 'Kho đích'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDispatchTarget(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {dispatchError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/40 text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{dispatchError}</span>
            </div>
          )}

          <form onSubmit={handleConfirmDispatch} className="space-y-3">
            {getTransferItems(dispatchTarget).map((it) => {
              const skuKey = String(it.productSkuId);
              const availSerials = dispatchAvailableSerials[skuKey] || [];
              const currentText = dispatchSerialInputs[skuKey] || '';
              const entered = parseSerialText(currentText);
              const isExact = entered.length === Number(it.quantity);

              return (
                <div key={skuKey} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-white">{it.productName}</span>{' '}
                      <span className="font-mono text-cyan-400">({it.sku})</span>
                    </div>
                    <span className={`font-mono font-bold ${isExact ? 'text-emerald-400' : 'text-amber-300'}`}>
                      Đã quét {entered.length} / {it.quantity} máy
                    </span>
                  </div>

                  {availSerials.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[10px] text-slate-400">
                        Click chọn nhanh từ {availSerials.length} Serial sẵn sàng tại kho (hoặc quét/dán bên dưới):
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                        {availSerials.map((sn) => {
                          const selected = entered.includes(sn);
                          return (
                            <button
                              key={sn}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? entered.filter((x) => x !== sn)
                                  : entered.length < Number(it.quantity)
                                  ? [...entered, sn]
                                  : entered;
                                setDispatchSerialInputs((prev) => ({
                                  ...prev,
                                  [skuKey]: next.join('\n')
                                }));
                              }}
                              className={`px-2 py-0.5 rounded font-mono text-[10px] border cursor-pointer ${
                                selected
                                  ? 'bg-cyan-600 border-cyan-400 text-white font-bold'
                                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-cyan-500/60'
                              }`}
                            >
                              {sn}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={currentText}
                    onChange={(e) =>
                      setDispatchSerialInputs((prev) => ({
                        ...prev,
                        [skuKey]: e.target.value
                      }))
                    }
                    placeholder="Quét / dán mã Serial thực tế (mỗi mã 1 dòng) hoặc bỏ trống nếu là hàng số lượng"
                    className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-[11px] text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              );
            })}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDispatchTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={dispatchLoading}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {dispatchLoading ? 'Đang xuất kho...' : 'Xác nhận Quét Xuất (IN_TRANSIT)'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
