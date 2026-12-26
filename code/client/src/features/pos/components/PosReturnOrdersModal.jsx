import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { useEffect, useMemo, useState } from 'react';
import { Search, RefreshCw, AlertCircle, ArrowRight } from 'lucide-react';
import { orderService } from '../../orders/services/orderService.js';
import Modal from '../../../components/common/Modal.jsx';
import StatusBadge from '../../../components/common/StatusBadge.jsx';


export const PosReturnOrdersModal = ({ isOpen, onClose, branchId, onSelectOrderToTab }) => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');

  const refreshList = () => {
    if (!branchId) return;
    setLoading(true);
    setErrorMsg('');
    orderService
      .getBranchOrders({ branchId, limit: 150 })
      .then((list) => {
        const eligible = (list || []).filter(
          (o) =>
            ['COMPLETED', 'PARTIALLY_RETURNED'].includes(o.orderStatus) &&
            (o.items || []).some((it) => Number(it.quantity || 1) > Number(it.returnedQuantity || 0))
        );
        setOrders(eligible);
      })
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || err.message || 'Không thể tải danh sách đơn hàng.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!isOpen || !branchId) return;
    let ignore = false;
    orderService
      .getBranchOrders({ branchId, limit: 150 })
      .then((list) => {
        if (ignore) return;
        const eligible = (list || []).filter(
          (o) =>
            ['COMPLETED', 'PARTIALLY_RETURNED'].includes(o.orderStatus) &&
            (o.items || []).some((it) => Number(it.quantity || 1) > Number(it.returnedQuantity || 0))
        );
        setOrders(eligible);
        setSearch('');
        setErrorMsg('');
      })
      .catch((err) => {
        if (!ignore) {
          setErrorMsg(err.response?.data?.message || err.message || 'Không thể tải danh sách đơn hàng.');
        }
      });

    return () => {
      ignore = true;
    };
  }, [isOpen, branchId]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((o) => {
      const serialMatch = (o.items || []).some((it) =>
        (it.serialsAssigned || []).some((sn) => String(sn).toLowerCase().includes(q))
      );
      return (
        o.orderCode?.toLowerCase().includes(q) ||
        o.customerInfo?.fullName?.toLowerCase().includes(q) ||
        o.customerInfo?.phone?.toLowerCase().includes(q) ||
        serialMatch
      );
    });
  }, [orders, search]);

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      theme="dark"
      size="lg"
      title="Chọn Đơn Đổi / Trả Hàng Mở Lên Tab POS"
      subtitle="Tìm theo Mã đơn, SĐT, Tên khách hoặc Serial máy để xử lý đổi / trả trực tiếp"
    >
      <div className="space-y-3 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo mã đơn (ORD-...), SĐT, tên khách hoặc Serial/IMEI..."
              className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-slate-100 focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="button"
            onClick={refreshList}
            aria-label="Làm mới danh sách"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
            title="Làm mới danh sách"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="space-y-2.5">
          {filteredOrders.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              Không tìm thấy đơn hàng đã hoàn tất nào phù hợp.
            </div>
          ) : (
            filteredOrders.map((ord) => {
              const items = Array.isArray(ord.items) ? ord.items : [];
              return (
                <button
                  key={ord._id}
                  type="button"
                  onClick={() => {
                    onSelectOrderToTab?.(ord);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-2xl border border-slate-800 bg-slate-950 hover:border-amber-500 hover:bg-slate-800/60 transition-all cursor-pointer flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-amber-300 text-xs">{ord.orderCode}</span>
                      <StatusBadge domain="order" status={ord.orderStatus} theme="dark" size="sm" />
                      <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                        {ord.completedAt
                          ? new Date(ord.completedAt).toLocaleDateString('vi-VN')
                          : new Date(ord.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                    <div className="text-slate-200 font-semibold">
                      {ord.customerInfo?.fullName || 'Khách lẻ tại quầy'} •{' '}
                      <span className="font-mono text-slate-400 tabular-nums">{ord.customerInfo?.phone || '—'}</span>
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {items.map((it) => `${it.productName} (x${it.quantity})`).join(', ')}
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono font-black text-sm text-blue-400 tabular-nums">{formatVnd(ord.totalAmount)}</div>
                    <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 whitespace-nowrap">
                      <span>Mở Đổi / Trả</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};

export default PosReturnOrdersModal;
