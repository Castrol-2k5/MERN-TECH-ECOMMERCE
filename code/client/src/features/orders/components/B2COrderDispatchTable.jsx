import { useState } from 'react';
import {
  Package,
  Clock,
  MapPin,
  Send,
  Search,
  QrCode,
  Truck,
  Printer,
  CheckCircle2
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  Input,
  KpiCard,
  Select,
  StatusBadge
} from '../../../components/common/index.js';
import { formatVND as formatVnd } from '../../../utils/formatters.js';

export const B2COrderDispatchTable = ({
  orders = [],
  summary = null,
  loading = false,
  branches = [],
  userRole = 'SUPER_ADMIN',
  activeTab: controlledTab,
  onTabChange,
  searchTerm: controlledSearch,
  onSearchChange,
  branchFilter = 'ALL',
  onBranchFilterChange,
  fulfillmentFilter = 'DELIVERY',
  onFulfillmentFilterChange,
  slaFilter = 'ALL',
  onSlaFilterChange,
  currentPage = 1,
  pageSize = 10,
  totalItems,
  onPageChange,
  onPageSizeChange,
  onSelectOrder,
  onOpenAllocationModal,
  onOpenSerialDrawer,
  onOpenPickPackModal,
  onCompleteOrder
}) => {
  const [localTab, setLocalTab] = useState('ALL');
  const [localSearch, setLocalSearch] = useState('');
  const activeTab = controlledTab ?? localTab;
  const searchTerm = controlledSearch ?? localSearch;

  const handleTabChange = (tab) => {
    if (onTabChange) onTabChange(tab);
    else setLocalTab(tab);
  };

  const handleSearchChange = (val) => {
    if (onSearchChange) onSearchChange(val);
    else setLocalSearch(val);
  };

  const totalAll = summary?.totalAll ?? orders.length;
  const pendingCount = summary?.pendingCount ?? orders.filter((o) => o.status === 'PENDING').length;
  const packingCount =
    summary?.packingCount ?? orders.filter((o) => o.status === 'PROCESSING' || o.status === 'PACKING').length;
  const readyCount =
    summary?.readyCount ??
    orders.filter((o) => ['READY_FOR_SHIPPING', 'READY_FOR_PICKUP', 'SHIPPING'].includes(o.status)).length;
  const urgentSlaCount = orders.filter(
    (o) =>
      o.slaRemaining === 'Quá hạn SLA' ||
      o.slaRemaining?.startsWith('00:1') ||
      o.slaRemaining?.startsWith('00:0')
  ).length;

  const isServerDriven = Boolean(onTabChange || onPageChange);
  const filteredOrders = isServerDriven
    ? orders
    : orders.filter((o) => {
        const matchTab =
          activeTab === 'ALL' ||
          (activeTab === 'PENDING' && o.status === 'PENDING') ||
          (activeTab === 'PACKING' && (o.status === 'PROCESSING' || o.status === 'PACKING')) ||
          (activeTab === 'READY' &&
            ['READY_FOR_SHIPPING', 'READY_FOR_PICKUP', 'SHIPPING'].includes(o.status));

        const matchSearch =
          o.orderCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.phone?.includes(searchTerm);

        return matchTab && matchSearch;
      });

  const columns = [
    {
      key: 'orderCode',
      header: 'Mã đơn',
      render: (order) => (
        <span className="font-mono font-bold text-blue-300">{order.orderCode}</span>
      )
    },
    {
      key: 'customer',
      header: 'Khách hàng',
      truncate: true,
      maxWidth: 'max-w-[200px]',
      title: (o) => `${o.customerName} (${o.phone || ''})`,
      render: (order) => (
        <div className="min-w-0 leading-snug">
          <div className="font-semibold text-slate-100 truncate">{order.customerName}</div>
          <div className="text-xs text-slate-400 font-mono truncate">{order.phone}</div>
        </div>
      )
    },
    {
      key: 'slaRemaining',
      header: 'SLA Giao',
      render: (order) => {
        const isOverdue = order.slaRemaining === 'Quá hạn SLA';
        const isUrgent =
          isOverdue ||
          order.slaRemaining?.startsWith('00:1') ||
          order.slaRemaining?.startsWith('00:0');
        return (
          <Badge
            theme="dark"
            variant={isUrgent ? 'danger' : 'neutral'}
            size="sm"
            className="font-mono tabular-nums"
          >
            {order.slaRemaining || '01:30:00'}
          </Badge>
        );
      }
    },
    {
      key: 'fulfillmentType',
      header: 'Hình thức',
      render: (order) => (
        <Badge theme="dark" variant="neutral" size="sm">
          {order.fulfillmentType || 'Giao 2 giờ'}
        </Badge>
      )
    },
    {
      key: 'assignedBranchName',
      header: 'Chi nhánh gán',
      render: (order) => (
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-1.5 text-slate-200 whitespace-nowrap">
            <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="font-medium">{order.assignedBranchName || 'Chưa gán'}</span>
          </div>
          {order.fulfillmentMethod !== 'CLICK_COLLECT' &&
            ['PENDING', 'PROCESSING'].includes(order.status) && (
              <Badge
                theme="dark"
                variant={order.customerCoords ? 'success' : 'warning'}
                size="sm"
              >
                {order.customerCoords ? 'Đã tối ưu vị trí' : 'Chưa định vị ĐC'}
              </Badge>
            )}
        </div>
      )
    },
    {
      key: 'totalAmount',
      header: 'Tổng tiền',
      numeric: true,
      render: (order) => (
        <span className="font-mono text-white">{formatVnd(order.totalAmount)}</span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      render: (order) => (
        <StatusBadge domain="order" status={order.status} theme="dark" />
      )
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (order) => (
        <div
          className="inline-flex items-center justify-end gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {userRole === 'SUPER_ADMIN' &&
            order.fulfillmentMethod !== 'CLICK_COLLECT' &&
            (order.status === 'PENDING' || order.status === 'PROCESSING') && (
              <Button
                theme="dark"
                variant="primary"
                size="sm"
                icon={Send}
                onClick={() => onOpenAllocationModal(order)}
                title="Phân bổ hoặc chuyển đơn sang chi nhánh khác xử lý"
              >
                {order.status === 'PENDING' ? 'Phân bổ' : 'Đổi CN'}
              </Button>
            )}

          {userRole !== 'SUPER_ADMIN' &&
            (order.status === 'PENDING' ||
              order.status === 'PROCESSING' ||
              order.status === 'PACKING') && (
              <Button
                theme="dark"
                variant="outlinePrimary"
                size="sm"
                icon={QrCode}
                onClick={() => onOpenSerialDrawer(order)}
              >
                Quét Serial &amp; Đóng gói
              </Button>
            )}

          {onOpenPickPackModal && (
            <Button
              theme="dark"
              variant="secondary"
              size="sm"
              icon={Printer}
              onClick={() => onOpenPickPackModal(order)}
              title="In phiếu nhặt hàng Pick & Pack"
            >
              Pick &amp; Pack
            </Button>
          )}

          {['READY_FOR_SHIPPING', 'READY_FOR_PICKUP', 'SHIPPING'].includes(order.status) &&
          onCompleteOrder ? (
            <Button
              theme="dark"
              variant="success"
              size="sm"
              icon={CheckCircle2}
              onClick={() => onCompleteOrder(order)}
            >
              {order.fulfillmentMethod === 'DELIVERY' ? 'Điều phối giao hàng' : 'Bàn giao'}
            </Button>
          ) : null}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          theme="dark"
          title="Đơn chờ phân bổ"
          value={pendingCount}
          subtitle="Đơn giao tận nơi chờ gán chi nhánh"
          icon={Clock}
          tone="warning"
        />
        <KpiCard
          theme="dark"
          title="Đang xử lý tại chi nhánh"
          value={packingCount}
          subtitle="Chi nhánh đã nhận và đang soạn xuất"
          icon={Package}
          tone="info"
        />
        <KpiCard
          theme="dark"
          title="Đơn sắp trễ / quá hạn SLA"
          value={urgentSlaCount}
          subtitle={urgentSlaCount > 0 ? 'Cần ưu tiên điều phối giao ngay' : 'Tất cả đơn đang đúng tiến độ SLA'}
          icon={Truck}
          tone={urgentSlaCount > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Filters & Tabs */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {[
              { id: 'ALL', label: `Tất cả (${totalAll})` },
              { id: 'PENDING', label: `Chờ xử lý (${pendingCount})` },
              { id: 'PACKING', label: `Đang đóng gói (${packingCount})` },
              { id: 'READY', label: `Sẵn sàng giao (${readyCount})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabChange(t.id)}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onFulfillmentFilterChange && (
              <div className="w-48">
                <Select
                  theme="dark"
                  aria-label="Hình thức giao nhận"
                  value={fulfillmentFilter}
                  onChange={(e) => onFulfillmentFilterChange(e.target.value)}
                  options={[
                    { value: 'DELIVERY', label: 'Giao tận nhà (Ship)' },
                    { value: 'ALL', label: 'Tất cả hình thức' },
                    { value: 'CLICK_COLLECT', label: 'Nhận tại cửa hàng (C&C)' }
                  ]}
                />
              </div>
            )}

            {onBranchFilterChange && branches.length > 0 && (
              <div className="w-48">
                <Select
                  theme="dark"
                  aria-label="Lọc chi nhánh"
                  value={branchFilter}
                  onChange={(e) => onBranchFilterChange(e.target.value)}
                  options={[
                    { value: 'ALL', label: 'Tất cả chi nhánh' },
                    ...branches.map((b) => ({
                      value: b._id,
                      label: b.name || b.branchName
                    }))
                  ]}
                />
              </div>
            )}

            {onSlaFilterChange && (
              <div className="w-52">
                <Select
                  theme="dark"
                  aria-label="Lọc SLA"
                  value={slaFilter}
                  onChange={(e) => onSlaFilterChange(e.target.value)}
                  options={[
                    { value: 'ALL', label: 'Mọi SLA & Ưu tiên' },
                    {
                      value: 'NO_COORDS',
                      label: `Cần kiểm tra ĐC (${summary?.unlocatedCount ?? 0})`
                    },
                    {
                      value: 'OVERDUE',
                      label: `Quá hạn SLA (${summary?.overdueSlaCount ?? 0})`
                    }
                  ]}
                />
              </div>
            )}

            <div className="w-60">
              <Input
                theme="dark"
                icon={Search}
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Tìm mã đơn, tên khách, SĐT..."
              />
            </div>
          </div>
        </div>
      </div>

      <DataTable
        theme="dark"
        ariaLabel="Bảng điều phối đơn hàng B2C"
        columns={columns}
        data={filteredOrders}
        rowKey="orderCode"
        loading={loading}
        onRowClick={onSelectOrder}
        emptyTitle="Chưa có đơn hàng B2C"
        emptyDescription="Không có đơn hàng trực tuyến nào thuộc trạng thái và bộ lọc đang chọn."
        pagination={
          onPageChange
            ? {
                currentPage,
                pageSize,
                totalItems: totalItems ?? filteredOrders.length,
                onPageChange,
                onPageSizeChange,
                itemName: 'đơn hàng B2C'
              }
            : null
        }
      />
    </div>
  );
};

export default B2COrderDispatchTable;
