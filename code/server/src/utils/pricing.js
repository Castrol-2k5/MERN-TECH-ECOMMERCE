export function resolveSkuUnitPrice({ price = 0, salePrice } = {}) {
  return Number(salePrice > 0 && salePrice < price ? salePrice : price);
}

export const resolveSkuCostPrice = (sku) => sku?.costPrice > 0
  ? Number(sku.costPrice) : Math.round(resolveSkuUnitPrice(sku) * 0.78);

export const isSkuSerialManaged = (sku, product) => sku?.isSerialManaged ?? product?.isSerialManaged ?? true;
