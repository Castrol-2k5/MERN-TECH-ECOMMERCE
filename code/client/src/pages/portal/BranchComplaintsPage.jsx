import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Wrench,
  Phone,
  User,
  MessageSquareWarning,
  Clock,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  DataTablePagination,
  EmptyState,
  FilterBar,
  Input,
  KpiCard,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Toast
} from '../../components/common/index.js';
import branchService from '../../features/branches/services/branchService.js';
import complaintService from '../../features/complaints/services/complaintService.js';

const getErrMsg = (err, fallback = 'Đã xảy ra lỗi.') =>
  err?.response?.data?.error?.message || err?.response?.data?.message || err?.message || fallback;

const SLA_HOURS_BY_SEVERITY = {
  CRITICAL: 4,
  HIGH: 24,
  NORMAL: 48
};

const SEVERITY_TONE = {
  NORMAL: 'neutral',
  HIGH: 'warning',
  CRITICAL: 'danger'
};

const REQUEST_TYPE_META = {
  WARRANTY_REQUEST: { label: 'Yêu cầu Bảo hành', tone: 'purple' },
  RETURN_REQUEST: { label: 'Yêu cầu Đổi trả', tone: 'info' },
  SERVICE_COMPLAINT: { label: 'Khiếu nại dịch vụ', tone: 'neutral' }
};

const textareaClass =
  'w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20';

const computeSlaInfo = (complaint) => {
  const limitHours = SLA_HOURS_BY_SEVERITY[complaint.severity] || 24;
  const createdMs = new Date(complaint.createdAt).getTime();
  const isDone = ['RESOLVED', 'CLOSED'].includes(complaint.status);
  const endMs = isDone && complaint.resolvedAt ? new Date(complaint.resolvedAt).getTime() : Date.now();
  const elapsedHours = Math.max(0, Math.floor((endMs - createdMs) / (1000 * 60 * 60)));
  const breached = !isDone && elapsedHours > limitHours;
  return { limitHours, elapsedHours, breached, isDone };
};

export const BranchComplaintsPage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const isManagerOrAdmin = ['BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);

  const [activeTab, setActiveTab] = useState('COMPLAINTS'); // 'COMPLAINTS' | 'WARRANTY'
  const [complaints, setComplaints] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [toast, setToast] = useState(null);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create Modal
  const [showCreate, setShowCreate] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState([]);
  useEffect(() => {
    if (authUser?.role !== 'SUPER_ADMIN') return;
    let disposed = false;
    branchService
      .getBranches()
      .then((list) => {
        if (!disposed) setBranches(list);
      })
      .catch((error) => {
        if (!disposed) setToast({ type: 'error', message: error.message });
      });
    return () => {
      disposed = true;
    };
  }, [authUser?.role]);

  const [requestType, setRequestType] = useState('SERVICE_COMPLAINT');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [severity, setSeverity] = useState('HIGH');
  const [description, setDescription] = useState('');

  // Resolve Modal
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('RESOLVED');
  const [resolutionNote, setResolutionNote] = useState('');
  const [compensationNote, setCompensationNote] = useState('');

  const [busy, setBusy] = useState(false);

  const requestKey = `${activeTab}:${refreshTick}`;
  const isLoading = loadedKey !== requestKey;

  const notify = (type, message) => {
    setToast({ type, message });
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([complaintService.getComplaints(), complaintService.getWarrantyWatchlist()])
      .then(([cmpList, watchList]) => {
        if (!cancelled) {
          setComplaints(cmpList);
          setWatchlist(watchList);
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setToast({
            type: 'error',
            message: getErrMsg(err, 'Lỗi tải dữ liệu khiếu nại.')
          });
          setLoadedKey(requestKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const enrichedComplaints = useMemo(
    () => complaints.map((c) => ({ ...c, sla: computeSlaInfo(c) })),
    [complaints]
  );

  const slaStats = useMemo(() => {
    const activeCount = enrichedComplaints.filter((c) => !c.sla.isDone).length;
    const breachedCount = enrichedComplaints.filter((c) => c.sla.breached).length;
    const attentionWarranty = watchlist.filter((w) => w.needsAttention).length;
    return { activeCount, breachedCount, attentionWarranty };
  }, [enrichedComplaints, watchlist]);

  const filteredComplaints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return enrichedComplaints.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
      if (typeFilter !== 'ALL' && (c.requestType || 'SERVICE_COMPLAINT') !== typeFilter) return false;
      if (q) {
        const hay = `${c.complaintCode} ${c.orderCode} ${c.serialNumber} ${c.customerInfo?.fullName} ${c.customerInfo?.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedComplaints, searchTerm, statusFilter, severityFilter, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / pageSize));
  const pagedComplaints = filteredComplaints.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await complaintService.createComplaint({
        branchId: branchId || undefined,
        requestType,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderCode: orderCode.trim(),
        serialNumber: serialNumber.trim(),
        severity,
        description: description.trim()
      });
      setShowCreate(false);
      setRequestType('SERVICE_COMPLAINT');
      setCustomerName('');
      setCustomerPhone('');
      setOrderCode('');
      setSerialNumber('');
      setDescription('');
      notify('success', `Đã tiếp nhận khiếu nại ${created?.complaintCode}`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', getErrMsg(err, 'Không thể tạo phiếu khiếu nại.'));
    } finally {
      setBusy(false);
    }
  };

  const handleResolveSubmit = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    setBusy(true);
    try {
      await complaintService.updateComplaint(resolveTarget._id, {
        status: resolveStatus,
        resolutionNote: resolutionNote.trim(),
        compensationNote: compensationNote.trim()
      });
      setResolveTarget(null);
      setResolutionNote('');
      setCompensationNote('');
      notify('success', 'Đã cập nhật phương án xử lý khiếu nại.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', getErrMsg(err, 'Không thể cập nhật.'));
    } finally {
      setBusy(false);
    }
  };

  const watchlistColumns = [
    {
      key: 'ticketCode',
      header: 'Mã Phiếu / Serial',
      render: (t) => (
        <div className="font-mono leading-snug">
          <span className="font-bold text-blue-300 block">{t.ticketCode}</span>
          <span className="text-xs text-slate-400">{t.serialNumber}</span>
        </div>
      )
    },
    {
      key: 'productName',
      header: 'Thiết bị',
      truncate: true,
      maxWidth: 'max-w-[240px]',
      title: (t) => t.productId?.name || 'Thiết bị',
      render: (t) => <span className="font-semibold text-slate-100">{t.productId?.name || 'Thiết bị'}</span>
    },
    {
      key: 'customer',
      header: 'Khách hàng',
      render: (t) => (
        <div className="leading-snug">
          <div className="font-medium text-slate-200">{t.customerInfo?.fullName || 'Khách'}</div>
          <div className="font-mono text-xs text-slate-400">{t.customerInfo?.phone || '—'}</div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      align: 'center',
      render: (t) => <StatusBadge domain="warranty" status={t.status} theme="dark" />
    },
    {
      key: 'alert',
      header: 'Cảnh báo',
      align: 'center',
      render: (t) =>
        t.needsAttention ? (
          <Badge theme="dark" variant="warning" size="sm" dot>
            Cần gọi cập nhật khách
          </Badge>
        ) : (
          <span className="text-xs text-slate-400">Bình thường</span>
        )
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (t) => (
        <Link
          to={`/portal/warranty-reception?search=${encodeURIComponent(t.ticketCode)}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 text-xs font-semibold text-blue-300 hover:bg-blue-500/20 whitespace-nowrap"
        >
          <span>Mở phiếu BH</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      )
    }
  ];

  const hasFilters = Boolean(searchTerm || statusFilter !== 'ALL' || severityFilter !== 'ALL' || typeFilter !== 'ALL');

  return (
    <div className="space-y-5">
      <PageHeader
        theme="dark"
        title="Khiếu Nại & Hậu Mãi"
        badge="SLA"
        badgeVariant="danger"
        subtitle="Theo dõi thời hạn xử lý khiếu nại (Khẩn cấp 4h • Nghiêm trọng 24h • Thường 48h) và các phiếu bảo hành trễ hẹn"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              theme="dark"
              variant="danger"
              size="md"
              icon={Plus}
              onClick={() => {
                setBranchId('');
                setCustomerName('');
                setCustomerPhone('');
                setOrderCode('');
                setSerialNumber('');
                setDescription('');
                setShowCreate(true);
              }}
            >
              Tạo phiếu khiếu nại
            </Button>
            <Button
              theme="dark"
              variant="secondary"
              size="md"
              icon={RefreshCw}
              disabled={isLoading}
              onClick={() => setRefreshTick((t) => t + 1)}
            >
              Làm mới
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          theme="dark"
          title="Ca đang mở / xác minh"
          value={slaStats.activeCount}
          subtitle={`Tổng ${complaints.length} phiếu đã tiếp nhận`}
          icon={MessageSquareWarning}
          tone="info"
        />
        <KpiCard
          theme="dark"
          title="Ca trễ hạn SLA"
          value={slaStats.breachedCount}
          subtitle="Cần ưu tiên xử lý ngay lập tức"
          icon={ShieldAlert}
          tone={slaStats.breachedCount > 0 ? 'danger' : 'success'}
        />
        <KpiCard
          theme="dark"
          title="Bảo hành cần gọi khách"
          value={slaStats.attentionWarranty}
          subtitle={`Trên tổng ${watchlist.length} phiếu đang xử lý`}
          icon={Wrench}
          tone="warning"
        />
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Tabs */}
      <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('COMPLAINTS')}
          className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'COMPLAINTS' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Ca Khiếu Nại ({filteredComplaints.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('WARRANTY')}
          className={`h-9 px-3.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
            activeTab === 'WARRANTY' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Bảo Hành Cần Chú Ý ({watchlist.length})</span>
        </button>
      </div>

      {activeTab === 'COMPLAINTS' ? (
        <div className="space-y-4">
          <FilterBar
            theme="dark"
            searchValue={searchTerm}
            onSearchChange={(val) => {
              setSearchTerm(val);
              setCurrentPage(1);
            }}
            searchPlaceholder="Tìm mã phiếu, đơn, số điện thoại, tên..."
            showReset={hasFilters}
            onReset={() => {
              setSearchTerm('');
              setStatusFilter('ALL');
              setSeverityFilter('ALL');
              setTypeFilter('ALL');
              setCurrentPage(1);
            }}
          >
            <div className="w-48">
              <Select
                theme="dark"
                aria-label="Lọc trạng thái"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả trạng thái' },
                  { value: 'OPEN', label: 'Chờ xử lý (OPEN)' },
                  { value: 'INVESTIGATING', label: 'Đang xác minh' },
                  { value: 'RESOLVED', label: 'Đã giải quyết' },
                  { value: 'CLOSED', label: 'Đã đóng' }
                ]}
              />
            </div>

            <div className="w-48">
              <Select
                theme="dark"
                aria-label="Lọc mức độ"
                value={severityFilter}
                onChange={(e) => {
                  setSeverityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'Tất cả mức độ' },
                  { value: 'CRITICAL', label: 'Khẩn cấp (4h)' },
                  { value: 'HIGH', label: 'Nghiêm trọng (24h)' },
                  { value: 'NORMAL', label: 'Bình thường (48h)' }
                ]}
              />
            </div>

            <div className="w-48">
              <Select
                theme="dark"
                aria-label="Lọc loại yêu cầu"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                options={[
                  { value: 'ALL', label: 'Mọi loại yêu cầu' },
                  { value: 'SERVICE_COMPLAINT', label: 'Khiếu nại dịch vụ' },
                  { value: 'WARRANTY_REQUEST', label: 'Yêu cầu Bảo hành' },
                  { value: 'RETURN_REQUEST', label: 'Yêu cầu Đổi trả' }
                ]}
              />
            </div>
          </FilterBar>

          {/* Complaints List */}
          <div className="space-y-3.5">
            {pagedComplaints.map((c) => {
              const reqType = REQUEST_TYPE_META[c.requestType] || REQUEST_TYPE_META.SERVICE_COMPLAINT;
              return (
                <div
                  key={c._id}
                  className={`bg-slate-900/95 border rounded-2xl p-4 sm:p-5 space-y-3 text-xs ${
                    c.sla.breached ? 'border-rose-500/50' : 'border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-blue-300">{c.complaintCode}</span>
                      <Badge theme="dark" variant={reqType.tone} size="sm">
                        {reqType.label}
                      </Badge>
                      <Badge theme="dark" variant={SEVERITY_TONE[c.severity] || 'neutral'} size="sm">
                        {c.severity}
                      </Badge>
                      {c.sla.breached ? (
                        <Badge theme="dark" variant="danger" size="sm" icon={Clock}>
                          Trễ SLA ({c.sla.elapsedHours}h / {c.sla.limitHours}h)
                        </Badge>
                      ) : !c.sla.isDone ? (
                        <Badge theme="dark" variant="neutral" size="sm" icon={Clock}>
                          Mở {c.sla.elapsedHours}h / Hạn {c.sla.limitHours}h
                        </Badge>
                      ) : null}
                      {c.orderCode && (
                        <Link
                          to={`/portal/branch/orders?search=${encodeURIComponent(c.orderCode)}`}
                          className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 inline-flex items-center gap-1 whitespace-nowrap"
                          title="Xem chi tiết đơn hàng"
                        >
                          <span>Đơn: {c.orderCode}</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                      {c.serialNumber && (
                        <Badge theme="dark" variant="purple" size="sm" className="font-mono">
                          SN: {c.serialNumber}
                        </Badge>
                      )}
                    </div>
                    <StatusBadge domain="complaint" status={c.status} theme="dark" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-300">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="flex items-center gap-1.5 font-semibold text-white">
                        <User className="w-3.5 h-3.5 text-blue-400" />
                        {c.customerInfo?.fullName}
                      </span>
                      <span className="flex items-center gap-1.5 font-mono text-slate-300">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        {c.customerInfo?.phone}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      Tiếp nhận: {new Date(c.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <p className="text-sm text-slate-200 bg-slate-950/70 p-3.5 rounded-xl border border-slate-800/80 leading-relaxed">
                    {c.description}
                  </p>

                  {c.resolutionNote && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 space-y-1 text-xs">
                      <div>
                        <strong>Phương án xử lý:</strong> {c.resolutionNote}
                        {c.compensationNote ? ` • Hỗ trợ thêm: ${c.compensationNote}` : ''}
                      </div>
                      {(c.assignedManagerId?.fullName || c.resolvedAt) && (
                        <div className="text-xs text-emerald-300/80">
                          Phụ trách: {c.assignedManagerId?.fullName || 'Quản lý chi nhánh'}
                          {c.resolvedAt ? ` • Lúc: ${new Date(c.resolvedAt).toLocaleString('vi-VN')}` : ''}
                        </div>
                      )}
                    </div>
                  )}

                  {isManagerOrAdmin && !['RESOLVED', 'CLOSED'].includes(c.status) && (
                    <div className="flex justify-end pt-1">
                      <Button
                        theme="dark"
                        variant="success"
                        size="sm"
                        onClick={() => {
                          setResolveTarget(c);
                          setResolveStatus(c.status === 'OPEN' ? 'INVESTIGATING' : 'RESOLVED');
                          setResolutionNote(c.resolutionNote || '');
                          setCompensationNote(c.compensationNote || '');
                        }}
                      >
                        Xử lý &amp; Cập nhật kết quả
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
            {pagedComplaints.length === 0 && (
              <div className="bg-slate-900/95 border border-slate-800 rounded-2xl">
                <EmptyState
                  theme="dark"
                  icon={MessageSquareWarning}
                  title="Không có ca khiếu nại phù hợp"
                  description="Chưa có phản ánh khách hàng nào khớp với bộ lọc hiện tại."
                />
              </div>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <DataTablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalItems={filteredComplaints.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
              variant="dark"
              itemName="phiếu khiếu nại"
            />
          </div>
        </div>
      ) : (
        <DataTable
          theme="dark"
          ariaLabel="Danh sách bảo hành cần chú ý"
          columns={watchlistColumns}
          data={watchlist}
          loading={isLoading}
          emptyTitle="Không có phiếu bảo hành tồn đọng"
          emptyDescription="Tất cả phiếu bảo hành tại chi nhánh đang được xử lý đúng tiến độ."
        />
      )}

      {/* Create Complaint Modal */}
      <Modal
        isOpen={showCreate}
        onClose={() => setShowCreate(false)}
        title="Tiếp nhận Ca Khiếu nại Mới (Escalation)"
        size="md"
        theme="dark"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-3.5">
          {authUser?.role === 'SUPER_ADMIN' && (
            <Select
              theme="dark"
              label="Chi nhánh tiếp nhận"
              required
              aria-label="Chi nhánh tiếp nhận"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
              placeholder="Chọn chi nhánh tiếp nhận"
              options={branches.map((branch) => ({ value: branch._id, label: branch.name }))}
            />
          )}

          <Select
            theme="dark"
            label="Loại yêu cầu"
            value={requestType}
            onChange={(e) => setRequestType(e.target.value)}
            options={[
              { value: 'SERVICE_COMPLAINT', label: 'Khiếu nại dịch vụ (SERVICE_COMPLAINT)' },
              { value: 'WARRANTY_REQUEST', label: 'Yêu cầu Bảo hành (WARRANTY_REQUEST)' },
              { value: 'RETURN_REQUEST', label: 'Yêu cầu Đổi trả (RETURN_REQUEST)' }
            ]}
          />

          <Input
            theme="dark"
            label="Họ tên khách hàng *"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Nhập họ tên khách hàng"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              theme="dark"
              label="Số điện thoại khách *"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="VD: 0909..."
              className="font-mono"
            />
            <Input
              theme="dark"
              label="Mã đơn hàng (nếu có)"
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value)}
              placeholder="ORD-..."
              className="font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              theme="dark"
              label="Serial / IMEI (nếu có)"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="SN-..."
              className="font-mono"
            />
            <Select
              theme="dark"
              label="Mức độ ưu tiên SLA"
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              options={[
                { value: 'NORMAL', label: 'Bình thường (48h)' },
                { value: 'HIGH', label: 'Nghiêm trọng (24h)' },
                { value: 'CRITICAL', label: 'Khẩn cấp (4h)' }
              ]}
            />
          </div>

          <label className="block text-xs font-semibold text-slate-300">
            <span>Mô tả chi tiết phản ánh *</span>
            <textarea
              rows={3}
              required
              minLength={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả chi tiết phản ánh của khách hàng..."
              className={`mt-1.5 ${textareaClass}`}
            />
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button theme="dark" variant="secondary" size="md" onClick={() => setShowCreate(false)}>
              Đóng
            </Button>
            <Button type="submit" theme="dark" variant="danger" size="md" isLoading={busy}>
              Gửi Lên Quản Lý
            </Button>
          </div>
        </form>
      </Modal>

      {/* Resolve Modal */}
      <Modal
        isOpen={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        title={resolveTarget ? `Xử lý khiếu nại ${resolveTarget.complaintCode}` : 'Xử lý khiếu nại'}
        size="md"
        theme="dark"
      >
        <form onSubmit={handleResolveSubmit} className="space-y-4">
          <Select
            theme="dark"
            label="Trạng thái xử lý"
            value={resolveStatus}
            onChange={(e) => setResolveStatus(e.target.value)}
            options={[
              { value: 'INVESTIGATING', label: 'Đang xác minh (INVESTIGATING)' },
              { value: 'RESOLVED', label: 'Đã giải quyết thỏa đáng (RESOLVED)' },
              { value: 'CLOSED', label: 'Đóng ca khiếu nại (CLOSED)' }
            ]}
          />

          <label className="block text-xs font-semibold text-slate-300">
            <span>Kết luận &amp; phương án xử lý *</span>
            <textarea
              rows={3}
              required
              minLength={3}
              value={resolutionNote}
              onChange={(e) => setResolutionNote(e.target.value)}
              placeholder="Kết luận & phương án xử lý cho khách hàng..."
              className={`mt-1.5 ${textareaClass}`}
            />
          </label>

          <Input
            theme="dark"
            label="Ghi chú hỗ trợ thêm (tùy chọn)"
            value={compensationNote}
            onChange={(e) => setCompensationNote(e.target.value)}
            placeholder="VD: Miễn phí vệ sinh máy / Dán cường lực..."
          />

          <div className="flex justify-end gap-2.5 pt-2">
            <Button theme="dark" variant="secondary" size="md" onClick={() => setResolveTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" theme="dark" variant="success" size="md" isLoading={busy}>
              Lưu Xử Lý
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default BranchComplaintsPage;
