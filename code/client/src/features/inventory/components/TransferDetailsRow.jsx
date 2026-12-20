import { AlertTriangle, ShieldCheck } from 'lucide-react';

export default function TransferDetailsRow({
  isExpanded, item, transferItems, expandedSerialKeys,
  setExpandedSerialKeys, canResolveDiscrepancy, setResolveTarget, setResolutionNote,
  setResolveError
}) {
  return (
    isExpanded && (
      <tr className="bg-slate-950/75">
        <td colSpan={8} className="p-4 border-t border-slate-800/80">
          <div className="space-y-3">
            {/* Header Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <p className="text-slate-400 font-bold uppercase text-[10px]">
                  Thông tin vận chuyển
                </p>
                <p className="text-slate-200">
                  Đơn vị: <span className="font-semibold text-white">{item.carrierInfo?.carrierName || 'Vận chuyển nội bộ TechOne'}</span>
                </p>
                {(item.carrierInfo?.driverName || item.carrierInfo?.driverPhone) && (
                  <p className="text-slate-300">
                    Tài xế: {item.carrierInfo?.driverName || '—'} {item.carrierInfo?.driverPhone ? `(${item.carrierInfo.driverPhone})` : ''}
                  </p>
                )}
                {item.carrierInfo?.trackingNumber && (
                  <p className="text-slate-300 font-mono">
                    Mã vận đơn: {item.carrierInfo.trackingNumber}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <p className="text-slate-400 font-bold uppercase text-[10px]">
                  Nhân sự &amp; Thời gian
                </p>
                <p className="text-slate-200">
                  Người tạo: <span className="font-semibold text-white">{item.createdById?.fullName || item.createdById?.email || '—'}</span>
                </p>
                {item.receivedById && (
                  <p className="text-slate-300">
                    Người nhận: <span className="text-emerald-300 font-semibold">{item.receivedById?.fullName || item.receivedById?.email}</span>
                    {item.receivedAt ? ` (${new Date(item.receivedAt).toLocaleString('vi-VN')})` : ''}
                  </p>
                )}
                {item.cancelledById && (
                  <p className="text-slate-300">
                    Người hủy: <span className="text-rose-300 font-semibold">{item.cancelledById?.fullName || item.cancelledById?.email}</span>
                    {item.cancelledAt ? ` (${new Date(item.cancelledAt).toLocaleString('vi-VN')})` : ''}
                  </p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                <p className="text-slate-400 font-bold uppercase text-[10px]">
                  Ghi chú phiếu
                </p>
                <p className="text-slate-200">
                  {item.notes || 'Không có ghi chú.'}
                </p>
                {item.status === 'CANCELLED' && item.cancelReason && (
                  <p className="text-rose-300 font-semibold pt-1">
                    Lý do hủy: {item.cancelReason}
                  </p>
                )}
              </div>
            </div>

            {/* Items Breakdown */}
            <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/70">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Sản phẩm &amp; SKU</th>
                    <th className="py-2 px-3 text-center">Số lượng xuất</th>
                    {item.status === 'COMPLETED' && (
                      <th className="py-2 px-3 text-center">Số lượng thực nhận</th>
                    )}
                    <th className="py-2 px-3">Chi tiết Serial / Kiểm đếm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {transferItems.map((line, lineIdx) => {
                    const exportedSerials = line.serialNumbers || [];
                    const receivedSerials = line.receivedSerials || [];
                    const receivedQty = item.status === 'COMPLETED'
                      ? (typeof line.receivedQuantity === 'number' ? line.receivedQuantity : line.quantity)
                      : null;
                    const isLineShort = item.status === 'COMPLETED' && receivedQty < line.quantity;

                    return (
                      <tr key={line._id || lineIdx}>
                        <td className="py-2.5 px-3">
                          <p className="font-bold text-white">{line.productName}</p>
                          <p className="font-mono text-[10px] text-cyan-300">{line.sku}</p>
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-200">
                          {line.quantity}
                        </td>
                        {item.status === 'COMPLETED' && (
                          <td className={`py-2.5 px-3 text-center font-bold ${isLineShort ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {receivedQty}
                            {isLineShort && (
                              <span className="block text-[10px] text-rose-300">
                                (Thiếu {line.quantity - receivedQty})
                              </span>
                            )}
                          </td>
                        )}
                        <td className="py-2.5 px-3">
                          {exportedSerials.length > 0 ? (() => {
                            const serialKey = `${item._id}-${lineIdx}`;
                            const isSerialExpanded = Boolean(expandedSerialKeys[serialKey]);
                            const sortedSerials = [...exportedSerials].sort((a, b) => {
                              const aMiss = item.status === 'COMPLETED' && item.hasDiscrepancy && !receivedSerials.includes(a) ? 0 : 1;
                              const bMiss = item.status === 'COMPLETED' && item.hasDiscrepancy && !receivedSerials.includes(b) ? 0 : 1;
                              return aMiss - bMiss;
                            });
                            const visibleSerials = isSerialExpanded ? sortedSerials : sortedSerials.slice(0, 6);
                            const hiddenCount = sortedSerials.length - visibleSerials.length;

                            return (
                              <div className="space-y-1.5">
                                <div
                                  className={`flex flex-wrap gap-1.5 ${
                                    isSerialExpanded ? 'max-h-32 overflow-y-auto pr-1' : ''
                                  }`}
                                >
                                  {visibleSerials.map((sn) => {
                                    const isReceived = item.status === 'COMPLETED' && receivedSerials.includes(sn);
                                    const isMissing = item.status === 'COMPLETED' && item.hasDiscrepancy && !receivedSerials.includes(sn);
                                    return (
                                      <span
                                        key={sn}
                                        className={`px-2 py-0.5 rounded-md font-mono text-[10px] border ${
                                          isMissing
                                            ? 'bg-rose-950/70 border-rose-500/50 text-rose-300 font-bold'
                                            : isReceived
                                            ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                                            : 'bg-slate-950 border-slate-700 text-slate-300'
                                        }`}
                                      >
                                        {sn}
                                        {isMissing ? ' (Thiếu/Hỏng)' : ''}
                                      </span>
                                    );
                                  })}
                                </div>
                                {sortedSerials.length > 6 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedSerialKeys((prev) => ({
                                        ...prev,
                                        [serialKey]: !isSerialExpanded
                                      }))
                                    }
                                    className="text-[10px] font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
                                  >
                                    {isSerialExpanded
                                      ? 'Thu gọn danh sách Serial'
                                      : `+ Xem tất cả ${sortedSerials.length} Serial (còn ${hiddenCount} mã)`}
                                  </button>
                                )}
                              </div>
                            );
                          })() : (
                            <span className="text-slate-400">
                              Hàng không quản lý Serial (Kiểm đếm theo số lượng)
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Discrepancy Report & Resolution Panel */}
            {item.status === 'COMPLETED' && item.hasDiscrepancy && (
              <div
                className={`p-3.5 rounded-xl border space-y-2 ${
                  item.discrepancyResolved
                    ? 'bg-teal-950/40 border-teal-500/40'
                    : 'bg-rose-950/40 border-rose-500/40'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    {item.discrepancyResolved ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-teal-400" />
                        <span className="text-teal-300">Biên bản sai lệch (Đã xử lý đối soát)</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-rose-400" />
                        <span className="text-rose-300">Biên bản nhận thiếu / hàng hỏng (Chờ xử lý)</span>
                      </>
                    )}
                  </div>

                  {canResolveDiscrepancy && (
                    <button
                      type="button"
                      onClick={() => {
                        setResolveTarget(item);
                        setResolutionNote('');
                        setResolveError('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Xác nhận đã xử lý sai lệch
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-200">
                  <span className="text-slate-400">Nội dung biên bản:</span>{' '}
                  {item.discrepancyReport || 'Thiếu hàng khi kiểm đếm thực tế'}
                </p>

                {item.discrepancyResolved && (
                  <div className="pt-1.5 border-t border-teal-500/25 text-[11px] text-teal-200 space-y-0.5">
                    <p>
                      <span className="text-teal-400 font-bold">Kết quả xử lý:</span>{' '}
                      {item.discrepancyResolutionNote}
                    </p>
                    <p className="text-teal-300/80">
                      Xác nhận bởi: {item.discrepancyResolvedById?.fullName || item.discrepancyResolvedById?.email || 'Quản lý'}
                      {item.discrepancyResolvedAt
                        ? ` lúc ${new Date(item.discrepancyResolvedAt).toLocaleString('vi-VN')}`
                        : ''}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </td>
      </tr>
    )
  );
}
