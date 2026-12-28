import { formatVND } from '../../../utils/formatters.js';

export const formatShortDiscount = (offer) => {
  if (!offer) return '';
  if (offer.discountType === 'PERCENT') {
    return `-${offer.discountValue}%`;
  }
  const val = Number(offer.discountValue || 0);
  if (val >= 1000000) {
    const tr = Number((val / 1000000).toFixed(1));
    return `-${tr}Tr`;
  }
  if (val >= 1000) {
    return `-${Math.round(val / 1000)}k`;
  }
  return `-${val}đ`;
};

export const matchesOfferProduct = (offer, { skuId, categoryId } = {}) => {
  if (!offer) return false;
  const catIds = Array.isArray(offer.categoryIds) ? offer.categoryIds : [];
  const skuIds = Array.isArray(offer.skuIds) ? offer.skuIds : [];
  const matchCat = catIds.length === 0 || (categoryId && catIds.includes(String(categoryId)));
  const matchSku = skuIds.length === 0 || (skuId && skuIds.includes(String(skuId)));
  return Boolean(matchCat && matchSku);
};

export const evaluatePosOffers = ({
  offers = [],
  items = [],
  subtotal = 0,
  customerPhone = '',
  appliedOffer = null
} = {}) => {
  const cleanPhone = String(customerPhone || '').trim();
  const hasCart = Array.isArray(items) && items.length > 0;

  const computeEstimate = (offer) => {
    const eligibleSubtotal = items.reduce((sum, item) => {
      const ok = matchesOfferProduct(offer, {
        skuId: item.productSkuId || item.skuId,
        categoryId: item.categoryId
      });
      if (!ok) return sum;
      return sum + Math.round(Number(item.price || 0) * Number(item.quantity || 1));
    }, 0);

    if (eligibleSubtotal <= 0) return { eligibleSubtotal: 0, estimatedDiscount: 0 };

    const raw =
      offer.discountType === 'PERCENT'
        ? Math.floor((eligibleSubtotal * Number(offer.discountValue || 0)) / 100)
        : Number(offer.discountValue || 0);
    const cap = offer.maxDiscountAmount != null ? Number(offer.maxDiscountAmount) : Infinity;
    const estimatedDiscount = Math.min(eligibleSubtotal, raw, cap);
    return { eligibleSubtotal, estimatedDiscount };
  };

  let bestAutoDiscount = 0;
  if (hasCart) {
    for (const offer of offers) {
      if (offer.trigger !== 'AUTOMATIC') continue;
      if (subtotal < Number(offer.minOrderAmount || 0)) continue;
      if (offer.maxUsesPerCustomer && !cleanPhone) continue;
      const { estimatedDiscount } = computeEstimate(offer);
      if (estimatedDiscount > bestAutoDiscount) bestAutoDiscount = estimatedDiscount;
    }
  }

  const evaluated = offers.map((offer) => {
    const isApplied = Boolean(
      appliedOffer &&
        ((offer.trigger === 'CODE' && appliedOffer.code && appliedOffer.code === offer.code) ||
          (offer.trigger === 'AUTOMATIC' &&
            appliedOffer.trigger === 'AUTOMATIC' &&
            appliedOffer.name === offer.name))
    );

    if (!hasCart) {
      return {
        ...offer,
        status: 'BROWSE',
        reason: '',
        eligibleSubtotal: 0,
        estimatedDiscount: 0,
        isApplied: false
      };
    }

    const { eligibleSubtotal, estimatedDiscount } = computeEstimate(offer);
    const minOrder = Number(offer.minOrderAmount || 0);

    let status = 'ELIGIBLE';
    let reason = '';

    if (eligibleSubtotal <= 0) {
      status = 'INELIGIBLE';
      reason = 'Giỏ hàng chưa có sản phẩm thuộc danh mục / SKU áp dụng.';
    } else if (subtotal < minOrder) {
      status = 'INELIGIBLE';
      reason = `Cần mua thêm ${formatVND(minOrder - subtotal)} (đơn tối thiểu ${formatVND(minOrder)}).`;
    } else if (offer.maxUsesPerCustomer && !cleanPhone) {
      status = 'NEEDS_PHONE';
      reason = `Cần nhập SĐT khách [F4] để kiểm tra giới hạn ${offer.maxUsesPerCustomer} lượt/khách.`;
    } else if (offer.trigger === 'CODE' && !isApplied && bestAutoDiscount > estimatedDiscount) {
      status = 'OUTPERFORMED';
      reason = `CTKM tự động đang giảm nhiều hơn (${formatVND(bestAutoDiscount)} > ${formatVND(estimatedDiscount)}).`;
    } else if (estimatedDiscount < 1) {
      status = 'INELIGIBLE';
      reason = 'Không đủ điều kiện áp dụng cho giỏ hàng hiện tại.';
    }

    return {
      ...offer,
      status,
      reason,
      eligibleSubtotal,
      estimatedDiscount,
      isApplied
    };
  });

  const eligibleList = evaluated.filter((o) => o.status === 'ELIGIBLE' || o.isApplied);
  const ineligibleList = evaluated.filter(
    (o) => o.status !== 'BROWSE' && o.status !== 'ELIGIBLE' && !o.isApplied
  );

  return {
    evaluated,
    eligibleCount: eligibleList.length,
    eligibleList,
    ineligibleList
  };
};
