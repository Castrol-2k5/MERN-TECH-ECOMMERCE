import { formatVND as formatPrice } from '../../../utils/formatters.js';
import { Package, Hash, CheckCircle2, AlertTriangle, Tag, TicketPercent } from 'lucide-react';
import { usePosDisplayPrefs } from '../utils/posDisplayConfig.js';
import PosDisplayOptionsButton from './PosDisplayOptionsButton.jsx';
import Modal from '../../../components/common/Modal.jsx';
import { matchesOfferProduct } from '../utils/posOfferEvaluator.js';


export const PosVariantPickerModal = ({ isOpen, onClose, groupedProduct, posOffers = [], onSelectVariant }) => {
  const { prefs } = usePosDisplayPrefs();

  if (!isOpen || !groupedProduct) return null;

  const autoOffers = (posOffers || []).filter((o) => o.trigger === 'AUTOMATIC');

  const variants = Array.isArray(groupedProduct.variants) ? groupedProduct.variants : [];
  const totalStock = variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
  const displayName = groupedProduct.baseName || groupedProduct.name;

  return (
    <Modal
      isOpen={isOpen && Boolean(groupedProduct)}
      onClose={onClose}
      theme="dark"
      size="md"
      title={displayName}
      subtitle={`${variants.length} biến thể • Tổng tồn kho: ${totalStock}`}
    >
      <div className="space-y-3 text-xs">
        {/* Compact Product Summary Row */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={groupedProduct.image}
              alt={displayName}
              className="w-11 h-11 rounded-xl object-contain bg-slate-950 border border-slate-800 p-1 shrink-0"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/100x100/1e293b/94a3b8?text=SP';
              }}
            />
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 min-w-0">
              {prefs.showBrandCategory && (groupedProduct.brand || groupedProduct.category) && (
                <span className="inline-flex items-center gap-1 text-blue-300">
                  <Tag className="w-3 h-3 shrink-0" />
                  {[groupedProduct.brand, groupedProduct.category].filter(Boolean).join(' / ')}
                </span>
              )}
              {prefs.showUnit && groupedProduct.unit && (
                <span className="whitespace-nowrap">• ĐVT: {groupedProduct.unit}</span>
              )}
              <span className="tabular-nums whitespace-nowrap">
                Tổng tồn: <strong className="text-emerald-400">{totalStock}</strong>
              </span>
            </div>
          </div>

          <PosDisplayOptionsButton />
        </div>

        {/* Variant List */}
        <div className="space-y-2">
          {variants.map((variant) => {
            const stock = Math.max(0, Number(variant.stock || 0));
            const isOutOfStock = stock <= 0;
            const isLowStock = stock > 0 && stock <= 5;
            const optPairs = Array.isArray(variant.optionValues)
              ? variant.optionValues.map((ov) => `${ov.optionName}: ${ov.value}`).join(' • ')
              : variant.optionLabel || '';
            const specsPreview = Array.isArray(variant.attributes)
              ? variant.attributes.slice(0, 3).map((a) => `${a.key}: ${a.value}`).join(' | ')
              : '';
            const hasSale = Number(variant.originalPrice || 0) > Number(variant.price || 0);
            const matchedOffer = autoOffers.find((o) =>
              matchesOfferProduct(o, { skuId: variant.skuId, categoryId: variant.categoryId })
            );

            return (
              <button
                key={variant.skuId || variant.sku}
                type="button"
                disabled={isOutOfStock}
                onClick={() => {
                  onSelectVariant(variant);
                  onClose();
                }}
                className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                  isOutOfStock
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-50 cursor-not-allowed'
                    : 'bg-slate-950 border-slate-800 hover:border-blue-500 hover:bg-slate-800/60 cursor-pointer'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-cyan-300 text-xs">{variant.sku}</span>
                    {prefs.showSerialBadge &&
                      (variant.hasSerial ? (
                        <span className="px-1.5 py-0.5 rounded text-[11px] font-bold whitespace-nowrap bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 inline-flex items-center gap-0.5">
                          <Hash className="w-2.5 h-2.5 shrink-0" />
                          SERIAL
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[11px] whitespace-nowrap bg-slate-800 text-slate-300 inline-flex items-center gap-0.5">
                          <Package className="w-2.5 h-2.5 shrink-0" />
                          SỐ LƯỢNG
                        </span>
                      ))}
                    {prefs.showUnit && variant.unit && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300 whitespace-nowrap">
                        {variant.unit}
                      </span>
                    )}
                  </div>
                  {prefs.showVariantAttrs && optPairs && (
                    <div className="text-xs text-slate-200 font-medium">{optPairs}</div>
                  )}
                  {prefs.showSpecs && specsPreview && (
                    <div className="text-xs text-slate-400 truncate">{specsPreview}</div>
                  )}
                  {matchedOffer && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 truncate max-w-full">
                      <TicketPercent className="w-3 h-3 shrink-0" />
                      <span className="truncate">CTKM: {matchedOffer.name}</span>
                    </div>
                  )}
                </div>

                <div className="text-right shrink-0 space-y-1">
                  <div className="font-mono font-bold text-sm text-blue-400 tabular-nums">{formatPrice(variant.price)}</div>
                  {hasSale && (
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="font-mono text-xs text-slate-400 line-through decoration-slate-500/60 tabular-nums">
                        {formatPrice(variant.originalPrice)}
                      </span>
                      {variant.discountPercentage > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/35 text-rose-300 text-[11px] font-bold leading-none tabular-nums">
                          -{variant.discountPercentage}%
                        </span>
                      )}
                    </div>
                  )}
                  <div
                    className={`text-xs font-bold inline-flex items-center gap-1 px-2 py-0.5 rounded whitespace-nowrap tabular-nums ${
                      isOutOfStock
                        ? 'bg-rose-500/20 text-rose-400'
                        : isLowStock
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {isLowStock ? <AlertTriangle className="w-3 h-3 shrink-0" /> : <CheckCircle2 className="w-3 h-3 shrink-0" />}
                    <span>Kho: {stock}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};

export default PosVariantPickerModal;
