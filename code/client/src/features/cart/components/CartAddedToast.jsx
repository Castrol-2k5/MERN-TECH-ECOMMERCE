import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShoppingBag, X, ArrowRight } from 'lucide-react';
import { formatVND } from '../../../utils/formatters.js';

export const CartAddedToast = ({ notice, totalQuantity, onClose }) => {
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 4000);
    return () => clearTimeout(timer);
  }, [notice, onClose]);

  if (!notice) return null;

  const displayName = notice.productName || notice.name || 'Sản phẩm';
  const qty = notice.quantity || 1;
  const price = Number(notice.price ?? notice.unitPrice ?? 0);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="h-1 bg-emerald-500" aria-hidden="true" />

        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900 truncate">
              Đã thêm vào giỏ hàng
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pb-3 flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-slate-50 border border-slate-100 p-1 shrink-0 flex items-center justify-center overflow-hidden">
            {notice.image ? (
              <img
                src={notice.image}
                alt={displayName}
                className="w-full h-full object-contain"
              />
            ) : (
              <ShoppingBag className="w-6 h-6 text-slate-400" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 line-clamp-2 leading-snug">
              {displayName}
            </p>
            {notice.sku && (
              <p className="font-mono text-xs text-slate-500 truncate mt-0.5">
                {notice.sku}
              </p>
            )}
            <p className="text-xs font-extrabold text-blue-600 tabular-nums mt-0.5">
              {formatVND(price)} <span className="text-slate-500 font-semibold">× {qty}</span>
            </p>
          </div>
        </div>

        <div className="bg-slate-50 border-t border-slate-100 px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-600 tabular-nums">
            Giỏ hàng: <strong className="text-slate-900">{totalQuantity}</strong> sản phẩm
          </span>
          <Link
            to="/cart"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
          >
            <span>Xem giỏ hàng</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CartAddedToast;
