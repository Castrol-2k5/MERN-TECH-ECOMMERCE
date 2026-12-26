import { useEffect, useState } from 'react';
import {
  Gift,
  SlidersHorizontal,
  Users,
  Trash2,
  Coins,
  AlertTriangle,
  PlusCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  FilterBar,
  Input,
  KpiCard,
  Modal,
  MoneyInput,
  PageHeader,
  Skeleton
} from '../../components/common/index.js';
import { confirmAction } from '../../components/common/confirm.js';
import { loyaltyService } from '../../features/loyalty/services/loyaltyService.js';

const EMPTY_REWARD = {
  name: '',
  description: '',
  pointsCost: 100,
  discountAmount: 50000,
  minOrderAmount: 1000000,
  validityDays: 30,
  enabled: true
};

const textareaClass =
  'mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50';
const moneyClass =
  'mt-1.5 w-full h-10 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 text-sm font-mono tabular-nums text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50';

const vnd = (value) => `${Number(value ?? 0).toLocaleString('vi-VN')} ₫`;
const num = (value) => Number(value ?? 0).toLocaleString('vi-VN');

export default function LoyaltyAdminPage() {
  const [activeTab, setActiveTab] = useState('policy');
  const [program, setProgram] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [draft, setDraft] = useState(EMPTY_REWARD);
  const [editingId, setEditingId] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Customer accounts tab state
  const [accountsData, setAccountsData] = useState({
    accounts: [],
    summary: {
      totalOutstandingPoints: 0,
      totalNegativePoints: 0,
      negativeAccountsCount: 0,
      totalAccounts: 0
    },
    pagination: { page: 1, limit: 20, total: 0, totalPages: 1 }
  });
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [accountSearch, setAccountSearch] = useState('');
  const [negativeOnly, setNegativeOnly] = useState(false);
  const [accountPage, setAccountPage] = useState(1);
  const [accountsRefresh, setAccountsRefresh] = useState(0);

  // Adjust points modal state
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustDelta, setAdjustDelta] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  useEffect(() => {
    let active = true;
    loyaltyService
      .getAdmin()
      .then((data) => {
        if (!active) return;
        setProgram(data.program);
        setRewards(data.rewards);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.message || err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'accounts') return undefined;
    let active = true;
    const timer = setTimeout(() => {
      setAccountsLoading(true);
      setError('');
      loyaltyService
        .listAccounts({
          search: accountSearch.trim() || undefined,
          negativeOnly: negativeOnly ? 'true' : undefined,
          page: accountPage,
          limit: 20
        })
        .then((data) => {
          if (active) setAccountsData(data);
        })
        .catch((err) => {
          if (active) setError(err?.response?.data?.message || err.message);
        })
        .finally(() => {
          if (active) setAccountsLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [activeTab, accountSearch, negativeOnly, accountPage, accountsRefresh]);

  const saveProgram = async (event) => {
    event.preventDefault();
    setBusy('program');
    setError('');
    setNotice('');
    try {
      const result = await loyaltyService.updateProgram({
        enabled: program.enabled,
        spendPerPoint: Number(program.spendPerPoint),
        minOrderAmount: Number(program.minOrderAmount)
      });
      setProgram(result);
      setNotice('Đã lưu chính sách tích điểm.');
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    } finally {
      setBusy('');
    }
  };

  const editReward = (reward) => {
    const { name, description, pointsCost, discountAmount, minOrderAmount, validityDays, enabled } = reward;
    setEditingId(reward._id);
    setDraft({
      name,
      description: description || '',
      pointsCost,
      discountAmount,
      minOrderAmount,
      validityDays,
      enabled
    });
  };

  const resetReward = () => {
    setEditingId('');
    setDraft(EMPTY_REWARD);
  };

  const saveReward = async (event) => {
    event.preventDefault();
    setBusy('reward');
    setError('');
    setNotice('');
    try {
      const result = await loyaltyService.saveReward(editingId, {
        ...draft,
        pointsCost: Number(draft.pointsCost),
        discountAmount: Number(draft.discountAmount),
        minOrderAmount: Number(draft.minOrderAmount),
        validityDays: Number(draft.validityDays)
      });
      setRewards((current) =>
        editingId ? current.map((reward) => (reward._id === editingId ? result : reward)) : [result, ...current]
      );
      resetReward();
      setNotice('Đã lưu phần thưởng.');
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    } finally {
      setBusy('');
    }
  };

  const removeReward = async (reward) => {
    if (!(await confirmAction(`Xóa phần thưởng "${reward.name}"? (Chỉ xóa được nếu chưa có khách đổi điểm)`))) {
      return;
    }
    setBusy(`delete-${reward._id}`);
    setError('');
    setNotice('');
    try {
      await loyaltyService.deleteReward(reward._id);
      setRewards((current) => current.filter((item) => item._id !== reward._id));
      if (editingId === reward._id) resetReward();
      setNotice(`Đã xóa phần thưởng "${reward.name}".`);
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    } finally {
      setBusy('');
    }
  };

  const openAdjustModal = (account) => {
    setAdjustTarget(account);
    setAdjustDelta('');
    setAdjustReason('');
    setError('');
    setNotice('');
  };

  const submitAdjustPoints = async (event) => {
    event.preventDefault();
    if (!adjustTarget) return;
    const parsedDelta = Number(adjustDelta);
    if (!Number.isInteger(parsedDelta) || parsedDelta === 0) {
      setError('Số điểm điều chỉnh phải là số nguyên khác 0.');
      return;
    }
    if (adjustReason.trim().length < 3) {
      setError('Vui lòng nhập lý do điều chỉnh (tối thiểu 3 ký tự).');
      return;
    }
    setBusy('adjust');
    setError('');
    setNotice('');
    try {
      const res = await loyaltyService.adjustPoints(adjustTarget.customerId, {
        points: parsedDelta,
        reason: adjustReason.trim()
      });
      setNotice(
        `Đã điều chỉnh ${parsedDelta > 0 ? `+${num(parsedDelta)}` : num(parsedDelta)} điểm cho ${adjustTarget.fullName} (Số dư mới: ${num(res.balanceAfter)} điểm).`
      );
      setAdjustTarget(null);
      setAccountsLoading(true);
      setAccountsRefresh((v) => v + 1);
    } catch (err) {
      setError(err?.response?.data?.message || err.message);
    } finally {
      setBusy('');
    }
  };

  const accountColumns = [
    {
      key: 'fullName',
      header: 'Khách hàng',
      truncate: true,
      maxWidth: 'max-w-[220px]',
      title: (acc) => acc.fullName,
      render: (acc) => <span className="font-semibold text-white">{acc.fullName}</span>
    },
    {
      key: 'contact',
      header: 'Liên hệ',
      render: (acc) => (
        <div className="leading-snug">
          <div className="font-mono text-slate-200">{acc.phone || '—'}</div>
          {acc.email && <div className="text-xs text-slate-400">{acc.email}</div>}
        </div>
      )
    },
    {
      key: 'balance',
      header: 'Số dư điểm',
      numeric: true,
      render: (acc) => (
        <span
          className={`font-mono font-bold ${
            acc.balance < 0 ? 'text-rose-400' : acc.balance > 0 ? 'text-emerald-400' : 'text-slate-300'
          }`}
        >
          {num(acc.balance)} điểm
        </span>
      )
    },
    {
      key: 'entriesCount',
      header: 'Số giao dịch',
      numeric: true,
      render: (acc) => <span className="font-mono text-slate-300">{num(acc.entriesCount)}</span>
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (acc) => (
        <Button
          theme="dark"
          variant="outlinePrimary"
          size="sm"
          icon={PlusCircle}
          onClick={() => openAdjustModal(acc)}
        >
          Điều chỉnh điểm
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        theme="dark"
        title="Chương trình tích điểm"
        subtitle="Quản lý chính sách cộng điểm, danh mục phần thưởng và giám sát ví điểm thành viên (POS & Online). Tích tối đa 1.000 điểm/đơn, hiệu lực 12 tháng. Voucher chỉ dùng online, tối đa 2 lượt đổi mỗi loại/tháng."
        actions={
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('policy')}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'policy'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Chính sách &amp; Phần thưởng</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountsLoading(true);
                setActiveTab('accounts');
              }}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'accounts'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Ví điểm khách hàng</span>
            </button>
          </div>
        }
      />

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {activeTab === 'policy' && (
        <>
          {!program && !error && (
            <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5" role="status">
              <Skeleton theme="dark" className="h-6 w-48" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton theme="dark" className="h-10 w-full" />
                <Skeleton theme="dark" className="h-10 w-full" />
              </div>
            </div>
          )}

          {program && (
            <>
              <form onSubmit={saveProgram} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <SlidersHorizontal className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <span>Chính sách cộng điểm</span>
                </h2>
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={program.enabled}
                    disabled={Boolean(busy)}
                    onChange={(event) => setProgram({ ...program, enabled: event.target.checked })}
                    className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-blue-600"
                  />
                  <span>Bật chương trình tích điểm &amp; đổi thưởng</span>
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-300">
                    <span>Chi tiêu để được 1 điểm (₫)</span>
                    <MoneyInput
                      min="1"
                      max="1000000000"
                      required
                      className={moneyClass}
                      value={program.spendPerPoint}
                      disabled={Boolean(busy)}
                      onValueChange={(raw) => setProgram({ ...program, spendPerPoint: raw })}
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-300">
                    <span>Tiền đơn tối thiểu để tích điểm (₫)</span>
                    <MoneyInput
                      min="0"
                      max="1000000000"
                      required
                      className={moneyClass}
                      value={program.minOrderAmount}
                      disabled={Boolean(busy)}
                      onValueChange={(raw) => setProgram({ ...program, minOrderAmount: raw })}
                    />
                  </label>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Đơn đã cộng điểm vẫn giữ tỷ lệ tại thời điểm hoàn tất khi phát sinh hoàn trả. Khi trả hàng làm thiếu điểm, hệ thống tự động thu hồi voucher chưa dùng hoặc khấu trừ giá trị ưu đãi tương ứng vào tiền hoàn.
                </p>
                <Button type="submit" theme="dark" variant="primary" size="md" isLoading={busy === 'program'} disabled={Boolean(busy)}>
                  {busy === 'program' ? 'Đang lưu…' : 'Lưu chính sách'}
                </Button>
              </form>

              <section className="grid items-start gap-5 lg:grid-cols-2">
                <form onSubmit={saveReward} className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-5">
                  <h2 className="flex items-center gap-2 text-base font-bold text-white">
                    <Gift className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>{editingId ? 'Sửa phần thưởng' : 'Tạo phần thưởng mới'}</span>
                  </h2>
                  <Input
                    theme="dark"
                    label="Tên phần thưởng"
                    required
                    maxLength={100}
                    value={draft.name}
                    disabled={Boolean(busy)}
                    placeholder="VD: Phiếu giảm 50.000đ đơn Online"
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                  <label className="block text-xs font-semibold text-slate-300">
                    <span>Mô tả</span>
                    <textarea
                      maxLength={500}
                      rows={2}
                      className={textareaClass}
                      value={draft.description}
                      disabled={Boolean(busy)}
                      onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      ['pointsCost', 'Điểm cần để đổi', 1, 100000000],
                      ['discountAmount', 'Giá trị phiếu (₫)', 1, 1000000000],
                      ['minOrderAmount', 'Tiền đơn tối thiểu (₫)', 0, 1000000000],
                      ['validityDays', 'Số ngày hiệu lực sau khi đổi', 1, 365]
                    ].map(([key, label, min, max]) =>
                      key === 'discountAmount' || key === 'minOrderAmount' ? (
                        <label key={key} className="block text-xs font-semibold text-slate-300">
                          <span>{label}</span>
                          <MoneyInput
                            min={min}
                            max={max}
                            required
                            className={moneyClass}
                            value={draft[key]}
                            disabled={Boolean(busy)}
                            onValueChange={(raw) => setDraft({ ...draft, [key]: raw })}
                          />
                        </label>
                      ) : (
                        <Input
                          key={key}
                          theme="dark"
                          label={label}
                          type="number"
                          min={min}
                          max={max}
                          required
                          value={draft[key]}
                          disabled={Boolean(busy)}
                          onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                        />
                      )
                    )}
                  </div>
                  <label className="flex items-center gap-2.5 text-sm font-medium text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.enabled}
                      disabled={Boolean(busy)}
                      onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
                      className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-blue-600"
                    />
                    <span>Cho phép khách đổi</span>
                  </label>
                  <div className="flex flex-wrap gap-2.5">
                    <Button type="submit" theme="dark" variant="primary" size="md" isLoading={busy === 'reward'} disabled={Boolean(busy)}>
                      {busy === 'reward' ? 'Đang lưu…' : 'Lưu phần thưởng'}
                    </Button>
                    {editingId && (
                      <Button
                        theme="dark"
                        variant="secondary"
                        size="md"
                        disabled={Boolean(busy)}
                        onClick={resetReward}
                      >
                        Hủy sửa
                      </Button>
                    )}
                  </div>
                </form>

                <div className="space-y-3">
                  <h2 className="text-base font-bold text-white">Danh sách phần thưởng ({rewards.length})</h2>
                  {rewards.length === 0 && (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-sm text-slate-400">
                      Chưa có phần thưởng.
                    </div>
                  )}
                  <ul className="space-y-3">
                    {rewards.map((reward) => (
                      <li
                        key={reward._id}
                        className="flex items-start justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold text-white">{reward.name}</p>
                            <Badge variant={reward.enabled ? 'success' : 'neutral'} theme="dark" size="sm" dot>
                              {reward.enabled ? 'Đang mở' : 'Đang ẩn'}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs text-slate-300 tabular-nums">
                            {num(reward.pointsCost)} điểm · Giảm {vnd(reward.discountAmount)}
                            {reward.minOrderAmount > 0 ? ` · Đơn từ ${vnd(reward.minOrderAmount)}` : ''} · Hạn{' '}
                            {reward.validityDays} ngày
                          </p>
                          {reward.description && (
                            <p className="mt-1 text-xs text-slate-400">{reward.description}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            theme="dark"
                            variant="secondary"
                            size="sm"
                            disabled={Boolean(busy)}
                            onClick={() => editReward(reward)}
                          >
                            Sửa
                          </Button>
                          <Button
                            theme="dark"
                            variant="danger"
                            size="iconSm"
                            disabled={Boolean(busy)}
                            title="Xóa phần thưởng chưa có lịch sử đổi"
                            aria-label={`Xóa ${reward.name}`}
                            onClick={() => removeReward(reward)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </>
          )}
        </>
      )}

      {activeTab === 'accounts' && (
        <section className="space-y-5">
          {/* KPI Summary */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              theme="dark"
              title="Tổng số ví thành viên"
              value={num(accountsData.summary.totalAccounts)}
              icon={Users}
              tone="info"
            />
            <KpiCard
              theme="dark"
              title="Tổng điểm đang lưu hành"
              value={num(accountsData.summary.totalOutstandingPoints)}
              icon={Coins}
              tone="success"
            />
            <KpiCard
              theme="dark"
              title="Ví đang âm điểm"
              value={num(accountsData.summary.negativeAccountsCount)}
              icon={AlertTriangle}
              tone="warning"
            />
            <KpiCard
              theme="dark"
              title="Tổng nợ điểm âm"
              value={num(accountsData.summary.totalNegativePoints)}
              icon={AlertCircle}
              tone="danger"
            />
          </div>

          <FilterBar
            theme="dark"
            searchValue={accountSearch}
            onSearchChange={(val) => {
              setAccountSearch(val);
              setAccountPage(1);
            }}
            searchPlaceholder="Tìm theo tên, SĐT hoặc email khách..."
          >
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer px-2">
              <input
                type="checkbox"
                checked={negativeOnly}
                onChange={(e) => {
                  setNegativeOnly(e.target.checked);
                  setAccountPage(1);
                }}
                className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-amber-500"
              />
              <span>Chỉ hiển thị tài khoản âm điểm</span>
            </label>
          </FilterBar>

          <DataTable
            theme="dark"
            ariaLabel="Danh sách ví điểm khách hàng"
            columns={accountColumns}
            data={accountsData.accounts}
            rowKey="customerId"
            loading={accountsLoading}
            emptyTitle="Không tìm thấy ví điểm phù hợp"
            emptyDescription="Thử thay đổi từ khóa tìm kiếm hoặc bỏ lọc tài khoản âm điểm."
            pagination={
              accountsData.pagination.total > 0
                ? {
                    currentPage: accountPage,
                    totalPages: accountsData.pagination.totalPages,
                    totalItems: accountsData.pagination.total,
                    pageSize: accountsData.pagination.limit || 20,
                    onPageChange: setAccountPage,
                    itemName: 'ví điểm'
                  }
                : null
            }
          />
        </section>
      )}

      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title="Điều chỉnh điểm thành viên"
        subtitle={
          adjustTarget
            ? `${adjustTarget.fullName} (${adjustTarget.phone || adjustTarget.email}) • Hiện có: ${num(adjustTarget.balance)} điểm`
            : undefined
        }
        size="sm"
        theme="dark"
      >
        {adjustTarget && (
          <form onSubmit={submitAdjustPoints} className="space-y-4">
            <Input
              theme="dark"
              label="Số điểm thay đổi (+ để cộng thêm, - để trừ bớt)"
              type="number"
              step="1"
              required
              value={adjustDelta}
              onChange={(e) => setAdjustDelta(e.target.value)}
              placeholder="VD: 50 hoặc -20"
            />

            <label className="block text-xs font-semibold text-slate-300">
              <span>Lý do điều chỉnh (Ghi nhận vào Audit Log)</span>
              <textarea
                rows={3}
                required
                minLength={3}
                maxLength={300}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="VD: Cộng điểm bồi hoàn CSKH / Bù trừ sai sót giao dịch..."
                className={textareaClass}
              />
            </label>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                theme="dark"
                variant="secondary"
                size="md"
                disabled={busy === 'adjust'}
                onClick={() => setAdjustTarget(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                theme="dark"
                variant="primary"
                size="md"
                isLoading={busy === 'adjust'}
                disabled={busy === 'adjust'}
              >
                {busy === 'adjust' ? 'Đang xử lý…' : 'Xác nhận điều chỉnh'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
