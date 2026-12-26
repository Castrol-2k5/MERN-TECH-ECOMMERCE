import { useEffect, useRef, useState } from 'react';
import { Gift, Coins, ArrowLeft, Copy, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { loyaltyService } from '../../features/loyalty/services/loyaltyService.js';
import Modal from '../../components/common/Modal.jsx';
import DataTablePagination from '../../components/common/DataTablePagination.jsx';

const number = (value) => Number(value ?? 0).toLocaleString('vi-VN');
const vnd = (value) => `${number(value)} ₫`;
const date = (value) => new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
const HISTORY_LABELS = { EARN: 'Tích điểm đơn hàng', ADJUST: 'Điều chỉnh điểm đơn hàng', REDEEM: 'Đổi phần thưởng' };
const VOUCHER_LABELS = {
  RESERVED_OR_USED: 'Đang giữ cho đơn hoặc đã sử dụng',
  EXPIRED: 'Đã hết hạn',
  SUSPENDED: 'Đã thu hồi / tạm khóa do hoàn trả đơn hàng',
  UNAVAILABLE: 'Mã chưa khả dụng'
};
const PAGE_SIZE = 12;

function createRequestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export default function LoyaltyPage() {
  const [wallet, setWallet] = useState(null);
  const [page, setPage] = useState(1);
  const [refreshCount, setRefreshCount] = useState(0);
  const [selectedReward, setSelectedReward] = useState(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestIds = useRef(new Map());

  useEffect(() => {
    let active = true;
    loyaltyService.getWallet(page).then((data) => {
      if (active) setWallet(data);
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [page, refreshCount]);

  const redeem = async () => {
    setWorking(true);
    setNotice('');
    setError('');
    const rewardId = selectedReward._id;
    try {
      if (!requestIds.current.has(rewardId)) requestIds.current.set(rewardId, createRequestId());
      const entry = await loyaltyService.redeem(rewardId, requestIds.current.get(rewardId));
      requestIds.current.delete(rewardId);
      setNotice(`Đổi thành công. Mã của bạn là ${entry.voucherCode}.`);
      setPage(1);
      setRefreshCount((count) => count + 1);
      setSelectedReward(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setWorking(false);
    }
  };

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setNotice(`Đã sao chép mã ${code}.`);
    } catch {
      setNotice('Hãy chọn và sao chép mã hiển thị trong lịch sử đổi thưởng.');
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-7 px-4 py-8 text-slate-900">
      <Link to="/account/profile" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950">
        <ArrowLeft size={16} aria-hidden="true" /> Tài khoản của tôi
      </Link>

      <header className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 border border-slate-800 p-6 sm:p-8 text-white shadow-xl">
        <div className="flex items-center gap-2 text-sm text-slate-300"><Coins size={18} aria-hidden="true" /> Điểm TechOne</div>
        <h1 className="mt-2 text-3xl font-bold tabular-nums">{wallet ? `${number(wallet.balance)} điểm` : 'Điểm và phần thưởng'}</h1>
        {wallet?.program.enabled && (
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Tích 1 điểm cho mỗi {vnd(wallet.program.spendPerPoint)} thực trả trên đơn đã thanh toán và hoàn tất.
            {wallet.program.minOrderAmount > 0 && ` Áp dụng từ ${vnd(wallet.program.minOrderAmount)} mỗi đơn.`}
            {' '}Tối đa {number(wallet.program.maxOrderPoints)} điểm/đơn. Điểm tích có hạn 12 tháng và được điều chỉnh khi hoàn hoặc hủy đơn.
            {' '}Mỗi tháng đổi tối đa {wallet.program.monthlyLimit} lần cho mỗi loại voucher. Tài khoản đã đổi có thể dùng một voucher trên website cùng một khuyến mãi tự động. Không dùng kèm mã giảm giá khác.
          </p>
        )}
        {wallet && !wallet.program.enabled && <p className="mt-3 text-sm text-slate-300">Chương trình đang tạm dừng tích điểm và đổi thưởng.</p>}
        {wallet?.balance < 0 && <p className="mt-3 text-sm text-amber-200">Điểm đã dùng của đơn hoàn sẽ được bù bằng điểm tích từ các đơn sau.</p>}
      </header>

      {error && <p role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="break-words rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900">{notice}</p>}
      {!wallet && !error && <p role="status" className="text-slate-600">Đang tải số dư điểm…</p>}

      {wallet?.program.enabled && (
        <section aria-labelledby="rewards-heading">
          <h2 id="rewards-heading" className="mb-4 flex items-center gap-2 text-xl font-bold"><Gift size={21} aria-hidden="true" /> Đổi thưởng</h2>
          {wallet.rewards.length === 0 && <p className="text-sm text-slate-600">Chưa có phần thưởng khả dụng.</p>}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wallet.rewards.map((reward) => (
              <article key={reward._id} className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-blue-300 transition-colors">
                <h3 className="font-semibold text-slate-900">{reward.name}</h3>
                {reward.description && <p className="text-sm text-slate-600">{reward.description}</p>}
                <p className="text-sm text-slate-700 tabular-nums">Giảm {vnd(reward.discountAmount)}{reward.minOrderAmount > 0 && ` từ đơn ${vnd(reward.minOrderAmount)}`}. Áp dụng cho đơn đặt Online trên website, hiệu lực {reward.validityDays} ngày sau khi đổi.</p>
                <button type="button" disabled={reward.remainingThisMonth === 0 || wallet.balance < reward.pointsCost || working}
                  onClick={() => { setSelectedReward(reward); setError(''); setNotice(''); }}
                  className="mt-auto rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors tabular-nums disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed">
                  {reward.remainingThisMonth === 0 ? 'Hết lượt tháng này' : wallet.balance >= reward.pointsCost ? `Đổi ${number(reward.pointsCost)} điểm` : `Thiếu ${number(reward.pointsCost - wallet.balance)} / ${number(reward.pointsCost)} điểm`}
                </button>
              </article>
            ))}
          </div>
          <Modal
            isOpen={Boolean(selectedReward)}
            onClose={() => !working && setSelectedReward(null)}
            theme="light"
            size="sm"
            title="Xác nhận đổi phần thưởng"
            footer={
              <div className="flex justify-end gap-2 w-full">
                <button
                  type="button"
                  disabled={working}
                  onClick={() => setSelectedReward(null)}
                  className="rounded-xl border border-slate-200 hover:bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={working}
                  onClick={redeem}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {working ? 'Đang đổi…' : 'Xác nhận đổi'}
                </button>
              </div>
            }
          >
            {selectedReward && (
              <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
                Đổi <strong>{number(selectedReward.pointsCost)} điểm</strong> lấy{' '}
                <strong>{selectedReward.name}</strong>?
              </p>
            )}
          </Modal>
        </section>
      )}

      {wallet && (
        <section aria-labelledby="history-heading" className="space-y-3">
          <h2 id="history-heading" className="text-xl font-bold">Lịch sử điểm và phiếu ưu đãi</h2>
          {wallet.entries.length === 0 && <p className="text-sm text-slate-600">Chưa có giao dịch điểm.</p>}
          {wallet.entries.length > 0 && (
            <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {wallet.entries.map((entry) => (
                <li key={entry._id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{HISTORY_LABELS[entry.type]}</p>
                    <p className="text-sm text-slate-600 tabular-nums">{entry.orderCode || entry.rewardName || 'Điều chỉnh điểm'} · {date(entry.createdAt)}</p>
                    {entry.reason && (
                      <p className="mt-1 text-xs text-slate-600">{entry.reason}</p>
                    )}
                    {entry.voucherCode && (
                      <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                        <Ticket size={16} aria-hidden="true" />
                        <code className="break-all font-mono">{entry.voucherCode}</code>
                        <span className="text-slate-600 tabular-nums">{VOUCHER_LABELS[entry.voucherStatus] || `Hạn ${date(entry.voucherExpiresAt)}`}</span>
                        {entry.voucherStatus === 'AVAILABLE' && (
                          <button type="button" onClick={() => copyCode(entry.voucherCode)} className="rounded-lg border border-slate-300 hover:bg-slate-100 p-1.5 text-slate-700 cursor-pointer" aria-label="Sao chép mã">
                            <Copy size={14} aria-hidden="true" />
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="text-right tabular-nums">
                    <p className={entry.points > 0 ? 'font-bold text-emerald-700' : 'font-bold text-slate-900'}>{entry.points > 0 && '+'}{number(entry.points)} điểm</p>
                    <p className="text-xs text-slate-600">Số dư {number(entry.balanceAfter)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {wallet.total > PAGE_SIZE && (
            <div className="rounded-2xl border border-slate-200 overflow-hidden">
              <DataTablePagination
                variant="light"
                currentPage={page}
                pageSize={PAGE_SIZE}
                totalItems={wallet.total}
                onPageChange={setPage}
                itemLabel="giao dịch"
              />
            </div>
          )}
        </section>
      )}
    </main>
  );
}
