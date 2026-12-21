import assert from 'node:assert/strict';
import test from 'node:test';
import { galleryImages, variantForOption } from '../src/features/products/utils/variant.js';
import { createCartItem } from '../src/features/products/services/productAdapter.js';

const skus = ['36GB', '48GB'].flatMap((ram) => ['Silver', 'Space Black'].map((color) => ({
  _id: ram + color,
  options: { ram, color },
  images: [color],
  salePrice: ram === '36GB' ? 86990000 : 99990000,
})));

test('Đổi RAM giữ màu, đổi màu giữ RAM và giá', () => {
  const product = { images: ['Silver', 'Space Black', 'side', 'keyboard'], skus };
  for (const current of skus) {
    for (const target of skus) {
      const color = variantForOption(skus, current.options, 'color', target.options.color);
      assert.equal(color.options.ram, current.options.ram);
      assert.equal(color.salePrice, current.salePrice);
      const activeSku = variantForOption(skus, color.options, 'ram', target.options.ram);
      assert.equal(activeSku, target);
      const item = createCartItem({ product, activeSku });
      assert.equal(item.productSkuId, target._id);
      assert.equal(item.image, target.images[0]);
      assert.equal(item.price, target.salePrice);
    }
  }
  assert.deepEqual(galleryImages(product), product.images);
});

test('Không tự chuyển sang cấu hình khác khi thiếu SKU hoặc SKU ngừng bán', () => {
  const [silver36, black36, , black48] = skus;
  const sparse = [silver36, black48];
  assert.equal(variantForOption(sparse, silver36.options, 'color', 'Space Black'), undefined);
  assert.equal(variantForOption(sparse, black48.options, 'ram', '36GB'), undefined);
  assert.equal(variantForOption([...sparse, { ...black36, isActive: false }], silver36.options, 'color', 'Space Black'), undefined);
});
