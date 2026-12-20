import { X } from 'lucide-react';

export default function SendToTechnicianModal({
  sendingToTechTicket, setSendingToTechTicket, handleSubmitStartDiagnosis, sendTechCenterName,
  setSendTechCenterName, sendTechNotes, setSendTechNotes, isActionLoading
}) {
  return (
    sendingToTechTicket && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setSendingToTechTicket(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <form
          onSubmit={handleSubmitStartDiagnosis}
          className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-indigo-400">
                Chuyển Thiết Bị Sang Kỹ Thuật / TTBH Kiểm Tra
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Phiếu: {sendingToTechTicket.ticketCode} • Serial: {sendingToTechTicket.serialNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSendingToTechTicket(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Đơn vị tiếp nhận kiểm tra <span className="text-rose-400">*</span>:
            </label>
            <input
              type="text"
              required
              value={sendTechCenterName}
              onChange={(e) => setSendTechCenterName(e.target.value)}
              placeholder="VD: Phòng Kỹ thuật Chi nhánh, TTBH Apple Care..."
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {['Phòng Kỹ thuật Chi nhánh', 'TTBH Apple Care', 'TTBH Hãng Chính Thức'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSendTechCenterName(preset)}
                  className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Ghi chú bàn giao kỹ thuật (nếu có):
            </label>
            <textarea
              rows="2"
              value={sendTechNotes}
              onChange={(e) => setSendTechNotes(e.target.value)}
              placeholder="VD: Đã niêm phong túi chống sốc, gửi chuyển phát lúc 15h..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setSendingToTechTicket(null)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isActionLoading || !sendTechCenterName.trim()}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {isActionLoading ? 'Đang chuyển...' : 'Xác nhận chuyển KT'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
