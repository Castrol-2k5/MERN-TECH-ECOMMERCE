import { formatVND as formatPrice, formatDateTime as formatDate } from '../../utils/formatters.js';
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Calendar,
  Store,
  ChevronRight,
  AlertCircle,
  ShoppingBag,
  ShieldCheck,
  User,
  Star
} from 'lucide-react';
import { orderService } from '../../features/orders/services/orderService.js';
import DataTablePagination from '../../components/common/DataTablePagination';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export const OrdersPage = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  useEffect(() => {
    let ignore = false;
    const fetchOrders = async () => {
      try {
        setError('');
        const list = await orderService.getMyOrders();
        if (!ignore) setOrders(list || []);
      } catch (err) {
        if (!ignore) {
          setError(
            err.response?.data?.message ||
              err.message ||
              'Không thể tải lịch sử đơn hàng. Vui lòng thử lại sau.'
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchOrders();
    return () => {
      ignore = true;
    };
  }, []);

  const tabs = [
    { id: 'ALL', label: 'Tất cả' },
    { id: 'PENDING', label: 'Chờ thanh toán' },
    { id: 'PROCESSING', label: 'Đang xử lý / Vận chuyển' },
    { id: 'COMPLETED', label: 'Đã hoàn tất' },
    { id: 'RETURNED', label: 'Đổi trả / Hoàn tiền' },
    { id: 'CANCELLED', label: 'Đã hủy' }
  ];

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'PROCESSING') {
      return [
        'PROCESSING',
        'CONFIRMED',
        'READY_FOR_SHIPPING',
        'READY_FOR_PICKUP',
        'SHIPPING'
      ].includes(order.orderStatus);
    }
    if (activeTab === 'RETURNED') {
      return ['RETURNED', 'PARTIALLY_RETURNED'].includes(order.orderStatus);
    }
    return order.orderStatus === activeTab;
  });

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setCurrentPage(1);
  };

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );



  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Package className="w-7 h-7 text-blue-600" />
            <span>Đơn hàng của tôi</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tra cứu lịch sử mua sắm, trạng thái xử lý và mã Serial/IMEI thiết bị bảo hành
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/account/profile"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 transition-colors shadow-xs"
          >
            <User className="w-4 h-4 text-blue-600" />
            <span>Hồ sơ & Sổ địa chỉ</span>
          </Link>
          <Link
            to="/warranty-check"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors shadow-xs"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Tra cứu e-Warranty</span>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 scrollbar-none border-b border-slate-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabChange(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-700 mb-6">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 bg-white rounded-3xl border border-slate-200 animate-pulse p-6"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        /* Empty State */
        <EmptyState
          theme="light"
          icon={ShoppingBag}
          title="Không tìm thấy đơn hàng nào"
          description="Bạn chưa có đơn hàng nào ở trạng thái này. Hãy tiếp tục mua sắm các thiết bị công nghệ đỉnh cao!"
          actionLabel="Khám phá sản phẩm"
          onAction={() => navigate('/')}
          className="bg-white rounded-3xl border border-slate-200 py-14 shadow-xs"
        />
      ) : (
        /* Orders List */
        <div className="space-y-4">
          <div className="space-y-4">
            {paginatedOrders.map((order) => (
              <div
                key={order._id || order.id}
                className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-xs hover:border-blue-300 transition-all space-y-4"
              >
                {/* Order Card Top Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-mono font-black text-sm text-blue-600">
                      {order.orderCode}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(order.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <StatusBadge domain="order" status={order.orderStatus} theme="light" />
                  </div>
                </div>

                {/* Order Items Preview */}
                <div className="space-y-2">
                  {order.items?.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs py-1 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
                        <span className="font-bold text-slate-900 line-clamp-1 max-w-[280px] sm:max-w-md">
                          {item.productName}
                        </span>
                        <span className="text-slate-500 font-mono text-xs tabular-nums shrink-0">
                          x{item.quantity}
                        </span>
                      </div>
                      <span className="font-bold text-slate-700 tabular-nums shrink-0">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Order Footer & Actions */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4 text-slate-500">
                    {order.branchId?.name && (
                      <span className="flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-slate-400" />
                        <span>{order.branchId.name}</span>
                      </span>
                    )}
                    <span>
                      Tổng thanh toán:{' '}
                      <strong className="text-sm font-black text-blue-600 tabular-nums">
                        {formatPrice(order.totalAmount)}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {['COMPLETED', 'PARTIALLY_RETURNED'].includes(order.orderStatus) && (
                      <Link
                        to={`/account/orders/${order._id || order.id}#review`}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold transition-colors"
                      >
                        <Star className="w-3.5 h-3.5 fill-white" />
                        <span>Đánh giá sản phẩm</span>
                      </Link>
                    )}
                    <Link
                      to={`/account/orders/${order._id || order.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors"
                    >
                      <span>Chi tiết đơn hàng</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Light Pagination */}
          <DataTablePagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={filteredOrders.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            pageSizeOptions={[5, 10, 20]}
            variant="light"
            itemLabel="đơn hàng"
          />
        </div>
      )}
    </div>
  );
};

export default OrdersPage;
