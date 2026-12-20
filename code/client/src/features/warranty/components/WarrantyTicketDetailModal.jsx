import { formatVND } from '../../../utils/formatters.js';
import { X } from 'lucide-react';

export default function WarrantyTicketDetailModal({
  detailTicket, setDetailTicket, branchName
}) {
  return (
    detailTicket && (
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) setDetailTicket(null);
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in"
      >
        <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden p-6 space-y-4 text-slate-100 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-base text-blue-400">
                Hồ Sơ Chi Tiết Phiếu Bảo Hành {detailTicket.ticketCode}
              </h3>
              <p className="text-xs text-slate-400 font-mono">
                Serial: {detailTicket.serialNumber} • Chi nhánh:{' '}
                {detailTicket.branchId?.name || branchName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDetailTicket(null)}
              className="p-1 text-slate-400 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
              <div className="font-bold text-slate-400 uppercase text-[10px]">
                1. Tiếp nhận ban đầu (Quầy)
              </div>
              <div>Khách: <strong>{detailTicket.customerInfo?.fullName || 'Khách lẻ'}</strong> ({detailTicket.customerInfo?.phone || '—'})</div>
              <div>Lỗi phản ánh: <span className="text-rose-300 font-medium">{detailTicket.issueDescription}</span></div>
              <div>Ngoại quan: {detailTicket.appearanceCondition || 'Bình thường'}</div>
              <div>Hoạt động: {detailTicket.powerStatus || 'Hoạt động bình thường'}</div>
              <div>Tem &amp; ẩm/nước: {detailTicket.sealStatus || 'Tem nguyên vẹn'}</div>
              {detailTicket.devicePassword && <div>Mật khẩu: {detailTicket.devicePassword}</div>}
              {detailTicket.dataBackupAcknowledged && (
                <div className="text-emerald-400">✓ Đã nhắc khách sao lưu dữ liệu</div>
              )}
              <div>Phụ kiện: {(detailTicket.accessories || []).join(', ') || 'Chỉ thân thiết bị'}</div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
              <div className="font-bold text-slate-400 uppercase text-[10px]">
                2. Chẩn đoán kỹ thuật &amp; Báo giá
              </div>
              {detailTicket.diagnosis?.serviceCenterName && (
                <div>Đơn vị KT: <strong className="text-purple-300">{detailTicket.diagnosis.serviceCenterName}</strong></div>
              )}
              {detailTicket.diagnosis?.sentToTechAt && (
                <div>Chuyển KT lúc: {new Date(detailTicket.diagnosis.sentToTechAt).toLocaleString('vi-VN')}</div>
              )}
              <div>Kỹ thuật kết luận: <strong>{detailTicket.diagnosis?.technicianNotes || 'Đang chờ thẩm định'}</strong></div>
              <div>Diện bảo hành: {detailTicket.quotation?.isUnderWarranty ? 'Chính hãng (0₫)' : 'Ngoài bảo hành (Có phí)'}</div>
              {!detailTicket.quotation?.isUnderWarranty && (
                <div>
                  Linh kiện: {detailTicket.quotation?.partsDescription || '—'} • Tổng phí: <span className="font-mono font-bold text-amber-400">{formatVND(detailTicket.quotation?.totalCost)}</span>
                </div>
              )}
              <div>Phê duyệt của khách: <strong>{detailTicket.customerApproval?.status || 'PENDING'}</strong> ({detailTicket.customerApproval?.approvedVia || 'NONE'})</div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
              <div className="font-bold text-slate-400 uppercase text-[10px]">
                3. Kết quả sửa chữa
              </div>
              <div>Xử lý: {detailTicket.resolution?.repairNotes || 'Đang trong quá trình xử lý'}</div>
              <div>Linh kiện đã thay: {(detailTicket.resolution?.partsReplaced || []).join(', ') || 'Không thay linh kiện'}</div>
              {detailTicket.resolution?.completedAt && (
                <div>Hoàn thành lúc: {new Date(detailTicket.resolution.completedAt).toLocaleString('vi-VN')}</div>
              )}
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5">
              <div className="font-bold text-slate-400 uppercase text-[10px]">
                4. Bàn giao &amp; Đóng phiếu
              </div>
              <div>Thời gian bàn giao: {detailTicket.handover?.returnedAt ? new Date(detailTicket.handover.returnedAt).toLocaleString('vi-VN') : 'Chưa bàn giao'}</div>
              <div>Đã thu: <strong className="font-mono text-emerald-400">{formatVND(detailTicket.handover?.amountPaid || 0)}</strong> ({detailTicket.handover?.paymentMethod || 'NONE'})</div>
              {detailTicket.handover?.voucherCode && (
                <div>Phiếu thu ca POS: <strong className="font-mono text-cyan-300">{detailTicket.handover.voucherCode}</strong></div>
              )}
              <div>Ghi chú khách: {detailTicket.handover?.customerNotes || 'Không có'}</div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end">
            <button
              type="button"
              onClick={() => setDetailTicket(null)}
              className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold"
            >
              Đóng cửa sổ
            </button>
          </div>
        </div>
      </div>
    )
  );
}
