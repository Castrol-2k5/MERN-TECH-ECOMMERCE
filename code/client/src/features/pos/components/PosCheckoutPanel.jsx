import MoneyInput from '../../../components/common/MoneyInput.jsx';
import { formatVND as formatVnd } from '../../../utils/formatters.js';
import { useState } from 'react';
import { 
  User, 
  Banknote, 
  QrCode, 
  Landmark,
  Tag, 
  AlertTriangle,
  Search,
  History,
  ShieldCheck,
  ZoomIn,
  X,
  TicketPercent,
  CheckCircle2
} from 'lucide-react';
import posService from '../services/posService.js';
import Modal from '../../../components/common/Modal.jsx';

const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/;

export const PosCheckoutPanel = ({
  customerInfo,
  onUpdateCustomer,
  subtotal = 0,
  discount = 0,
  isDiscountLocked = false,
  tax = 0,
  total = 0,
  prepaidAmount = 0,
  returnCredit = 0,
  tabMode = 'SALE',
  hasReturnSelected = false,
  amountDue = null,
  customerPaid = 0,
  change = 0,
  onUpdateDiscount,
  onUpdateCustomerPaid,
  paymentMethod = 'CASH',
  onSelectPaymentMethod,
  refundMethod,
  onSelectRefundMethod,
  needsApproval = false,
  onCheckout,
  isProcessing = false,
  missingSerialCount = 0,
  itemCount = 0,
  branchBankInfo = null,
  currentShift = null,
  onOpenShiftModal,
  customerInputRef,
  discountInputRef,
  promotion = null,
  supportsPromotions = false,
  posOffersCount = 0,
  eligibleOffersCount = 0,
  onOpenPromotionsModal
}) => {
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [isQrZoomed, setIsQrZoomed] = useState(false);
  const [isTypingCash, setIsTypingCash] = useState(false);
  const [couponDraft, setCouponDraft] = useState('');
  const [phoneInput, setPhoneInput] = useState(customerInfo?.phone || '');
  const [nameInput, setNameInput] = useState(customerInfo?.fullName || '');
  const [addressInput, setAddressInput] = useState(customerInfo?.address || '');
  const [customerError, setCustomerError] = useState('');
  const [crmResult, setCrmResult] = useState(null);
  const [isLookingUpCrm, setIsLookingUpCrm] = useState(false);

  const openCustomer = () => {
      setPhoneInput(customerInfo?.phone || '');
      setNameInput(customerInfo?.fullName || '');
      setAddressInput(customerInfo?.address || '');
      setCustomerError('');
      setCrmResult(null);
      setShowCustomerModal(true);
  };

  const handleLookupCustomer = async () => {
    const cleanPhone = phoneInput.trim();
    if (!cleanPhone || !VN_PHONE_REGEX.test(cleanPhone)) {
      setCustomerError('Vui lòng nhập đủ SĐT hợp lệ (10 số) để tra cứu CRM.');
      return;
    }
    setIsLookingUpCrm(true);
    setCustomerError('');
    try {
      const data = await posService.lookupCustomerByPhone(cleanPhone);
      setCrmResult(data);
      if (data?.found && data.customer) {
        if (data.customer.fullName) setNameInput(data.customer.fullName);
        if (data.customer.address) setAddressInput(data.customer.address);
      }
    } catch (err) {
      setCustomerError(err?.response?.data?.message || err?.message || 'Không thể tra cứu thông tin khách hàng.');
    } finally {
      setIsLookingUpCrm(false);
    }
  };

  const formatShortChip = (num) => {
    if (num >= 1000000) {
      const tr = Number((num / 1000000).toFixed(2));
      return `${tr} Tr`;
    }
    if (num >= 1000) return `${Math.round(num / 1000)}k`;
    return `${num}đ`;
  };

  const effectiveAmountDue = amountDue !== null ? amountDue : total - prepaidAmount - returnCredit;
  const isExchange = tabMode === 'EXCHANGE_RETURN';
  const isRefund = isExchange && effectiveAmountDue < 0;
  const duePositive = Math.max(0, Math.round(effectiveAmountDue || 0));

  const typedCashSuggestions = (() => {
    if (!isTypingCash || !customerPaid || customerPaid <= 0) return [];
    const results = [];
    let candidate = customerPaid;
    while (candidate < 100000) {
      candidate *= 10;
    }
    while (candidate <= 500000000 && results.length < 4) {
      if (candidate !== customerPaid) {
        results.push(candidate);
      }
      candidate *= 10;
    }
    return results;
  })();

  const defaultRoundingSuggestions = (() => {
    if (duePositive <= 0) return [0];
    const set = new Set([duePositive]);
    [100000, 500000, 1000000, 5000000].forEach((step) => {
      const rounded = Math.ceil(duePositive / step) * step;
      if (rounded > duePositive) set.add(rounded);
    });
    return Array.from(set).slice(0, 4);
  })();

  const quickMoneyDenominations = typedCashSuggestions.length > 0 ? typedCashSuggestions : defaultRoundingSuggestions;

  const handleSaveCustomer = (e) => {
    e.preventDefault();
    const cleanPhone = phoneInput.trim();
    const cleanName = nameInput.trim();

    if (cleanPhone && !VN_PHONE_REGEX.test(cleanPhone)) {
      setCustomerError('Số điện thoại không đúng định dạng di động Việt Nam (VD: 0912345678).');
      return;
    }

    onUpdateCustomer({
      fullName: cleanName || (cleanPhone ? 'Khách hàng tại quầy' : 'Khách vãng lai'),
      phone: cleanPhone,
      address: addressInput.trim(),
      isRegisteredAccount: Boolean(crmResult?.found && crmResult.customer?.isRegisteredAccount),
      loyaltyBalance:
        crmResult?.found && crmResult.customer?.isRegisteredAccount
          ? Number(crmResult.customer?.loyaltyBalance || 0)
          : null
    });
    setCustomerError('');
    setShowCustomerModal(false);
  };

  const appliedOffer = supportsPromotions ? promotion?.quote?.applied : null;
  const promoDiscountAmount = supportsPromotions ? Number(promotion?.quote?.discountAmount || 0) : 0;
  const activeCouponCode = promotion?.couponCode || '';
  const isManualDiscountLocked = isDiscountLocked || Boolean(appliedOffer);
  const isVnpayUnavailable = tabMode === 'SALE' && paymentMethod === 'VNPAY';

  const handleApplyCouponDraft = () => {
    const clean = couponDraft.trim().toUpperCase();
    if (!clean || !promotion?.setCouponCode || isProcessing) return;
    if (discount > 0) onUpdateDiscount?.(0);
    promotion.setCouponCode(clean);
  };

  const isInsufficientCash =
    paymentMethod === 'CASH' && effectiveAmountDue > 0 && customerPaid < effectiveAmountDue;
  const isCheckoutDisabled =
    !currentShift ||
    isVnpayUnavailable ||
    (isRefund && !refundMethod) ||
    (tabMode === 'EXCHANGE_RETURN' ? !hasReturnSelected : itemCount === 0) ||
    missingSerialCount > 0 ||
    isProcessing ||
    isInsufficientCash;

  return (
    <div className="w-full md:w-80 xl:w-96 shrink-0 bg-slate-900 border-l border-slate-800 flex flex-col justify-between h-full min-h-0 select-none text-slate-100">
      <div className="p-3.5 space-y-3 flex-1 min-h-0 overflow-y-auto scrollbar-thin">
        {/* 1. Customer Header Bar (F4) + Soft Nudge tích điểm */}
        <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
          <div className="p-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{customerInfo?.fullName || 'Khách vãng lai'}</p>
                <p className="text-xs font-mono text-slate-400 truncate tabular-nums">{customerInfo?.phone || 'Khách lẻ (Không lưu SĐT)'}</p>
              </div>
            </div>
            <button
              type="button"
              ref={customerInputRef}
              onClick={openCustomer}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-md border border-slate-700 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Đổi</span>
              <kbd className="text-[11px] text-blue-400 font-bold bg-slate-900 px-1 py-0.5 rounded border border-slate-700 leading-none">F4</kbd>
            </button>
          </div>

          {customerInfo?.phone && customerInfo?.isRegisteredAccount ? (
            <div className="px-2.5 py-1.5 border-t border-slate-800/80 bg-emerald-950/30 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                Khách thành viên
              </span>
              <span className="font-mono font-bold text-emerald-400 tabular-nums">
                {Number(customerInfo.loyaltyBalance || 0).toLocaleString('vi-VN')} điểm
              </span>
            </div>
          ) : !customerInfo?.phone && (subtotal >= 500000 || itemCount > 0) ? (
            <button
              type="button"
              onClick={openCustomer}
              className="w-full text-left px-2.5 py-1.5 border-t border-slate-800/80 bg-blue-950/25 hover:bg-blue-950/45 text-[11px] text-blue-300 transition-colors cursor-pointer"
            >
              Nhập SĐT [F4] để tích điểm thành viên &amp; áp ưu đãi theo khách
            </button>
          ) : null}
        </div>

        {/* 2. Khối Ưu đãi & Giảm giá (Gộp chung theo quy tắc không cộng dồn) */}
        <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-200 inline-flex items-center gap-1.5">
              <TicketPercent className="w-4 h-4 text-emerald-400 shrink-0" />
              Ưu đãi &amp; Giảm giá
            </span>
            {onOpenPromotionsModal && (
              <button
                type="button"
                onClick={onOpenPromotionsModal}
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  eligibleOffersCount > 0
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {eligibleOffersCount > 0
                  ? `Có ${eligibleOffersCount} ưu đãi`
                  : `Xem ưu đãi (${posOffersCount})`}
              </button>
            )}
          </div>

          {supportsPromotions && (
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={couponDraft}
                  onChange={(e) => setCouponDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCouponDraft();
                    }
                  }}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="Nhập mã giảm giá..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 font-mono uppercase focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={!couponDraft.trim() || promotion?.loading || isProcessing}
                  onClick={handleApplyCouponDraft}
                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-45 text-xs font-bold text-white whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                >
                  Áp dụng
                </button>
              </div>

              <div aria-live="polite" className="space-y-1">
                {promotion?.loading && (
                  <p className="text-[11px] text-slate-400">Đang kiểm tra ưu đãi...</p>
                )}
                {promotion?.error && (
                  <p className="text-[11px] text-rose-300">{promotion.error}</p>
                )}
                {appliedOffer && (
                  <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/35 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-emerald-300 truncate" title={appliedOffer.name}>
                        {appliedOffer.code ? `Mã ${appliedOffer.code}` : 'Tự động'} • {appliedOffer.name}
                      </p>
                      <p className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                        -{formatVnd(promoDiscountAmount)}
                      </p>
                    </div>
                    {activeCouponCode && (
                      <button
                        type="button"
                        onClick={() => {
                          promotion.setCouponCode('');
                          setCouponDraft('');
                        }}
                        className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Bỏ mã
                      </button>
                    )}
                  </div>
                )}
                {promotion?.quote?.couponMessage && (
                  <p className="text-[11px] text-amber-300">{promotion.quote.couponMessage}</p>
                )}
              </div>
            </div>
          )}

          {/* Chiết khấu tay thu ngân [F8] */}
          <div className={supportsPromotions ? 'pt-2 border-t border-slate-800/80 space-y-1' : 'space-y-1'}>
            <div className="flex items-center justify-between text-slate-400">
              <span className="flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                Chiết khấu tay:
              </span>
              <div className="flex items-center gap-1">
                <MoneyInput
                  ref={discountInputRef}
                  min="0"
                  max={subtotal}
                  step="10000"
                  disabled={isManualDiscountLocked}
                  value={appliedOffer ? 0 : discount}
                  onValueChange={(raw) => {
                    const val = Math.max(0, parseInt(raw, 10) || 0);
                    onUpdateDiscount(subtotal > 0 ? Math.min(subtotal, val) : val);
                  }}
                  className="w-24 text-right bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-xs text-rose-400 font-mono tabular-nums focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <kbd className="text-[11px] text-slate-400 bg-slate-800 px-1 py-0.5 rounded border border-slate-700 leading-none">F8</kbd>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 text-right">
              {isDiscountLocked
                ? 'Chiết khấu đã khóa theo đơn gốc'
                : appliedOffer
                  ? 'Không cộng dồn với ưu đãi hệ thống'
                  : 'Thu ngân giảm tối đa 5% / 500k'}
            </p>
          </div>
        </div>

        {/* 3. Tổng kết & TỔNG THANH TOÁN */}
        <div
          className={`p-3 rounded-xl border space-y-2 ${
            effectiveAmountDue < 0
              ? 'bg-amber-950/35 border-amber-700/50'
              : 'bg-blue-950/35 border-blue-800/50'
          }`}
        >
          <div className="space-y-1 text-xs pb-2 border-b border-slate-700/50">
            <div className="flex justify-between text-slate-300">
              <span className="tabular-nums">Tiền hàng ({itemCount} món)</span>
              <span className="font-mono text-slate-100 tabular-nums">{formatVnd(subtotal)}</span>
            </div>
            {promoDiscountAmount > 0 && (
              <div className="flex justify-between text-emerald-400 font-medium">
                <span>Ưu đãi hệ thống</span>
                <span className="font-mono tabular-nums">-{formatVnd(promoDiscountAmount)}</span>
              </div>
            )}
            {discount > 0 && !appliedOffer && (
              <div className="flex justify-between text-rose-300 font-medium">
                <span>Chiết khấu tay</span>
                <span className="font-mono tabular-nums">-{formatVnd(discount)}</span>
              </div>
            )}
            {prepaidAmount > 0 && (
              <div className="flex justify-between text-emerald-400 font-semibold">
                <span>Đã thanh toán Online</span>
                <span className="font-mono tabular-nums">-{formatVnd(prepaidAmount)}</span>
              </div>
            )}
            {returnCredit > 0 && (
              <div className="flex justify-between text-amber-400 font-semibold">
                <span>Giá trị hàng trả lại</span>
                <span className="font-mono tabular-nums">-{formatVnd(returnCredit)}</span>
              </div>
            )}
          </div>

          <div className="flex items-end justify-between gap-2">
            <div>
              <div
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  effectiveAmountDue < 0 ? 'text-amber-300' : 'text-blue-300'
                }`}
              >
                {prepaidAmount > 0 || returnCredit > 0
                  ? effectiveAmountDue < 0
                    ? 'Cần hoàn lại khách'
                    : isExchange && effectiveAmountDue === 0 ? 'Đổi ngang giá' : 'Cần thu thêm'
                  : 'Khách phải thanh toán'}
              </div>
              <div className="text-[11px] text-slate-400 tabular-nums">
                Đã gồm VAT ({formatVnd(tax)})
              </div>
            </div>
            <div
              className={`text-2xl font-black font-mono tracking-tight tabular-nums leading-none ${
                effectiveAmountDue < 0 ? 'text-amber-400' : 'text-blue-400'
              }`}
            >
              {formatVnd(Math.abs(effectiveAmountDue))}
            </div>
          </div>
          {(prepaidAmount > 0 || returnCredit > 0) && (
            <div className="text-[11px] text-slate-400 font-mono tabular-nums">
              Tổng hàng lấy mới: {formatVnd(total)}
            </div>
          )}
        </div>

        {isRefund && (
          <fieldset className="space-y-2">
            <legend className="whitespace-nowrap text-sm font-bold text-amber-300">Phương thức hoàn tiền cho khách</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['CASH', 'Tiền mặt', Banknote],
                ['BANK_TRANSFER', 'Chuyển khoản', Landmark]
              ].map(([method, label, Icon]) => (
                <button key={method} type="button" aria-pressed={refundMethod === method}
                  onClick={() => onSelectRefundMethod(method)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-bold cursor-pointer ${
                    refundMethod === method ? 'border-amber-400 bg-amber-500/10 text-amber-300'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-400'
                  }`}>
                  <Icon className="h-5 w-5" />
                  {label}
                </button>
              ))}
            </div>
            <p className="text-xs leading-5 text-slate-300" aria-live="polite">
              {!refundMethod ? 'Chọn cách hoàn tiền trước khi tiếp tục.'
                : refundMethod === 'CASH' ? 'Khoản hoàn được ghi nhận là tiền chi từ quỹ ca.'
                  : 'Đối chiếu tài khoản nhận với khách. POS chỉ ghi nhận, không tự chuyển tiền.'}
            </p>
            {needsApproval && <p className="text-xs text-amber-300">Khoản hoàn trên 5.000.000 ₫ cần quản lý duyệt. Chưa chi tiền cho khách.</p>}
          </fieldset>
        )}

        {(!isExchange || effectiveAmountDue > 0) && <>
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-2">
            Phương thức thanh toán:
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => onSelectPaymentMethod('CASH')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                paymentMethod === 'CASH'
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400 shadow-md shadow-emerald-500/10'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Banknote className="w-4 h-4" />
              <span>Tiền mặt</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectPaymentMethod('BANK_TRANSFER')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                paymentMethod === 'BANK_TRANSFER'
                  ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-500/10'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Landmark className="w-4 h-4" />
              <span>VietQR / CK</span>
            </button>

            <button
              type="button"
              disabled
              title="VNPAY QR tại quầy chưa hỗ trợ — sẽ mở rộng ở phiên bản sau"
              className="relative p-2 rounded-xl border border-slate-800/80 bg-slate-950/50 text-slate-500 flex flex-col items-center justify-center gap-0.5 text-xs font-bold whitespace-nowrap opacity-60 cursor-not-allowed"
            >
              <QrCode className="w-4 h-4" />
              <span>VNPAY QR</span>
              <span className="text-[10px] font-semibold text-amber-400/90 leading-none">
                Sắp hỗ trợ
              </span>
            </button>
          </div>
        </div>

        {/* Conditional Payment Method Details */}
        {paymentMethod === 'CASH' ? (
          <div className="space-y-2.5 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-300 shrink-0">Khách đưa:</span>
              <div className="relative flex items-center w-40">
                <MoneyInput
                  placeholder="0"
                  value={customerPaid || ''}
                  onValueChange={(raw) => {
                    const digits = raw;
                    const parsed = digits ? Math.min(999999999, parseInt(digits, 10)) : 0;
                    setIsTypingCash(parsed > 0);
                    onUpdateCustomerPaid(parsed);
                  }}
                  className="w-full text-right bg-slate-900 border border-slate-700 rounded-lg pl-2 pr-10 py-1.5 text-sm font-mono font-bold tabular-nums text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
                <span className="absolute right-6 text-xs font-semibold text-slate-500 pointer-events-none">đ</span>
                {customerPaid > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsTypingCash(false);
                      onUpdateCustomerPaid(0);
                    }}
                    title="Xóa số tiền"
                    aria-label="Xóa số tiền khách đưa"
                    className="absolute right-1.5 p-0.5 rounded text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick cash buttons (Ngân hàng / Làm tròn thông minh) */}
            <div className="space-y-1">
              {typedCashSuggestions.length > 0 && (
                <div className="text-xs text-slate-400 flex items-center justify-between">
                  <span>Gợi ý nhanh theo số đang nhập:</span>
                  <button
                    type="button"
                    onClick={() => setIsTypingCash(false)}
                    className="text-slate-300 hover:text-white underline cursor-pointer"
                  >
                    Gợi ý theo đơn
                  </button>
                </div>
              )}
              <div className="flex flex-wrap gap-1.5">
                {quickMoneyDenominations.map((denom, idx) => {
                  const isExact = typedCashSuggestions.length === 0 && denom === duePositive;
                  const isEnough = duePositive > 0 && denom >= duePositive;
                  const label = isExact ? (duePositive > 0 ? `Vừa đủ (${formatShortChip(denom)})` : 'Vừa đủ (0đ)') : formatShortChip(denom);
                  return (
                    <button
                      key={`${denom}-${idx}`}
                      type="button"
                      onClick={() => {
                        setIsTypingCash(false);
                        onUpdateCustomerPaid(denom);
                      }}
                      className={`px-2 py-1 rounded-lg border text-xs font-mono font-semibold tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                        isExact
                          ? 'bg-blue-600/20 border-blue-500/50 text-blue-300 hover:bg-blue-600/30'
                          : isEnough && typedCashSuggestions.length > 0
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700/70 text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tiền thừa trả khách */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-400">Tiền thối lại:</span>
              <span className={`font-mono text-sm font-bold tabular-nums ${change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {change >= 0 ? formatVnd(change) : `Thiếu ${formatVnd(Math.abs(change))}`}
              </span>
            </div>
            {isInsufficientCash && (
              <p className="text-xs text-rose-400 font-medium">
                Số tiền khách đưa chưa đủ để thanh toán đơn hàng.
              </p>
            )}
          </div>
        ) : paymentMethod === 'BANK_TRANSFER' ? (
          (() => {
            const hasCustomBank = Boolean(branchBankInfo?.bankBin && branchBankInfo?.accountNumber);
            const bankBin = hasCustomBank ? branchBankInfo.bankBin : '970422';
            const bankName = hasCustomBank ? (branchBankInfo.bankName || 'Ngân hàng Chi nhánh') : 'MB Bank (TechOne HQ)';
            const accountNumber = hasCustomBank ? branchBankInfo.accountNumber : '0901234567';
            const accountName = hasCustomBank ? (branchBankInfo.accountName || 'TECHONE') : 'CONG TY CO PHAN TECHONE';
            const transferNote = `TECHONE POS ${customerInfo?.phone || 'KHACH LE'}`;
            const qrAmount = Math.max(0, Math.round(effectiveAmountDue || 0));
            const vietQrUrl = `https://img.vietqr.io/image/${encodeURIComponent(bankBin)}-${encodeURIComponent(accountNumber)}-compact2.png?amount=${qrAmount}&addInfo=${encodeURIComponent(transferNote)}&accountName=${encodeURIComponent(accountName)}`;

            return (
              <div className="bg-slate-950 p-3 rounded-xl border border-cyan-500/30 space-y-2.5">
                <button
                  type="button"
                  onClick={() => setIsQrZoomed(true)}
                  title="Bấm để phóng to mã VietQR"
                  className="group relative w-40 h-40 mx-auto bg-white p-1.5 rounded-xl flex items-center justify-center shadow-md overflow-hidden cursor-pointer ring-2 ring-transparent hover:ring-cyan-400 transition-all"
                >
                  <img
                    src={vietQrUrl}
                    alt="Mã VietQR chuyển khoản"
                    className="w-full h-full object-contain"
                  />
                  <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-slate-900/85 text-cyan-300 text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
                    <ZoomIn className="w-3 h-3" />
                    <span>Phóng to</span>
                  </span>
                </button>
                <div className="text-xs space-y-1 bg-slate-900/90 border border-slate-800 rounded-lg p-2.5">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Ngân hàng:</span>
                    <span className="font-bold text-cyan-300 text-right">{bankName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Số TK:</span>
                    <span className="font-mono font-bold text-white tabular-nums">{accountNumber}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Chủ TK:</span>
                    <span className="font-semibold text-slate-200 text-right">{accountName}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Số tiền:</span>
                    <span className="font-mono font-bold text-emerald-400 tabular-nums">{formatVnd(qrAmount)}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Nội dung:</span>
                    <span className="font-mono text-amber-300 text-right">{transferNote}</span>
                  </div>
                </div>
                <p className="text-xs text-center text-slate-400">
                  Bấm vào mã QR để phóng to cho khách dễ quét, kiểm tra tiền vào rồi bấm Thanh toán [F9].
                </p>

                {/* Modal Phóng to Mã VietQR */}
                <Modal
                  isOpen={isQrZoomed}
                  onClose={() => setIsQrZoomed(false)}
                  theme="dark"
                  size="sm"
                  title="Quét Mã VietQR Thanh Toán"
                  footer={
                    <button
                      type="button"
                      onClick={() => setIsQrZoomed(false)}
                      className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Đóng màn hình phóng to
                    </button>
                  }
                >
                  <div className="space-y-4">
                    <div className="w-72 h-72 sm:w-80 sm:h-80 mx-auto bg-white p-3 rounded-2xl shadow-lg flex items-center justify-center">
                      <img
                        src={vietQrUrl}
                        alt="Mã VietQR phóng to"
                        className="w-full h-full object-contain"
                      />
                    </div>

                    <div className="text-xs space-y-1.5 bg-slate-950 border border-slate-800 rounded-2xl p-3.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Ngân hàng:</span>
                        <span className="font-bold text-cyan-300">{bankName}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Số tài khoản:</span>
                        <span className="font-mono font-bold text-white tabular-nums">{accountNumber}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Chủ tài khoản:</span>
                        <span className="font-semibold text-slate-200">{accountName}</span>
                      </div>
                      <div className="flex justify-between gap-2 pt-1 border-t border-slate-800">
                        <span className="text-slate-400">Số tiền thanh toán:</span>
                        <span className="font-mono font-black text-base text-emerald-400 tabular-nums">{formatVnd(qrAmount)}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Nội dung CK:</span>
                        <span className="font-mono font-bold text-amber-300">{transferNote}</span>
                      </div>
                    </div>
                  </div>
                </Modal>
              </div>
            );
          })()
        ) : null}

        </>}

        {/* Warning if shift is not opened */}
        {!currentShift && (
          <button
            type="button"
            onClick={() => onOpenShiftModal?.()}
            className="w-full text-left p-3 bg-amber-950/50 hover:bg-amber-900/50 border border-amber-500/50 rounded-xl flex items-center gap-2.5 text-xs text-amber-200 transition-colors cursor-pointer"
          >
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
            <p className="leading-snug">
              <strong>Chưa mở ca bán hàng.</strong> Bấm vào đây để mở ca &amp; nhập quỹ đầu ca trước khi thanh toán.
            </p>
          </button>
        )}

        {/* Warning if missing serials */}
        {missingSerialCount > 0 && (
          <div className="p-3 bg-amber-950/40 border border-amber-600/40 rounded-xl flex items-center gap-2.5 text-xs text-amber-300">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-400" />
            <p className="leading-snug">
              Còn <strong>{missingSerialCount}</strong> sản phẩm chưa được gán mã Serial / IMEI. Vui lòng gán đủ để thanh toán.
            </p>
          </div>
        )}
      </div>

      {/* Checkout Submit Action (F9) */}
      <div className="p-4 border-t border-slate-800 bg-slate-950">
        <button
          type="button"
          disabled={isCheckoutDisabled}
          onClick={onCheckout}
          className={`w-full py-3.5 disabled:bg-slate-800 disabled:text-slate-600 text-white font-extrabold whitespace-nowrap text-xs xl:text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer disabled:cursor-not-allowed active:scale-[0.99] ${
            tabMode === 'EXCHANGE_RETURN'
              ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/25'
              : 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/25'
          }`}
        >
          {isProcessing ? (
            <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <span>
                {tabMode === 'EXCHANGE_RETURN'
                  ? effectiveAmountDue < 0
                    ? needsApproval ? 'GỬI DUYỆT HOÀN TIỀN' : 'HOÀN TIỀN & IN PHIẾU'
                    : effectiveAmountDue > 0
                      ? 'THU THÊM & IN PHIẾU ĐỔI/TRẢ'
                      : 'ĐỔI/TRẢ & IN PHIẾU'
                  : tabMode === 'CLICK_COLLECT'
                    ? 'BÀN GIAO & IN HÓA ĐƠN'
                    : 'THANH TOÁN & IN HÓA ĐƠN'}
              </span>
              <kbd
                className={`px-1.5 py-0.5 text-white text-[11px] rounded font-mono font-bold ${
                  tabMode === 'EXCHANGE_RETURN' ? 'bg-amber-800' : 'bg-blue-800'
                }`}
              >
                F9
              </kbd>
            </>
          )}
        </button>
      </div>

      {/* Customer Modal */}
      <Modal
        isOpen={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        theme="dark"
        size="sm"
        title="Thông tin khách hàng & Tra cứu CRM"
      >
        <form onSubmit={handleSaveCustomer} className="space-y-3">
          <div>
            <label className="text-xs text-slate-400 block mb-1">Số điện thoại (Tùy chọn cho khách lẻ):</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => {
                  setPhoneInput(e.target.value);
                  setCrmResult(null);
                  if (customerError) setCustomerError('');
                }}
                placeholder="VD: 0909000005"
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500 font-mono tabular-nums"
                autoFocus
              />
              <button
                type="button"
                onClick={handleLookupCustomer}
                disabled={isLookingUpCrm}
                className="px-3 py-2 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-semibold rounded-xl flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
              >
                <Search className="w-3.5 h-3.5" />
                {isLookingUpCrm ? 'Đang tìm...' : 'Tra cứu'}
              </button>
            </div>
          </div>

          {/* CRM Lookup Result */}
          {crmResult?.found && (
            <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-emerald-300 flex items-center gap-1.5 tabular-nums">
                  <History className="w-3.5 h-3.5 shrink-0" />
                  Khách hàng quen ({crmResult.summary?.totalCompletedOrders || 0} đơn hoàn tất)
                </span>
                <span className="font-mono font-bold text-emerald-400 tabular-nums whitespace-nowrap">
                  {formatVnd(crmResult.summary?.totalSpent || 0)}
                </span>
              </div>
              {crmResult.customer?.isRegisteredAccount && (
                <div className="flex items-center justify-between gap-2 text-xs text-cyan-300 bg-cyan-950/35 border border-cyan-500/25 rounded-lg px-2.5 py-1.5 tabular-nums">
                  <span>Điểm tích lũy thành viên</span>
                  <strong className="font-mono text-cyan-200">
                    {Number(crmResult.customer.loyaltyBalance || 0).toLocaleString('vi-VN')} điểm
                  </strong>
                </div>
              )}
              {crmResult.summary?.warrantyCount > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-amber-300 tabular-nums">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Có {crmResult.summary.warrantyCount} phiếu bảo hành ghi nhận trên hệ thống</span>
                </div>
              )}
              {Array.isArray(crmResult.recentOrders) && crmResult.recentOrders.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-emerald-500/20 max-h-28 overflow-y-auto scrollbar-thin">
                  <p className="text-xs text-slate-400">Lịch sử gần nhất:</p>
                  {crmResult.recentOrders.slice(0, 5).map((ord, idx) => (
                    <div key={ord._id || ord.orderCode || idx} className="flex items-center justify-between gap-2 text-xs text-slate-300">
                      <span className="font-mono text-slate-200 shrink-0">{ord.orderCode}</span>
                      <span className="text-slate-400 truncate flex-1">{ord.firstItemName || ord.orderStatus}</span>
                      <span className="font-mono text-emerald-300 tabular-nums shrink-0">{formatVnd(ord.totalAmount || 0)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {crmResult && !crmResult.found && (
            <div className="p-2.5 bg-slate-950/70 border border-slate-800 rounded-xl text-xs text-slate-400">
              Chưa có lịch sử mua hàng với số điện thoại này — thu ngân nhập tên bên dưới để lưu thông tin kích hoạt E-Warranty.
            </div>
          )}

          <div>
            <label className="text-xs text-slate-400 block mb-1">Họ và tên khách:</label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Khách vãng lai"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="text-xs text-slate-400 block mb-1">Địa chỉ (Tùy chọn):</label>
            <input
              type="text"
              value={addressInput}
              onChange={(e) => setAddressInput(e.target.value)}
              placeholder="Số nhà, đường, quận/huyện..."
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
          {customerError && (
            <p className="text-xs text-rose-400">{customerError}</p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCustomerModal(false)}
              className="px-3 py-1.5 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-700 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-500 cursor-pointer"
            >
              Xác nhận
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PosCheckoutPanel;
