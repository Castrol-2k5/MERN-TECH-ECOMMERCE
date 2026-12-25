import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { BadgeCheck, PencilLine, Star } from 'lucide-react';
import ReviewForm from './ReviewForm.jsx';

const levels = [5, 4, 3, 2, 1];
const primary = 'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer';

function Stars({ rating }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={rating + ' trên 5 sao'}>
      {[1, 2, 3, 4, 5].map(n => (
        <Star key={n} size={17} className={n <= rating ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
      ))}
    </span>
  );
}

export default function ProductReviews({ feedback }) {
  const { productId, data, error, loading, query, setQuery } = feedback;
  const user = useSelector(state => state.auth.user);
  const { pathname } = useLocation();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  if (error) return (
    <p role="alert">Không tải được đánh giá. <button className="text-blue-600" onClick={() => setQuery({ ...query })}>Thử lại</button></p>
  );
  if (!data) return <p role="status">Đang tải đánh giá…</p>;
  const { summary, canReview, mine, reviews, page, totalPages } = data;
  const { totalReviews, avgRating, counts, isDemo } = summary;

  return (
    <section aria-label="Đánh giá sản phẩm" aria-busy={loading}>
      <div className="grid items-center gap-6 sm:grid-cols-[1fr_2fr] lg:grid-cols-[1fr_2fr_1.35fr]">
        <div className="flex flex-col items-center gap-2">
          <div className="text-4xl font-bold tracking-tight text-slate-900">
            {totalReviews ? avgRating.toFixed(1) : '—'}<span className="text-lg text-slate-400"> / 5</span>
          </div>
          <Stars rating={Math.round(avgRating)} />
          <p className="text-sm text-slate-600">{totalReviews} đánh giá{isDemo && ' mẫu'}</p>
        </div>
        <div>
          {levels.map(n => (
            <button type="button" key={n} disabled={!counts[n - 1]} aria-pressed={query.rating === n}
              aria-label={`Lọc ${n} sao`} onClick={() => setQuery({ page: 1, rating: query.rating === n ? undefined : n })}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm enabled:cursor-pointer enabled:hover:bg-slate-50 aria-pressed:bg-blue-50 aria-pressed:text-blue-700">
              {n}<Star size={14} className="fill-amber-400 text-amber-400" />
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                <span className="block h-full rounded-full bg-amber-400" style={{ width: (100 * counts[n - 1] / (totalReviews || 1)) + '%' }} />
              </span>
              <span className="min-w-6 text-right tabular-nums">{counts[n - 1]}</span>
            </button>
          ))}
        </div>
        <div className="text-center text-sm text-slate-600 sm:col-span-2 lg:col-span-1">
          {!user ? (
            <Link className={primary} to="/login" state={{ from: { pathname, search: '?tab=reviews' } }}>Đăng nhập để đánh giá</Link>
          ) : canReview ? (
            <button className={primary} disabled={editing || loading} onClick={() => { setEditing(true); setSaved(false); }}>
              <PencilLine size={17} />{mine ? 'Sửa đánh giá' : 'Viết đánh giá'}
            </button>
          ) : user.role === 'CUSTOMER' ? (
            <p>Bạn có thể đánh giá sau khi nhận hàng và đơn mua sản phẩm này hoàn tất.
              <Link to="/account/orders" className="mt-2 block font-semibold text-blue-600">Xem đơn hàng của tôi</Link>
            </p>
          ) : <p>Chỉ tài khoản khách hàng đã mua sản phẩm mới có thể đánh giá.</p>}
        </div>
      </div>
      {editing && canReview && <ReviewForm productId={productId} mine={mine} onCancel={() => setEditing(false)}
        onSaved={() => { setEditing(false); setSaved(true); setQuery({ page: 1 }); }} />}
      {saved && <p role="status" className="mt-4 text-sm font-semibold text-emerald-700">Đã lưu đánh giá của bạn.</p>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
        <h3 className="font-bold">{isDemo ? 'Nhận xét mẫu' : 'Nhận xét của khách hàng'}{query.rating && ` · ${query.rating} sao`}</h3>
        {query.rating && <button className="text-sm font-semibold text-blue-600" onClick={() => setQuery({ page: 1 })}>Xem tất cả</button>}
      </div>
      {!totalReviews && <p className="py-4 text-sm text-slate-500">Chưa có nhận xét về sản phẩm này.</p>}
      <div className="divide-y divide-slate-100">
        {reviews.map(review => (
          <article key={review._id} className="py-5">
            <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <strong className="text-sm">{review.customerName}</strong>
              {!isDemo && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck size={15} />Đã mua hàng</span>}
              <time className="text-xs text-slate-500" dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString('vi-VN')}</time>
            </div>
            <Stars rating={review.rating} />
            <p className="mt-1 text-sm leading-6 whitespace-pre-wrap wrap-anywhere text-slate-700">{review.comment}</p>
          </article>
        ))}
      </div>
      {totalPages > 1 && <div className="flex items-center justify-center gap-5 text-sm">
        <button className="font-semibold text-blue-600 disabled:text-slate-400" disabled={loading || page === 1} onClick={() => setQuery({ ...query, page: page - 1 })}>Trước</button>
        {page} / {totalPages}
        <button className="font-semibold text-blue-600 disabled:text-slate-400" disabled={loading || page >= totalPages} onClick={() => setQuery({ ...query, page: page + 1 })}>Sau</button>
      </div>}
    </section>
  );
}
