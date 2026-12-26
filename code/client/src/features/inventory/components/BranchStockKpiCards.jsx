import { Layers, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { KpiCard } from '../../../components/common/index.js';

export const BranchStockKpiCards = ({ items = [] }) => {
  const safeItems = Array.isArray(items) ? items : [];
  const totalSku = safeItems.length;
  const totalAvailable = safeItems.reduce((sum, it) => sum + (it?.quantityAvailable || 0), 0);
  const lowStockCount = safeItems.filter(
    (it) => (it?.quantityAvailable || 0) > 0 && (it?.quantityAvailable || 0) <= (it?.lowStockThreshold || 3)
  ).length;
  const outOfStockCount = safeItems.filter((it) => (it?.quantityAvailable || 0) <= 0).length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <KpiCard
        theme="dark"
        title="Tổng mặt hàng (SKU)"
        value={totalSku}
        subtitle="Chi nhánh TechOne đang chọn"
        icon={Layers}
        tone="info"
      />
      <KpiCard
        theme="dark"
        title="Tồn kho khả dụng"
        value={totalAvailable.toLocaleString('vi-VN')}
        subtitle="Sẵn sàng xuất bán tại quầy & online"
        icon={CheckCircle2}
        tone="success"
      />
      <KpiCard
        theme="dark"
        title="Sắp hết hàng (Low Stock)"
        value={lowStockCount}
        subtitle="Cần đề xuất nhập kho bổ sung"
        icon={AlertTriangle}
        tone="warning"
      />
      <KpiCard
        theme="dark"
        title="Đã hết hàng (Out of Stock)"
        value={outOfStockCount}
        subtitle="Tồn khả dụng = 0 tại quầy"
        icon={XCircle}
        tone="danger"
      />
    </div>
  );
};

export default BranchStockKpiCards;
