import { ChevronDown, ChevronRight } from 'lucide-react';

export default function RmaHistoryRows({
  rmaHistory, expandedRmaId, setExpandedRmaId, isManagerOrAdmin,
  busy, setCompleteRmaTarget, setRmaResolutionType, setRmaResolutionNote
}) {
  return (
    rmaHistory.map((r) => {
      const isExpanded = expandedRmaId === r._id;
      const isCompleted = r.status === 'COMPLETED';
      return (
        <div
          key={r._id}
          className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden"
        >
          <div
            onClick={() => setExpandedRmaId(isExpanded ? null : r._id)}
            className="p-2.5 space-y-1 cursor-pointer hover:bg-slate-900/70 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <span className="font-mono font-bold text-cyan-400 truncate">{r.rmaCode}</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                  isCompleted
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {isCompleted ? 'Đã hoàn tất' : 'Đang xử lý RMA'}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="truncate">{r.destinationName}</span>
              <span className="text-slate-400 shrink-0 ml-2">{r.items?.length || 0} máy</span>
            </div>
          </div>

          {isExpanded && (
            <div className="p-3 border-t border-slate-800 bg-slate-900/50 space-y-2 text-[11px]">
              <div className="space-y-0.5 text-slate-300">
                <p>
                  Hình thức:{' '}
                  <strong className="text-white">
                    {r.destinationType === 'BRAND_SERVICE'
                      ? 'Trung tâm Bảo hành Hãng'
                      : 'Kho Tổng HQ'}
                  </strong>
                </p>
                {r.trackingNumber && (
                  <p>
                    Mã vận đơn:{' '}
                    <span className="font-mono text-cyan-300">{r.trackingNumber}</span>
                  </p>
                )}
                <p>
                  Ngày xuất:{' '}
                  <span className="text-slate-200">
                    {new Date(r.shippedAt || r.createdAt).toLocaleString('vi-VN')}
                  </span>
                </p>
                <p>
                  Người lập: <span className="text-slate-200">{r.createdBy?.fullName || '—'}</span>
                </p>
                <p className="text-slate-400 italic">Lý do: {r.reason}</p>
              </div>

              <div className="space-y-1 pt-1 border-t border-slate-800">
                <p className="font-bold text-slate-400 text-[10px] uppercase">
                  Danh sách máy trong lô ({r.items?.length || 0}):
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {(r.items || []).map((it, idx) => (
                    <div
                      key={idx}
                      className="px-2 py-1 rounded bg-slate-950 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-rose-300 truncate">
                          {it.serialNumber}
                        </p>
                        <p className="text-slate-300 truncate text-[10px]">{it.productName}</p>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {it.sku}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {isCompleted ? (
                <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-200 space-y-0.5">
                  <p className="font-bold text-emerald-300">
                    {r.resolutionType === 'RETURNED_TO_STOCK'
                      ? 'Đã sửa xong & Hoàn về kho bán (IN_STOCK)'
                      : 'Đã thu hồi / Bồi hoàn (Đóng lô)'}
                  </p>
                  {r.resolutionNote && <p>Ghi chú: {r.resolutionNote}</p>}
                </div>
              ) : (
                isManagerOrAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setCompleteRmaTarget(r);
                      setRmaResolutionType('RETURNED_TO_STOCK');
                      setRmaResolutionNote('');
                    }}
                    className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                  >
                    Xác nhận Hoàn tất RMA
                  </button>
                )
              )}
            </div>
          )}
        </div>
      );
    })
  );
}
