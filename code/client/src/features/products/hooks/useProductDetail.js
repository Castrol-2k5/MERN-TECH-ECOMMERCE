import { useState, useEffect } from 'react';
import productService from '../services/productService.js';

export const useProductDetail = (slug) => {
  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    const fetchDetail = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await productService.getProductBySlug(slug);
        if (!cancelled) setProduct(data);
      } catch (err) {
        if (!cancelled) setError(err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchDetail();
    return () => { cancelled = true; };
  }, [slug]);

  return { product, isLoading, error };
};

export default useProductDetail;
