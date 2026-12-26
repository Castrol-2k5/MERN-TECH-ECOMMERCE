import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { CreditCard } from 'lucide-react';
import { Badge, Button, EmptyState } from '../../../components/common/index.js';

export default function ProcurementVendorsTab({
  activeTab, filteredVendors, vendors, openEditVendor,
  setModalError, setPayingVendor, setPaymentForm
}) {
  return (
    activeTab === 'VENDORS' && (
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
            <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
              <tr className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Mã &amp; Tên nhà cung cấp</th>
                <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Liên hệ</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Hạn thanh toán</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Đã nhập</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Đã trả</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Còn nợ</th>
                <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-4">
                    <EmptyState
                      title="Không có Nhà cung cấp"
                      description={
                        vendors.length === 0
                          ? 'Chưa có Nhà cung cấp nào. Bấm "Thêm nhà cung cấp" để khởi tạo.'
                          : 'Không có Nhà cung cấp nào khớp với bộ lọc.'
                      }
                      theme="dark"
                    />
                  </td>
                </tr>
              ) : (
                filteredVendors.map((v) => (
                  <tr key={v._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white truncate max-w-[200px]" title={v.name}>{v.name}</span>
                        {v.isActive === false && (
                          <Badge variant="danger" theme="dark" size="sm" dot={false}>
                            Ngừng hợp tác
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs font-mono text-cyan-400 whitespace-nowrap">
                        {v.vendorCode} {v.taxCode ? `• MST: ${v.taxCode}` : ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="whitespace-nowrap">
                        {v.contactName || '--'} • <span className="font-mono tabular-nums">{v.phone}</span>
                      </div>
                      <div className="text-xs text-slate-400 truncate max-w-[220px]" title={v.address || v.email || ''}>
                        {v.address || v.email || ''}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap tabular-nums">{v.paymentTermDays ?? 30} ngày</td>
                    <td className="py-3.5 px-4 text-right font-mono whitespace-nowrap tabular-nums">{formatVnd(v.totalPurchased)}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-400 whitespace-nowrap tabular-nums">{formatVnd(v.totalPaid)}</td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-400 whitespace-nowrap tabular-nums">
                      {formatVnd(v.outstandingDebt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          theme="dark"
                          size="sm"
                          onClick={() => openEditVendor(v)}
                        >
                          Sửa
                        </Button>
                        {Number(v.outstandingDebt || 0) > 0 && (
                          <Button
                            type="button"
                            variant="success"
                            theme="dark"
                            size="sm"
                            leftIcon={CreditCard}
                            onClick={() => {
                              setModalError('');
                              setPayingVendor(v);
                              setPaymentForm({
                                amount: String(v.outstandingDebt),
                                purchaseOrderId: '',
                                note: `Thanh toán công nợ ${v.vendorCode}`
                              });
                            }}
                          >
                            Trả nợ
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    )
  );
}
