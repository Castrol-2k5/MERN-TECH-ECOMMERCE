import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import reviewService from './services/reviewService.js';

export default function useProductReviews(productId) {
  const session = useSelector(state => state.auth.sessionVersion);
  const [query, setQuery] = useState({ page: 1 });
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    const context = { productId, session, query };
    reviewService.getProductReviews(productId, query)
      .then(data => { if (!cancelled) setResult({ ...context, data }); })
      .catch(() => { if (!cancelled) setResult({ ...context, error: true }); });
    return () => { cancelled = true; };
  }, [productId, query, session]);

  const current = result?.session === session && result?.productId === productId ? result : null;
  return {
    productId, session, query, setQuery, data: current?.data,
    loading: current?.query !== query, error: current?.error
  };
}
