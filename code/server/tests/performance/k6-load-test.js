/* global __ENV */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.K6_BASE_URL || 'http://host.docker.internal:5000';

export const options = {
  scenarios: {
    browse_storefront: {
      executor: 'ramping-vus',
      exec: 'browseStorefront',
      stages: [
        { duration: '10s', target: 10 }, // Ramp-up lên 10 Virtual Users
        { duration: '20s', target: 20 }, // Giữ tải 20 Virtual Users
        { duration: '10s', target: 0 },  // Ramp-down về 0
      ],
    },
    flash_sale_checkout: {
      executor: 'shared-iterations',
      exec: 'flashSaleCheckout',
      vus: 10,
      iterations: 20,
      startTime: '5s', // Chạy song song giữa cao điểm tải đọc
      maxDuration: '30s',
    },
  },
  thresholds: {
    'http_req_duration{scenario:browse_storefront}': ['p(95)<200'],
    'http_req_failed{scenario:browse_storefront}': ['rate<0.01'],
    'checks{scenario:flash_sale_checkout}': ['rate==1'],
  },
};

function pickRandom(list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export function setup() {
  // 1. Lấy danh sách sản phẩm, danh mục & chi nhánh thật
  const prodRes = http.get(`${BASE_URL}/api/v1/products?limit=20`);
  const catRes = http.get(`${BASE_URL}/api/v1/categories`);
  const branchRes = http.get(`${BASE_URL}/api/v1/branches`);

  const products = prodRes.status === 200 ? prodRes.json('data.products') || prodRes.json('data.items') || prodRes.json('data') || [] : [];
  const categories = catRes.status === 200 ? catRes.json('data') || [] : [];
  const branches = branchRes.status === 200 ? branchRes.json('data') || [] : [];

  const productSlugs = Array.isArray(products) ? products.map((p) => p.slug).filter(Boolean) : [];
  const categorySlugs = Array.isArray(categories) ? categories.map((c) => c.slug).filter(Boolean) : [];
  const retailBranch = Array.isArray(branches) ? branches.find((b) => !b.isHeadquarter && !b.isWarehouse) || branches[0] : null;

  let checkoutTarget = null;
  if (Array.isArray(products) && products.length > 0 && retailBranch?._id) {
    for (const p of products) {
      const sku = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants[0] : null;
      if (p._id && (sku?._id || p.skuId)) {
        checkoutTarget = {
          branchId: retailBranch._id,
          productId: p._id,
          productSkuId: sku?._id || p.skuId,
        };
        break;
      }
    }
  }

  // 2. Đăng nhập Admin lấy danh sách Serial SOLD thật (tránh hot-key cache 1 mã)
  let soldSerials = [];
  const adminLogin = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ identifier: 'admin@techstore.com', password: '123456' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (adminLogin.status === 200) {
    const adminToken = adminLogin.json('data.accessToken');
    const serRes = http.get(`${BASE_URL}/api/v1/serials?status=SOLD&limit=20`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (serRes.status === 200) {
      const list = serRes.json('data.items') || serRes.json('data.serials') || serRes.json('data') || [];
      if (Array.isArray(list)) {
        soldSerials = list.map((s) => s.serialNumber).filter(Boolean);
      }
    }
  }

  // 3. Đăng nhập Customer 1 lần để phục vụ scenario Flash Sale Checkout
  let customerToken = '';
  const cusLogin = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ identifier: 'customer@gmail.com', password: '123456' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (cusLogin.status === 200) {
    customerToken = cusLogin.json('data.accessToken') || '';
  }

  return {
    productSlugs,
    categorySlugs,
    soldSerials,
    checkoutTarget,
    customerToken,
  };
}

export function browseStorefront(data) {
  const resHealth = http.get(`${BASE_URL}/api/v1/health`);
  check(resHealth, { 'health 200': (r) => r.status === 200 });

  const resProducts = http.get(`${BASE_URL}/api/v1/products?limit=12`);
  check(resProducts, { 'products list 200': (r) => r.status === 200 });

  const catSlug = pickRandom(data.categorySlugs);
  if (catSlug) {
    const resFilter = http.get(`${BASE_URL}/api/v1/products?category=${catSlug}&sortBy=price_asc`);
    check(resFilter, { 'filter & sort 200': (r) => r.status === 200 });
  }

  const prodSlug = pickRandom(data.productSlugs);
  if (prodSlug) {
    const resDetail = http.get(`${BASE_URL}/api/v1/products/${prodSlug}`);
    check(resDetail, { 'product detail 200': (r) => r.status === 200 });
  }

  const resCategories = http.get(`${BASE_URL}/api/v1/categories`);
  check(resCategories, { 'categories 200': (r) => r.status === 200 });

  const resBranches = http.get(`${BASE_URL}/api/v1/branches`);
  check(resBranches, { 'branches 200': (r) => r.status === 200 });

  const serial = pickRandom(data.soldSerials);
  if (serial) {
    const resWarranty = http.get(`${BASE_URL}/api/v1/serials/verify/${serial}`);
    check(resWarranty, { 'warranty real serial 200': (r) => r.status === 200 });
  }

  sleep(0.5);
}

export function flashSaleCheckout(data) {
  if (!data.customerToken || !data.checkoutTarget) {
    return;
  }

  const payload = JSON.stringify({
    branchId: data.checkoutTarget.branchId,
    items: [
      {
        productId: data.checkoutTarget.productId,
        productSkuId: data.checkoutTarget.productSkuId,
        quantity: 1,
      },
    ],
    shippingAddress: {
      fullName: 'Khách hàng Flash Sale k6',
      phone: '0909000005',
      address: '45 Võ Văn Ngân, TP. Thủ Đức, TP.HCM',
    },
    paymentMethod: 'CASH',
  });

  const res = http.post(`${BASE_URL}/api/v1/orders/b2c/checkout`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.customerToken}`,
    },
  });

  // Zero Overselling & Stability: chỉ chấp nhận 201 (thành công) hoặc 409/400 (hết hàng an toàn), tuyệt đối 0 lỗi 5xx
  check(res, {
    'no 5xx server error': (r) => r.status < 500,
    'valid checkout status (201 or 409/400)': (r) => r.status === 201 || r.status === 409 || r.status === 400,
  });
}
