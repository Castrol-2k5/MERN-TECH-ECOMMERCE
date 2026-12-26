import { formatVND as formatPrice } from '../../../utils/formatters.js';
import { Tag, Plus, PackageCheck, Hash, Package, TicketPercent } from 'lucide-react';
import { usePosDisplayPrefs } from '../utils/posDisplayConfig.js';
import PosDisplayOptionsButton from './PosDisplayOptionsButton.jsx';
import Modal from '../../../components/common/Modal.jsx';
import { formatShortDiscount, matchesOfferProduct } from '../utils/posOfferEvaluator.js';


const ATTRIBUTE_LABELS = {
  cpu: 'Vi xử lý (CPU)',
  ram: 'Bộ nhớ RAM',
  vga: 'Card đồ họa (GPU)',
  screen_size: 'Kích thước màn hình',
  storage: 'Ổ cứng / Bộ nhớ trong',
  refresh_rate: 'Tần số quét',
  weight: 'Trọng lượng',
  camera: 'Camera',
  chipset: 'Chipset',
  battery: 'Dung lượng Pin',
  panel_type: 'Tấm nền màn hình',
  resolution: 'Độ phân giải',
  connection: 'Kết nối'
};

export const ProductSpecModal = ({ isOpen, onClose, product, posOffers = [], onOpenPromotions, onAddToCart }) => {
  const { prefs } = usePosDisplayPrefs();

  if (!isOpen || !product) return null;

  const attributes = Array.isArray(product.attributes) ? product.attributes : [];
  const variants = Array.isArray(product.variants) && product.variants.length > 0 ? product.variants : [product];
  const totalStock = variants.reduce((sum, v) => sum + Math.max(0, Number(v.stock || 0)), 0);
  const isOutOfStock = totalStock <= 0;
  const displayName = product.baseName || product.name;

  const autoOffers = (posOffers || []).filter((o) => o.trigger === 'AUTOMATIC');
  const prices = variants.map((v) => Number(v.price || 0));
  const origPrices = variants.map((v) => Number(v.originalPrice || v.price || 0));
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const minOriginalPrice = Math.min(...origPrices);
  const maxOriginalPrice = Math.max(...origPrices);
  const maxDiscountPercent = Math.max(
    0,
    ...variants.map((v) => {
      const vp = Number(v.price || 0);
      const vo = Number(v.originalPrice || vp);
      return Number(v.discountPercentage || (vo > vp && vo > 0 ? Math.round(((vo - vp) / vo) * 100) : 0));
    })
  );
  const hasOriginalStrike =
    maxDiscountPercent > 0 && (minOriginalPrice > minPrice || maxOriginalPrice > maxPrice);
  const productAutoOffers = autoOffers.filter((offer) =>
    variants.some((v) =>
      matchesOfferProduct(offer, {
        skuId: v.skuId || v.productSkuId,
        categoryId: v.categoryId
      })
    )
  );

  return (
    <Modal
      isOpen={isOpen && Boolean(product)}
      onClose={onClose}
      theme="dark"
      size="lg"
      title="Chi Tiết Sản Phẩm & Biến Thể SKU"
      subtitle={`${variants.length > 1 ? `${variants.length} biến thể` : `SKU: ${product.sku}`}${prefs.showUnit && product.unit ? ` • ĐVT: ${product.unit}` : ''}`}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              onAddToCart?.(product);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            {isOutOfStock ? <PackageCheck className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isOutOfStock ? 'Đã hết hàng tại quầy' : 'Thêm vào đơn bán'}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex gap-4 items-center p-3 rounded-2xl bg-slate-950 border border-slate-800">
          <img
            src={product.image}
            alt={displayName}
            className="w-20 h-20 object-contain rounded-xl bg-slate-900 border border-slate-800 p-1 shrink-0"
            onError={(e) => {
              e.currentTarget.src = 'https://placehold.co/100x100/1e293b/94a3b8?text=SP';
            }}
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            {(product.brand || product.category) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {product.brand && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 text-xs font-bold whitespace-nowrap">
                    <Tag className="w-3 h-3 shrink-0" />
                    {product.brand}
                  </span>
                )}
                {product.category && (
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-xs font-semibold whitespace-nowrap">
                    {product.category}
                  </span>
                )}
              </div>
            )}
            <h4 className="font-bold text-sm text-white leading-snug">{displayName}</h4>
            <div className="flex flex-wrap items-end justify-between gap-2 pt-0.5">
              <div className="min-w-0">
                <span className="font-mono font-black text-base text-blue-400 tabular-nums block">
                  {minPrice === maxPrice
                    ? formatPrice(minPrice)
                    : `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`}
                </span>
                {hasOriginalStrike && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-mono text-slate-400 line-through decoration-slate-500/60 tabular-nums">
                      {minOriginalPrice === maxOriginalPrice
                        ? formatPrice(minOriginalPrice)
                        : `${formatPrice(minOriginalPrice)} – ${formatPrice(maxOriginalPrice)}`}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/35 text-rose-300 text-[11px] font-bold leading-none tabular-nums whitespace-nowrap">
                      -{maxDiscountPercent}%
                    </span>
                  </div>
                )}
              </div>
              <span
                className={`px-2 py-0.5 rounded-lg text-xs font-bold whitespace-nowrap tabular-nums ${
                  isOutOfStock
                    ? 'bg-rose-500/20 text-rose-400'
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}
              >
                Tổng tồn tại quầy: {totalStock}
              </span>
            </div>
            {productAutoOffers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {productAutoOffers.map((offer) => (
                  <button
                    key={offer._id || offer.name}
                    type="button"
                    onClick={() => {
                      onClose?.();
                      onOpenPromotions?.();
                    }}
                    title={`Xem điều kiện: ${offer.name}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300 cursor-pointer transition-colors"
                  >
                    <TicketPercent className="w-3 h-3 shrink-0" />
                    <span>
                      CTKM {formatShortDiscount(offer)} • {offer.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {product.description && (
          <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800 text-slate-300 leading-relaxed">
            {product.description}
          </div>
        )}

        {/* Biến thể & Tồn kho từng SKU */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 tabular-nums">
              Các biến thể đang có ({variants.length} SKU • Tổng tồn: {totalStock})
            </h5>
            <PosDisplayOptionsButton />
          </div>
          <div className="rounded-2xl border border-slate-800 overflow-x-auto scrollbar-thin bg-slate-950">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400 bg-slate-900/60 whitespace-nowrap">
                  <th className="py-2.5 px-3 text-left">SKU &amp; Thuộc tính biến thể</th>
                  {prefs.showSerialBadge && <th className="py-2.5 px-3 text-center">Quản lý</th>}
                  {prefs.showUnit && <th className="py-2.5 px-3 text-center">ĐVT</th>}
                  <th className="py-2.5 px-3 text-right">Giá bán</th>
                  <th className="py-2.5 px-3 text-right">Tồn kho</th>
                  <th className="py-2.5 px-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {variants.map((v) => {
                  const vStock = Math.max(0, Number(v.stock || 0));
                  const vPrice = Number(v.price || 0);
                  const vOrig = Number(v.originalPrice || vPrice);
                  const vHasSale = vOrig > vPrice;
                  const vDisc = Number(
                    v.discountPercentage || (vHasSale && vOrig > 0 ? Math.round(((vOrig - vPrice) / vOrig) * 100) : 0)
                  );
                  const vOffer = autoOffers.find((o) =>
                    matchesOfferProduct(o, { skuId: v.skuId || v.productSkuId, categoryId: v.categoryId })
                  );
                  const optPairs = Array.isArray(v.optionValues)
                    ? v.optionValues.map((ov) => `${ov.optionName}: ${ov.value}`).join(' • ')
                    : v.optionLabel || '';
                  return (
                    <tr key={v.skuId || v.sku} className="hover:bg-slate-900/60">
                      <td className="py-2.5 px-3">
                        <div className="font-mono font-bold text-cyan-300">{v.sku}</div>
                        {prefs.showVariantAttrs && (
                          <div className="text-xs text-slate-200 mt-0.5">
                            {optPairs || v.baseName || v.name}
                          </div>
                        )}
                        {vOffer && (
                          <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 mt-0.5">
                            <TicketPercent className="w-3 h-3 shrink-0" />
                            <span>CTKM: {vOffer.name}</span>
                          </div>
                        )}
                      </td>
                      {prefs.showSerialBadge && (
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          {v.hasSerial ? (
                            <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 inline-flex items-center gap-0.5 whitespace-nowrap">
                              <Hash className="w-3 h-3 shrink-0" />
                              Serial
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded text-xs bg-slate-800 text-slate-300 inline-flex items-center gap-0.5 whitespace-nowrap">
                              <Package className="w-3 h-3 shrink-0" />
                              SL
                            </span>
                          )}
                        </td>
                      )}
                      {prefs.showUnit && (
                        <td className="py-2.5 px-3 text-center text-slate-300 whitespace-nowrap">{v.unit || 'Cái'}</td>
                      )}
                      <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap tabular-nums">
                        <div className="font-bold text-[13px] text-blue-400">{formatPrice(vPrice)}</div>
                        {vHasSale && (
                          <div className="flex items-center justify-end gap-1.5 mt-0.5">
                            <span className="text-xs text-slate-400 line-through decoration-slate-500/60">
                              {formatPrice(vOrig)}
                            </span>
                            {vDisc > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/35 text-rose-300 text-[11px] font-bold leading-none">
                                -{vDisc}%
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold whitespace-nowrap tabular-nums">
                        <span className={vStock > 0 ? 'text-emerald-400' : 'text-rose-400'}>{vStock}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={vStock <= 0}
                          onClick={() => {
                            onAddToCart?.(v);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                        >
                          + Thêm
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Bảng cấu hình chi tiết
          </h5>
          {attributes.length === 0 ? (
            <div className="p-4 text-center rounded-2xl bg-slate-950 border border-slate-800 text-slate-500">
              Sản phẩm này chưa có thông số kỹ thuật chi tiết.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-800/80">
                  {attributes.map((attr, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/60">
                      <td className="py-2 px-3.5 text-slate-400 font-medium w-2/5">
                        {ATTRIBUTE_LABELS[attr.key] || attr.key}
                      </td>
                      <td className="py-2 px-3.5 text-slate-100 font-semibold">
                        {attr.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default ProductSpecModal;
