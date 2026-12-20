import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { CreditCard } from 'lucide-react';

export default function ProcurementVendorsTab({
  activeTab, filteredVendors, vendors, openEditVendor,
  setModalError, setPayingVendor, setPaymentForm
}) {
  return (
    activeTab === 'VENDORS' && (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead>
            <tr className="bg-slate-950/90 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Mã &amp; Tên nhà cung cấp</th>
              <th className="py-3 px-4">Liên hệ</th>
              <th className="py-3 px-4 text-right">Hạn thanh toán</th>
              <th className="py-3 px-4 text-right">Đã nhập</th>
              <th className="py-3 px-4 text-right">Đã trả</th>
              <th className="py-3 px-4 text-right">Còn nợ</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {filteredVendors.length === 0 ? (
              <tr>
                <td colSpan="7" className="py-8 text-center text-slate-500">
                  {vendors.length === 0
                    ? 'Chưa có Nhà cung cấp nào. Bấm "Thêm nhà cung cấp" để khởi tạo.'
                    : 'Không có Nhà cung cấp nào khớp với bộ lọc.'}
                </td>
              </tr>
            ) : (
              filteredVendors.map((v) => (
                <tr key={v._id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{v.name}</span>
                      {v.isActive === false && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                          Ngừng hợp tác
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono text-cyan-400">
                      {v.vendorCode} {v.taxCode ? `• MST: ${v.taxCode}` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      {v.contactName || '--'} • <span className="font-mono">{v.phone}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{v.address || v.email || ''}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono">{v.paymentTermDays ?? 30} ngày</td>
                  <td className="py-3 px-4 text-right font-mono">{formatVnd(v.totalPurchased)}</td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-400">{formatVnd(v.totalPaid)}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-rose-400">
                    {formatVnd(v.outstandingDebt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditVendor(v)}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg text-[11px] font-semibold cursor-pointer"
                      >
                        Sửa
                      </button>
                      {Number(v.outstandingDebt || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setModalError('');
                            setPayingVendor(v);
                            setPaymentForm({
                              amount: String(v.outstandingDebt),
                              purchaseOrderId: '',
                              note: `Thanh toán công nợ ${v.vendorCode}`
                            });
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CreditCard className="w-3 h-3" />
                          <span>Trả nợ</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    )
  );
}
