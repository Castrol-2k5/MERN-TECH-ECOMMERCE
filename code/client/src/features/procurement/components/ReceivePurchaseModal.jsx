import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { X, Barcode, Upload, AlertCircle, Wand2 } from 'lucide-react';

export default function ReceivePurchaseModal({
  receivingPo, setReceivingPo, modalError, handleConfirmReceivePo,
  serialInputs, parseSerialsFromText, setSerialInputs, handleUploadSerialFileForSku
}) {
  return (
    receivingPo && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setReceivingPo(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Barcode className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-sm text-white">Nhận hàng vào Kho HQ: {receivingPo.poCode}</h3>
            </div>
            <button type="button" onClick={() => setReceivingPo(null)} className="cursor-pointer">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {modalError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{modalError}</span>
            </div>
          )}

          <form onSubmit={handleConfirmReceivePo} className="space-y-3 text-xs">
            {(receivingPo.items || []).filter((item) => Number(item.receivedQty || 0) < Number(item.orderedQty || 0)).map((it) => {
              const key = String(it.productSkuId);
              const remainingQty = Math.max(0, Number(it.orderedQty || 0) - Number(it.receivedQty || 0));
              const inp = serialInputs[key] || { receivedQty: remainingQty, serialsText: '' };
              const enteredSerials = parseSerialsFromText(inp.serialsText);
              const targetQty = Math.max(1, Number(inp.receivedQty ?? remainingQty));
              const isExactCount = enteredSerials.length === targetQty;

              return (
                <div key={key} className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-white">{it.productName}</span>{' '}
                      <span className="font-mono text-cyan-400">({it.sku})</span>
                    </div>
                    <span className="text-amber-300 font-mono">Đã nhận {it.receivedQty || 0} / {it.orderedQty} • Còn {remainingQty} • {formatVnd(it.unitCost)}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-1">SL thực nhận</label>
                      <input
                        type="number"
                        min="1"
                        max={remainingQty}
                        value={inp.receivedQty}
                        onChange={(e) =>
                          setSerialInputs({
                            ...serialInputs,
                            [key]: { ...inp, receivedQty: e.target.value }
                          })
                        }
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg font-mono"
                      />
                    </div>
                    <div className="col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[10px] text-slate-400">
                          {it.isSerialManaged ? (
                            <>
                              Serial/IMEI:{' '}
                              <span className={`font-bold ${isExactCount ? 'text-emerald-400' : 'text-amber-300'}`}>
                                Đã nhập {enteredSerials.length} / {targetQty} mã
                              </span>
                            </>
                          ) : (
                            'Quản lý theo số lượng (không cần Serial)'
                          )}
                        </label>
                        {it.isSerialManaged && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const cleanPo = String(receivingPo.poCode || 'PO').replace(/[^A-Z0-9]/gi, '').slice(-6).toUpperCase();
                                const cleanSku = String(it.sku || 'SKU').replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase();
                                const demoList = Array.from({ length: targetQty }, (_, idx) =>
                                  `SN-${cleanPo}-${cleanSku}-${String(idx + 1).padStart(3, '0')}`
                                );
                                setSerialInputs({
                                  ...serialInputs,
                                  [key]: { ...inp, serialsText: demoList.join('\n') }
                                });
                              }}
                              className="px-2 py-0.5 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 rounded-md text-[10px] text-amber-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
                              title="Tự sinh mã Serial mẫu đúng số lượng để test nhanh"
                            >
                              <Wand2 className="w-3 h-3" />
                              <span>Sinh {targetQty} mã mẫu</span>
                            </button>
                            <label className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-md text-[10px] text-cyan-300 font-semibold inline-flex items-center gap-1 cursor-pointer">
                              <Upload className="w-3 h-3" />
                              <span>Nạp Excel/CSV</span>
                              <input
                                type="file"
                                accept=".xlsx,.xls,.csv,.txt"
                                className="hidden"
                                onChange={(e) => {
                                  handleUploadSerialFileForSku(key, e.target.files?.[0]);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>
                        )}
                      </div>
                      <textarea
                        rows={3}
                        disabled={!it.isSerialManaged}
                        value={inp.serialsText}
                        onChange={(e) =>
                          setSerialInputs({
                            ...serialInputs,
                            [key]: { ...inp, serialsText: e.target.value }
                          })
                        }
                        placeholder={it.isSerialManaged ? 'SN-001\nSN-002\nSN-003' : 'Không yêu cầu Serial'}
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg font-mono text-[11px]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReceivingPo(null)} className="px-4 py-1.5 bg-slate-800 rounded-xl cursor-pointer">
                Hủy
              </button>
              <button type="submit" className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold cursor-pointer">
                Xác nhận Nhập Kho HQ &amp; Cập Nhật Giá Vốn
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
