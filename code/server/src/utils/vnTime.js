export function vnTimestamp(date = new Date()) {
  return new Date(new Date(date).getTime() + 7 * 3600000).toISOString().slice(0, 19).replace(/\D/g, '');
}
export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
