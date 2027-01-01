import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Banknote,
  RotateCcw,
  Ban,
  User,
  Building2,
  FileCheck2,
  ShieldCheck
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  FilterBar,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge,
  Toast
} from '../../components/common/index.js';
import { formatVND } from '../../utils/formatters.js';
import approvalService from '../../features/approvals/services/approvalService.js';

const TYPE_META = {
  HIGH_VALUE_RETURN: {
    label: 'Hoàn tiền / Đổi trả lớn (> 5tr)',
    tone: 'danger',
    icon: RotateCcw
  },
  LARGE_CASH_OUT: {
    label: 'Phiếu chi két lớn (> 1tr)',
    tone: 'warning',
    icon: Banknote
  },
  VOID_POS_ORDER: {
    label: 'Hủy hóa đơn POS đã hoàn tất',
    tone: 'purple',
    icon: Ban
  },
  EXECUTIVE_EXPENSE: {
    label: 'Chi phí OPEX vượt ngưỡng (≥ 5tr)',
    tone: 'info',
    icon: Building2
  },
  EXECUTIVE_HIGH_REFUND: {
    label: 'Hoàn tiền tối cao (> 20tr)',
    tone: 'danger',
    icon: RotateCcw
  }
};

export const ManagerApprovalsPage = () => {
  const [searchParams] = useSearchParams();
  const authUser = useSelector((state) => state.auth?.user);
  const canReview = ['BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);
  const isSuperAdmin = authUser?.role === 'SUPER_ADMIN';
  const isBranchManager = authUser?.role === 'BRANCH_MANAGER';
  const myUserId = String(authUser?.id || authUser?._id || '');

  const [levelView, setLevelView] = useState(
    isSuperAdmin || searchParams.get('level') === 'EXECUTIVE' ? 'EXECUTIVE' : 'BRANCH_MANAGER'
  );
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);

  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [requests, setRequests] = useState([]);
  const [actionId, setActionId] = useState('');

  const [approveTarget, setApproveTarget] = useState(null);
  const [approveNote, setApproveNote] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const requestKey = `${levelView}:${statusFilter}:${typeFilter}:${debouncedSearch}:${currentPage}:${pageSize}:${refreshTick}`;
  const loading = loadedKey !== requestKey;

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    let cancelled = false;
    const params = {
      status: statusFilter,
      type: typeFilter,
      search: debouncedSearch,
      page: currentPage,
      limit: pageSize
    };
    const focusedRequestId = searchParams.get('requestId');
    if (focusedRequestId) params.requestId = focusedRequestId;
    if (isBranchManager || (isSuperAdmin && levelView !== 'ALL')) {
      params.approvalLevel = levelView;
    }

    approvalService
      .getRequests(params)
      .then((data) => {
        if (!cancelled) {
          setRequests(data?.requests || []);
          setTotalItems(Number(data?.pagination?.total || 0));
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setToast({
            type: 'error',
            message: err?.response?.data?.message || err?.message || 'Không thể tải danh sách phê duyệt.'
          });
          setLoadedKey(requestKey);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [levelView, statusFilter, typeFilter, debouncedSearch, currentPage, pageSize, isBranchManager, isSuperAdmin, requestKey, searchParams]);

  const requestId = searchParams.get('requestId');
  const visibleRequests = requestId
    ? requests.filter((item) => String(item._id) === requestId)
    : requests;

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;
    setActionId(approveTarget._id);
    try {
      await approvalService.approveRequest(
        approveTarget._id,
        approveNote.trim() || 'Quản lý chi nhánh đã phê duyệt'
      );
      showToast('success', `Đã duyệt yêu cầu ${approveTarget.requestCode} và tự động thực thi nghiệp vụ!`);
      setApproveTarget(null);
      setApproveNote('');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast('error', err?.response?.data?.message || err?.message || 'Lỗi khi phê duyệt yêu cầu.');
    } finally {
      setActionId('');
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setActionId(rejectTarget._id);
    try {
      await approvalService.rejectRequest(
        rejectTarget._id,
        reviewNote.trim() || 'Quản lý chi nhánh từ chối phê duyệt'
      );
      showToast('success', `Đã từ chối yêu cầu ${rejectTarget.requestCode}.`);
      setRejectTarget(null);
      setReviewNote('');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast('error', err?.response?.data?.message || err?.message || 'Không thể từ chối yêu cầu.');
    } finally {
      setActionId('');
    }
  };

  const handleCancelRequest = async (reqItem) => {
    setActionId(reqItem._id);
    try {
      await approvalService.cancelRequest(reqItem._id, 'Người gửi tự hủy yêu cầu phê duyệt');
      showToast('success', `Đã hủy yêu cầu ${reqItem.requestCode}.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      showToast('error', err?.response?.data?.message || err?.message || 'Không thể hủy yêu cầu.');
    } finally {
      setActionId('');
    }
  };

  const renderPayloadDetails = (reqItem) => {
    const p = reqItem.payload || {};
    if (reqItem.type === 'LARGE_CASH_OUT') {
      return (
        <div className="flex flex-wrap gap-3 text-xs text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-xl px-3.5 py-2.5">
          <span>
            Hạng mục chi: <strong className="text-amber-300">{p.category || 'Chi phí vận hành quầy'}</strong>
          </span>
          {p.amount !== undefined && (
            <span>
              Số tiền yêu cầu: <strong className="font-mono tabular-nums text-white">{formatVND(p.amount)}</strong>
            </span>
          )}
        </div>
      );
    }

    if (reqItem.type === 'HIGH_VALUE_RETURN' || reqItem.type === 'EXECUTIVE_HIGH_REFUND') {
      const isExchange = p.mode === 'POS_EXCHANGE';
      const returnList = isExchange ? p.returnItems || [] : p.items || [];
      const newList = isExchange ? p.newItems || [] : [];
      const refundMethod = p.refundMethod || p.paymentMethod || 'CASH';

      return (
        <div className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-xl px-3.5 py-2.5 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-200">
              {isExchange ? 'Nghiệp vụ: Đổi / Trả hàng 2 vế tại quầy' : 'Nghiệp vụ: Hoàn trả hàng tại quầy'}
            </span>
            <span>
              Phương thức hoàn:{' '}
              <strong className="text-blue-300">
                {['BANK_TRANSFER', 'TRANSFER'].includes(refundMethod) ? 'Chuyển khoản' : 'Tiền mặt tại quầy'}
              </strong>
            </span>
          </div>
          {returnList.length > 0 && (
            <div className="text-slate-400">
              Hàng khách trả:{' '}
              <span className="text-slate-200">
                {returnList
                  .map(
                    (it, idx) =>
                      `${it.sku || it.productName || `Sản phẩm #${idx + 1}`} (SL: ${it.quantity || 1}${
                        it.condition === 'DEFECTIVE' ? ' - Lỗi DEFECTIVE' : ''
                      })`
                  )
                  .join(', ')}
              </span>
            </div>
          )}
          {newList.length > 0 && (
            <div className="text-slate-400">
              Hàng đổi mới:{' '}
              <span className="text-emerald-300">
                {newList
                  .map((it, idx) => `${it.sku || it.productName || `Sản phẩm #${idx + 1}`} (SL: ${it.quantity || 1})`)
                  .join(', ')}
              </span>
            </div>
          )}
        </div>
      );
    }

    if (reqItem.type === 'EXECUTIVE_EXPENSE' && (p.items?.length || p.category)) {
      return (
        <div className="text-xs text-slate-300 bg-slate-950/60 border border-slate-800/70 rounded-xl px-3.5 py-2.5 space-y-1.5">
          <p className="font-semibold text-slate-200">Các khoản trong phiếu OPEX</p>
          {p.items?.length ? (
            p.items.map((item, index) => (
              <div
                key={`${item.category}-${index}`}
                className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-slate-800/70 pt-1.5"
              >
                <span>
                  <strong className="text-blue-300">{item.category}</strong>
                  {item.description ? ` · ${item.description}` : ''}
                </span>
                <strong className="font-mono tabular-nums text-white">{formatVND(item.amount)}</strong>
              </div>
            ))
          ) : (
            <p>
              Danh mục OPEX: <strong className="text-blue-300">{p.category}</strong>
            </p>
          )}
        </div>
      );
    }

    return null;
  };

  const renderExecutionResult = (reqItem) => {
    const res = reqItem.executionResult;
    if (reqItem.status !== 'APPROVED' || !res) return null;

    const parts = [];
    if (res.returnCode) parts.push(`Phiếu trả: ${res.returnCode}`);
    if (res.newOrderCode) parts.push(`Đơn đổi mới: ${res.newOrderCode}`);
    if (res.refundAmount !== undefined) parts.push(`Đã hoàn: ${formatVND(res.refundAmount)}`);
    if (res.shiftCode) parts.push(`Ca két: ${res.shiftCode}`);
    if (res.expectedEndingBalance !== undefined) parts.push(`Số dư két sau chi: ${formatVND(res.expectedEndingBalance)}`);
    if (res.orderCode) parts.push(`Đơn đã hủy: ${res.orderCode}`);
    if (res.expenseCode) parts.push(`Phiếu OPEX: ${res.expenseCode}`);

    if (parts.length === 0) return null;

    return (
      <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
        <FileCheck2 className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          <strong>Kết quả thực thi:</strong> {parts.join(' • ')}
        </span>
      </div>
    );
  };

  const pageTitle = canReview
    ? isSuperAdmin && levelView === 'EXECUTIVE'
      ? 'Phê Duyệt Cấp Trụ Sở (HQ)'
      : isSuperAdmin
      ? 'Phê Duyệt Yêu Cầu Toàn Chuỗi'
      : 'Phê Duyệt Yêu Cầu Chi Nhánh'
    : 'Yêu Cầu Chờ Duyệt';

  return (
    <div className="space-y-5">
      <PageHeader
        theme="dark"
        title={pageTitle}
        badge="Dual-Control"
        badgeVariant="warning"
        subtitle={
          canReview
            ? isSuperAdmin && levelView === 'EXECUTIVE'
              ? 'Danh sách các yêu cầu đã chuyển lên HQ cần Admin phê duyệt.'
              : isSuperAdmin
              ? 'Theo dõi và xử lý mọi yêu cầu phê duyệt trong hệ thống.'
              : 'Xác nhận duyệt hoàn tiền lớn, phiếu chi vượt ngưỡng và hủy hóa đơn tại quầy.'
            : 'Theo dõi trạng thái các yêu cầu vượt ngưỡng bạn đã gửi lên Quản lý chi nhánh.'
        }
        actions={
          <Button
            theme="dark"
            variant="secondary"
            size="md"
            icon={RefreshCw}
            disabled={loading}
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            Làm mới
          </Button>
        }
      />

      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Level Switcher */}
      {isBranchManager && (
        <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setLevelView('BRANCH_MANAGER');
              setCurrentPage(1);
            }}
            className={`h-9 px-3.5 rounded-lg cursor-pointer transition-all whitespace-nowrap ${
              levelView === 'BRANCH_MANAGER' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            Cần Chi nhánh duyệt
          </button>
          <button
            type="button"
            onClick={() => {
              setLevelView('EXECUTIVE');
              setCurrentPage(1);
            }}
            className={`h-9 px-3.5 rounded-lg cursor-pointer transition-all whitespace-nowrap ${
              levelView === 'EXECUTIVE' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            Đã gửi lên HQ (Executive)
          </button>
        </div>
      )}

      {isSuperAdmin && (
        <div className="inline-flex flex-wrap bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setLevelView('EXECUTIVE');
              setCurrentPage(1);
            }}
            className={`h-9 px-3.5 rounded-lg cursor-pointer transition-all whitespace-nowrap ${
              levelView === 'EXECUTIVE' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            Duyệt tối cao (HQ)
          </button>
          <button
            type="button"
            onClick={() => {
              setLevelView('ALL');
              setCurrentPage(1);
            }}
            className={`h-9 px-3.5 rounded-lg cursor-pointer transition-all whitespace-nowrap ${
              levelView === 'ALL' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
            }`}
          >
            Tất cả cấp duyệt
          </button>
        </div>
      )}

      <FilterBar
        theme="dark"
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        searchPlaceholder="Tìm mã APR, đơn/ca, người gửi..."
      >
        <div className="inline-flex flex-wrap rounded-xl border border-slate-800 bg-slate-950 p-1 gap-1">
          {[
            { id: 'PENDING', label: 'Chờ duyệt' },
            { id: 'APPROVED', label: 'Đã duyệt' },
            { id: 'REJECTED', label: 'Từ chối' },
            { id: 'CANCELLED', label: 'Đã hủy' },
            { id: 'ALL', label: 'Tất cả' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setCurrentPage(1);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === tab.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-56">
          <Select
            theme="dark"
            aria-label="Lọc loại yêu cầu"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả loại yêu cầu' },
              { value: 'HIGH_VALUE_RETURN', label: 'Hoàn tiền / Đổi trả lớn' },
              { value: 'LARGE_CASH_OUT', label: 'Phiếu chi két lớn' },
              { value: 'VOID_POS_ORDER', label: 'Hủy hóa đơn POS' },
              ...(isSuperAdmin || levelView === 'EXECUTIVE'
                ? [
                    { value: 'EXECUTIVE_EXPENSE', label: 'Chi phí OPEX (HQ)' },
                    { value: 'EXECUTIVE_HIGH_REFUND', label: 'Hoàn tiền tối cao (HQ)' }
                  ]
                : [])
            ]}
          />
        </div>
      </FilterBar>

      {/* Cards List */}
      <div className="space-y-3.5">
        {loading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
              <div className="flex justify-between">
                <Skeleton theme="dark" className="h-5 w-48" />
                <Skeleton theme="dark" className="h-6 w-24 rounded-full" />
              </div>
              <Skeleton theme="dark" className="h-14 w-full rounded-xl" />
              <Skeleton theme="dark" className="h-4 w-2/3" />
            </div>
          ))
        ) : visibleRequests.length === 0 ? (
          <div className="bg-slate-900/95 border border-slate-800 rounded-2xl">
            <EmptyState
              theme="dark"
              icon={ShieldCheck}
              title="Không có yêu cầu phê duyệt"
              description="Chưa có yêu cầu vượt ngưỡng nào khớp với bộ lọc hiện tại."
            />
          </div>
        ) : (
          visibleRequests.map((reqItem) => {
            const typeMeta = TYPE_META[reqItem.type] || TYPE_META.VOID_POS_ORDER;
            const TypeIcon = typeMeta.icon;
            const isBusy = actionId === reqItem._id;
            const canApproveThis =
              canReview &&
              reqItem.status === 'PENDING' &&
              (isSuperAdmin || reqItem.approvalLevel !== 'EXECUTIVE');
            const canCancelThis =
              reqItem.status === 'PENDING' &&
              (isSuperAdmin || String(reqItem.requestedBy?.userId || '') === myUserId);

            return (
              <div
                key={reqItem._id}
                className="bg-slate-900/95 border border-slate-800 rounded-2xl p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-extrabold text-blue-300">
                      {reqItem.requestCode}
                    </span>
                    <Badge theme="dark" variant={typeMeta.tone} size="sm" icon={TypeIcon}>
                      {typeMeta.label}
                    </Badge>
                    {reqItem.approvalLevel === 'EXECUTIVE' && (
                      <Badge theme="dark" variant="purple" size="sm">
                        Cấp HQ (Super Admin)
                      </Badge>
                    )}
                  </div>

                  <StatusBadge domain="approval" status={reqItem.status} theme="dark" />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3.5">
                  <div className="space-y-1 text-xs">
                    <p className="text-slate-400">
                      Chứng từ mục tiêu:{' '}
                      <strong className="font-mono text-white">{reqItem.targetCode}</strong>
                      {reqItem.branchId?.name && (
                        <span className="ml-2 text-xs text-slate-400">({reqItem.branchId.name})</span>
                      )}
                    </p>
                    <p className="text-slate-400 flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-blue-400" />
                        <span>Người gửi: {reqItem.requestedBy?.fullName || 'Thu ngân'}</span>
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {reqItem.createdAt ? new Date(reqItem.createdAt).toLocaleString('vi-VN') : ''}
                      </span>
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <span className="text-xs uppercase text-slate-400 block font-semibold">Giá trị tác động</span>
                    <span className="text-lg font-extrabold font-mono tabular-nums text-rose-400">
                      {formatVND(reqItem.estimatedAmount)}
                    </span>
                  </div>
                </div>

                {renderPayloadDetails(reqItem)}

                <div className="text-xs text-slate-200 leading-relaxed">
                  <span className="text-slate-400 font-semibold">Lý do gửi: </span>
                  <span>{reqItem.reason}</span>
                </div>

                {renderExecutionResult(reqItem)}

                {reqItem.status !== 'PENDING' && (
                  <div className="text-xs text-slate-400 bg-slate-950/50 rounded-xl px-3.5 py-2.5 border border-slate-800/60">
                    {reqItem.status === 'CANCELLED' ? 'Người hủy: ' : 'Người duyệt: '}
                    <strong className="text-slate-200">{reqItem.reviewedBy?.fullName || 'Quản lý'}</strong>
                    {reqItem.reviewNote ? ` • Ghi chú: "${reqItem.reviewNote}"` : ''}
                  </div>
                )}

                {(canApproveThis || canCancelThis) && (
                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
                    {canCancelThis && (
                      <Button
                        theme="dark"
                        variant="secondary"
                        size="sm"
                        icon={Ban}
                        disabled={isBusy}
                        onClick={() => handleCancelRequest(reqItem)}
                      >
                        Hủy yêu cầu
                      </Button>
                    )}

                    {canApproveThis && (
                      <>
                        <Button
                          theme="dark"
                          variant="danger"
                          size="sm"
                          icon={XCircle}
                          disabled={isBusy}
                          onClick={() => {
                            setRejectTarget(reqItem);
                            setReviewNote('');
                          }}
                        >
                          Từ chối
                        </Button>
                        <Button
                          theme="dark"
                          variant="success"
                          size="sm"
                          icon={CheckCircle2}
                          isLoading={isBusy}
                          disabled={isBusy}
                          onClick={() => {
                            setApproveTarget(reqItem);
                            setApproveNote('Quản lý chi nhánh đã phê duyệt');
                          }}
                        >
                          {isBusy ? 'Đang xử lý...' : 'Duyệt & Thực thi'}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {totalItems > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <DataTablePagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={setCurrentPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setCurrentPage(1);
            }}
            variant="dark"
            itemLabel="yêu cầu phê duyệt"
          />
        </div>
      )}

      {/* Approve Confirmation Modal */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={approveTarget ? `Xác nhận Duyệt & Thực thi ${approveTarget.requestCode}` : 'Xác nhận phê duyệt'}
        size="sm"
        theme="dark"
      >
        {approveTarget && (
          <form onSubmit={handleConfirmApprove} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
              <p className="text-slate-300">
                Chứng từ: <strong className="font-mono text-white">{approveTarget.targetCode}</strong>
              </p>
              <p className="text-slate-300">
                Giá trị tác động:{' '}
                <strong className="font-mono tabular-nums text-rose-400">
                  {formatVND(approveTarget.estimatedAmount)}
                </strong>
              </p>
              <p className="text-slate-400 italic">Lý do: {approveTarget.reason}</p>
            </div>

            <label className="block text-xs font-semibold text-slate-300">
              <span>Ghi chú phê duyệt (tùy chọn):</span>
              <input
                type="text"
                value={approveNote}
                onChange={(e) => setApproveNote(e.target.value)}
                placeholder="VD: Đã kiểm tra chứng từ & đồng ý chi..."
                className="mt-1.5 w-full h-10 px-3.5 bg-slate-950/80 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </label>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button theme="dark" variant="secondary" size="md" onClick={() => setApproveTarget(null)}>
                Đóng
              </Button>
              <Button type="submit" theme="dark" variant="success" size="md" isLoading={Boolean(actionId)}>
                {actionId ? 'Đang thực thi...' : 'Xác nhận Duyệt & Thực thi'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget ? `Từ chối yêu cầu ${rejectTarget.requestCode}` : 'Từ chối yêu cầu'}
        size="sm"
        theme="dark"
      >
        {rejectTarget && (
          <form onSubmit={handleConfirmReject} className="space-y-4">
            <label className="block text-xs font-semibold text-slate-300">
              <span>Lý do từ chối gửi lại cho thu ngân:</span>
              <textarea
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="VD: Chưa đủ chứng từ / Cần kiểm tra lại Serial..."
                className="mt-1.5 w-full px-3.5 py-2.5 bg-slate-950/80 border border-slate-700 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-rose-500"
                required
              />
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button theme="dark" variant="secondary" size="md" onClick={() => setRejectTarget(null)}>
                Đóng
              </Button>
              <Button type="submit" theme="dark" variant="danger" size="md" isLoading={Boolean(actionId)}>
                Xác nhận Từ chối
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default ManagerApprovalsPage;
