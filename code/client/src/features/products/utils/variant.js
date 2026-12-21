// A single click must never change another option.
export function variantForOption(skus, selected, name, value) {
  const requested = { ...selected, [name]: value };
  return skus.find((sku) => sku.isActive !== false &&
    Object.keys(sku.options ?? {}).length === Object.keys(requested).length &&
    Object.entries(requested).every(([key, option]) => sku.options[key] === option));
}

export function galleryImages(product) {
  const variants = (product?.skus ?? []).filter((sku) => sku.isActive !== false);
  return [...new Set([
    ...(product?.images ?? []),
    ...variants.flatMap((sku) => sku.images ?? []),
  ].filter(Boolean))];
}
