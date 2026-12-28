import MoneyInput from '../../components/common/MoneyInput.jsx';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Landmark, ShieldAlert, ArrowRightLeft } from 'lucide-react';
import { cashflowService } from '../../features/accounting/services/cashflowService.js';
import branchService from '../../features/branches/services/branchService.js';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  KpiCard,
  Modal,
  PageHeader
} from '../../components/common/index.js';

const accounts = {
  DRAWER: 'Két thu ngân',
  SAFE: 'Két chi nhánh',
  BANK: 'Ngân hàng',
  GATEWAY: 'Cổng thanh toán (VNPay/Stripe)',
  SHIPPER: 'COD shipper giữ',
  UNSPECIFIED: 'Nguồn chi chưa phân loại',
  EXPENSE_REGISTER: 'Chi phí đã duyệt'
};
const ACCOUNT_POCKET_ORDER = ['DRAWER', 'SAFE', 'BANK', 'GATEWAY', 'SHIPPER', 'UNSPECIFIED'];

const kinds = {
  ORDER_PAYMENT: 'Thanh toán đơn',
  LEGACY_PAYMENT: 'Thanh toán dữ liệu cũ',
  ORDER_REFUND: 'Hoàn tiền',
  ORDER_VOID: 'Hủy hóa đơn',
  POS_VOUCHER: 'Phiếu thu/chi POS',
  POS_DROP_OUT: 'Nộp tiền từ két thu ngân',
  POS_DROP_IN: 'Nhận tiền vào két chi nhánh',
  SAFE_DEPOSIT_OUT: 'Rút két sắt nộp ngân hàng',
  SAFE_DEPOSIT_IN: 'Nhận tiền nộp ngân hàng',
  SETTLEMENT_OUT: 'Chi bù trừ liên chi nhánh',
  SETTLEMENT_IN: 'Nhận bù trừ liên chi nhánh',
  VENDOR_PAYMENT: 'Thanh toán nhà cung cấp',
  APPROVED_EXPENSE: 'Chi phí được duyệt',
  COD_COLLECTED: 'Shipper thu COD',
  COD_REMITTED_OUT: 'Shipper nộp COD',
  COD_REMITTED_IN: 'Chi nhánh nhận COD'
};
const asVnd = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const asDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const displayAmount = (value) => (value == null ? '—' : asVnd.format(value));
const emptyFilters = { from: '', to: '', account: '', branchId: '', search: '' };
const filterClass =
  'mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none';

export default function BranchCashflowPage() {
  const authUser = useSelector((state) => state.auth?.user);
  const role = authUser?.role;
  const [branches, setBranches] = useState([]);
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [refresh, setRefresh] = useState(0);

  // Safe -> Bank deposit modal state
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositForm, setDepositForm] = useState({ branchId: '', amount: '', bankReference: '', note: '' });
  const [depositBusy, setDepositBusy] = useState(false);
  const [depositError, setDepositError] = useState('');

  useEffect(() => {
    let current = true;
    branchService
      .getBranches()
      .then((list) => {
        if (current) setBranches(list || []);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => {
    let current = true;
    const load = async () => {
      try {
        const params = Object.fromEntries(
          Object.entries({ ...filters, page, limit: pageSize }).filter(([, value]) => value)
        );
        const response = await cashflowService.list(params);
        if (current) {
          setResult(response.data);
          setError('');
        }
      } catch (cause) {
        if (current) {
          setResult(null);
          setError(cause.response?.data?.message || 'Không thể tải sổ dòng tiền.');
        }
      } finally {
        if (current) setLoading(false);
      }
    };
    load();
    return () => {
      current = false;
    };
  }, [filters, page, pageSize, refresh]);

  const branchName = (id) => branches.find((branch) => String(branch._id) === String(id))?.name || id || '—';
  const summary = result?.summary;
  const filterInput = (name) => ({
    value: draft[name],
    onChange: (event) => setDraft({ ...draft, [name]: event.target.value })
  });
  const movePage = (nextPage) => {
    setLoading(true);
    setPage(nextPage);
  };

  const openDepositModal = () => {
    const defaultBranchId =
      role === 'SUPER_ADMIN'
        ? filters.branchId || branches.find((b) => !b.isHeadquarter)?._id || branches[0]?._id || ''
        : authUser?.branchId || '';
    setDepositForm({ branchId: defaultBranchId, amount: '', bankReference: '', note: '' });
    setDepositError('');
    setDepositOpen(true);
  };

  const submitDeposit = async (event) => {
    event.preventDefault();
    setDepositBusy(true);
    setDepositError('');
    setNotice('');
    try {
      const payload = {
        amount: Number(depositForm.amount),
        bankReference: depositForm.bankReference.trim(),
        note: depositForm.note.trim()
      };
      if (role === 'SUPER_ADMIN' && depositForm.branchId) {
        payload.branchId = depositForm.branchId;
      }
      const res = await cashflowService.deposit(payload);
      const dep = res.data?.deposit;
      setNotice(
        `Đã ghi nhận phiếu nộp két ra ngân hàng ${dep?.depositCode || ''} (${displayAmount(payload.amount)} • Chứng từ ${payload.bankReference.toUpperCase()}).`
      );
      setDepositOpen(false);
      setLoading(true);
      setRefresh((v) => v + 1);
    } catch (err) {
      setDepositError(err?.response?.data?.message || err.message || 'Không thể ghi nhận phiếu nộp ngân hàng.');
    } finally {
      setDepositBusy(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-100">
      <PageHeader
        title="Dòng tiền chi nhánh"
        subtitle="Tra chứng từ thu, chi, nộp COD, nộp két ra ngân hàng và bù trừ liên chi nhánh. Mặc định 7 ngày gần nhất."
        badge="Sổ quỹ & Đối soát"
        badgeVariant="info"
        actions={
          <>
            <Button
              type="button"
              variant="success"
              theme="dark"
              size="sm"
              leftIcon={Landmark}
              onClick={openDepositModal}
            >
              Nộp két ra Ngân hàng (SAFE → BANK)
            </Button>
            <Link
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 h-9 text-xs font-semibold text-blue-300 hover:bg-slate-800 transition-colors whitespace-nowrap"
              to="/portal/admin/audit-logs"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>Mở nhật ký kiểm toán</span>
            </Link>
          </>
        }
      />

      <form
        className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:grid-cols-3 xl:grid-cols-6"
        onSubmit={(event) => {
          event.preventDefault();
          setLoading(true);
          setFilters({ ...draft });
          setPage(1);
        }}
      >
        <label className="text-xs font-medium text-slate-300">
          Từ ngày
          <input className={filterClass} type="date" {...filterInput('from')} />
        </label>
        <label className="text-xs font-medium text-slate-300">
          Đến ngày
          <input className={filterClass} type="date" {...filterInput('to')} />
        </label>
        <label className="text-xs font-medium text-slate-300">
          Nguồn tiền
          <select className={filterClass} {...filterInput('account')}>
            <option value="">Tất cả nguồn</option>
            {Object.entries(accounts).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {role === 'SUPER_ADMIN' && (
          <label className="text-xs font-medium text-slate-300">
            Chi nhánh
            <select className={filterClass} {...filterInput('branchId')}>
              <option value="">Toàn chuỗi</option>
              {branches.map((branch) => (
                <option key={branch._id} value={branch._id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="text-xs font-medium text-slate-300">
          Mã chứng từ
          <input className={filterClass} placeholder="Mã đơn, phiếu, vận đơn" {...filterInput('search')} />
        </label>
        <button
          className="self-end rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 cursor-pointer"
          type="submit"
        >
          Xem dòng tiền
        </button>
      </form>

      {loading && <p role="status" className="text-sm text-slate-400">Đang tải chứng từ…</p>}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
          {error}{' '}
          <button
            type="button"
            className="underline font-semibold cursor-pointer"
            onClick={() => {
              setLoading(true);
              setRefresh((value) => value + 1);
            }}
          >
            Thử lại
          </button>
        </div>
      )}

      {summary && (
        <div className="space-y-4">
          {/* 4 KPI dòng tiền tổng quan */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              title="Thu từ bên ngoài"
              value={displayAmount(summary.receipts)}
              tone="success"
              icon={ArrowRightLeft}
            />
            <KpiCard
              title="Chi ra bên ngoài"
              value={displayAmount(summary.payments)}
              tone="danger"
              icon={ArrowRightLeft}
            />
            <KpiCard
              title="COD chờ nộp đến cuối kỳ"
              value={displayAmount(summary.pendingCod)}
              tone="warning"
              icon={Landmark}
            />
            <KpiCard
              title="Chi phí đã duyệt trong kỳ"
              value={displayAmount(summary.approvedExpenses)}
              tone="purple"
              icon={ShieldAlert}
            />
          </div>

          {/* Chi tiết biến động thuần từng túi tiền (summary.accounts) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <ArrowRightLeft className="h-3.5 w-3.5 text-cyan-400" />
              <span>Biến động thuần theo từng nguồn tiền (Kỳ đã chọn)</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {ACCOUNT_POCKET_ORDER.map((accKey) => {
                const netVal = Number(summary.accounts?.[accKey] || 0);
                return (
                  <div
                    key={accKey}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5"
                  >
                    <p className="text-xs text-slate-400 truncate" title={accounts[accKey]}>
                      {accounts[accKey]}
                    </p>
                    <p
                      className={`mt-1 font-mono text-sm font-bold tabular-nums whitespace-nowrap ${
                        netVal > 0 ? 'text-emerald-400' : netVal < 0 ? 'text-rose-400' : 'text-slate-300'
                      }`}
                    >
                      {displayAmount(netVal)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {result && (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xs">
            <h2 className="border-b border-slate-800 px-4 py-3 text-sm font-bold text-white">
              Chứng từ trong kỳ ({result.total})
            </h2>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-xs">
                <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    {['Ngày giờ', 'Chi nhánh', 'Chứng từ', 'Nghiệp vụ', 'Nguồn tiền', 'Biến động'].map((label, idx) => (
                      <th
                        key={label}
                        className={`border-b border-slate-800 px-3 py-3.5 whitespace-nowrap ${
                          idx === 5 ? 'text-right' : ''
                        }`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {result.entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-3 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                        {asDate.format(new Date(entry.at))}
                      </td>
                      <td className="px-3 py-3 text-slate-200 whitespace-nowrap">{branchName(entry.branchId)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="font-mono font-semibold text-white">{entry.code}</div>
                        {entry.orderCode && <div className="text-xs text-slate-400">{entry.orderCode}</div>}
                        {entry.reference && (
                          <div className="text-xs text-slate-400 truncate max-w-[200px]" title={entry.reference}>
                            {entry.reference}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-200 whitespace-nowrap">
                        <div>{kinds[entry.kind] || entry.kind}</div>
                        {entry.transfer && (
                          <Badge variant="info" theme="dark" size="sm" dot={false} className="mt-1">
                            Điều chuyển nội bộ
                          </Badge>
                        )}
                        {entry.estimated && <div className="text-xs text-slate-400 mt-0.5">Suy từ dữ liệu cũ</div>}
                      </td>
                      <td className="px-3 py-3 text-slate-300 whitespace-nowrap">{accounts[entry.account] || '—'}</td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-bold whitespace-nowrap tabular-nums ${
                          entry.amount < 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {displayAmount(entry.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.entries.length === 0 && (
                <div className="p-4">
                  <EmptyState
                    icon={Landmark}
                    title="Không có chứng từ"
                    description="Không có chứng từ dòng tiền nào trong phạm vi đã chọn."
                    theme="dark"
                  />
                </div>
              )}
            </div>
            <DataTablePagination
              currentPage={page}
              totalPages={Math.max(1, Math.ceil((result.total || 0) / pageSize))}
              pageSize={pageSize}
              totalItems={result.total || 0}
              onPageChange={(nextPage) => movePage(nextPage)}
              onPageSizeChange={(newSize) => {
                setLoading(true);
                setPageSize(newSize);
                setPage(1);
              }}
              pageSizeOptions={[10, 20, 25, 50]}
              variant="dark"
              itemName="chứng từ"
            />
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xs">
            <h2 className="border-b border-slate-800 px-4 py-3 text-sm font-bold text-white">Đối chiếu ca đã chốt</h2>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full min-w-[600px] border-separate border-spacing-0 text-left text-xs">
                <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm text-xs uppercase tracking-wider text-slate-400">
                  <tr>
                    {['Ca', 'Chi nhánh', 'Dự kiến', 'Thực đếm', 'Chênh lệch'].map((label, idx) => (
                      <th
                        key={label}
                        className={`border-b border-slate-800 px-3 py-3 whitespace-nowrap ${
                          idx >= 2 ? 'text-right' : ''
                        }`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {result.shiftChecks.map((shift) => (
                    <tr key={shift.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="px-3 py-3 font-mono font-semibold text-white whitespace-nowrap">{shift.shiftCode}</td>
                      <td className="px-3 py-3 text-slate-300 whitespace-nowrap">{branchName(shift.branchId)}</td>
                      <td className="px-3 py-3 text-right font-mono text-slate-200 whitespace-nowrap tabular-nums">
                        {displayAmount(shift.expectedEndingBalance)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-slate-200 whitespace-nowrap tabular-nums">
                        {displayAmount(shift.actualEndingBalance)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-bold whitespace-nowrap tabular-nums ${
                          shift.discrepancy !== 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        {displayAmount(shift.discrepancy)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.shiftChecks.length === 0 && (
              <p className="p-4 text-xs text-slate-400">Chưa có ca chốt trong kỳ.</p>
            )}
          </section>
        </>
      )}

      {/* Modal Nộp két sắt ra Ngân hàng (SAFE -> BANK) */}
      <Modal
        isOpen={depositOpen}
        onClose={() => !depositBusy && setDepositOpen(false)}
        title="Nộp tiền từ két sắt ra Ngân hàng"
        subtitle="Điều chuyển nội bộ SAFE → BANK có chứng từ đối soát"
        size="sm"
        theme="dark"
      >
        <div className="space-y-4">
          {depositError && (
            <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
              {depositError}
            </p>
          )}

          <form onSubmit={submitDeposit} className="space-y-3.5">
            {role === 'SUPER_ADMIN' && (
              <label className="block text-xs font-medium text-slate-300">
                Chi nhánh thực hiện nộp tiền
                <select
                  required
                  value={depositForm.branchId}
                  onChange={(e) => setDepositForm({ ...depositForm, branchId: e.target.value })}
                  className={filterClass}
                >
                  <option value="">-- Chọn chi nhánh --</option>
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block text-xs font-medium text-slate-300">
              Số tiền nộp (₫)
              <MoneyInput
                min={1}
                step={1}
                required
                value={depositForm.amount}
                onValueChange={(raw) => setDepositForm({ ...depositForm, amount: raw })}
                placeholder="VD: 15.000.000"
                className={filterClass}
              />
            </label>

            <label className="block text-xs font-medium text-slate-300">
              Mã giấy nộp tiền / Chứng từ ngân hàng (duy nhất)
              <input
                type="text"
                required
                minLength={3}
                maxLength={80}
                value={depositForm.bankReference}
                onChange={(e) => setDepositForm({ ...depositForm, bankReference: e.target.value })}
                placeholder="VD: VCB-20261212-001"
                className={filterClass}
              />
            </label>

            <label className="block text-xs font-medium text-slate-300">
              Ghi chú (Tùy chọn)
              <textarea
                rows={2}
                maxLength={300}
                value={depositForm.note}
                onChange={(e) => setDepositForm({ ...depositForm, note: e.target.value })}
                placeholder="VD: Nộp doanh thu tiền mặt & COD cuối ngày vào TK Vietcombank..."
                className={filterClass}
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={() => setDepositOpen(false)}
                disabled={depositBusy}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                variant="success"
                theme="dark"
                size="sm"
                loading={depositBusy}
                disabled={depositBusy}
              >
                Xác nhận nộp ngân hàng
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
