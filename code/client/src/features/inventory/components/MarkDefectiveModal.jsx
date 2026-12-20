import { AlertTriangle, X } from 'lucide-react';

export default function MarkDefectiveModal({
  isMarkDefectiveOpen, setIsMarkDefectiveOpen, handleConfirmMarkDefective, defectSerialInput,
  setDefectSerialInput, inStockSerials, defectSearch, setDefectSearch,
  loadingInStockSerials, defectType, setDefectType, defectReason,
  setDefectReason, busy
}) {
  return (
    isMarkDefectiveOpen && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setIsMarkDefectiveOpen(false);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs animate-fade-in"
      >
        <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl text-xs space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
              <span>Báo hỏng máy tại kho (Tách khỏi tồn bán)</span>
            </h2>
            <button
              type="button"
              onClick={() => setIsMarkDefectiveOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleConfirmMarkDefective} className="space-y-3">
            <div>
              <label className="block text-slate-400 font-bold mb-1">
                Nhập/Quét mã Serial cần báo hỏng:
              </label>
              <input
                type="text"
                required
                value={defectSerialInput}
                onChange={(e) => setDefectSerialInput(e.target.value.toUpperCase())}
                placeholder="Quét barcode hoặc chọn từ danh sách IN_STOCK bên dưới..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-300">
                  Chọn nhanh Serial IN_STOCK tại chi nhánh ({inStockSerials.length}):
                </span>
                <input
                  type="text"
                  value={defectSearch}
                  onChange={(e) => setDefectSearch(e.target.value)}
                  placeholder="Lọc Serial / tên sản phẩm..."
                  className="w-44 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-white"
                />
              </div>
              {loadingInStockSerials ? (
                <p className="text-slate-400 text-center py-4">Đang tải danh sách Serial...</p>
              ) : (
                <div className="max-h-36 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                  {inStockSerials
                    .filter((s) => {
                      const kw = defectSearch.trim().toLowerCase();
                      if (!kw) return true;
                      return (
                        (s.serialNumber || '').toLowerCase().includes(kw) ||
                        (s.productId?.name || '').toLowerCase().includes(kw)
                      );
                    })
                    .slice(0, 40)
                    .map((s) => {
                      const isSelected = defectSerialInput.trim().toUpperCase() === s.serialNumber;
                      return (
                        <button
                          key={s._id}
                          type="button"
                          onClick={() => setDefectSerialInput(s.serialNumber)}
                          className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-rose-950/60 border-rose-500/60 text-rose-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <p className="font-mono font-bold text-[11px] truncate">{s.serialNumber}</p>
                          <p className="text-[10px] text-slate-400 truncate">{s.productId?.name || '—'}</p>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Phân loại lỗi:</label>
              <select
                value={defectType}
                onChange={(e) => setDefectType(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              >
                <option value="Lỗi kỹ thuật / Không lên nguồn">Lỗi kỹ thuật / Không lên nguồn</option>
                <option value="Rơi vỡ / Móp méo trưng bày">Rơi vỡ / Móp méo trưng bày</option>
                <option value="Lỗi màn hình / Pin / Loa">Lỗi màn hình / Pin / Loa</option>
                <option value="Lỗi phụ kiện / Khác">Lỗi phụ kiện / Khác</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Mô tả chi tiết lý do hỏng:</label>
              <textarea
                rows="2"
                required
                value={defectReason}
                onChange={(e) => setDefectReason(e.target.value)}
                placeholder="VD: Máy trưng bày quầy trải nghiệm bị sọc màn hình..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsMarkDefectiveOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={busy || !defectSerialInput.trim()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {busy ? 'Đang xử lý...' : 'Xác nhận Báo hỏng & Tách khỏi tồn bán'}
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
