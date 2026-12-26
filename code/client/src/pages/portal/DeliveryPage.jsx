import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { RefreshCw, Truck, Phone, MapPin, Package, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  MoneyInput,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge
} from '../../components/common/index.js';
import { vnd as moneyFormat } from '../../utils/formatters.js';
import { deliveryService } from '../../features/delivery/services/deliveryService.js';
import { branchService } from '../../features/branches/services/branchService.js';

const statusLabels = {
  ASSIGNED: 'Chờ nhận hàng',
  IN_TRANSIT: 'Đang giao',
  FAILED: 'Giao thất bại',
  FINALIZING_DELIVERY: 'Đang xác nhận giao thành công',
  DELIVERED: 'Đã giao',
  FINALIZING_RETURN: 'Đang xác nhận hàng hoàn',
  RETURNED: 'Đã hoàn về cửa hàng'
};

const codLabels = {
  NOT_REQUIRED: 'Không thu COD',
  PENDING: 'Chưa thu từ khách',
  COLLECTED: 'Chờ nộp về chi nhánh',
  REMITTED: 'Đã nộp'
};

const COD_TONE = {
  NOT_REQUIRED: 'neutral',
  PENDING: 'warning',
  COLLECTED: 'info',
  REMITTED: 'success'
};

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

const actionLabels = {
  assign: 'Phân công giao hàng',
  reassign: 'Đổi người giao hoặc giao lại',
  start: 'Xác nhận đã nhận hàng',
  confirm: 'Xác nhận giao thành công',
  fail: 'Ghi nhận giao thất bại',
  return: 'Xác nhận hàng đã về kho',
  refund: 'Ghi nhận đã hoàn tiền',
  remit: 'Xác nhận đã nộp COD'
};

function ActionForm({ action, row, shippers, onClose, onSave, busy, error }) {
  const [form, setForm] = useState({
    reason: '',
    shipperId: '',
    amount: '',
    reference: '',
    serials: '',
    condition: 'INTACT',
    confirmedCheck: false
  });
  const assign = ['assign', 'reassign'].includes(action);
  const cod = ['confirm', 'remit'].includes(action);
  const hasReason = ['reassign', 'fail', 'return'].includes(action);
  const due = action === 'remit' ? row.codCollected : row.codExpected;
  const requiredSerials = row.items?.flatMap((item) => item.serialsAssigned || []) || [];
  const branchShippers = shippers.filter((shipper) => String(shipper.branchId) === String(row.branchId));
  const edit = (field) => (e) => setForm((current) => ({ ...current, [field]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const body = {};
    if (hasReason) body.reason = form.reason;
    if (assign) {
      body.orderId = row.orderId || row._id;
      body.shipperId = form.shipperId;
    }
    if (action === 'confirm') body.codCollected = due ? Number(form.amount) : 0;
    if (action === 'remit') {
      body.amount = Number(form.amount);
      body.reference = form.reference;
    }
    if (action === 'refund') body.reference = form.reference;
    if (action === 'return') {
      body.serials = form.serials.split(/[\s,;]+/).filter(Boolean);
      body.condition = form.condition;
    }
    onSave(body);
  };

  return (
    <Modal
      isOpen
      onClose={busy ? undefined : onClose}
      title={actionLabels[action]}
      subtitle={`Đơn hàng ${row.orderCode}`}
      size="sm"
      theme="dark"
    >
      <form onSubmit={submit} className="space-y-4">
        {assign && (
          <div>
            <Select
              theme="dark"
              label="Shipper của chi nhánh"
              required
              value={form.shipperId}
              onChange={edit('shipperId')}
              placeholder="Chọn người giao"
              options={branchShippers.map((shipper) => ({
                value: shipper._id,
                label: shipper.fullName
              }))}
            />
            {!branchShippers.length && (
              <p className="mt-2 text-xs font-medium text-amber-300">
                Chi nhánh chưa có shipper đang hoạt động.
              </p>
            )}
          </div>
        )}

        {hasReason && (
          <label className="block text-xs font-semibold text-slate-300">
            Lý do
            <textarea
              required
              minLength={3}
              maxLength={300}
              rows={3}
              value={form.reason}
              onChange={edit('reason')}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </label>
        )}

        {cod &&
          (due > 0 ? (
            <label className="block text-xs font-semibold text-slate-300">
              <span>
                {action === 'remit' ? 'Số tiền thực nhận' : 'Số tiền đã thu từ khách'} ·{' '}
                <strong className="font-mono tabular-nums text-emerald-400">
                  {moneyFormat.format(due)}
                </strong>
              </span>
              <MoneyInput
                required
                min={0}
                step={1}
                value={form.amount}
                onValueChange={(amount) => setForm((current) => ({ ...current, amount }))}
                className="mt-1.5 w-full h-10 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 text-sm font-mono tabular-nums text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          ) : (
            <p className="rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-sm text-slate-300">
              Đơn này không thu COD.
            </p>
          ))}

        {['remit', 'refund'].includes(action) && (
          <Input
            theme="dark"
            label={action === 'remit' ? 'Mã phiếu nộp' : 'Mã giao dịch hoàn tiền'}
            hint={action === 'refund' ? 'Chỉ ghi nhận sau khi đã thực hiện hoàn tiền cho khách.' : undefined}
            required
            minLength={3}
            maxLength={100}
            value={form.reference}
            onChange={edit('reference')}
          />
        )}

        {action === 'return' && requiredSerials.length > 0 && (
          <label className="block text-xs font-semibold text-slate-300">
            Quét hoặc nhập {requiredSerials.length} Serial đã nhận
            <textarea
              required
              rows={3}
              value={form.serials}
              onChange={edit('serials')}
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm font-mono text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <span className="mt-1 block text-xs font-normal text-slate-400">
              Xuống dòng hoặc dùng dấu cách giữa các mã.
            </span>
          </label>
        )}

        {action === 'return' && (
          <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/60 p-3.5">
            <Select
              theme="dark"
              label="Tình trạng hàng hoàn nhận lại"
              value={form.condition}
              onChange={edit('condition')}
              options={[
                { value: 'INTACT', label: 'Nguyên vẹn — Nhập lại tồn kho bán (IN_STOCK)' },
                { value: 'DAMAGED', label: 'Hư hỏng / Lỗi — Chuyển kho lỗi (DEFECTIVE), không cộng tồn bán' }
              ]}
            />
            <label className="flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer leading-relaxed">
              <input
                required
                type="checkbox"
                checked={form.confirmedCheck}
                className="mt-0.5 h-4 w-4 accent-blue-500 shrink-0"
                onChange={(e) => setForm((current) => ({ ...current, confirmedCheck: e.target.checked }))}
              />
              <span>
                Tôi đã kiểm đủ số lượng, đối chiếu đúng Serial và xác nhận tình trạng hàng hoàn như đã chọn.
              </span>
            </label>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <Button variant="secondary" theme="dark" size="md" onClick={onClose} disabled={busy}>
            Đóng
          </Button>
          <Button type="submit" variant="primary" theme="dark" size="md" isLoading={busy}>
            {busy ? 'Đang lưu…' : 'Xác nhận'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function deliveryActions(row, isShipper, canRemit) {
  if (isShipper) {
    if (row.status === 'ASSIGNED') return ['start'];
    if (row.status === 'IN_TRANSIT') return ['confirm', 'fail'];
    if (row.status === 'FINALIZING_DELIVERY') return ['confirm'];
    return [];
  }
  if (row.status === 'ASSIGNED') return ['reassign'];
  if (row.status === 'IN_TRANSIT' && canRemit) return ['fail'];
  if (row.status === 'FAILED') return ['reassign', 'return'];
  if (row.status === 'FINALIZING_RETURN') return ['return'];
  if (row.status === 'DELIVERED' && row.codStatus === 'COLLECTED' && canRemit) return ['remit'];
  if (row.status === 'RETURNED' && row.paymentStatus === 'PAID' && row.paymentMethod !== 'CASH' && canRemit) return ['refund'];
  return [];
}

function DeliveryCard({ row, ready, isShipper, canRemit, onAction }) {
  const recipient = row.recipient || row.customerInfo;
  const actions = ready ? ['assign'] : deliveryActions(row, isShipper, canRemit);
  const displayCodAmount = ready
    ? row.paymentMethod === 'CASH' && row.paymentStatus !== 'PAID'
      ? row.totalAmount
      : 0
    : row.codExpected;

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/95 p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors">
      <div className="space-y-3.5">
        <header className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
          <div className="min-w-0">
            <h2 className="font-mono text-base font-extrabold text-white tracking-tight">
              {row.orderCode}
            </h2>
            {row.trackingCode && (
              <p className="mt-0.5 font-mono text-xs text-slate-400 break-all">
                Vận đơn: {row.trackingCode}
              </p>
            )}
          </div>
          <StatusBadge
            domain="delivery"
            status={ready ? 'READY' : row.status}
            theme="dark"
          />
        </header>

        {recipient && (
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-100">{recipient.fullName}</span>
              {recipient.phone && (
                <a
                  href={`tel:${recipient.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 px-2.5 py-1 text-xs font-mono font-bold text-blue-300 hover:bg-blue-500/25 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{recipient.phone}</span>
                </a>
              )}
            </div>
            {recipient.address && (
              <p className="text-xs text-slate-300 flex items-start gap-1.5 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{recipient.address}</span>
              </p>
            )}
          </div>
        )}

        <ul className="space-y-1.5 text-[13px] text-slate-200">
          {row.items?.map((item, index) => (
            <li key={`${item.sku}-${index}`} className="flex flex-col gap-0.5">
              <div className="flex items-start gap-2">
                <Package className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-white">{item.productName}</strong>{' '}
                  <span className="font-mono tabular-nums text-blue-300 font-bold">× {item.quantity}</span>
                </span>
              </div>
              {item.serialsAssigned?.length > 0 && (
                <span className="pl-6 font-mono text-xs text-slate-400 break-all">
                  Serial: {item.serialsAssigned.join(', ')}
                </span>
              )}
            </li>
          ))}
        </ul>

        <dl className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {row.shipperId?.fullName && (
              <div>
                <dt className="inline text-slate-400">Shipper: </dt>
                <dd className="inline font-semibold text-slate-100">{row.shipperId.fullName}</dd>
              </div>
            )}
            {row.codReference && (
              <div>
                <dt className="inline text-slate-400">Phiếu nộp: </dt>
                <dd className="inline font-mono font-semibold text-slate-100">{row.codReference}</dd>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-sm font-extrabold text-white">
              {moneyFormat.format(displayCodAmount || 0)}
            </span>
            {!ready && (
              <Badge variant={COD_TONE[row.codStatus] || 'neutral'} theme="dark" size="sm" dot>
                {codLabels[row.codStatus] || row.codStatus}
              </Badge>
            )}
          </div>
        </dl>

        {row.history?.length > 0 && (
          <details className="text-xs text-slate-300 pt-1">
            <summary className="cursor-pointer font-semibold text-slate-400 hover:text-slate-200 transition-colors">
              Lịch sử giao hàng ({row.attemptCount || 0} lần nhận hàng)
            </summary>
            <ol className="mt-2 space-y-1.5 pl-3 border-l border-slate-800">
              {[...row.history].reverse().map((entry, index) => (
                <li key={`${entry.at}-${index}`} className="text-xs">
                  <time dateTime={entry.at} className="font-mono text-slate-400">
                    {dateFormat.format(new Date(entry.at))}
                  </time>{' '}
                  · <span className="font-semibold text-slate-200">{statusLabels[entry.status] || entry.status}</span>
                  {entry.reason && <span className="block text-slate-400 mt-0.5">{entry.reason}</span>}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2.5 pt-3 border-t border-slate-800/80">
          {actions.map((action, index) => (
            <Button
              key={action}
              theme="dark"
              variant={index === 0 ? 'primary' : 'secondary'}
              size="md"
              className="flex-1 sm:flex-initial min-h-[42px]"
              onClick={() => onAction(action, row)}
            >
              {actionLabels[action]}
            </Button>
          ))}
        </div>
      )}
    </article>
  );
}

export default function DeliveryPage() {
  const role = useSelector((state) => state.auth.user?.role);
  const isHq = role === 'SUPER_ADMIN';
  const isShipper = role === 'SHIPPER';
  const canRemit = ['SUPER_ADMIN', 'BRANCH_MANAGER'].includes(role);
  const [tab, setTab] = useState('jobs');
  const [status, setStatus] = useState('');
  const [codStatus, setCodStatus] = useState('');
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState([]);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState({ rows: [], totalPages: 1, shippers: [] });
  const [feedback, setFeedback] = useState({ tone: '', text: '' });
  const [loadState, setLoadState] = useState({ key: '', pending: true });
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const filterKey = [tab, status, codStatus, branchId, page, revision].join(':');
  const loading = loadState.key !== filterKey || loadState.pending;

  useEffect(() => {
    if (!isHq) return;
    let disposed = false;
    branchService
      .getBranches()
      .then((res) => {
        if (!disposed) setBranches(res);
      })
      .catch((err) => {
        if (!disposed) setFeedback({ tone: 'error', text: err.message });
      });
    return () => {
      disposed = true;
    };
  }, [isHq]);

  useEffect(() => {
    let disposed = false;
    const params = { page, limit: 12 };
    if (tab === 'jobs' && status) params.status = status;
    if (tab === 'jobs' && codStatus) params.codStatus = codStatus;
    if (tab === 'cod') params.codStatus = 'COLLECTED';
    if (branchId) params.branchId = branchId;

    deliveryService
      .list(tab, params, isShipper)
      .then(([response, shippersResponse]) => {
        if (disposed) return;
        setFeedback((prev) => (prev?.tone === 'error' ? { tone: '', text: '' } : prev));
        setResult({
          rows: response.data.orders || response.data.deliveries,
          totalPages: response.data.pagination.totalPages,
          shippers: shippersResponse?.data?.shippers || []
        });
      })
      .catch((err) => {
        if (disposed) return;
        setResult({ rows: [], totalPages: 1, shippers: [] });
        setFeedback({ tone: 'error', text: err.message || 'Không tải được danh sách giao hàng.' });
      })
      .finally(() => {
        if (!disposed) setLoadState({ key: filterKey, pending: false });
      });
    return () => {
      disposed = true;
    };
  }, [tab, status, codStatus, branchId, page, isShipper, filterKey]);

  const changeTab = (next) => {
    setTab(next);
    setPage(1);
    setFeedback({ tone: '', text: '' });
  };
  const reload = () => setRevision((value) => value + 1);
  const save = async (body) => {
    const { action, row } = selected;
    setBusy(true);
    setActionError('');
    try {
      await deliveryService.perform(action, row, body);
      setFeedback({ tone: 'success', text: 'Đã lưu cập nhật vận đơn.' });
      setSelected(null);
      reload();
    } catch (err) {
      setActionError(err.message || 'Không thể cập nhật vận đơn.');
    } finally {
      setBusy(false);
    }
  };
  const tabs = isShipper
    ? [
        ['jobs', 'Đơn của tôi'],
        ['cod', 'COD chờ nộp']
      ]
    : [
        ['jobs', 'Vận đơn'],
        ['ready', 'Chờ phân công'],
        ['cod', 'COD chờ nộp']
      ];

  return (
    <section className="space-y-5">
      <PageHeader
        theme="dark"
        title={isShipper ? 'Đơn giao của tôi' : 'Điều phối giao hàng'}
        subtitle={
          isShipper
            ? 'Theo dõi chuyến giao, xác nhận giao thành công & nộp tiền COD về chi nhánh'
            : 'Phân công shipper nội bộ, giám sát vận đơn và đối soát thu hộ COD'
        }
        actions={
          <Button
            theme="dark"
            variant="secondary"
            size="md"
            icon={RefreshCw}
            disabled={loading}
            onClick={reload}
          >
            Tải lại
          </Button>
        }
      />

      {/* Tabs + Filters */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => changeTab(id)}
                className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  tab === id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isHq && (
              <div className="w-56">
                <Select
                  theme="dark"
                  aria-label="Chi nhánh"
                  value={branchId}
                  onChange={(e) => {
                    setBranchId(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: '', label: 'Tất cả chi nhánh' },
                    ...branches.map((branch) => ({ value: branch._id, label: branch.name }))
                  ]}
                />
              </div>
            )}

            {tab === 'jobs' && (
              <>
                <div className="w-48">
                  <Select
                    theme="dark"
                    aria-label="Trạng thái COD"
                    value={codStatus}
                    onChange={(e) => {
                      setCodStatus(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: '', label: 'Tất cả COD' },
                      ...Object.entries(codLabels).map(([code, label]) => ({ value: code, label }))
                    ]}
                  />
                </div>
                <div className="w-48">
                  <Select
                    theme="dark"
                    aria-label="Trạng thái vận đơn"
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                    options={[
                      { value: '', label: 'Tất cả vận đơn' },
                      ...Object.entries(statusLabels).map(([code, label]) => ({ value: code, label }))
                    ]}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {feedback?.text && (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
            feedback.tone === 'error'
              ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
          }`}
        >
          {feedback.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-2" role="status" aria-label="Đang tải vận đơn">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
              <div className="flex justify-between">
                <Skeleton theme="dark" className="h-5 w-36" />
                <Skeleton theme="dark" className="h-6 w-28 rounded-full" />
              </div>
              <Skeleton theme="dark" className="h-16 w-full rounded-xl" />
              <Skeleton theme="dark" className="h-4 w-3/4" />
              <Skeleton theme="dark" className="h-10 w-40 rounded-xl" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {!result.rows.length ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90">
              <EmptyState
                theme="dark"
                icon={Truck}
                title="Không có đơn phù hợp"
                description="Hiện chưa có chuyến giao hàng nào thuộc bộ lọc đã chọn."
              />
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {result.rows.map((row) => (
                <DeliveryCard
                  key={row._id}
                  row={row}
                  ready={tab === 'ready'}
                  isShipper={isShipper}
                  canRemit={canRemit}
                  onAction={(action, selectedRow) => {
                    setActionError('');
                    setSelected({ action, row: selectedRow });
                  }}
                />
              ))}
            </div>
          )}

          {result.totalPages > 1 && (
            <nav
              className="flex items-center justify-center gap-3 pt-2 text-xs text-slate-300 tabular-nums"
              aria-label="Trang vận đơn"
            >
              <Button
                theme="dark"
                variant="secondary"
                size="sm"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Trước
              </Button>
              <span className="font-semibold">
                Trang {page} / {result.totalPages}
              </span>
              <Button
                theme="dark"
                variant="secondary"
                size="sm"
                disabled={page >= result.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </Button>
            </nav>
          )}
        </>
      )}

      {selected && (
        <ActionForm
          action={selected.action}
          row={selected.row}
          shippers={result.shippers}
          busy={busy}
          error={actionError}
          onClose={() => setSelected(null)}
          onSave={save}
        />
      )}
    </section>
  );
}
