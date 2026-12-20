import { X } from 'lucide-react';

export default function CompleteRepairModal({
  completingTicket, setCompletingTicket, handleSubmitCompleteRepair, repairNotes,
  setRepairNotes, partsReplacedText, setPartsReplacedText, isActionLoading
}) {
  return (
    completingTicket && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setCompletingTicket(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <form
          onSubmit={handleSubmitCompleteRepair}
          className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden p-5 space-y-4 text-slate-100"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-sm text-blue-400">
                Bước 5: Hoàn Tất Sửa Chữa &amp; Chuyển Sẵn Sàng Trả Máy
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Phiếu: {completingTicket.ticketCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompletingTicket(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Ghi chú nghiệm thu sửa chữa <span className="text-rose-400">*</span>:
            </label>
            <textarea
              rows="2"
              required
              value={repairNotes}
              onChange={(e) => setRepairNotes(e.target.value)}
              placeholder="Ví dụ: Đã thay thế cụm màn hình mới, test cảm ứng và camera hoạt động tốt 100%..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">
              Danh sách linh kiện đã thay (phân tách bởi dấu phẩy):
            </label>
            <input
              type="text"
              value={partsReplacedText}
              onChange={(e) => setPartsReplacedText(e.target.value)}
              placeholder="Ví dụ: Màn hình OLED Super Retina, Cáp sạc USB-C..."
              className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCompletingTicket(null)}
              className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isActionLoading || !repairNotes.trim()}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all disabled:opacity-50"
            >
              {isActionLoading ? 'Đang hoàn tất...' : 'Xác nhận sửa xong'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
