import ExchangePriceComparison from '../../features/orders/components/ExchangePriceComparison.jsx';
import ExchangeSerialPicker from '../../features/orders/components/ExchangeSerialPicker.jsx';
import VoidOrderModal from '../../features/orders/components/VoidOrderModal.jsx';
import CancelOrderModal from '../../features/orders/components/CancelOrderModal.jsx';
import { formatVND } from '../../utils/formatters.js';
import { confirmAction } from '../../components/common/confirm.js';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  RefreshCw,
  Building2,
  Lock,
  X,
  User,
  Phone,
  MapPin,
  CreditCard,
  Cpu,
  ShieldCheck,
  Store,
  Globe,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Barcode,
  AlertCircle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Calendar,
  Download
} from 'lucide-react';
import { orderService } from '../../features/orders/services/orderService.js';
import { branchService } from '../../features/branches/services/branchService.js';
import { warrantyService } from '../../features/warranty/services/warrantyService.js';
import { inventoryService } from '../../features/inventory/services/inventoryService.js';
import usePosAudio from '../../features/pos/hooks/usePosAudio';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge,
  Toast
} from '../../components/common/index.js';
import PickPackSlipModal from '../../features/orders/components/PickPackSlipModal.jsx';
import OrderSerialAssignDrawer from '../../features/orders/components/OrderSerialAssignDrawer.jsx';
import { Printer, Ban } from 'lucide-react';


const ORDER_STATUS_META = {
  PENDING: {
    label: 'Chờ xử lý',
    badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    icon: Clock
  },
  PROCESSING: {
    label: 'Đang đóng gói',
    badgeClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    icon: Clock
  },
  READY_FOR_PICKUP: {
    label: 'Chờ khách lấy',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    icon: Clock
  },
  READY_FOR_SHIPPING: {
    label: 'Sẵn sàng giao',
    badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
    icon: Truck
  },
  SHIPPING: {
    label: 'Đang vận chuyển',
    badgeClass: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
    icon: Truck
  },
  COMPLETED: {
    label: 'Hoàn tất',
    badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    icon: CheckCircle2
  },
  PARTIALLY_RETURNED: {
    label: 'Trả 1 phần',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    icon: RotateCcw
  },
  RETURNED: {
    label: 'Đã trả hàng',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    icon: RotateCcw
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    icon: XCircle
  }
};

export const BranchOrdersPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const authUser = useSelector((state) => state.auth?.user);
  const isSuperAdmin = authUser?.role === 'SUPER_ADMIN';
  const isManager = authUser?.role === 'BRANCH_MANAGER' || isSuperAdmin;
  const canComplete = ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);
  const userBranchId =
    typeof authUser?.branchId === 'object'
      ? authUser?.branchId?._id || ''
      : authUser?.branchId || '';

  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(isSuperAdmin ? '' : userBranchId);
  const [orderTypeFilter, setOrderTypeFilter] = useState('ALL');
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');

  // Multi-criteria local filters
  const nowDate = new Date();
  const todayStr = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}-${String(nowDate.getDate()).padStart(2, '0')}`;
  const currentMonthStr = todayStr.slice(0, 7);
  const currentQuarter = Math.floor(nowDate.getMonth() / 3) + 1;
  const currentYearNum = nowDate.getFullYear();

  const [timeMode, setTimeMode] = useState('ALL'); // ALL | TODAY | DAY | MONTH | QUARTER | YEAR | RANGE
  const [filterDate, setFilterDate] = useState(todayStr);
  const [filterMonth, setFilterMonth] = useState(currentMonthStr);
  const [filterQuarter, setFilterQuarter] = useState(currentQuarter);
  const [filterYear, setFilterYear] = useState(currentYearNum);
  const [dateFrom, setDateFrom] = useState(todayStr);
  const [dateTo, setDateTo] = useState(todayStr);
  const [staffFilter, setStaffFilter] = useState('ALL'); // ALL | UNASSIGNED | <staffId>
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('ALL');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('ALL');
  const [missingSerialOnly, setMissingSerialOnly] = useState(false);
  const [orders, setOrders] = useState([]);
  const [refreshCount, setRefreshCount] = useState(0);
  const [ordersResult, setOrdersResult] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Accordion & Modal state
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [pickPackOrder, setPickPackOrder] = useState(null);
  const [serialAssignOrder, setSerialAssignOrder] = useState(null);
  const [voidTargetOrder, setVoidTargetOrder] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [cancelTargetOrder, setCancelTargetOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [verifiedSerialInfo, setVerifiedSerialInfo] = useState(null);
  const [verifyingSerial, setVerifyingSerial] = useState('');

  // Toast & Audio Feedback
  const [toast, setToast] = useState(null);
  const { playSuccessBeep, playErrorBeep } = usePosAudio();

  const showToast = useCallback(
    (type, title, message) => {
      if (type === 'success') {
        playSuccessBeep();
      } else {
        playErrorBeep();
      }
      setToast({ type, title, message });
    },
    [playSuccessBeep, playErrorBeep]
  );

  // Exchange SKU Modal State
  const [isExchangeModalOpen, setIsExchangeModalOpen] = useState(false);
  const [exchangeOrder, setExchangeOrder] = useState(null);
  const [exchangeOldSkuId, setExchangeOldSkuId] = useState('');
  const [exchangeBranchInventory, setExchangeBranchInventory] = useState([]);
  const [exchangeTargetSkuId, setExchangeTargetSkuId] = useState('');
  const [exchangeSearchQuery, setExchangeSearchQuery] = useState('');
  const [exchangeSerialNumber, setExchangeSerialNumber] = useState('');
  const [exchangePaymentMethod, setExchangePaymentMethod] = useState('CASH');
  const [exchangeNote, setExchangeNote] = useState('');
  const [isInventoryLoading, setIsInventoryLoading] = useState(false);
  const [isExchanging, setIsExchanging] = useState(false);
  const [exchangeModalError, setExchangeModalError] = useState('');

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const list = await branchService.getAllBranches();
        setBranches(Array.isArray(list) ? list : []);
      } catch {
        setBranches([]);
      }
    };
    loadBranches();
  }, []);

  const ordersRequest = useMemo(() => {
    const params = {
      limit: pageSize, page: currentPage, includeStats: true, search: searchQuery.trim(),
      paymentStatus: paymentStatusFilter, paymentMethod: paymentMethodFilter, staffId: staffFilter,
      missingSerialOnly
    };
    const interval = (year, firstMonth, months) => {
      const iso = (month, day) => new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
      params.from = iso(firstMonth, 1);
      params.to = iso(firstMonth + months, 0);
    };
    if (timeMode === 'TODAY') params.from = params.to = todayStr;
    if (timeMode === 'DAY') params.from = params.to = filterDate;
    if (timeMode === 'MONTH' && filterMonth) {
      const [year, month] = filterMonth.split('-').map(Number);
      interval(year, month - 1, 1);
    }
    if (timeMode === 'QUARTER') interval(filterYear, (filterQuarter - 1) * 3, 3);
    if (timeMode === 'YEAR') interval(filterYear, 0, 12);
    if (timeMode === 'RANGE') Object.assign(params, { from: dateFrom, to: dateTo });
    if (isSuperAdmin && selectedBranchId) {
      params.branchId = selectedBranchId;
    }
    if (orderTypeFilter === 'POS_STORE') {
      params.orderType = 'POS_STORE';
    } else if (orderTypeFilter === 'CLICK_COLLECT' || orderTypeFilter === 'DELIVERY') {
      params.orderType = 'B2C_ONLINE';
      params.fulfillmentMethod = orderTypeFilter;
    }
    if (orderStatusFilter !== 'ALL') {
      params.orderStatus = orderStatusFilter;
    }
    return { params, refreshCount };
  }, [isSuperAdmin, selectedBranchId, orderTypeFilter, orderStatusFilter, refreshCount,
    currentPage, pageSize, searchQuery, paymentMethodFilter, paymentStatusFilter, staffFilter,
    missingSerialOnly, timeMode, todayStr, filterDate, filterMonth, filterYear, filterQuarter, dateFrom, dateTo]);

  const isLoading = ordersResult?.request !== ordersRequest;
  const errorMessage = isLoading ? '' : ordersResult.error;

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const { orders, meta, stats } = await orderService.getBranchOrdersPaginated(ordersRequest.params);
        if (!active) return;
        setOrders(orders);
        setOrdersResult({ request: ordersRequest, error: '', meta, stats });
      } catch (err) {
        if (!active) return;
        setOrdersResult({
          request: ordersRequest,
          error: err?.response?.data?.error?.message ||
            err?.message ||
            'Không thể tải danh sách đơn hàng chi nhánh.'
        });
      }
    };
    const timer = setTimeout(loadOrders, 180);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [ordersRequest]);

  const refreshOrders = () => setRefreshCount((count) => count + 1);

  const changeFilter = (setFilter, value) => {
    setFilter(value);
    setCurrentPage(1);
  };

  const staffOptions = (ordersResult?.stats?.staff || []).map((staff) =>
    ({ id: staff._id, name: staff.fullName || 'Nhân viên' })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  const yearOptions = useMemo(() => {
    const years = new Set([currentYearNum, currentYearNum - 1, currentYearNum - 2]);
    orders.forEach((o) => {
      if (o.createdAt) {
        years.add(new Date(o.createdAt).getFullYear());
      }
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [orders, currentYearNum]);

  const filteredOrders = orders;

  const hasActiveFilters =
    orderTypeFilter !== 'ALL' ||
    orderStatusFilter !== 'ALL' ||
    timeMode !== 'ALL' ||
    staffFilter !== 'ALL' ||
    paymentStatusFilter !== 'ALL' ||
    paymentMethodFilter !== 'ALL' ||
    missingSerialOnly ||
    Boolean(searchQuery.trim());

  const resetAllFilters = () => {
    setOrderTypeFilter('ALL');
    setOrderStatusFilter('ALL');
    setTimeMode('ALL');
    setStaffFilter('ALL');
    setPaymentStatusFilter('ALL');
    setPaymentMethodFilter('ALL');
    setMissingSerialOnly(false);
    setSearchQuery('');
    setCurrentPage(1);
  };

  const paginatedOrders = orders;

  const currentBranchName = useMemo(() => {
    if (authUser?.branch?.name) return authUser.branch.name;
    const found = branches.find((b) => String(b._id) === String(userBranchId));
    return found?.name || 'Chi nhánh của bạn';
  }, [authUser, branches, userBranchId]);

  const stats = ordersResult?.stats || { totalCount: 0, posCount: 0, b2cCount: 0, totalRevenue: 0 };

  const handleInspectSerial = async (serialNumber) => {
    if (!serialNumber) return;
    setVerifyingSerial(serialNumber);
    try {
      const info = await warrantyService.verifySerial(serialNumber);
      setVerifiedSerialInfo(info);
    } catch (err) {
      setVerifiedSerialInfo({
        serialNumber,
        error:
          err?.response?.data?.error?.message ||
          err?.message ||
          'Không tra cứu được thông tin bảo hành của mã Serial này.'
      });
    } finally {
      setVerifyingSerial('');
    }
  };

  const handleRecordCancelledRefund = async (order) => {
    const reference = await confirmAction(`Chỉ xác nhận sau khi đã hoàn ${formatVND(order.totalAmount)} cho khách. Nhập mã chứng từ hoàn tiền:`, 'reference');
    if (!reference) return;
    setActionLoading(true);
    try {
      const updated = await orderService.recordCancelledRefund(order._id, reference);
      setOrders((prev) =>
        prev.map((entry) => String(entry._id) === String(order._id)
          ? { ...entry, paymentStatus: updated.paymentStatus, refundedAmount: updated.refundedAmount }
          : entry)
      );
      showToast('success', 'Đã ghi nhận hoàn tiền', order.orderCode);
    } catch (err) {
      showToast('error', 'Chưa ghi nhận được hoàn tiền', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelOrder = (order) => {
    if (!order) return;
    setCancelTargetOrder(order);
    setCancelReason('Khách quá hạn giữ hàng không đến nhận (No-show)');
  };

  const handleConfirmCancelOrder = async (e) => {
    e.preventDefault();
    if (!cancelTargetOrder) return;
    const finalReason = cancelReason.trim() || 'Khách quá hạn giữ hàng không đến nhận (No-show)';

    setActionLoading(true);
    try {
      const updated = await orderService.cancelOrder(cancelTargetOrder._id, finalReason);
      const patchData = {
        orderStatus: 'CANCELLED',
        cancellationReason: finalReason,
        cancelledBy: authUser ? { _id: authUser._id, fullName: authUser.fullName } : null,
        cancelledAt: new Date().toISOString(),
        ...(updated && typeof updated === 'object' ? updated : {})
      };

      setOrders((prev) =>
        prev.map((o) => (String(o._id) === String(cancelTargetOrder._id) ? { ...o, ...patchData } : o))
      );
      showToast(
        'success',
        'Hủy đơn thành công',
        `Đơn hàng ${cancelTargetOrder.orderCode} đã được hủy và hoàn trả tồn kho chi nhánh thành công.`
      );
      setCancelTargetOrder(null);
      setCancelReason('');
    } catch (err) {
      const errMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Không thể hủy đơn hàng. Vui lòng thử lại.';
      showToast('error', 'Lỗi hủy đơn hàng', errMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleExportCsv = async () => {
    const allOrders = [];
    try {
      let page = 1;
      let pages;
      do {
        const data = await orderService.getBranchOrdersPaginated({ ...ordersRequest.params, includeStats: false, page, limit: 100 });
        allOrders.push(...data.orders);
        pages = data.meta.totalPages;
      } while (++page <= pages);
    } catch (error) {
      showToast('error', 'Không thể xuất đơn hàng', error.message);
      return;
    }
    if (!filteredOrders || filteredOrders.length === 0) return;
    const headers = [
      'Mã đơn',
      'Ngày tạo',
      'Loại đơn',
      'Hình thức nhận',
      'Khách hàng',
      'SĐT',
      'Thu ngân',
      'Tổng tiền',
      'Thanh toán',
      'Phương thức TT',
      'Trạng thái đơn',
      'Serial xuất'
    ];
    const rows = allOrders.map((o) => {
      const serialList = (o.items || []).flatMap((it) => it.serialsAssigned || []).join(' | ');
      return [
        o.orderCode,
        new Date(o.createdAt).toLocaleString('vi-VN'),
        o.orderType,
        o.fulfillmentMethod || '',
        `"${String(o.customerInfo?.fullName || o.shippingAddress?.fullName || '').replace(/"/g, '""')}"`,
        o.customerInfo?.phone || o.shippingAddress?.phone || '',
        `"${String(o.staffId?.fullName || '').replace(/"/g, '""')}"`,
        o.totalAmount || 0,
        o.paymentStatus || '',
        o.paymentMethod || '',
        o.orderStatus || '',
        `"${serialList.replace(/"/g, '""')}"`
      ];
    });
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `don-hang-chi-nhanh-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Exchange SKU Handlers
  const handleOpenExchangeModal = async (order) => {
    if (!order) return;
    setExchangeOrder(order);
    const firstSkuId = order.items?.[0]?.productSkuId?._id || order.items?.[0]?.productSkuId || '';
    setExchangeOldSkuId(firstSkuId);
    setExchangeTargetSkuId('');
    setExchangeSearchQuery('');
    setExchangeSerialNumber('');
    setExchangePaymentMethod('CASH');
    setExchangeNote('');
    setExchangeModalError('');
    setIsExchangeModalOpen(true);
    setIsInventoryLoading(true);

    try {
      const branchId =
        typeof order.branchId === 'object'
          ? order.branchId?._id || ''
          : order.branchId || userBranchId;
      const inv = await inventoryService.getBranchInventory(branchId);
      setExchangeBranchInventory(Array.isArray(inv) ? inv : []);
    } catch {
      setExchangeBranchInventory([]);
      setExchangeModalError('Không thể tải danh sách tồn kho chi nhánh để chọn SKU đổi.');
    } finally {
      setIsInventoryLoading(false);
    }
  };

  const oldItemToExchange = useMemo(() => {
    if (!exchangeOrder?.items) return null;
    return (
      exchangeOrder.items.find(
        (i) =>
          String(i.productSkuId?._id || i.productSkuId) === String(exchangeOldSkuId)
      ) || exchangeOrder.items[0]
    );
  }, [exchangeOrder, exchangeOldSkuId]);

  const filteredTargetInventory = useMemo(() => {
    const oldSkuIdStr = String(oldItemToExchange?.productSkuId?._id || oldItemToExchange?.productSkuId || '');
    return exchangeBranchInventory.filter((inv) => {
      if (String(inv.productSkuId?._id || inv.productSkuId) === oldSkuIdStr) return false;
      if ((Number(inv.quantityAvailable) || Number(inv.quantityPhysical) || 0) <= 0) return false;
      if (exchangeSearchQuery.trim()) {
        const q = exchangeSearchQuery.toLowerCase();
        const matchName = (inv.productName || '').toLowerCase().includes(q);
        const matchSku = (inv.sku || '').toLowerCase().includes(q);
        return matchName || matchSku;
      }
      return true;
    });
  }, [exchangeBranchInventory, oldItemToExchange, exchangeSearchQuery]);

  const targetInventoryItem = useMemo(() => {
    if (!exchangeTargetSkuId) return null;
    return exchangeBranchInventory.find(
      (inv) => String(inv.productSkuId?._id || inv.productSkuId) === String(exchangeTargetSkuId)
    );
  }, [exchangeBranchInventory, exchangeTargetSkuId]);

  const priceComparison = useMemo(() => {
    if (!oldItemToExchange || !targetInventoryItem) return null;
    const qty = Number(oldItemToExchange.quantity || 1);
    const oldUnitPrice = Number(oldItemToExchange.unitPrice || 0);
    const newUnitPrice = Number(targetInventoryItem.unitPrice || 0);
    const oldTotal = oldUnitPrice * qty;
    const newTotal = newUnitPrice * qty;
    const diff = newTotal - oldTotal;

    return {
      qty,
      oldUnitPrice,
      newUnitPrice,
      oldTotal,
      newTotal,
      diff,
      type: diff > 0 ? 'COLLECT_MORE' : diff < 0 ? 'REFUND_CUSTOMER' : 'EQUAL'
    };
  }, [oldItemToExchange, targetInventoryItem]);

  const handleConfirmExchange = async (e) => {
    if (e) e.preventDefault();
    if (!exchangeOrder || !oldItemToExchange || !targetInventoryItem) {
      setExchangeModalError('Vui lòng chọn đầy đủ sản phẩm cần đổi và sản phẩm mới.');
      return;
    }

    if (targetInventoryItem.hasSerial && !exchangeSerialNumber.trim()) {
      setExchangeModalError(
        `Vui lòng chọn hoặc quét mã Serial / IMEI cho sản phẩm mới (${targetInventoryItem.sku}).`
      );
      return;
    }

    setIsExchanging(true);
    setExchangeModalError('');

    try {
      const payload = {
        oldProductSkuId: oldItemToExchange.productSkuId?._id || oldItemToExchange.productSkuId,
        newProductSkuId: targetInventoryItem.productSkuId?._id || targetInventoryItem.productSkuId,
        newSerialNumber: exchangeSerialNumber.trim() || undefined,
        paymentMethod: priceComparison?.diff !== 0 ? (exchangePaymentMethod || 'CASH') : 'NONE',
        note: exchangeNote.trim() || 'Đổi SKU theo yêu cầu của khách tại quầy'
      };

      const result = await orderService.exchangeSku(exchangeOrder._id, payload);
      const updatedOrder = result?.order || result;

      setOrders((prev) =>
        prev.map((o) => (String(o._id) === String(exchangeOrder._id) ? { ...o, ...updatedOrder } : o))
      );
      setIsExchangeModalOpen(false);

      const diff = priceComparison?.diff || 0;
      const diffText =
        diff > 0
          ? `Khách bù thêm ${formatVND(diff)} (${exchangePaymentMethod === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'})`
          : diff < 0
          ? `Cửa hàng hoàn lại ${formatVND(Math.abs(diff))}`
          : 'Đổi ngang giá (0 ₫)';

      showToast(
        'success',
        'Đổi SKU thành công',
        `Đã chuyển đổi sang ${targetInventoryItem.productName}. ${diffText}. Tồn kho và mã Serial đã được điều chỉnh tự động.`
      );
    } catch (err) {
      const errMsg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Không thể thực hiện đổi SKU tại quầy.';
      setExchangeModalError(errMsg);
      showToast('error', 'Lỗi đổi SKU', errMsg);
    } finally {
      setIsExchanging(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Đơn Hàng Chi Nhánh"
        subtitle="Quản lý hóa đơn bán tại quầy (POS) và đơn đặt hàng online phân bổ về chi nhánh, kèm tra cứu mã Serial / IMEI xuất kho."
        badge="Đơn Hàng Tại Quầy & Online"
        badgeVariant="info"
        actions={
          <>
            {isSuperAdmin ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 h-9">
                <Building2 className="h-4 w-4 text-blue-400 shrink-0" />
                <select
                  aria-label="Lọc theo chi nhánh"
                  value={selectedBranchId}
                  onChange={(e) => changeFilter(setSelectedBranchId, e.target.value)}
                  className="bg-slate-900 text-xs font-semibold text-slate-100 [color-scheme:dark] focus:outline-none cursor-pointer"
                >
                  <option value="" className="bg-slate-900">
                    Tất cả chi nhánh
                  </option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id} className="bg-slate-900">
                      {b.name} ({b.branchCode})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <Badge variant="info" theme="dark" size="lg" dot={false}>
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Chi nhánh khóa: {currentBranchName}</span>
              </Badge>
            )}

            {isManager && (
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={handleExportCsv}
                disabled={!filteredOrders || filteredOrders.length === 0}
                leftIcon={Download}
              >
                Xuất CSV
              </Button>
            )}

            <Button
              type="button"
              variant="secondary"
              theme="dark"
              size="sm"
              onClick={refreshOrders}
              disabled={isLoading}
              loading={isLoading}
              leftIcon={RefreshCw}
            >
              Làm mới
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Tổng số đơn hiển thị"
          value={stats.totalCount}
          subtitle="Bao gồm cả POS & B2C"
          icon={ShoppingBag}
          tone="neutral"
        />
        <KpiCard
          title="Đơn bán tại quầy (POS)"
          value={stats.posCount}
          subtitle="Thanh toán & xuất Serial trực tiếp"
          icon={Store}
          tone="success"
        />
        <KpiCard
          title="Đơn B2C Online"
          value={stats.b2cCount}
          subtitle="Đơn phân bổ về chi nhánh đóng gói"
          icon={Globe}
          tone="info"
        />
        <KpiCard
          title="Tổng giá trị đơn (Hợp lệ)"
          value={formatVND(stats.totalRevenue)}
          subtitle="Không tính đơn đã hủy"
          icon={CreditCard}
          tone="purple"
        />
      </div>

      {/* Multi-Criteria Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
        {/* Row 1: Order Type Tabs + Search + Reset */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'Tất cả đơn' },
              { id: 'POS_STORE', label: 'Tại quầy (POS)' },
              { id: 'CLICK_COLLECT', label: 'Click & Collect' },
              { id: 'DELIVERY', label: 'Giao tận nhà' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => changeFilter(setOrderTypeFilter, tab.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  orderTypeFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => changeFilter(setSearchQuery, e.target.value)}
                placeholder="Tìm mã đơn, tên, số điện thoại hoặc mã Serial..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Time (Day/Month/Quarter/Year/Range) + Status + Staff + Payment + Missing Serial */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800/80">
          {/* Time Mode */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-blue-400 shrink-0" />
            <select
              value={timeMode}
              onChange={(e) => changeFilter(setTimeMode, e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">Mọi thời gian</option>
              <option value="TODAY" className="bg-slate-900">Hôm nay</option>
              <option value="DAY" className="bg-slate-900">Theo ngày</option>
              <option value="MONTH" className="bg-slate-900">Theo tháng</option>
              <option value="QUARTER" className="bg-slate-900">Theo quý</option>
              <option value="YEAR" className="bg-slate-900">Theo năm</option>
              <option value="RANGE" className="bg-slate-900">Từ ngày – Đến ngày</option>
            </select>

            {timeMode === 'DAY' && (
              <input
                type="date"
                value={filterDate}
                onChange={(e) => changeFilter(setFilterDate, e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              />
            )}
            {timeMode === 'MONTH' && (
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => changeFilter(setFilterMonth, e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
              />
            )}
            {timeMode === 'QUARTER' && (
              <>
                <select
                  value={filterQuarter}
                  onChange={(e) => changeFilter(setFilterQuarter, Number(e.target.value))}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                >
                  <option value={1}>Quý 1 (T1-T3)</option>
                  <option value={2}>Quý 2 (T4-T6)</option>
                  <option value={3}>Quý 3 (T7-T9)</option>
                  <option value={4}>Quý 4 (T10-T12)</option>
                </select>
                <select
                  value={filterYear}
                  onChange={(e) => changeFilter(setFilterYear, Number(e.target.value))}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </>
            )}
            {timeMode === 'YEAR' && (
              <select
                value={filterYear}
                onChange={(e) => changeFilter(setFilterYear, Number(e.target.value))}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>Năm {y}</option>
                ))}
              </select>
            )}
            {timeMode === 'RANGE' && (
              <>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => changeFilter(setDateFrom, e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                />
                <span className="text-slate-500 text-xs">→</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => changeFilter(setDateTo, e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100 focus:outline-none"
                />
              </>
            )}
          </div>

          {/* Order Status */}
          <select
            value={orderStatusFilter}
            onChange={(e) => changeFilter(setOrderStatusFilter, e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Mọi trạng thái đơn</option>
            <option value="PENDING">PENDING - Chờ xử lý</option>
            <option value="PROCESSING">PROCESSING - Đang đóng gói</option>
            <option value="READY_FOR_PICKUP">READY_FOR_PICKUP - Chờ khách lấy</option>
            <option value="READY_FOR_SHIPPING">READY_FOR_SHIPPING - Sẵn sàng giao</option>
            <option value="SHIPPING">SHIPPING - Đang vận chuyển</option>
            <option value="COMPLETED">COMPLETED - Hoàn tất</option>
            <option value="PARTIALLY_RETURNED">PARTIALLY_RETURNED - Trả 1 phần</option>
            <option value="RETURNED">RETURNED - Đã trả hàng</option>
            <option value="CANCELLED">CANCELLED - Đã hủy</option>
          </select>

          {/* Staff / Handler */}
          <select
            value={staffFilter}
            onChange={(e) => changeFilter(setStaffFilter, e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Mọi người phụ trách</option>
            <option value="UNASSIGNED">Hệ thống Online (Chưa gán)</option>
            {staffOptions.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>

          {/* Payment Status */}
          <select
            value={paymentStatusFilter}
            onChange={(e) => changeFilter(setPaymentStatusFilter, e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Mọi trạng thái thanh toán</option>
            <option value="PAID">Đã thanh toán</option>
            <option value="PENDING">Chưa thanh toán</option>
            <option value="REFUNDED">Đã hoàn tiền</option>
            <option value="FAILED">Thất bại</option>
          </select>

          {/* Payment Method */}
          <select
            value={paymentMethodFilter}
            onChange={(e) => changeFilter(setPaymentMethodFilter, e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Mọi phương thức</option>
            <option value="CASH">Tiền mặt (CASH)</option>
            <option value="BANK_TRANSFER">VietQR (BANK_TRANSFER)</option>
            <option value="VNPAY">VNPAY</option>
          </select>

          {/* Missing Serial Toggle */}
          <button
            type="button"
            onClick={() => changeFilter(setMissingSerialOnly, !missingSerialOnly)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
              missingSerialOnly
                ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Barcode className="h-3.5 w-3.5" />
            <span>Thiếu Serial</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 text-xs text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xs">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
            <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm">
              <tr className="text-xs font-bold uppercase tracking-wider text-slate-400">
                <th className="border-b border-slate-800 px-4 py-3.5 whitespace-nowrap">Mã Đơn / Thời Gian</th>
                <th className="border-b border-slate-800 px-4 py-3.5 whitespace-nowrap">Kênh Bán</th>
                <th className="border-b border-slate-800 px-4 py-3.5 whitespace-nowrap">Khách Hàng</th>
                <th className="border-b border-slate-800 px-4 py-3.5 whitespace-nowrap">Thu Ngân / Phụ Trách</th>
                <th className="border-b border-slate-800 px-4 py-3.5 whitespace-nowrap">Sản Phẩm &amp; Serial</th>
                <th className="border-b border-slate-800 px-4 py-3.5 text-right whitespace-nowrap">Tổng Tiền</th>
                <th className="border-b border-slate-800 px-4 py-3.5 text-center whitespace-nowrap">Trạng Thái</th>
                <th className="border-b border-slate-800 px-4 py-3.5 text-right whitespace-nowrap">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-xs text-slate-400">
                    Đang tải danh sách đơn hàng chi nhánh...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-4">
                    <EmptyState
                      icon={ShoppingBag}
                      title="Không có đơn hàng phù hợp"
                      description="Không tìm thấy đơn hàng nào khớp với bộ lọc hiện tại."
                      theme="dark"
                    />
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.orderStatus] || {
                    label: order.orderStatus
                  };
                  const items = Array.isArray(order.items) ? order.items : [];
                  const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 1), 0);
                  const assignedSerials = items.flatMap((it) =>
                    Array.isArray(it.serialsAssigned) ? it.serialsAssigned : []
                  );
                  const customerName =
                    order.customerInfo?.fullName ||
                    order.shippingAddress?.fullName ||
                    'Khách lẻ tại quầy';
                  const customerPhone =
                    order.customerInfo?.phone || order.shippingAddress?.phone || '—';

                  const isExpanded = String(expandedOrderId) === String(order._id);
                  const isClickCollect = order.fulfillmentMethod === 'CLICK_COLLECT';

                  return (
                    <React.Fragment key={order._id || order.orderCode}>
                      <tr
                        onClick={() => {
                          setExpandedOrderId((prev) => (String(prev) === String(order._id) ? null : order._id));
                          setVerifiedSerialInfo(null);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                        }`}
                      >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-blue-400">
                          {order.orderCode}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString('vi-VN')
                            : '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {order.orderType === 'POS_STORE' ? (
                          <Badge variant="success" theme="dark" size="sm" dot={false}>
                            <Store className="h-3 w-3 shrink-0" />
                            POS Tại Quầy
                          </Badge>
                        ) : order.fulfillmentMethod === 'CLICK_COLLECT' ? (
                          <Badge variant="purple" theme="dark" size="sm" dot={false}>
                            <Store className="h-3 w-3 shrink-0" />
                            Click &amp; Collect
                          </Badge>
                        ) : (
                          <Badge variant="info" theme="dark" size="sm" dot={false}>
                            <Globe className="h-3 w-3 shrink-0" />
                            Giao tận nhà
                          </Badge>
                        )}
                        {isSuperAdmin && order.branchId?.name && (
                          <div className="mt-1 text-xs text-slate-400 truncate max-w-[160px]" title={order.branchId.name}>
                            {order.branchId.name}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-semibold text-slate-200 truncate max-w-[160px]" title={customerName}>
                          {customerName}
                        </div>
                        <div className="font-mono text-xs text-slate-400 whitespace-nowrap tabular-nums">
                          {customerPhone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {order.staffId?.fullName ? (
                          <div>
                            <div className="text-xs font-medium text-slate-200 truncate max-w-[160px]" title={order.staffId.fullName}>
                              {order.staffId.fullName}
                            </div>
                            <div className="text-xs text-slate-400 truncate max-w-[160px]" title={order.staffId.email}>
                              {order.staffId.email}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 whitespace-nowrap">Hệ thống Online</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div
                          className="max-w-xs truncate text-xs font-medium text-slate-200"
                          title={items[0]?.productName || 'Sản phẩm'}
                        >
                          {items[0]?.productName || 'Sản phẩm'}
                          {items.length > 1 ? ` (+${items.length - 1} SP khác)` : ''}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                          <span>SL: {totalQty}</span>
                          <span>•</span>
                          <span
                            className={`font-mono ${
                              assignedSerials.length > 0 ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            Serial: {assignedSerials.length}/{totalQty}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                        <div className="font-mono text-xs font-bold text-white">
                          {formatVND(order.totalAmount || 0)}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold uppercase text-slate-400">
                          {order.paymentMethod} • {order.paymentStatus}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <StatusBadge
                          domain="order"
                          status={order.orderStatus}
                          label={statusMeta.label}
                          theme="dark"
                          size="sm"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {isClickCollect &&
                            ['PENDING', 'PROCESSING', 'READY_FOR_PICKUP'].includes(order.orderStatus) &&
                            canComplete && (
                              <button
                                type="button"
                                onClick={() => navigate(`/portal/pos?pickupOrderId=${order._id}`)}
                                title="Mở đơn Click & Collect trên Tab POS"
                                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-600 hover:text-white px-2.5 py-1.5 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <Store className="h-3.5 w-3.5" />
                                Mở tại POS
                              </button>
                            )}
                          {!isClickCollect &&
                            ['PROCESSING', 'READY_FOR_SHIPPING', 'SHIPPING'].includes(order.orderStatus) &&
                            order.orderType === 'B2C_ONLINE' &&
                            canComplete && (
                              <button
                                type="button"
                                onClick={() => navigate('/portal/delivery')}
                                title="Mở phân hệ giao hàng và COD"
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-600 hover:text-white px-2.5 py-1.5 text-xs font-semibold text-emerald-400 transition-colors disabled:opacity-50 whitespace-nowrap"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                Mở giao hàng
                              </button>
                            )}
                          <span className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 border border-slate-700/80 inline-flex items-center shrink-0">
                            {isExpanded ? <ChevronUp className="h-3.5 w-3.5 text-blue-400" /> : <ChevronDown className="h-3.5 w-3.5 text-slate-400" />}
                          </span>
                        </div>
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="bg-slate-950/75">
                        <td colSpan={8} className="p-0 border-b border-blue-500/30">
                          <div className="p-5 space-y-4">
                            {/* Info Grid */}
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  Thông Tin Khách Hàng
                                </h3>
                                <div className="space-y-1.5 text-xs text-slate-300">
                                  <div className="flex items-center gap-2">
                                    <User className="h-3.5 w-3.5 text-slate-500" />
                                    <span className="font-semibold text-white">{customerName}</span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Phone className="h-3.5 w-3.5 text-slate-500" />
                                    <span className="font-mono">{customerPhone}</span>
                                  </div>
                                  <div className="flex items-start gap-2">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                                    <span>
                                      {order.customerInfo?.address ||
                                        order.shippingAddress?.address ||
                                        'Mua trực tiếp tại quầy POS'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  Giao Dịch &amp; Chi Nhánh
                                </h3>
                                <div className="space-y-1.5 text-xs text-slate-300">
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-400">Chi nhánh:</span>
                                    <span className="font-semibold text-white">
                                      {order.branchId?.name || currentBranchName}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-400">Thu ngân / Xử lý:</span>
                                    <span className="font-semibold text-slate-200">
                                      {order.staffId?.fullName || 'Đặt hàng B2C trực tuyến'}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-slate-400">Thanh toán:</span>
                                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
                                      <CreditCard className="h-3.5 w-3.5" />
                                      {order.paymentMethod} ({order.paymentStatus})
                                    </span>
                                  </div>
                                  {order.completedAt && (
                                    <div className="flex items-center justify-between">
                                      <span className="text-slate-400">Hoàn tất lúc:</span>
                                      <span className="font-mono text-slate-200">
                                        {new Date(order.completedAt).toLocaleString('vi-VN')}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>

                            {order.orderStatus === 'CANCELLED' && (
                              <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 p-3.5 text-xs text-rose-300">
                                <div className="flex items-center gap-2 font-bold text-rose-200">
                                  <XCircle className="h-4 w-4 text-rose-400" />
                                  Đơn hàng đã bị hủy &amp; Hoàn kho thành công
                                </div>
                                <div className="mt-1 text-slate-300">
                                  Lý do: <span className="font-semibold text-rose-300">{order.cancellationReason || 'Không ghi nhận lý do'}</span>
                                </div>
                              </div>
                            )}

                            {/* Items & Serials */}
                            <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
                              <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-bold text-slate-300">
                                <span>Sản phẩm &amp; Serial / Bảo hành ({items.length} dòng)</span>
                                <span className="font-mono text-blue-400">{formatVND(order.totalAmount || 0)}</span>
                              </div>
                              <div className="divide-y divide-slate-800/70">
                                {items.map((it, idx) => {
                                  const serialList = Array.isArray(it.serialsAssigned) ? it.serialsAssigned : [];
                                  const retQty = Number(it.returnedQuantity || 0);
                                  return (
                                    <div key={it._id || idx} className="px-4 py-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                      <div>
                                        <div className="text-xs font-semibold text-white">
                                          {it.productName}
                                          {retQty > 0 && (
                                            <span className="ml-2 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px]">
                                              Đã trả {retQty}/{it.quantity}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-400">
                                          SKU: {it.sku} • SL: {it.quantity} × {formatVND(it.unitPrice)}
                                        </div>
                                      </div>

                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {serialList.length > 0 ? (
                                          serialList.map((sn) => (
                                            <button
                                              key={sn}
                                              type="button"
                                              onClick={() => handleInspectSerial(sn)}
                                              title="Bấm để kiểm tra kích hoạt bảo hành điện tử"
                                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-mono text-[11px] font-semibold cursor-pointer transition-colors ${
                                                verifiedSerialInfo?.serialNumber === sn
                                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                                  : 'bg-slate-950 border-slate-700 text-cyan-300 hover:border-cyan-400'
                                              }`}
                                            >
                                              <Cpu className="w-3 h-3" />
                                              {verifyingSerial === sn ? 'Đang tra...' : sn}
                                            </button>
                                          ))
                                        ) : (
                                          <span className="text-[11px] text-slate-500 italic">Chưa gán Serial</span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Inline e-Warranty Verification Card */}
                            {verifiedSerialInfo && (
                              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 text-xs">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                                    <ShieldCheck className="w-4 h-4" />
                                    <span>Thông Tin Bảo Hành Điện Tử (Serial: {verifiedSerialInfo.serialNumber})</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setVerifiedSerialInfo(null)}
                                    className="text-slate-400 hover:text-white cursor-pointer"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                                {verifiedSerialInfo.error ? (
                                  <p className="text-rose-400">{verifiedSerialInfo.error}</p>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-300">
                                    <div>
                                      <span className="text-slate-500 block">Trạng thái:</span>
                                      <span className="font-mono font-bold text-emerald-300">{verifiedSerialInfo.status}</span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 block">Ngày kích hoạt:</span>
                                      <span className="font-mono">
                                        {verifiedSerialInfo.soldAt
                                          ? new Date(verifiedSerialInfo.soldAt).toLocaleDateString('vi-VN')
                                          : 'Chưa kích hoạt'}
                                      </span>
                                    </div>
                                    <div>
                                      <span className="text-slate-500 block">Hạn bảo hành:</span>
                                      <span className="font-mono">
                                        {verifiedSerialInfo.warrantyExpiresAt
                                          ? new Date(verifiedSerialInfo.warrantyExpiresAt).toLocaleDateString('vi-VN')
                                          : '—'}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Action Bar */}
                            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
                              {['PENDING', 'PROCESSING'].includes(order.orderStatus) && order.orderType === 'B2C_ONLINE' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const first = items[0] || {};
                                    setSerialAssignOrder({
                                      ...order,
                                      productId: first.productId || '',
                                      productSkuId: first.productSkuId || '',
                                      productName:
                                        items.length > 1
                                          ? `${first.productName || 'Thiết bị'} (+${items.length - 1} SP khác)`
                                          : first.productName || 'Thiết bị công nghệ',
                                      sku: first.sku || '',
                                      quantity: totalQty || 1
                                    });
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 hover:bg-blue-500/20 px-3.5 py-2 text-xs font-semibold text-blue-300 transition-colors cursor-pointer"
                                >
                                  <Barcode className="h-4 w-4 text-blue-400" />
                                  Quét Serial &amp; Đóng gói
                                </button>
                              )}

                              {isClickCollect &&
                                ['PENDING', 'PROCESSING', 'READY_FOR_PICKUP'].includes(order.orderStatus) &&
                                canComplete && (
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/portal/pos?pickupOrderId=${order._id}`)}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-900/30 transition-all cursor-pointer"
                                  >
                                    <Store className="h-4 w-4" />
                                    Mở tại quầy POS
                                  </button>
                                )}


                              {!isClickCollect &&
                                ['PROCESSING', 'READY_FOR_SHIPPING', 'SHIPPING'].includes(order.orderStatus) &&
                                order.orderType === 'B2C_ONLINE' &&
                                canComplete && (
                                  <button
                                    type="button"
                                    onClick={() => navigate('/portal/delivery')}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-900/30 transition-all disabled:opacity-50"
                                  >
                                    <Truck className="h-4 w-4" />
                                    Mở giao hàng và COD
                                  </button>
                                )}

                              {order.orderStatus !== 'CANCELLED' && (
                                <button
                                  type="button"
                                  onClick={() => setPickPackOrder(order)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
                                >
                                  <Printer className="h-4 w-4 text-cyan-400" />
                                  In phiếu Pick &amp; Pack
                                </button>
                              )}

                              {!isClickCollect &&
                                ['PENDING', 'PROCESSING', 'READY_FOR_SHIPPING'].includes(order.orderStatus) &&
                                canComplete && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenExchangeModal(order)}
                                    disabled={actionLoading}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3.5 py-2 text-xs font-semibold text-indigo-300 transition-colors disabled:opacity-50"
                                  >
                                    <RefreshCw className="h-4 w-4 text-indigo-400" />
                                    Đổi SKU từ xa
                                  </button>
                                )}

                              {order.orderType === 'POS_STORE' && order.orderStatus === 'COMPLETED' && canComplete && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setVoidTargetOrder(order);
                                    setVoidReason('');
                                  }}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-300 transition-colors disabled:opacity-50 cursor-pointer"
                                >
                                  <Ban className="h-4 w-4 text-amber-400" />
                                  Xin hủy hóa đơn POS
                                </button>
                              )}

                              {['COMPLETED', 'PARTIALLY_RETURNED'].includes(order.orderStatus) && canComplete && (
                                <button
                                  type="button"
                                  onClick={() => navigate(`/portal/pos?exchangeOrderId=${order._id}`)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="h-4 w-4 text-rose-400" />
                                  Đổi / Trả tại POS
                                </button>
                              )}

                              {!['COMPLETED', 'PARTIALLY_RETURNED', 'RETURNED', 'CANCELLED'].includes(order.orderStatus) && isManager && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelOrder(order)}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors disabled:opacity-50"
                                >
                                  <XCircle className="h-4 w-4 text-rose-400" />
                                  Hủy đơn &amp; Hoàn kho
                                </button>
                              )}
                              {isManager && order.orderType === 'B2C_ONLINE' && order.orderStatus === 'CANCELLED' &&
                                order.paymentStatus === 'PAID' && order.paymentMethod !== 'CASH' && order.totalAmount > 0 && (
                                <button type="button"
                                  onClick={() => handleRecordCancelledRefund(order)}
                                  disabled={actionLoading}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 px-3.5 py-2 text-xs font-semibold text-amber-300 disabled:opacity-50">
                                  <RotateCcw className="h-4 w-4" />
                                  Ghi nhận đã hoàn tiền
                                </button>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <DataTablePagination
          currentPage={currentPage}
          totalPages={ordersResult?.meta?.totalPages || 1}
          pageSize={pageSize}
          totalItems={ordersResult?.meta?.total || 0}
          onPageChange={setCurrentPage}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          variant="dark"
          itemName="đơn hàng"
        />
      </div>

      {/* Exchange SKU Modal */}
      <Modal
        isOpen={Boolean(isExchangeModalOpen && exchangeOrder)}
        onClose={() => !isExchanging && setIsExchangeModalOpen(false)}
        title="Đổi SKU / Đổi Model Tại Quầy"
        subtitle={
          exchangeOrder
            ? `Mã đơn: ${exchangeOrder.orderCode} • Kho: ${exchangeOrder.branchId?.name || currentBranchName}`
            : ''
        }
        size="lg"
        theme="dark"
      >
        {exchangeOrder && (
          <form onSubmit={handleConfirmExchange} className="space-y-5">
            {exchangeModalError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-950/20 p-3 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{exchangeModalError}</span>
              </div>
            )}

            {/* Step 1: Select Old Item (if multiple items in order) */}
            {exchangeOrder.items && exchangeOrder.items.length > 1 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Chọn sản phẩm trong đơn cần đổi:
                </label>
                <select
                  value={exchangeOldSkuId}
                  onChange={(e) => setExchangeOldSkuId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {exchangeOrder.items.map((i) => (
                    <option key={i.productSkuId?._id || i.productSkuId} value={i.productSkuId?._id || i.productSkuId}>
                      {i.productName} ({i.sku}) - {formatVND(i.unitPrice)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Current Item Overview */}
            {oldItemToExchange && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-400">
                  Sản phẩm hiện tại của đơn hàng
                </span>
                <div className="mt-1.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{oldItemToExchange.productName}</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                      SKU: <span className="text-slate-200">{oldItemToExchange.sku}</span> • SL: {oldItemToExchange.quantity} • Đơn giá: {formatVND(oldItemToExchange.unitPrice)}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-mono font-bold text-slate-200">
                      {formatVND((oldItemToExchange.unitPrice || 0) * (oldItemToExchange.quantity || 1))}
                    </div>
                    {oldItemToExchange.serialsAssigned?.length > 0 && (
                      <div className="mt-0.5 font-mono text-xs text-emerald-400">
                        Serial cũ: {oldItemToExchange.serialsAssigned.join(', ')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Target SKU Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-300">
                  Chọn sản phẩm / biến thể mới khách muốn đổi:
                </label>
                {isInventoryLoading && (
                  <span className="inline-flex items-center gap-1 text-xs text-indigo-400">
                    <RefreshCw className="h-3 w-3 animate-spin" /> Đang tải kho...
                  </span>
                )}
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={exchangeSearchQuery}
                  onChange={(e) => setExchangeSearchQuery(e.target.value)}
                  placeholder="Tìm tên sản phẩm hoặc mã SKU trong kho..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="max-h-44 overflow-y-auto scrollbar-thin space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-2">
                {filteredTargetInventory.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-500">
                    {isInventoryLoading ? 'Đang tải dữ liệu...' : 'Không có SKU nào khả dụng trong kho chi nhánh.'}
                  </div>
                ) : (
                  filteredTargetInventory.map((item) => {
                    const isSelected = String(item.productSkuId?._id || item.productSkuId) === String(exchangeTargetSkuId);
                    return (
                      <button
                        key={item.productSkuId?._id || item.productSkuId}
                        type="button"
                        onClick={() => {
                          setExchangeTargetSkuId(item.productSkuId?._id || item.productSkuId);
                          const inStockSerial = item.serials?.find((s) => s.status === 'IN_STOCK');
                          if (inStockSerial) {
                            setExchangeSerialNumber(inStockSerial.serialNumber);
                          } else {
                            setExchangeSerialNumber('');
                          }
                        }}
                        className={`w-full flex items-center justify-between gap-2 p-2.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'border border-indigo-500 bg-indigo-950/40 text-white'
                            : 'border border-transparent bg-slate-900/60 hover:bg-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-white truncate">{item.productName}</div>
                          <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                            SKU: {item.sku} • Có sẵn: <span className="text-emerald-400 font-bold">{item.quantityAvailable || item.quantityPhysical}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <div className="font-mono font-bold text-indigo-400">{formatVND(item.unitPrice)}</div>
                          {item.hasSerial && (
                            <div className="text-xs text-slate-400">Yêu cầu Serial</div>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <ExchangePriceComparison
              priceComparison={priceComparison}
              setExchangePaymentMethod={setExchangePaymentMethod}
              exchangePaymentMethod={exchangePaymentMethod}
            />

            <ExchangeSerialPicker
              targetInventoryItem={targetInventoryItem}
              exchangeSerialNumber={exchangeSerialNumber}
              setExchangeSerialNumber={setExchangeSerialNumber}
            />

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Lý do / Ghi chú đổi máy:
              </label>
              <input
                type="text"
                value={exchangeNote}
                onChange={(e) => setExchangeNote(e.target.value)}
                placeholder="Ví dụ: Khách đổi sang bản 512GB hoặc đổi màu Titan Tự Nhiên..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={() => setIsExchangeModalOpen(false)}
                disabled={isExchanging}
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="primary"
                theme="dark"
                size="sm"
                loading={isExchanging}
                disabled={isExchanging || !targetInventoryItem}
                leftIcon={RefreshCw}
              >
                Xác nhận đổi SKU &amp; Điều chỉnh kho
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Return & Refund Modal (UC-ORD-12) */}
      <PickPackSlipModal
        isOpen={Boolean(pickPackOrder)}
        onClose={() => setPickPackOrder(null)}
        order={pickPackOrder}
      />

      {/* Request Void POS Order Modal */}
      <VoidOrderModal
        voidTargetOrder={voidTargetOrder}
        setVoidTargetOrder={setVoidTargetOrder}
        setActionLoading={setActionLoading}
        voidReason={voidReason}
        showToast={showToast}
        setVoidReason={setVoidReason}
        actionLoading={actionLoading}
      />

      {/* Serial Assignment Drawer (gộp từ Đóng gói & Quét Serial) */}
      <OrderSerialAssignDrawer
        isOpen={Boolean(serialAssignOrder)}
        order={serialAssignOrder}
        onClose={() => setSerialAssignOrder(null)}
        onCompletePacking={async (orderCode, serials) => {
          if (!serialAssignOrder?._id) return false;
          setActionLoading(true);
          try {
            const nextStatus =
              serialAssignOrder.fulfillmentMethod === 'CLICK_COLLECT'
                ? 'READY_FOR_PICKUP'
                : 'READY_FOR_SHIPPING';
            await orderService.dispatchOrder(serialAssignOrder._id, serials, nextStatus);
            showToast(
              'success',
              'Đóng gói & Gán Serial thành công',
              serialAssignOrder.fulfillmentMethod === 'CLICK_COLLECT'
                ? `Đơn ${orderCode} đã chuyển sang Chờ khách lấy (READY_FOR_PICKUP).`
                : `Đơn ${orderCode} đã sẵn sàng giao Shipper (READY_FOR_SHIPPING).`
            );
            setSerialAssignOrder(null);
            refreshOrders();
          } catch (err) {
            showToast(
              'error',
              'Lỗi đóng gói Serial',
              err?.response?.data?.message || err?.message || 'Không thể gán Serial cho đơn hàng.'
            );
            return false;
          } finally {
            setActionLoading(false);
          }
        }}
      />

      {/* Cancel Order Modal */}
      <CancelOrderModal
        cancelTargetOrder={cancelTargetOrder}
        setCancelTargetOrder={setCancelTargetOrder}
        handleConfirmCancelOrder={handleConfirmCancelOrder}
        setCancelReason={setCancelReason}
        cancelReason={cancelReason}
        actionLoading={actionLoading}
      />

      {/* Floating System Toast Notification */}
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};
export default BranchOrdersPage;
