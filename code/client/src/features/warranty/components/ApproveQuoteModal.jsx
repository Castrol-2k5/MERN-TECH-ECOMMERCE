import { formatVND } from '../../../utils/formatters.js';
import { Check, X } from 'lucide-react';

export default function ApproveQuoteModal({
  approvingTicket, setApprovingTicket, handleSubmitApproval, setApprovalDecision,
  approvalDecision, approvalNote, setApprovalNote, isActionLoading
}) {
  return (
    approvingTicket && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setApprovingTicket(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <form
          onSubmit={handleSubmitApproval}
          className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-yellow-400">
                Ghi Nhận Phản Hồi Báo Giá Của Khách Hàng
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Phiếu: {approvingTicket.ticketCode} • Báo giá:{' '}
                {formatVND(approvingTicket.quotation?.totalCost)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setApprovingTicket(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setApprovalDecision(true)}
              className={`p-3 rounded-xl border text-center transition-all ${
                approvalDecision
                  ? 'border-emerald-500 bg-emerald-950/30 text-emerald-300'
                  : 'border-slate-800 bg-slate-950 text-slate-400'
              }`}
            >
              <Check className="w-5 h-5 mx-auto mb-1 text-emerald-400" />
              <span className="font-bold text-xs">Khách Đồng Ý</span>
            </button>
            <button
              type="button"
              onClick={() => setApprovalDecision(false)}
              className={`p-3 rounded-xl border text-center transition-all ${
                !approvalDecision
                  ? 'border-rose-500 bg-rose-950/30 text-rose-300'
                  : 'border-slate-800 bg-slate-950 text-slate-400'
              }`}
            >
              <X className="w-5 h-5 mx-auto mb-1 text-rose-400" />
              <span className="font-bold text-xs">Khách Từ Chối</span>
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Ghi chú cuộc gọi / thỏa thuận với khách:
            </label>
            <textarea
              rows="2"
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              placeholder="Ví dụ: Đã gọi điện cho khách qua số 0912..., khách đồng ý thay màn giá 1.200.000₫..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-yellow-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setApprovingTicket(null)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isActionLoading}
              className="px-5 py-2 bg-yellow-600 hover:bg-yellow-500 text-slate-950 rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {isActionLoading ? 'Đang cập nhật...' : 'Xác nhận cập nhật'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
