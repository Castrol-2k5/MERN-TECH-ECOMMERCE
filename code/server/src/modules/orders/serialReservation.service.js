import { Serial, SERIAL_STATUS } from '../serials/serial.model.js';
import { AppError } from '../../utils/appError.js';

export async function changeSerials(order, numbers, conditions, update, items = order.items) {
  if (!numbers.length) return;
  const selected = new Set(numbers);
  const pairs = items.map((item) => ({
    productSkuId: item.productSkuId,
    serialNumber: { $in: item.serialsAssigned.filter((sn) => selected.has(sn)) }
  })).filter((pair) => pair.serialNumber.$in.length);
  const filter = { branchId: order.branchId, ...conditions, $and: [{ $or: pairs }] };
  if (!pairs.length || (await Serial.updateMany(filter, update)).modifiedCount !== numbers.length) {
    throw new AppError('Serial đã thay đổi. Vui lòng kiểm tra lại.', 409, 'INVALID_SERIAL_STATUS');
  }
}

export async function releaseReserved(order, keep = []) {
  const removed = order.items.flatMap((item) => item.serialsAssigned).filter((sn) => !keep.includes(sn));
  await changeSerials(order, removed, { status: SERIAL_STATUS.RESERVED, orderId: order._id },
    { $set: { status: SERIAL_STATUS.IN_STOCK, orderId: null, orderItemId: null } });
}

export function assignSerialsBySku(items, serials) {
  const bySku = Map.groupBy(serials, (entry) => String(entry.productSkuId));
  for (const item of items) {
    const matching = bySku.get(String(item.productSkuId)) || [];
    item.serialsAssigned = matching.splice(0, item.quantity).map((entry) => entry.serialNumber);
  }
  if ([...bySku.values()].some((remaining) => remaining.length)) {
    throw new AppError('Có Serial không thuộc SKU hoặc vượt số lượng của dòng hàng.', 400, 'SERIAL_SKU_MISMATCH');
  }
}

export async function serialsByNumber(items, field = 'serialsAssigned') {
  const numbers = items.flatMap(item => item[field] || []).map(sn => sn.trim().toUpperCase());
  const docs = numbers.length ? await Serial.find({ serialNumber: { $in: numbers } })
    .select('serialNumber status branchId productSkuId orderId').lean() : [];
  return new Map(docs.map(serial => [serial.serialNumber, serial]));
}
