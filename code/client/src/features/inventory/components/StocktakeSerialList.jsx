import { CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';

export default function StocktakeSerialList({
  serialFilterTab, selectedStocktake, matchedSerials, buildGroupedSerials,
  stocktakeSearch, collapsedStocktakeSkus, setCollapsedStocktakeSkus, busy,
  handleScanAllForSku, handleToggleScanSerial
}) {
  return (
    (serialFilterTab === 'MISSING' || serialFilterTab === 'MATCHED') && (() => {
      const sourceList =
        serialFilterTab === 'MISSING'
          ? selectedStocktake.missingSerials || []
          : matchedSerials;
      const groups = buildGroupedSerials(sourceList, stocktakeSearch);
      const isEditable = selectedStocktake.status === 'IN_PROGRESS';

      if (groups.length === 0) {
        return (
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-500">
            {serialFilterTab === 'MISSING'
              ? 'Không có Serial nào bị thiếu (hoặc không khớp từ khóa tìm kiếm).'
              : 'Chưa có Serial nào được quét khớp.'}
          </div>
        );
      }

      return (
        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
          {groups.map((grp) => {
            const collapseKey = `${serialFilterTab}:${grp.skuKey}`;
            const isCollapsed = Boolean(collapsedStocktakeSkus[collapseKey]);
            return (
              <div
                key={grp.skuKey}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedStocktakeSkus((prev) => ({
                        ...prev,
                        [collapseKey]: !isCollapsed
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
                      <p className="text-xs font-bold text-white">{grp.productName}</p>
                      <p className="text-[10px] font-mono text-cyan-300">
                        {grp.sku} • {grp.serials.length} máy
                      </p>
                    </div>
                  </button>

                  {serialFilterTab === 'MISSING' && isEditable && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleScanAllForSku(grp.serials)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold text-[10px] cursor-pointer disabled:opacity-50"
                    >
                      Khớp đủ SKU này
                    </button>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pt-1.5 border-t border-slate-800/70">
                    {grp.serials.map((sn) => (
                      <button
                        key={sn}
                        type="button"
                        disabled={!isEditable || busy}
                        onClick={() =>
                          handleToggleScanSerial(sn, serialFilterTab === 'MATCHED')
                        }
                        title={
                          isEditable
                            ? serialFilterTab === 'MISSING'
                              ? 'Bấm để xác nhận đã thấy trên kệ'
                              : 'Bấm để bỏ tích (quét nhầm)'
                            : undefined
                        }
                        className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1 font-mono text-[11px] transition-colors ${
                          serialFilterTab === 'MATCHED'
                            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                            : 'bg-rose-950/30 border-rose-500/30 text-rose-200'
                        } ${isEditable ? 'cursor-pointer hover:brightness-125' : 'cursor-default'}`}
                      >
                        <span className="truncate">{sn}</span>
                        {serialFilterTab === 'MATCHED' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : isEditable ? (
                          <span className="text-[9px] text-rose-300/80 shrink-0">+ Khớp</span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      );
    })()
  );
}
