import { CheckCircle2, Ban } from 'lucide-react';

export default function OnlineWarrantyRequests({
  isLoadingOnline, onlineRequests, handleStartFromOnlineRequest, setDismissingRequest,
  setDismissReason
}) {
  return (
    isLoadingOnline ? (
      <tr>
        <td colSpan="5" className="py-8 text-center text-slate-400">
          Đang tải hàng chờ yêu cầu bảo hành online...
        </td>
      </tr>
    ) : onlineRequests.length === 0 ? (
      <tr>
        <td colSpan="5" className="py-8 text-center text-slate-400">
          Không có yêu cầu bảo hành online nào đang chờ tiếp nhận tại chi nhánh.
        </td>
      </tr>
    ) : (
      onlineRequests.map((req) => (
        <tr key={req._id} className="hover:bg-slate-850/60 transition-colors">
          <td className="py-3 px-4">
            <div className="font-mono font-bold text-cyan-400">{req.complaintCode}</div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {req.createdAt ? new Date(req.createdAt).toLocaleString('vi-VN') : '—'}
            </div>
          </td>
          <td className="py-3 px-4">
            <div className="font-mono font-bold text-slate-200">{req.serialNumber || 'Chưa cung cấp'}</div>
            {req.orderCode && (
              <div className="text-[10px] text-slate-400 font-mono">Đơn: {req.orderCode}</div>
            )}
          </td>
          <td className="py-3 px-4">
            <div className="font-semibold text-slate-200">{req.customerInfo?.fullName || 'Khách hàng'}</div>
            <div className="text-[11px] text-slate-400 font-mono">{req.customerInfo?.phone || '—'}</div>
          </td>
          <td className="py-3 px-4 max-w-xs">
            <p className="text-slate-300 line-clamp-2">{req.description}</p>
          </td>
          <td className="py-3 px-4 text-right">
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => handleStartFromOnlineRequest(req)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Tiếp nhận vào quầy
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissingRequest(req);
                  setDismissReason('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/80 text-slate-300 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Đóng
              </button>
            </div>
          </td>
        </tr>
      ))
    )
  );
}
