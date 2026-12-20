export default function ProxyAttendanceModal({
  proxyActionTarget, setProxyActionTarget, handleSubmitProxyAction, getShiftDisplayMeta,
  setProxyReason, proxyReason, busy
}) {
  return (
    proxyActionTarget && (
      <div
        onClick={() => setProxyActionTarget(null)}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <form
          onSubmit={handleSubmitProxyAction}
          onClick={(e) => e.stopPropagation()}
          className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4 text-xs"
        >
          <div>
            <h3 className="text-sm font-bold text-white">
              {proxyActionTarget.action === 'CHECK_IN' ? 'Check-in hộ nhân viên' : 'Check-out hộ nhân viên'}
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Nhân viên: <strong className="text-slate-200">{proxyActionTarget.schedule.staffId?.fullName}</strong> •{' '}
              {proxyActionTarget.schedule.dateStr} ({getShiftDisplayMeta(proxyActionTarget.schedule).name})
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-400 block">Chọn nhanh lý do phổ biến:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Nhân viên quên chấm công',
                'Lỗi thiết bị / GPS tại quầy',
                'Mở/đóng quầy gấp phục vụ khách',
                'Về sớm do sự cố đột xuất'
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setProxyReason(preset)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] border border-slate-700 cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">
              Lý do chấm công hộ (lưu vào AuditLog):
            </label>
            <textarea
              rows={3}
              required
              minLength={3}
              value={proxyReason}
              onChange={(e) => setProxyReason(e.target.value)}
              placeholder="Nhập lý do cụ thể (tối thiểu 3 ký tự)..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setProxyActionTarget(null)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 text-slate-300 font-semibold cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy}
              className={`px-4 py-2 rounded-xl text-white font-bold cursor-pointer disabled:opacity-50 ${
                proxyActionTarget.action === 'CHECK_IN'
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-blue-600 hover:bg-blue-500'
              }`}
            >
              {proxyActionTarget.action === 'CHECK_IN' ? 'Xác nhận Check-in hộ' : 'Xác nhận Check-out hộ'}
            </button>
          </div>
        </form>
      </div>
    )
  );
}
