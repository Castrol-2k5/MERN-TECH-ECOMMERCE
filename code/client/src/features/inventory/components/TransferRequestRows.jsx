import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Truck, Ban } from 'lucide-react';

export default function TransferRequestRows({
  displayedRequests, isSuperAdmin, isManagerOrAdmin, myBranchId,
  busy, handleOpenApproveModal, setRejectTarget, setRejectNote,
  handleCancelTransferRequest
}) {
  return (
    displayedRequests.map((rq) => {
      const canReviewThis =
        rq.status === 'PENDING' &&
        (isSuperAdmin ||
          (isManagerOrAdmin &&
            String(rq.sourceBranchId?._id || rq.sourceBranchId) === String(myBranchId)));
      const canCancelThis =
        rq.status === 'PENDING' &&
        (isSuperAdmin ||
          (isManagerOrAdmin &&
            String(rq.requestingBranchId?._id || rq.requestingBranchId) === String(myBranchId)));

      return (
        <div
          key={rq._id}
          className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition-colors space-y-2.5 text-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-cyan-400">{rq.requestCode}</span>
              {rq.linkedTransferId?.transferCode && (
                <Link
                  to="/portal/inventory?tab=transfers"
                  className="px-2 py-0.5 rounded-lg bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 font-mono text-[10px] font-bold inline-flex items-center gap-1 hover:bg-indigo-500/25"
                >
                  <Truck className="w-3 h-3" />
                  <span>Phiếu chuyển: {rq.linkedTransferId.transferCode}</span>
                </Link>
              )}
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                rq.status === 'APPROVED'
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : rq.status === 'REJECTED' || rq.status === 'CANCELLED'
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-amber-500/15 text-amber-300'
              }`}
            >
              {rq.status === 'APPROVED'
                ? 'Đã duyệt xuất'
                : rq.status === 'REJECTED'
                ? 'Đã từ chối'
                : rq.status === 'CANCELLED'
                ? 'Đã hủy'
                : 'Chờ duyệt'}
            </span>
          </div>
          <p className="text-slate-300">
            Kho nguồn: <strong>{rq.sourceBranchId?.name}</strong> → Kho nhận:{' '}
            <strong>{rq.requestingBranchId?.name}</strong>
          </p>
          <div className="text-slate-200 font-semibold space-y-0.5">
            {rq.items?.map((it, idx) => (
              <p key={idx}>
                • {it.productName} (<span className="font-mono text-cyan-300">{it.sku}</span>) ×{' '}
                {it.quantity}
              </p>
            ))}
          </div>
          <p className="text-slate-400 italic">Lý do: {rq.reason}</p>
          {rq.reviewNote && (
            <p className="text-slate-300 text-[11px]">
              Ghi chú xử lý: <span className="text-white">{rq.reviewNote}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {canReviewThis && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleOpenApproveModal(rq)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Duyệt &amp; Xuất chuyển kho</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setRejectTarget(rq);
                    setRejectNote('Kho nguồn hiện chưa đủ tồn để cấp');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Từ chối</span>
                </button>
              </>
            )}
            {canCancelThis && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleCancelTransferRequest(rq._id)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-rose-300 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Hủy phiếu</span>
              </button>
            )}
          </div>
        </div>
      );
    })
  );
}
