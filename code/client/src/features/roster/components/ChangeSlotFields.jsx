export default function ChangeSlotFields({
  swapMode, swapDesiredDate, setSwapDesiredDate, swapDesiredShiftType,
  setSwapDesiredShiftType, swapDesiredCustomStart, setSwapDesiredCustomStart, swapDesiredCustomEnd,
  setSwapDesiredCustomEnd
}) {
  return (
    swapMode === 'CHANGE_SLOT' && (
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              Ngày muốn chuyển tới:
            </label>
            <input
              type="date"
              required
              value={swapDesiredDate}
              onChange={(e) => setSwapDesiredDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 [color-scheme:dark]"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              Khung giờ mới:
            </label>
            <select
              value={swapDesiredShiftType}
              onChange={(e) => setSwapDesiredShiftType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 [color-scheme:dark]"
            >
              <option value="MORNING" className="bg-slate-900 text-slate-100">Ca Sáng (08:00 - 14:00)</option>
              <option value="AFTERNOON" className="bg-slate-900 text-slate-100">Ca Chiều (14:00 - 22:00)</option>
              <option value="SPLIT" className="bg-slate-900 text-slate-100">Ca Gãy (10:00 - 20:00)</option>
              <option value="CUSTOM" className="bg-slate-900 text-slate-100">Ca Linh Động (Tùy chỉnh)</option>
            </select>
          </div>
        </div>
        {swapDesiredShiftType === 'CUSTOM' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Từ giờ:</label>
              <input
                type="time"
                required
                value={swapDesiredCustomStart}
                onChange={(e) => setSwapDesiredCustomStart(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">Đến giờ:</label>
              <input
                type="time"
                required
                value={swapDesiredCustomEnd}
                onChange={(e) => setSwapDesiredCustomEnd(e.target.value)}
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 [color-scheme:dark]"
              />
            </div>
          </div>
        )}
      </div>
    )
  );
}
