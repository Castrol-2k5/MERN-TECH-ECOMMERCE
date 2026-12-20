import { X, AlertCircle } from 'lucide-react';

export default function VendorFormModal({
  showVendorModal, setShowVendorModal, editingVendor, modalError,
  handleSaveVendor, vendorForm, setVendorForm
}) {
  return (
    showVendorModal && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setShowVendorModal(false);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-sm text-white">
              {editingVendor ? 'Cập nhật Nhà Cung Cấp' : 'Thêm Nhà Cung Cấp Mới'}
            </h3>
            <button type="button" onClick={() => setShowVendorModal(false)} className="cursor-pointer">
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>

          {modalError && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{modalError}</span>
            </div>
          )}

          <form onSubmit={handleSaveVendor} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1">Mã nhà cung cấp *</label>
                <input
                  required
                  minLength={2}
                  value={vendorForm.vendorCode}
                  onChange={(e) => setVendorForm({ ...vendorForm, vendorCode: e.target.value.toUpperCase() })}
                  placeholder="NPP-FPT"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono text-cyan-400"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Số điện thoại liên hệ * (tối thiểu 8 số)</label>
                <input
                  required
                  minLength={8}
                  value={vendorForm.phone}
                  onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                  placeholder="02873008888"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Tên Nhà Cung Cấp *</label>
              <input
                required
                minLength={2}
                value={vendorForm.name}
                onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                placeholder="Công ty TNHH Synnex FPT"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1">Mã số thuế (MST)</label>
                <input
                  value={vendorForm.taxCode}
                  onChange={(e) => setVendorForm({ ...vendorForm, taxCode: e.target.value })}
                  placeholder="0301234567"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Email</label>
                <input
                  type="email"
                  value={vendorForm.email}
                  onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                  placeholder="contact@vendor.vn"
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 block mb-1">Người phụ trách</label>
                <input
                  value={vendorForm.contactName}
                  onChange={(e) => setVendorForm({ ...vendorForm, contactName: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="text-slate-300 block mb-1">Hạn công nợ (ngày)</label>
                <input
                  type="number"
                  min="0"
                  max="365"
                  value={vendorForm.paymentTermDays}
                  onChange={(e) => setVendorForm({ ...vendorForm, paymentTermDays: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg font-mono"
                />
              </div>
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Địa chỉ</label>
              <input
                value={vendorForm.address}
                onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                placeholder="Số 123, Quận 1, TP.HCM"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="text-slate-300 block mb-1">Ghi chú hợp đồng</label>
              <input
                value={vendorForm.notes}
                onChange={(e) => setVendorForm({ ...vendorForm, notes: e.target.value })}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg"
              />
            </div>
            {editingVendor && (
              <label className="flex items-center gap-2 text-slate-200 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={vendorForm.isActive}
                  onChange={(e) => setVendorForm({ ...vendorForm, isActive: e.target.checked })}
                  className="rounded accent-emerald-500 cursor-pointer"
                />
                <span className="font-semibold">Đang hợp tác (cho phép tạo phiếu nhập mới)</span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowVendorModal(false)}
                className="px-4 py-1.5 bg-slate-800 rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button type="submit" className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold cursor-pointer">
                Lưu Nhà Cung Cấp
              </button>
            </div>
          </form>
        </div>
      </div>
    )
  );
}
