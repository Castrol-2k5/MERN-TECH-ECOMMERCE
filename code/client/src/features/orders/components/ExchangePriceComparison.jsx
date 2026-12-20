import { formatVND } from '../../../utils/formatters.js';

export default function ExchangePriceComparison({
  priceComparison, setExchangePaymentMethod, exchangePaymentMethod
}) {
  return (
    priceComparison && (
      <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Giá trị sản phẩm mới:</span>
          <span className="font-mono font-bold text-white">
            {formatVND(priceComparison.newTotal)} ({priceComparison.qty} x {formatVND(priceComparison.newUnitPrice)})
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Giá trị sản phẩm cũ:</span>
          <span className="font-mono font-semibold text-slate-400">
            - {formatVND(priceComparison.oldTotal)}
          </span>
        </div>
        <div className="border-t border-slate-800 pt-2 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200">Chênh lệch đối soát:</span>
          <div>
            {priceComparison.diff > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Khách cần bù thêm: +{formatVND(priceComparison.diff)}
              </span>
            ) : priceComparison.diff < 0 ? (
              <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                Cửa hàng hoàn lại khách: -{formatVND(Math.abs(priceComparison.diff))}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Đổi ngang giá: 0 ₫
              </span>
            )}
          </div>
        </div>

        {/* Payment Method when customer pays more */}
        {priceComparison.diff > 0 && (
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-xs text-slate-300">Hình thức thu tiền bù:</span>
            <div className="flex items-center gap-2">
              {['CASH', 'BANK_TRANSFER', 'VNPAY'].map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setExchangePaymentMethod(method)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    exchangePaymentMethod === method
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {method === 'CASH' ? 'Tiền mặt' : method === 'BANK_TRANSFER' ? 'Chuyển khoản' : 'VNPay'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  );
}
