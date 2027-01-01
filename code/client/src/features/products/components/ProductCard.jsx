import { formatVND as formatPrice } from '../../../utils/formatters.js';
import { defaultSku } from '../utils/defaultSku.js';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingCart, Scale, Check, TicketPercent } from 'lucide-react';
import { addToCart } from '../../../store/slices/cartSlice.js';
import { addToCompare, removeFromCompare } from '../../../store/slices/compareSlice.js';
import { createCartItem } from '../services/productAdapter.js';

function OfferHint({ offer }) {
  const percent = offer.discountType === 'PERCENT';
  const conditions = [];
  if (offer.minOrderAmount > 0) conditions.push(`Đơn từ ${formatPrice(offer.minOrderAmount)}`);
  if (percent && offer.maxDiscountAmount) conditions.push(`Tối đa ${formatPrice(offer.maxDiscountAmount)}`);
  return (
    <div className="flex gap-2" title={offer.name}>
      <TicketPercent size={16} className="shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">Giảm {percent ? `${offer.discountValue}%` : formatPrice(offer.discountValue)} khi thanh toán</p>
        {conditions.length > 0 && <p className="mt-0.5 text-xs tabular-nums">{conditions.join(' · ')}</p>}
      </div>
    </div>
  );
}

export const ProductCard = ({ product, campaigns = [] }) => {
  const dispatch = useDispatch();
  const compareList = useSelector((state) => state.compare.products);
  const role = useSelector((s) => s.auth?.user?.role);
  const isInternal = Boolean(role && role !== 'CUSTOMER');
  const isCompared = compareList.some((p) => (p._id || p.id) === (product._id || product.id));

  const activeSku = defaultSku(product.skus);
  const offers = campaigns.filter(({ categoryIds, skuIds }) =>
    (!categoryIds.length || categoryIds.includes(product.categoryId)) &&
    (!skuIds.length || skuIds.includes(activeSku?._id))
  );
  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeSku || isInternal) return;
    const item = createCartItem({
      product,
      activeSku,
      quantity: 1,
    });
    dispatch(addToCart(item));
  };

  const handleToggleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCompared) {
      dispatch(removeFromCompare(product._id || product.id));
    } else {
      dispatch(addToCompare(product));
    }
  };

  const isOutOfStock = !activeSku ||
    product.stockStatus === 'OUT_OF_STOCK_ONLINE' ||
    product.stockStatus === 'OUT_OF_STOCK';
  const isLowStock =
    !isOutOfStock &&
    (product.stockStatus === 'LOW_STOCK' ||
      (typeof product.totalStock === 'number' && product.totalStock > 0 && product.totalStock <= 5));

  return (
    <div className="sf-product-card group relative bg-white rounded-2xl border border-slate-200 p-4 transition-all duration-200 hover:shadow-lg hover:border-blue-300 flex flex-col justify-between">
      <div className="relative w-full aspect-4/3 rounded-xl bg-slate-50 overflow-hidden mb-3.5 flex items-center justify-center">
        {product.discountPercentage > 0 && (
          <span className="sf-disc-badge absolute top-2.5 left-2.5 z-10 px-2 py-0.5 bg-rose-600 text-white text-xs font-bold tabular-nums whitespace-nowrap rounded-lg shadow-xs">
            -{product.discountPercentage}%
          </span>
        )}

        {isLowStock && (
          <span className="absolute top-2.5 right-11 z-10 px-2 py-0.5 bg-amber-500 text-white text-xs font-semibold whitespace-nowrap rounded-lg shadow-xs">
            Sắp hết
          </span>
        )}

        <button
          onClick={handleToggleCompare}
          className={`absolute top-2.5 right-2.5 z-10 p-1.5 rounded-lg border transition-all cursor-pointer ${
            isCompared
              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
              : 'bg-white/90 backdrop-blur-xs text-slate-500 border-slate-200 hover:text-blue-600'
          }`}
          title={isCompared ? 'Đã thêm vào so sánh' : 'Thêm vào so sánh'}
        >
          {isCompared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
        </button>

        <Link to={`/product/${product.slug}`} className="w-full h-full flex items-center justify-center">
          <img
            src={product.images?.[0] || 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80'}
            alt={product.name}
            className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        </Link>
      </div>

      <div className="flex-1 flex flex-col">
        <Link to={`/product/${product.slug}`} className="block">
          <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2 min-h-[40px] leading-snug">
            {product.name}
          </h3>
        </Link>

        {product.specsSummary && (
          <p className="text-[12px] text-slate-500 mt-1.5 line-clamp-1">
            {product.specsSummary}
          </p>
        )}

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
          <div className="flex flex-col">
            {product.originalPrice > product.price && (
              <span className="text-xs text-slate-400 line-through tabular-nums">
                {formatPrice(product.originalPrice)}
              </span>
            )}
            <span className="sf-price-now text-base font-extrabold text-blue-600 leading-tight tabular-nums">
              {formatPrice(product.price)}
            </span>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isInternal}
            className="w-9 h-9 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
            title={isInternal ? 'Tài khoản nội bộ không đặt mua' : 'Thêm vào giỏ'}
          >
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>

        {!isOutOfStock && offers.length > 0 && (
          <div className="mt-2 space-y-1.5 rounded-lg bg-blue-50 px-2.5 py-2 text-xs text-blue-800">
            <OfferHint offer={offers[0]} />
            {offers.length > 1 && (
              <details className="space-y-1.5">
                <summary className="cursor-pointer">Xem thêm {offers.length - 1} ưu đãi · Chỉ áp dụng mức tốt nhất</summary>
                {offers.slice(1).map((offer) => <OfferHint key={offer._id} offer={offer} />)}
              </details>
            )}
          </div>
        )}

        <div className="mt-2.5 pt-2 border-t border-slate-50 flex items-center justify-between text-xs">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold before:size-1.5 before:rounded-full ${
              isOutOfStock
                ? 'text-rose-600 before:bg-rose-500'
                : isLowStock
                ? 'text-amber-600 before:bg-amber-500'
                : 'text-emerald-600 before:bg-emerald-500'
            }`}
          >
            {isOutOfStock ? 'Hết hàng online' : isLowStock ? 'Sắp hết hàng' : 'Còn hàng tại showroom'}
          </span>
          <span className="text-slate-500 whitespace-nowrap">Trả góp 0%</span>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
