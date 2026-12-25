import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Star } from 'lucide-react';
import ReviewForm from './ReviewForm.jsx';
import useProductReviews from './useProductReviews.js';

function PurchasedProduct({ item, orderId, previousComment }) {
  const { productId } = item;
  const { data, error, loading, setQuery } = useProductReviews(productId);
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  if (error) return (
    <p role="alert" className="text-sm">Không tải được đánh giá sản phẩm.{' '}
      <button className="font-semibold text-blue-600" onClick={() => setQuery({ page: 1 })}>Thử lại</button>
    </p>
  );
  if (loading) return <p role="status" className="text-sm">Đang tải đánh giá…</p>;

  return (
    <div>
      {saved && <p role="status" className="mb-2 text-sm font-semibold text-emerald-700">Đã lưu đánh giá trên trang sản phẩm.</p>}
      {data.mine && !editing ? (
        <div className="mb-3 text-sm">
          <strong>Đánh giá của bạn · {data.mine.rating}/5 sao</strong>
          <p className="my-2 whitespace-pre-wrap wrap-anywhere">{data.mine.comment}</p>
          {data.canReview && (
            <button className="font-semibold text-blue-600 hover:underline"
              onClick={() => { setEditing(true); setSaved(false); }}>Sửa đánh giá</button>
          )}
        </div>
      ) : data.canReview ? (
        <ReviewForm productId={productId} orderId={orderId} mine={data.mine}
          previousComment={previousComment} onCancel={editing ? () => setEditing(false) : undefined}
          onSaved={() => { setEditing(false); setSaved(true); setQuery({ page: 1 }); }} />
      ) : <p className="text-sm">Sản phẩm này chưa đủ điều kiện đánh giá.</p>}
      <Link className="text-sm font-semibold text-blue-600 hover:underline" to={`/product/${productId}?tab=reviews`}>
        Xem đánh giá trên trang sản phẩm
      </Link>
    </div>
  );
}

export default function OrderProductReviews({ order, previousComment }) {
  const { hash, key } = useLocation();
  // Một sản phẩm có thể xuất hiện ở nhiều dòng SKU trong cùng đơn.
  const products = [...new Map((order.items || [])
    .filter(item => item.productId && item.quantity > (item.returnedQuantity || 0))
    .map(item => [item.productId, item])).values()];
  const current = products.find(item => hash === '#review-' + item.productId) || products[0];

  useEffect(() => {
    if (hash === '#review' || hash.startsWith('#review-')) {
      document.getElementById('review')?.scrollIntoView({ block: 'start' });
    }
  }, [hash, key]);

  if (!current) return null;
  return (
    <section id="review" className="scroll-mt-44 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <Star className="size-5 fill-amber-400 text-amber-400" />Đánh giá sản phẩm
      </h2>
      <div className="my-4 flex flex-wrap gap-2">
        {products.map(item => (
          <Link key={item.productId} replace to={'#review-' + item.productId}
            aria-current={current === item ? 'true' : undefined}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 aria-current:border-blue-500 aria-current:bg-blue-50 aria-current:text-blue-700">
            {item.productName}
          </Link>
        ))}
      </div>
      <PurchasedProduct key={current.productId} item={current} orderId={order._id || order.id}
        previousComment={products.length === 1 ? previousComment : undefined} />
    </section>
  );
}
