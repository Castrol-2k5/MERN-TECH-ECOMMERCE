import { Plus } from 'lucide-react';

export default function TransferStockSummary({
  selectedSkuInv, maxSelectableQty, draftQty, setDraftQty,
  setDraftSerials, handleAddDraftItem, draftSerials, selectableSerials
}) {
  return (
    selectedSkuInv && (
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-slate-400 font-bold mb-1">
              Số lượng xuất chuyển (Khả dụng: <strong className="text-emerald-400">{maxSelectableQty}</strong>)
            </label>
            <input
              type="number"
              min="1"
              max={Math.max(1, maxSelectableQty)}
              value={draftQty}
              onChange={(e) => {
                const val = Math.max(1, Number(e.target.value) || 1);
                const capped = maxSelectableQty > 0 ? Math.min(maxSelectableQty, val) : val;
                setDraftQty(capped);
                setDraftSerials((prev) => prev.slice(0, capped));
              }}
              className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white font-bold"
            />
          </div>
          <button
            type="button"
            onClick={handleAddDraftItem}
            disabled={maxSelectableQty <= 0}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm vào phiếu</span>
          </button>
        </div>

        {selectedSkuInv.hasSerial && (
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-slate-400 font-bold">
              <span>Chọn Serial xuất kho ({draftSerials.length}/{draftQty}):</span>
              <span className="text-[10px] text-blue-400">
                {selectableSerials.length} Serial khả dụng
              </span>
            </div>

            {selectableSerials.length === 0 ? (
              <p className="text-[11px] text-amber-400">
                Không còn Serial IN_STOCK khả dụng cho SKU này.
              </p>
            ) : (
              <div className="max-h-32 overflow-y-auto space-y-1 pr-1 divide-y divide-slate-800/40">
                {selectableSerials.map((s) => {
                  const isChecked = draftSerials.includes(s.serialNumber);
                  return (
                    <label
                      key={s._id}
                      className="flex items-center justify-between py-1 px-1.5 cursor-pointer hover:bg-slate-800/60 rounded-lg text-slate-300 font-mono text-[11px]"
                    >
                      <span>{s.serialNumber}</span>
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            if (draftSerials.length < draftQty) {
                              setDraftSerials((prev) => [...prev, s.serialNumber]);
                            }
                          } else {
                            setDraftSerials((prev) => prev.filter((x) => x !== s.serialNumber));
                          }
                        }}
                        className="rounded-md text-blue-600 bg-slate-950 border-slate-700"
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    )
  );
}
