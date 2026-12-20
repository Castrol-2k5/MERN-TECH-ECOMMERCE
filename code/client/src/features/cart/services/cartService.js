import axiosClient, { sessionVersion } from '../../../services/axiosClient.js';

const toSyncPayload = (items = [], branchId = undefined) => {
  const cleanItems = (items || [])
    .filter((i) => i?.productId && i?.productSkuId)
    .map((i) => ({
      productId: String(i.productId),
      productSkuId: String(i.productSkuId),
      quantity: Math.max(1, parseInt(i.quantity, 10) || 1),
    }));

  const payload = { items: cleanItems };
  if (branchId !== undefined) {
    payload.branchId = branchId || null;
  }
  return payload;
};

let pendingWrite = Promise.resolve();
function enqueue(write) {
  const session = sessionVersion();
  const next = pendingWrite.then(async () => {
    const result = await write({ sessionVersion: session });
    if (session !== sessionVersion()) throw new Error('Phiên đăng nhập đã thay đổi.');
    return result;
  });
  pendingWrite = next.catch(() => {});
  return next;
}

export const cartService = {
  getMyCart: async (branchId = null) => {
    const session = sessionVersion();
    await pendingWrite;
    const res = await axiosClient.get('/cart', {
      sessionVersion: session,
      params: branchId ? { branchId } : {},
    });
    return res?.data?.cart || null;
  },

  mergeCart: async (items = [], branchId = undefined) => {
    const res = await enqueue(config => axiosClient.post('/cart/merge', toSyncPayload(items, branchId), config));
    return res?.data?.cart || null;
  },

  syncCart: async (items = [], branchId = undefined) => {
    const res = await enqueue(config => axiosClient.put('/cart', toSyncPayload(items, branchId), config));
    return res?.data?.cart || null;
  },

  previewCart: async (items = [], branchId = null) => {
    const res = await axiosClient.post('/cart/preview', toSyncPayload(items, branchId));
    return res?.data?.cart || null;
  },
};
