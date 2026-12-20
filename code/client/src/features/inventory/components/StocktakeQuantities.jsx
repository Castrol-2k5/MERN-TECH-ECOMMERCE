export default function StocktakeQuantities({
  selectedStocktake, busy, setDraftQuantityCounts, handleSaveQuantityCounts,
  draftQuantityCounts
}) {
  return (
    (selectedStocktake.quantityItems || []).length === 0 ? (
      <div className="p-8 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-500">
        Chi nhánh không có mặt hàng quản lý theo số lượng nào trong phiên snapshot này.
      </div>
    ) : (
      <>
        {selectedStocktake.status === 'IN_PROGRESS' && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Nhập số lượng thực đếm trên kệ cho từng sản phẩm không quản lý Serial:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const allMatch = {};
                  (selectedStocktake.quantityItems || []).forEach((it) => {
                    allMatch[String(it.productSkuId)] = Number(it.expectedQuantity || 0);
                  });
                  setDraftQuantityCounts(allMatch);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
              >
                Khớp đủ tất cả
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleSaveQuantityCounts(draftQuantityCounts)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
              >
                Lưu số liệu kiểm đếm
              </button>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950/70 max-h-80 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Sản phẩm &amp; SKU</th>
                <th className="py-2.5 px-3 text-center">Tồn hệ thống</th>
                <th className="py-2.5 px-3 text-center">Thực đếm</th>
                <th className="py-2.5 px-3 text-center">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(selectedStocktake.quantityItems || []).map((qItem) => {
                const skuKey = String(qItem.productSkuId);
                const expectedQty = Number(qItem.expectedQuantity || 0);
                const countedQty =
                  selectedStocktake.status === 'IN_PROGRESS'
                    ? Number(draftQuantityCounts[skuKey] ?? qItem.countedQuantity ?? 0)
                    : Number(qItem.countedQuantity || 0);
                const variance = countedQty - expectedQty;

                return (
                  <tr key={skuKey}>
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-white">{qItem.productName}</p>
                      <p className="font-mono text-[10px] text-cyan-300">{qItem.sku}</p>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-200">
                      {expectedQty}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {selectedStocktake.status === 'IN_PROGRESS' ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setDraftQuantityCounts((prev) => ({
                                ...prev,
                                [skuKey]: Math.max(0, countedQty - 1)
                              }))
                            }
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={countedQty}
                            onChange={(e) =>
                              setDraftQuantityCounts((prev) => ({
                                ...prev,
                                [skuKey]: Math.max(0, Number(e.target.value || 0))
                              }))
                            }
                            className="w-14 p-1 text-center rounded bg-slate-900 border border-slate-700 text-white font-mono font-bold text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setDraftQuantityCounts((prev) => ({
                                ...prev,
                                [skuKey]: countedQty + 1
                              }))
                            }
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <span className="font-mono font-bold text-white">{countedQty}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold">
                      <span
                        className={
                          variance === 0
                            ? 'text-emerald-400'
                            : variance < 0
                            ? 'text-rose-400'
                            : 'text-amber-300'
                        }
                      >
                        {variance > 0 ? `+${variance}` : variance}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    )
  );
}
