export const defaultSku = (skus = []) =>
  skus.find((sku) => sku.isDefault && sku.isActive !== false) || skus.find((sku) => sku.isActive !== false);
