import { formatVND as formatPrice } from '../../../utils/formatters.js';
import { Trash2, Plus, Minus, Hash, AlertCircle, ShoppingCart, RotateCcw } from 'lucide-react';
import { usePosDisplayPrefs } from '../utils/posDisplayConfig.js';
import PosDisplayOptionsButton from './PosDisplayOptionsButton.jsx';

export const PosCartTable = ({
  items = [],
  tabMode = 'SALE',
  returnItems = [],
  productVariantsMap = {},
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOpenSerialModal,
  onRemoveSerial,
  onSwitchSku,
  onSetReturnQty,
  onSetReturnCondition,
  onToggleReturnSerial
}) => {
  const { prefs } = usePosDisplayPrefs();

  if (items.length === 0 && tabMode !== 'EXCHANGE_RETURN') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-900/40 select-none">
        <div className="w-16 h-16 rounded-full bg-slate-800/80 border border-slate-700/60 flex items-center justify-center text-slate-500 mb-3">
          <ShoppingCart className="w-8 h-8" />
        </div>
        <p className="font-semibold text-slate-300 text-sm">Giỏ hàng đang trống</p>
        <p className="text-xs text-slate-500 max-w-xs mt-1">
          Quét mã vạch [F2] hoặc chạm chọn sản phẩm từ danh mục bên trái để thêm vào đơn
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-900/60">
      {/* Header toolbar */}
      <div className="px-3 py-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 whitespace-nowrap text-xs text-slate-400 bg-slate-900">
        <span className="font-medium">
          Danh sách mặt hàng ({items.reduce((sum, it) => sum + it.quantity, 0)})
        </span>
        <div className="flex items-center gap-2">
          <PosDisplayOptionsButton label="Hiển thị" />
          <button
            type="button"
            onClick={onClearCart}
            className="text-rose-400 hover:text-rose-300 flex items-center gap-1 font-medium transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa giỏ</span>
          </button>
        </div>
      </div>

      {/* Cart items list */}
      <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-2">
        {tabMode === 'EXCHANGE_RETURN' && (
          <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-amber-300">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hàng trả từ đơn gốc</span>
              </div>
              <span className="block text-xs text-amber-300/80">
                Chọn sản phẩm hoặc serial cần trả. Nếu đổi hàng, thêm sản phẩm mới bên dưới.
              </span>
            </div>

            {returnItems.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Đơn hàng này không còn sản phẩm nào đủ điều kiện trả.</p>
            ) : (
              <div className="space-y-2">
                {returnItems.map((ret) => {
                  const hasSerialList = Array.isArray(ret.availableReturnSerials) && ret.availableReturnSerials.length > 0;
                  return (
                    <div
                      key={ret.orderItemId || ret.productSkuId}
                      className={`p-2.5 rounded-xl border transition-colors ${
                        ret.returnQty > 0
                          ? 'bg-slate-900/90 border-amber-500/50'
                          : 'bg-slate-950/60 border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div title={ret.productName} className="text-xs font-semibold text-slate-200 truncate">{ret.productName}</div>
                          <div className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
                            {ret.sku} • {formatPrice(ret.unitPrice)} • Tối đa: {ret.maxReturnQty}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={ret.condition || 'GOOD'}
                            onChange={(e) =>
                              onSetReturnCondition?.({
                                orderItemId: ret.orderItemId,
                                productSkuId: ret.productSkuId,
                                condition: e.target.value
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
                          >
                            <option value="GOOD">Nguyên vẹn (IN_STOCK)</option>
                            <option value="DEFECTIVE">Lỗi (DEFECTIVE)</option>
                          </select>

                          {!hasSerialList && (
                            <div className="flex items-center bg-slate-950 border border-slate-700 rounded-lg p-0.5">
                              <button
                                type="button"
                                aria-label="Giảm số lượng trả"
                                onClick={() =>
                                  onSetReturnQty?.({
                                    orderItemId: ret.orderItemId,
                                    productSkuId: ret.productSkuId,
                                    quantity: Math.max(0, (ret.returnQty || 0) - 1)
                                  })
                                }
                                className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-mono font-bold text-amber-300 tabular-nums">
                                {ret.returnQty || 0}
                              </span>
                              <button
                                type="button"
                                aria-label="Tăng số lượng trả"
                                onClick={() =>
                                  onSetReturnQty?.({
                                    orderItemId: ret.orderItemId,
                                    productSkuId: ret.productSkuId,
                                    quantity: Math.min(ret.maxReturnQty, (ret.returnQty || 0) + 1)
                                  })
                                }
                                className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {hasSerialList && (
                        <div className="mt-2 pt-2 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                          {ret.availableReturnSerials.map((sn) => {
                            const checked = (ret.serialsReturned || []).includes(sn);
                            return (
                              <button
                                key={sn}
                                type="button"
                                onClick={() =>
                                  onToggleReturnSerial?.({
                                    orderItemId: ret.orderItemId,
                                    productSkuId: ret.productSkuId,
                                    serialNumber: sn
                                  })
                                }
                                className={`px-2 py-0.5 rounded-md border font-mono text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                    : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {checked ? `✓ ${sn}` : sn}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tabMode === 'EXCHANGE_RETURN' && items.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-500">
            Chưa chọn sản phẩm lấy thêm / đổi mới. Chạm sản phẩm ở danh mục bên trái nếu khách muốn đổi sang máy khác, hoặc bấm Hoàn tất để trả hàng &amp; hoàn tiền.
          </div>
        )}

        {items.map((item, idx) => {
          const serials = item.serialsAssigned || [];
          const isMissingSerials = item.hasSerial && serials.length < item.quantity;
          const lineTotal = (item.price || 0) * (item.quantity || 1);
          const hasOptionValues = Array.isArray(item.optionValues) && item.optionValues.length > 0;
          const variantValues = hasOptionValues
            ? item.optionValues.map((ov) => ov.value).join(' / ')
            : item.optionLabel || '';
          const variantFullTitle = hasOptionValues
            ? item.optionValues.map((ov) => `${ov.optionName}: ${ov.value}`).join(' • ')
            : item.optionLabel || '';
          const variants = productVariantsMap[String(item.productId)] || [];
          const selectableVariants = variants.filter(
            (v) => Number(v.stock || 0) > 0 || String(v.skuId) === String(item.productSkuId)
          );

          return (
            <div
              key={`${item.productId}-${item.productSkuId}`}
              className={`rounded-xl border transition-colors overflow-hidden ${
                isMissingSerials
                  ? 'bg-slate-900/95 border-amber-500/35 hover:border-amber-500/55'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              {/* Card body: 3 clean full-width rows */}
              <div className="p-2.5 space-y-1.5">
                {/* Row 1: Index + Full-width title + Delete */}
                <div className="flex items-start gap-2">
                  <span className="w-5 h-5 mt-0.5 rounded bg-slate-800 text-slate-300 text-xs font-mono font-bold tabular-nums flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <h4
                    title={item.baseName || item.name}
                    className="flex-1 min-w-0 text-[13px] font-semibold text-slate-100 leading-snug line-clamp-2"
                  >
                    {item.baseName || item.name}
                  </h4>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.productSkuId)}
                    aria-label={`Xóa ${item.name}`}
                    className="text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 p-1 rounded-lg transition-colors shrink-0 cursor-pointer"
                    title="Xóa sản phẩm"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Row 2: Compact metadata & optional toggles */}
                <div className="pl-7 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
                    <span className="font-mono text-cyan-300 font-medium">{item.sku}</span>
                    {prefs.showVariantAttrs && variantValues && (
                      <>
                        <span className="text-slate-600">•</span>
                        <span title={variantFullTitle} className="text-slate-300 truncate max-w-[220px]">
                          {variantValues}
                        </span>
                      </>
                    )}
                    {prefs.showSerialBadge && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700/70 text-slate-300 font-semibold whitespace-nowrap leading-none">
                        {item.hasSerial ? 'Serial' : 'SL'}
                      </span>
                    )}
                    {prefs.showUnit && item.unit && (
                      <span className="text-slate-400 whitespace-nowrap">• {item.unit}</span>
                    )}
                  </div>

                  {prefs.showBrandCategory && (item.brand || item.category) && (
                    <p className="text-[11px] text-blue-300/90 truncate">
                      {[item.brand, item.category].filter(Boolean).join(' • ')}
                    </p>
                  )}

                  {prefs.showSpecs && Array.isArray(item.attributes) && item.attributes.length > 0 && (
                    <p className="text-[11px] text-slate-400 line-clamp-1 break-words">
                      {item.attributes.slice(0, 3).map((a) => `${a.key}: ${a.value}`).join(' | ')}
                    </p>
                  )}

                  {onSwitchSku && selectableVariants.length > 1 && (
                    <select
                      value={String(item.productSkuId)}
                      onChange={(e) => {
                        const nextVariant = selectableVariants.find(
                          (v) => String(v.skuId) === String(e.target.value)
                        );
                        if (nextVariant) onSwitchSku(item.productSkuId, nextVariant);
                      }}
                      title="Đổi nhanh biến thể SKU"
                      className="w-full max-w-[260px] bg-slate-950 border border-slate-700/80 rounded-md px-2 py-1 text-[11px] font-mono text-cyan-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      {selectableVariants.map((v) => (
                        <option key={v.skuId} value={String(v.skuId)} className="bg-slate-900 text-slate-100">
                          Đổi: {v.optionLabel ? `${v.optionLabel} (${v.sku})` : v.sku} • Kho: {v.stock}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Row 3: Quantity stepper left + Line total right */}
                <div className="pl-7 pt-1 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5 shrink-0">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => onUpdateQuantity(item.productSkuId, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        aria-label={`Số lượng ${item.name}`}
                        value={item.quantity}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          if (!isNaN(val) && val >= 1) {
                            onUpdateQuantity(item.productSkuId, val);
                          }
                        }}
                        className="w-9 text-center bg-transparent text-xs font-bold text-slate-100 focus:outline-none font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => onUpdateQuantity(item.productSkuId, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    {item.quantity > 1 && (
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                        × {formatPrice(item.price)}
                      </span>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold font-mono text-blue-400 tabular-nums whitespace-nowrap block">
                      {formatPrice(lineTotal)}
                    </span>
                    {Number(item.originalPrice || 0) > Number(item.price || 0) && (
                      <div className="text-xs font-mono text-slate-400 line-through decoration-slate-500/60 tabular-nums leading-tight mt-0.5 whitespace-nowrap">
                        {formatPrice(Number(item.originalPrice) * Number(item.quantity || 1))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Row 4: Compact 1-row Serial / IMEI strip */}
              {item.hasSerial && (
                <div className="px-2.5 py-1.5 bg-slate-950/60 border-t border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 whitespace-nowrap">
                      <Hash className="w-3 h-3 text-cyan-400 shrink-0" />
                      Serial / IMEI
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSerialModal(item)}
                      className={`text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap tabular-nums cursor-pointer transition-colors flex items-center gap-1 ${
                        isMissingSerials
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse'
                          : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                      }`}
                    >
                      {isMissingSerials ? (
                        <>
                          <AlertCircle className="w-3 h-3 shrink-0" />
                          Gán Serial ({serials.length}/{item.quantity})
                        </>
                      ) : (
                        `Đủ Serial (${serials.length}/${item.quantity}) • Sửa`
                      )}
                    </button>
                  </div>

                  {serials.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {serials.map((sn) => (
                        <span
                          key={sn}
                          className="px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/60 text-cyan-300 font-mono text-xs whitespace-nowrap flex items-center gap-1"
                        >
                          {sn}
                          <button
                            type="button"
                            onClick={() => onRemoveSerial(item.productSkuId, sn)}
                            aria-label={`Gỡ serial ${sn}`}
                            className="text-cyan-400 hover:text-rose-400 ml-0.5 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PosCartTable;
