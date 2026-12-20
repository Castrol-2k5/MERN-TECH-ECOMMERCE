import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';

export default function ReceiveTransferItems({
  getTransferItems, selectedTransferForReceive, receiveSearch, collapsedReceiveSkus,
  scannedSerials, receivedQuantities, setCollapsedReceiveSkus, setScannedSerials,
  setReceivedQuantities, handleAddScannedSerial
}) {
  return (
    getTransferItems(selectedTransferForReceive)
      .filter((it) => {
        const kw = receiveSearch.trim().toLowerCase();
        if (!kw) return true;
        return (
          (it.productName || '').toLowerCase().includes(kw) ||
          (it.sku || '').toLowerCase().includes(kw) ||
          (it.serialNumbers || []).some((sn) => sn.toLowerCase().includes(kw))
        );
      })
      .map((it, idx) => {
        const hasSerials = Array.isArray(it.serialNumbers) && it.serialNumbers.length > 0;
        const skuKey = String(it.productSkuId);
        const isCollapsed = Boolean(collapsedReceiveSkus[skuKey]);
        const itemScannedCount = hasSerials
          ? it.serialNumbers.filter((sn) => scannedSerials.includes(sn)).length
          : 0;
        const currentQty = receivedQuantities[skuKey] ?? Number(it.quantity || 0);
        const isShort = hasSerials
          ? itemScannedCount < Number(it.quantity || 0)
          : Number(currentQty) < Number(it.quantity || 0);

        return (
          <div
            key={it._id || idx}
            className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setCollapsedReceiveSkus((prev) => ({
                    ...prev,
                    [skuKey]: !isCollapsed
                  }))
                }
                className="flex items-center gap-2 text-left cursor-pointer"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div>
                  <p className="text-white font-bold">{it.productName}</p>
                  <p className="text-[10px] font-mono text-cyan-300">{it.sku}</p>
                </div>
              </button>

              <div className="flex items-center gap-2">
                {isShort && (
                  <button
                    type="button"
                    onClick={() => {
                      if (hasSerials) {
                        setScannedSerials((prev) =>
                          Array.from(new Set([...prev, ...it.serialNumbers]))
                        );
                      } else {
                        setReceivedQuantities((prev) => ({
                          ...prev,
                          [skuKey]: Number(it.quantity || 0)
                        }));
                      }
                    }}
                    className="px-2 py-0.5 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/40 text-blue-300 font-bold text-[10px] cursor-pointer"
                  >
                    Nhận đủ dòng này
                  </button>
                )}
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                    isShort
                      ? 'bg-amber-950/70 border-amber-500/40 text-amber-300'
                      : 'bg-emerald-950/70 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  {hasSerials
                    ? `Serial: ${itemScannedCount}/${it.quantity}`
                    : `Thực nhận: ${currentQty}/${it.quantity}`}
                </span>
              </div>
            </div>

            {!isCollapsed &&
              (hasSerials ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto pr-1 pt-1 border-t border-slate-800/80">
                  {it.serialNumbers.map((sn) => {
                    const isScanned = scannedSerials.includes(sn);
                    return (
                      <div
                        key={sn}
                        onClick={() => {
                          if (isScanned) {
                            setScannedSerials((prev) => prev.filter((x) => x !== sn));
                          } else {
                            handleAddScannedSerial(sn);
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-1 font-mono text-[11px] cursor-pointer transition-colors ${
                          isScanned
                            ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-300 font-bold'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span className="truncate">{sn}</span>
                        {isScanned && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3 pt-1.5 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-400">
                    Số lượng thực nhận (Xuất: <strong className="text-white">{it.quantity}</strong>):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setReceivedQuantities((prev) => ({
                          ...prev,
                          [skuKey]: Math.max(0, Number(currentQty) - 1)
                        }))
                      }
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={Number(it.quantity || 0)}
                      value={currentQty}
                      onChange={(e) => {
                        const parsed = Math.max(
                          0,
                          Math.min(Number(it.quantity || 0), Number(e.target.value || 0))
                        );
                        setReceivedQuantities((prev) => ({ ...prev, [skuKey]: parsed }));
                      }}
                      className="w-16 p-1.5 text-center rounded-lg bg-slate-900 border border-slate-700 text-white font-bold text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setReceivedQuantities((prev) => ({
                          ...prev,
                          [skuKey]: Math.min(Number(it.quantity || 0), Number(currentQty) + 1)
                        }))
                      }
                      className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
          </div>
        );
      })
  );
}
