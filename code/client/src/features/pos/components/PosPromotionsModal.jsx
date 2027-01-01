import { useMemo, useState } from 'react';
import { TicketPercent, Tag, CheckCircle2, AlertCircle, Clock, Search, X } from 'lucide-react';
import Modal from '../../../components/common/Modal.jsx';
import { formatVND } from '../../../utils/formatters.js';

const formatShortDate = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const renderScopeText = (offer) => {
  const parts = [];
  if (offer.categoryNames?.length > 0) {
    parts.push(`Danh mục: ${offer.categoryNames.join(', ')}`);
  }
  if (offer.skuLabels?.length > 0) {
    const shown = offer.skuLabels.slice(0, 2).join(', ');
    const more = offer.skuLabels.length > 2 ? ` (+${offer.skuLabels.length - 2})` : '';
    parts.push(`SKU: ${shown}${more}`);
  }
  return parts.length > 0 ? parts.join(' • ') : 'Áp dụng toàn bộ sản phẩm';
};

export const PosPromotionsModal = ({
  isOpen,
  onClose,
  evaluation,
  hasCart = false,
  couponCode = '',
  branchName = '',
  onSelectCoupon,
  onClearCoupon,
  onRequestCustomerPhone
}) => {
  const [filter, setFilter] = useState('ALL'); // ALL | AUTOMATIC | CODE
  const [query, setQuery] = useState('');

  const matchOffer = (offer) => {
    if (filter !== 'ALL' && offer.trigger !== filter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      offer.name?.toLowerCase().includes(q) ||
      offer.code?.toLowerCase().includes(q) ||
      (offer.categoryNames || []).some((c) => c.toLowerCase().includes(q)) ||
      (offer.skuLabels || []).some((s) => s.toLowerCase().includes(q))
    );
  };

  const browseList = useMemo(
    () => (evaluation?.evaluated || []).filter(matchOffer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [evaluation?.evaluated, filter, query]
  );

  const eligibleList = useMemo(
    () => (evaluation?.eligibleList || []).filter(matchOffer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [evaluation?.eligibleList, filter, query]
  );

  const ineligibleList = useMemo(
    () => (evaluation?.ineligibleList || []).filter(matchOffer),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [evaluation?.ineligibleList, filter, query]
  );

  const totalCount = evaluation?.evaluated?.length || 0;

  const renderOfferCard = (offer, dimmed = false) => {
    const isCode = offer.trigger === 'CODE';
    const isSelectedCode = isCode && couponCode && offer.code === couponCode;
    const discountLabel =
      offer.discountType === 'PERCENT'
        ? `Giảm ${offer.discountValue}%${offer.maxDiscountAmount ? ` (tối đa ${formatVND(offer.maxDiscountAmount)})` : ''}`
        : `Giảm ${formatVND(offer.discountValue)}`;

    return (
      <div
        key={offer._id || offer.code || offer.name}
        className={`p-3 rounded-xl border transition-colors ${
          offer.isApplied || isSelectedCode
            ? 'bg-emerald-950/35 border-emerald-500/60'
            : dimmed
              ? 'bg-slate-950/50 border-slate-800/80 opacity-80'
              : 'bg-slate-950 border-slate-800 hover:border-blue-500/60'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap ${
                  isCode
                    ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                    : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                }`}
              >
                {isCode ? <Tag className="w-3 h-3 shrink-0" /> : <TicketPercent className="w-3 h-3 shrink-0" />}
                {isCode ? `Mã: ${offer.code}` : 'Tự động'}
              </span>
              {offer.isApplied && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/20 text-emerald-300 whitespace-nowrap">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  Đang áp dụng
                </span>
              )}
              <span className="text-xs font-bold text-cyan-300 tabular-nums">{discountLabel}</span>
            </div>

            <p className="text-sm font-semibold text-slate-100 leading-snug">{offer.name}</p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span>{renderScopeText(offer)}</span>
              {offer.minOrderAmount > 0 && (
                <span className="tabular-nums">• Đơn từ {formatVND(offer.minOrderAmount)}</span>
              )}
              {offer.maxUsesPerCustomer && (
                <span className="tabular-nums">• Tối đa {offer.maxUsesPerCustomer} lượt/khách</span>
              )}
              {offer.remainingUses !== null && (
                <span className="tabular-nums">• Còn {offer.remainingUses} lượt</span>
              )}
              {offer.endsAt && (
                <span className="inline-flex items-center gap-1 tabular-nums whitespace-nowrap">
                  <Clock className="w-3 h-3 shrink-0" />
                  HSD: {formatShortDate(offer.endsAt)}
                </span>
              )}
            </div>

            {hasCart && offer.estimatedDiscount > 0 && !dimmed && (
              <p className="text-xs font-semibold text-emerald-400 tabular-nums">
                Ước tính giảm cho giỏ hiện tại: -{formatVND(offer.estimatedDiscount)}
              </p>
            )}

            {dimmed && offer.reason && (
              <div className="flex items-start gap-1.5 text-xs text-amber-300/95 bg-amber-950/35 border border-amber-500/25 rounded-lg px-2.5 py-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                <span>{offer.reason}</span>
              </div>
            )}
          </div>

          {/* Action button */}
          <div className="shrink-0 flex flex-col items-end gap-1.5">
            {isCode && isSelectedCode ? (
              <button
                type="button"
                onClick={() => onClearCoupon?.()}
                className="px-2.5 py-1.5 rounded-lg border border-slate-600 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                Bỏ mã
              </button>
            ) : isCode && offer.status === 'ELIGIBLE' ? (
              <button
                type="button"
                onClick={() => {
                  onSelectCoupon?.(offer.code);
                  onClose?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
              >
                Áp dụng mã
              </button>
            ) : isCode && offer.status === 'BROWSE' ? (
              <button
                type="button"
                onClick={() => {
                  onSelectCoupon?.(offer.code);
                  onClose?.();
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                title="Chọn sẵn mã để áp dụng khi thêm sản phẩm"
              >
                Chọn trước
              </button>
            ) : offer.status === 'NEEDS_PHONE' ? (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onRequestCustomerPhone?.();
                }}
                className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
              >
                Nhập SĐT [F4]
              </button>
            ) : !isCode && offer.status === 'ELIGIBLE' ? (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                Tự áp khi đủ
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      theme="dark"
      size="lg"
      title="Ưu đãi & Mã giảm giá tại quầy"
      subtitle={
        branchName
          ? `${branchName} • ${totalCount} chương trình kênh POS đang hiệu lực`
          : `${totalCount} chương trình kênh POS đang hiệu lực`
      }
      footer={
        <div className="w-full flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Lưu ý: Chỉ áp dụng 1 ưu đãi giảm sâu nhất; không cộng dồn với chiết khấu tay [F8].
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold cursor-pointer whitespace-nowrap"
          >
            Đóng
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Filter pills + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {[
              { id: 'ALL', label: `Tất cả (${totalCount})` },
              { id: 'AUTOMATIC', label: 'Tự động' },
              { id: 'CODE', label: 'Mã giảm giá' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên chương trình, mã, danh mục..."
              className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm ưu đãi"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {totalCount === 0 ? (
          <div className="p-8 text-center rounded-xl border border-slate-800 bg-slate-950/60">
            <TicketPercent className="w-10 h-10 mx-auto text-slate-600 mb-2" />
            <p className="text-sm font-semibold text-slate-300">
              Hiện chưa có chương trình ưu đãi kênh POS nào đang hoạt động.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Bạn vẫn có thể dùng chiết khấu tay trong hạn mức [F8] nếu cần.
            </p>
          </div>
        ) : !hasCart ? (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-400">
              Chưa có sản phẩm trong giỏ — hiển thị toàn bộ ưu đãi đang chạy để thu ngân tư vấn khách.
            </p>
            {browseList.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Không tìm thấy ưu đãi phù hợp bộ lọc.</p>
            ) : (
              browseList.map((offer) => renderOfferCard(offer, false))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Eligible section */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Áp dụng được ngay ({eligibleList.length})
              </h4>
              {eligibleList.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                  Giỏ hàng hiện tại chưa khớp chương trình nào. Xem điều kiện các ưu đãi bên dưới để tư vấn khách mua thêm.
                </p>
              ) : (
                <div className="space-y-2">
                  {eligibleList.map((offer) => renderOfferCard(offer, false))}
                </div>
              )}
            </div>

            {/* Ineligible section */}
            {ineligibleList.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
                  Chưa đủ điều kiện ({ineligibleList.length})
                </h4>
                <div className="space-y-2">
                  {ineligibleList.map((offer) => renderOfferCard(offer, true))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

export default PosPromotionsModal;
