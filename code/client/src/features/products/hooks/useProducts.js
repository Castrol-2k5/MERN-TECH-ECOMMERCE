import { useState, useEffect } from 'react';
import productService from '../services/productService.js';

export const useProducts = (initialParams = {}) => {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({
    total: 0,
    page: 1,
    limit: 12,
    availableBrands: [],
    availableAttributes: [],
    categoryInfo: null,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const paramsKey = JSON.stringify(initialParams);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const loadProducts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await productService.getProducts(JSON.parse(paramsKey));
        if (isMounted) {
          setProducts(data.products || []);
          const metaData = {
            ...(data.meta || { total: data.products?.length || 0, page: 1, limit: 12 }),
            availableBrands: data.availableBrands || data.meta?.availableBrands || [],
            availableAttributes: data.availableAttributes || data.meta?.availableAttributes || [],
            categoryInfo: data.categoryInfo || data.meta?.categoryInfo || null,
          };
          setMeta(metaData);
        }
      } catch (err) {
        if (isMounted) setError(err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, [paramsKey, retry]);

  const refetch = () => setRetry((count) => count + 1);

  return {
    products,
    meta,
    availableBrands: meta?.availableBrands || [],
    availableAttributes: meta?.availableAttributes || [],
    categoryInfo: meta?.categoryInfo || null,
    isLoading,
    error,
    refetch,
  };
};

export default useProducts;
