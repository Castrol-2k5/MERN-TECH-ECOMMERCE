export const stripOrderCostPrices = (orderDoc) => {
  if (!orderDoc) return orderDoc;
  const plain = typeof orderDoc.toObject === 'function' ? orderDoc.toObject() : { ...orderDoc };
  if (Array.isArray(plain.items)) {
    plain.items = plain.items.map((item) => {
      const sanitizedItem = { ...item };
      delete sanitizedItem.costPrice;
      return sanitizedItem;
    });
  }
  return plain;
};
