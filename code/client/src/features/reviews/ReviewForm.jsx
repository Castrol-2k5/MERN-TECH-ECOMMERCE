import { useState } from 'react';
import { Star } from 'lucide-react';
import reviewService from './services/reviewService.js';

const labels = ['Chọn số sao', 'Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];

export default function ReviewForm({ productId, orderId, mine, previousComment, onSaved, onCancel }) {
  const [rating, setRating] = useState(mine?.rating || 0);
  const [comment, setComment] = useState(mine?.comment || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy || !rating || comment.trim().length < 10) return;
    setBusy(true);
    try {
      await reviewService.saveProductReview(productId, { rating, comment: comment.trim(), ...(orderId ? { orderId } : {}) }, Boolean(mine));
      onSaved();
    } catch (err) {
      setBusy(false);
      setError(err.message || 'Không thể gửi đánh giá. Vui lòng thử lại.');
    }
  }

  return (
    <form onSubmit={submit} className="my-5 rounded-2xl border border-blue-100 bg-blue-50/40 p-4 sm:p-6">
      <fieldset disabled={busy}>
        <legend className="font-bold">Bạn thấy sản phẩm thế nào?</legend>
        <p className="mt-1 text-sm text-slate-600">Nhận xét và họ tên tài khoản sẽ hiển thị công khai trên trang sản phẩm.</p>
        <div className="my-3 flex flex-wrap items-center gap-2">
          <div className="flex">
            {[1, 2, 3, 4, 5].map(n => (
              <label key={n} className="cursor-pointer p-1">
                <input type="radio" name="rating" className="peer sr-only" aria-label={n + ' sao'}
                  checked={rating === n} onChange={() => setRating(n)} required />
                <Star size={30} className={`rounded peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-400'}`} />
              </label>
            ))}
          </div>
          <span className="text-sm font-medium">{labels[rating]}</span>
        </div>
        <label htmlFor="review-comment" className="text-sm font-semibold">Nhận xét của bạn</label>
        {!mine && previousComment && !comment && (
          <button type="button" className="ml-2 text-xs font-semibold text-blue-700 hover:underline"
            onClick={() => setComment(previousComment)}>
            Dùng lại nội dung đã góp ý cho cửa hàng
          </button>
        )}
        <textarea id="review-comment" required minLength={10} maxLength={1000} rows={4}
          value={comment} onChange={event => setComment(event.target.value)}
          placeholder="Bạn thích điểm nào? Có điều gì cần cải thiện sau khi sử dụng?"
          className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3 text-sm focus:outline-blue-600" />
        <div className="mt-1 flex justify-between gap-3 text-xs text-slate-500">
          <span>Tối thiểu 10 ký tự. Tránh ghi thông tin cá nhân.</span>
          <span>{comment.length}/1000</span>
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-4 flex items-center justify-end gap-5">
          {onCancel && <button type="button" onClick={onCancel} className="text-sm font-semibold">Hủy</button>}
          <button className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer" disabled={!rating || comment.trim().length < 10}>
            {busy ? 'Đang gửi…' : mine ? 'Lưu thay đổi' : 'Gửi đánh giá'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
