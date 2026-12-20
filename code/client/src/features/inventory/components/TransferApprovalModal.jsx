import { CheckCircle2, X, Truck } from 'lucide-react';

export default function TransferApprovalModal({
  approveTarget, setApproveTarget, handleConfirmApprove, approveLoadingSerials,
  products, approveAvailableSerials, approveSelectedSerials, setApproveSelectedSerials,
  approveNote, setApproveNote, busy
}) {
  return (
    approveTarget && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setApproveTarget(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 shadow-2xl text-xs space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-400" />
              <span>Duyệt &amp; Xuất chuyển kho ({approveTarget.requestCode})</span>
            </h2>
            <button
              type="button"
              onClick={() => setApproveTarget(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 space-y-1">
            <p>
              Từ kho: <strong className="text-white">{approveTarget.sourceBranchId?.name}</strong> → Đến:{' '}
              <strong className="text-cyan-300">{approveTarget.requestingBranchId?.name}</strong>
            </p>
            <p className="text-slate-400">
              Xác nhận duyệt sẽ tự động trừ tồn kho nguồn, chuyển Serial sang <strong>TRANSIT</strong> và sinh phiếu Điều chuyển kho ngay.
            </p>
          </div>

          <form onSubmit={handleConfirmApprove} className="space-y-3">
            {approveLoadingSerials ? (
              <div className="py-6 text-center text-slate-400">Đang kiểm tra tồn Serial tại kho nguồn...</div>
            ) : (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {(approveTarget.items || []).map((it) => {
                  const skuId = String(it.productSkuId);
                  const prodFromList = products.find(
                    (p) => String(p._id) === String(it.productId?._id || it.productId)
                  );
                  const isSerialManaged =
                    typeof it.productId?.isSerialManaged === 'boolean'
                      ? it.productId.isSerialManaged
                      : Boolean(prodFromList?.isSerialManaged);
                  const availableList = approveAvailableSerials[skuId] || [];
                  const selectedList = approveSelectedSerials[skuId] || [];

                  return (
                    <div key={skuId} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-white">{it.productName}</p>
                          <p className="font-mono text-[10px] text-cyan-300">
                            {it.sku} • Cần xuất: {it.quantity}
                          </p>
                        </div>
                        {isSerialManaged ? (
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                              selectedList.length === Number(it.quantity)
                                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                            }`}
                          >
                            Đã chọn: {selectedList.length}/{it.quantity} Serial
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-indigo-950/60 border border-indigo-500/40 text-indigo-300">
                            Xuất theo số lượng ({it.quantity})
                          </span>
                        )}
                      </div>

                      {isSerialManaged && (
                        availableList.length === 0 ? (
                          <p className="text-rose-400 text-[11px]">
                            Kho nguồn hiện không còn Serial IN_STOCK nào cho SKU này.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-32 overflow-y-auto pt-1 border-t border-slate-800/70">
                            {availableList.map((s) => {
                              const picked = selectedList.includes(s.serialNumber);
                              return (
                                <button
                                  key={s.serialNumber}
                                  type="button"
                                  onClick={() => {
                                    setApproveSelectedSerials((prev) => {
                                      const cur = prev[skuId] || [];
                                      if (cur.includes(s.serialNumber)) {
                                        return {
                                          ...prev,
                                          [skuId]: cur.filter((x) => x !== s.serialNumber)
                                        };
                                      }
                                      if (cur.length >= Number(it.quantity)) return prev;
                                      return { ...prev, [skuId]: [...cur, s.serialNumber] };
                                    });
                                  }}
                                  className={`px-2 py-1.5 rounded-lg border font-mono text-[10px] flex items-center justify-between gap-1 cursor-pointer ${
                                    picked
                                      ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300 font-bold'
                                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                                  }`}
                                >
                                  <span className="truncate">{s.serialNumber}</span>
                                  {picked && <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div>
              <label className="block text-slate-400 font-bold mb-1">Ghi chú duyệt cấp hàng:</label>
              <input
                type="text"
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={busy || approveLoadingSerials}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang xuất chuyển kho...' : 'Xác nhận Duyệt & Xuất chuyển kho'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
