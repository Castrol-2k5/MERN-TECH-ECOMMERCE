import { galleryImages } from '../../features/products/utils/variant.js';
import { formatVND as formatPrice } from '../../utils/formatters.js';
import { defaultSku as chooseSku } from '../../features/products/utils/defaultSku.js';
import { useState, useEffect, useLayoutEffect, useMemo } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Truck,
  RotateCcw,
  ShieldCheck,
  Gift,
  Star,
  Scale,
  ShoppingCart,
  AlertCircle,
  Flame
} from 'lucide-react';
import useProductDetail from '../../features/products/hooks/useProductDetail.js';
import ProductImageGallery from '../../features/products/components/ProductImageGallery.jsx';
import SkuVariantSelector from '../../features/products/components/SkuVariantSelector.jsx';
import SpecsTable from '../../features/products/components/SpecsTable.jsx';
import MultiBranchStockBox from '../../features/inventory/components/MultiBranchStockBox.jsx';
import ProductCard from '../../features/products/components/ProductCard.jsx';
import AccessoryRecommendations from '../../features/products/components/AccessoryRecommendations.jsx';
import productService from '../../features/products/services/productService.js';
import ProductReviews from '../../features/reviews/ProductReviews.jsx';
import useProductReviews from '../../features/reviews/useProductReviews.js';
import { createCartItem } from '../../features/products/services/productAdapter.js';
import { addToCart } from '../../store/slices/cartSlice.js';
import { addToCompare } from '../../store/slices/compareSlice.js';
import Spinner from '../../components/common/Spinner.jsx';

export const ProductDetailPage = () => {
  const { slug } = useParams();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [slug]);

  return <ProductContent key={slug} slug={slug} />;
};

const ProductContent = ({ slug }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth?.user);
  const isInternalAccount = Boolean(authUser?.role && authUser.role !== 'CUSTOMER');
  const { product, isLoading } = useProductDetail(slug);

  const [selectedSkuId, setSelectedSkuId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const { search } = useLocation();
  const [activeTab, setActiveTab] = useState(() =>
    new URLSearchParams(search).get('tab') === 'reviews' ? 'reviews' : 'specs'
  );
  const [branchChoice, setSelectedBranch] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [stock, setStockSummary] = useState(null);
  const feedback = useProductReviews(product?._id || product?.id);
  const reviewSummary = feedback.data?.summary || { totalReviews: 0 };
  const { setQuery: setReviewQuery } = feedback;
  useEffect(() => {
    // Khách có thể vừa gửi đánh giá từ trang đơn hàng ở tab khác.
    const refreshReviews = () => setReviewQuery(query => ({ ...query }));
    window.addEventListener('focus', refreshReviews);
    return () => window.removeEventListener('focus', refreshReviews);
  }, [setReviewQuery]);

  useEffect(() => {
    if (activeTab === 'reviews' && !isLoading) {
      document.getElementById('product-tabs')?.scrollIntoView({ block: 'start' });
    }
  }, [activeTab, isLoading]);

  const activeSku = product?.skus?.find((sku) => sku._id === selectedSkuId && sku.isActive !== false)
    ?? chooseSku(product?.skus);
  const selectedOptions = activeSku?.options ?? {};
  const selectedStorage = selectedOptions['Bộ nhớ trong'] || selectedOptions['Dung lượng SSD'];
  const isVariantAvailable = Boolean(activeSku);
  const stockSummary = stock?.skuId && stock.skuId === activeSku?._id
    ? stock : { totalStock: null, branches: [] };
  const selectedBranch = stockSummary.branches.find((b) => b.branchId === branchChoice?.branchId);
  const canReserve = Boolean(selectedBranch?.quantity > 0 && isVariantAvailable);

  const currentPrice =
    activeSku?.salePrice && activeSku.salePrice > 0
      ? Number(activeSku.salePrice)
      : Number(activeSku?.price ?? product?.price ?? 0);

  const currentOriginalPrice = Number(
    activeSku?.originalPrice ?? activeSku?.price ?? product?.originalPrice ?? currentPrice
  );

  const currentSkuCode = activeSku?.sku || activeSku?.code || product?.skuCode || 'MBA-M4-16-256';
  const currentImages = useMemo(() => galleryImages(product), [product]);

  const isOutOfStockAllBranches =
    product?.stockStatus === 'OUT_OF_STOCK_ONLINE' ||
    (stockSummary.totalStock !== null &&
      stockSummary.branches.length > 0 &&
      stockSummary.totalStock <= 0);

  const handleAddToCartOnly = () => {
    if (!product || !isVariantAvailable || isOutOfStockAllBranches || isInternalAccount) return;
    const item = createCartItem({
      product,
      activeSku,
      quantity: 1,
      options: selectedOptions,
    });
    dispatch(addToCart(item));
  };

  const handleBuyNow = () => {
    if (!product || !isVariantAvailable || isOutOfStockAllBranches || isInternalAccount) return;
    const item = createCartItem({
      product,
      activeSku,
      quantity: 1,
      options: selectedOptions,
      fulfillmentType: 'DELIVERY',
    });
    dispatch(addToCart({ ...item, silent: true }));
    navigate('/checkout?mode=DELIVERY', { state: { selectedSkuIds: [item.productSkuId] } });
  };

  const handleReserveClickCollect = () => {
    if (!canReserve || isOutOfStockAllBranches || isInternalAccount) return;
    const effectiveBranch =
      selectedBranch ||
      (stockSummary.branches || []).find((b) => Number(b.quantity || 0) > 0) ||
      null;
    const branchId = effectiveBranch?.branchId || effectiveBranch?._id || '';
    const branchName = effectiveBranch?.branchName || effectiveBranch?.name || 'Showroom TechOne';
    const item = createCartItem({
      product,
      activeSku,
      quantity: 1,
      options: selectedOptions,
      fulfillmentType: 'CLICK_AND_COLLECT',
      pickupBranch: branchName,
      pickupBranchId: branchId,
    });
    dispatch(addToCart({ ...item, silent: true }));
    if (effectiveBranch && branchId) {
      try {
        localStorage.setItem(
          'techone_selected_branch',
          JSON.stringify({
            _id: branchId,
            name: branchName,
            address: effectiveBranch.address || '',
          })
        );
        window.dispatchEvent(new Event('techone-branch-changed'));
      } catch {
        // ignore
      }
    }
    navigate(`/checkout?mode=CLICK_COLLECT${branchId ? `&branchId=${branchId}` : ''}`, {
      state: { selectedSkuIds: [item.productSkuId] },
    });
  };

  const handleCompare = () => {
    if (!product) return;
    dispatch(addToCompare(product));
    navigate('/compare');
  };

  useEffect(() => {
    if (!product) return;
    let isMounted = true;
    const pid = product._id || product.id;
    productService
      .getProducts({ category: product.category, limit: 5 })
      .then((res) => {
        if (isMounted) {
          const list = res.products || [];
          const filtered = list
            .filter((p) => (p._id || p.id) !== pid)
            .slice(0, 4);
          setRelatedProducts(filtered);
        }
      })
      .catch(() => {
        if (isMounted) {
          setRelatedProducts([]);
        }
      });


    return () => {
      isMounted = false;
    };
  }, [product]);

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold">Không tìm thấy sản phẩm</h2>
        <Link to="/category/laptop" className="text-blue-600 font-bold mt-2 inline-block">
          Quay lại danh mục
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-12 py-6">
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-1.5">
        <Link to="/" className="hover:text-blue-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <Link to={`/category/${product.category || 'laptop'}`} className="hover:text-blue-600 transition-colors capitalize">
          {product.categoryName || 'Laptop chính hãng'}
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-bold truncate max-w-xs">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-12">
        <div className="lg:col-span-6">
          <ProductImageGallery
            activeImage={previewImage ?? activeSku?.images?.[0]}
            onImageChange={setPreviewImage}
            images={currentImages}
            productName={product.name}
            discountPercentage={
              currentOriginalPrice > currentPrice && currentOriginalPrice > 0
                ? Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100)
                : product.discountPercentage
            }
          />
        </div>

        <div className="lg:col-span-6 flex flex-col gap-4">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            {product.name}{selectedStorage && ` · ${selectedStorage}`}
          </h1>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => {
                setActiveTab('reviews');
                document.getElementById('product-tabs')?.scrollIntoView();
              }}
              className="flex items-center gap-1 font-bold text-amber-600 hover:text-amber-700 cursor-pointer tabular-nums"
            >
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>
                {reviewSummary.totalReviews > 0
                  ? `${reviewSummary.avgRating} (${reviewSummary.totalReviews} đánh giá${reviewSummary.isDemo ? ' mẫu' : ''})`
                  : 'Chưa có đánh giá'}
              </span>
            </button>
            <span>•</span>
            <span className="font-mono font-semibold text-slate-700">SKU: {currentSkuCode}</span>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 pt-2">
            <span className="text-3xl sm:text-4xl font-black text-blue-600 tabular-nums">
              {formatPrice(currentPrice)}
            </span>
            {currentOriginalPrice > currentPrice && (
              <span className="text-base text-slate-400 line-through tabular-nums">
                {formatPrice(currentOriginalPrice)}
              </span>
            )}
            {currentOriginalPrice > currentPrice && (
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 whitespace-nowrap tabular-nums">
                Tiết kiệm {formatPrice(currentOriginalPrice - currentPrice)}
              </span>
            )}
          </div>

          <SkuVariantSelector
            options={product.options || []}
            selectedOptions={selectedOptions}
            skus={product.skus || []}
            onSelectSku={(sku) => {
              setSelectedSkuId(sku._id);
              setPreviewImage(null);
            }}
          />

          {!isVariantAvailable && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Tổ hợp tùy chọn này ({Object.entries(selectedOptions).map(([k, v]) => `${k}: ${v}`).join(', ')}) hiện <strong>không khả dụng</strong> hoặc cửa hàng không kinh doanh. Vui lòng chọn phiên bản khác.
              </span>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-blue-800 text-sm">
              <Gift className="w-4 h-4 text-blue-600" />
              <span>Ưu đãi hôm nay khi đặt hàng</span>
            </div>
            <ul className="space-y-1.5 text-slate-700">
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                <span>Tặng túi chống sốc cao cấp TechOne chính hãng</span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                <span>Giảm thêm 1.000.000đ khi thanh toán qua cổng VNPAY-QR</span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                <span>Trả góp 0% lãi suất kỳ hạn 12 tháng qua thẻ tín dụng</span>
              </li>
            </ul>
          </div>

          {/* Low-stock urgency warning banner */}
          {selectedBranch && selectedBranch.quantity > 0 && selectedBranch.quantity <= 3 ? (
            <div className="flex items-center gap-2.5 px-4 py-2.5 bg-amber-50 border border-amber-300 rounded-2xl text-amber-950 text-xs font-semibold shadow-xs">
              <Flame className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Chỉ còn <strong className="text-amber-700 tabular-nums">{selectedBranch.quantity} sản phẩm</strong> tại showroom <strong className="text-slate-900">{selectedBranch.branchName || 'được chọn'}</strong> — Đặt giữ ngay trước khi hết!
              </span>
            </div>
          ) : stockSummary.totalStock !== null && stockSummary.totalStock > 0 && stockSummary.totalStock <= 5 ? (
            <div className="flex items-center gap-2.5 px-4 py-2.5 bg-rose-50 border border-rose-300 rounded-2xl text-rose-950 text-xs font-semibold shadow-xs">
              <Flame className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                Toàn hệ thống chỉ còn <strong className="text-rose-700 tabular-nums">{stockSummary.totalStock} sản phẩm</strong> — Nhanh tay đặt hàng!
              </span>
            </div>
          ) : null}

          {isInternalAccount && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-amber-50 border border-amber-300 rounded-2xl text-amber-950 text-xs">
              <span>
                Tài khoản nội bộ (<strong>{authUser.role}</strong>) chỉ xem sản phẩm — đăng xuất hoặc dùng tài khoản <strong>Khách hàng</strong> để mua.
              </span>
              <Link
                to={authUser.role === 'SHIPPER' ? '/portal/delivery' : '/portal'}
                className="font-bold text-amber-800 hover:underline whitespace-nowrap"
              >
                Về Cổng Quản Lý
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleBuyNow}
              disabled={!isVariantAvailable || isOutOfStockAllBranches || isInternalAccount}
              className="py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black text-sm flex flex-col items-center justify-center transition-all cursor-pointer shadow-lg shadow-blue-600/30 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>
                {!isVariantAvailable
                  ? 'PHIÊN BẢN KHÔNG KHẢ DỤNG'
                  : isOutOfStockAllBranches
                  ? 'TẠM HẾT HÀNG'
                  : 'MUA NGAY'}
              </span>
              <span className="text-xs font-normal text-blue-100">
                {!isVariantAvailable
                  ? 'Vui lòng chọn kết hợp tùy chọn khác'
                  : isOutOfStockAllBranches
                  ? 'Đang chờ nhập thêm kho'
                  : 'Giao hàng tận nơi'}
              </span>
            </button>

            <button
              onClick={handleReserveClickCollect}
              disabled={!canReserve || isOutOfStockAllBranches || isInternalAccount}
              className="py-3.5 px-6 rounded-2xl bg-white hover:bg-blue-50 text-blue-600 border-2 border-blue-600 font-black text-sm flex flex-col items-center justify-center transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>ĐẶT GIỮ HÀNG (CLICK & COLLECT)</span>
              <span className="text-xs font-normal text-slate-500">
                {!isVariantAvailable
                  ? 'Không khả dụng cho phiên bản này'
                  : selectedBranch?.branchName
                  ? `Nhận tại: ${selectedBranch.branchName}`
                  : 'Nhận tại showroom sau 30 phút'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
            <button
              onClick={handleAddToCartOnly}
              disabled={!isVariantAvailable || isOutOfStockAllBranches || isInternalAccount}
              className="py-2.5 px-4 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-100/70 text-blue-700 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Thêm vào giỏ hàng</span>
            </button>

            <button
              onClick={handleCompare}
              className="py-2.5 px-4 rounded-xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 text-slate-700 hover:text-blue-600 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              <span>So sánh cấu hình</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
        <div className="lg:col-span-7">
          {activeSku?._id && (
            <MultiBranchStockBox
              key={activeSku._id}
              skuId={activeSku._id}
              selectedBranchId={branchChoice?.branchId}
              onSelectBranch={setSelectedBranch}
              onStockSummaryChange={setStockSummary}
            />
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
          <h4 className="font-bold text-sm text-slate-900 pb-3 border-b border-slate-100">
            Cam kết chất lượng dịch vụ
          </h4>

          <div className="flex items-center gap-3.5 text-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900">Giao nhanh 2 giờ</p>
              <p className="text-slate-500">Miễn phí giao hàng nội thành cho đơn từ 500k</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900">Đổi trả trong 30 ngày</p>
              <p className="text-slate-500">Miễn phí 1 đổi 1 nếu phát sinh lỗi phần cứng từ NSX</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-xs">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900">Bảo hành 12 tháng chính hãng</p>
              <p className="text-slate-500">Kích hoạt e-Warranty tra cứu trực tiếp theo Serial</p>
            </div>
          </div>
        </div>
      </div>

      <div id="product-tabs" className="scroll-mt-40 bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-8 mb-16 shadow-xs">
        <div className="flex items-center gap-4 sm:gap-6 border-b border-slate-200 pb-4 mb-6 overflow-x-auto whitespace-nowrap">
          <button
            onClick={() => setActiveTab('specs')}
            className={`text-sm font-bold pb-2 transition-colors cursor-pointer border-b-2 -mb-4.5 shrink-0 ${
              activeTab === 'specs'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Thông số kỹ thuật
          </button>
          <button
            onClick={() => setActiveTab('desc')}
            className={`text-sm font-bold pb-2 transition-colors cursor-pointer border-b-2 -mb-4.5 shrink-0 ${
              activeTab === 'desc'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Mô tả sản phẩm
          </button>
          <button
            onClick={() => setActiveTab('reviews')}
            className={`text-sm font-bold pb-2 transition-colors cursor-pointer border-b-2 -mb-4.5 shrink-0 tabular-nums ${
              activeTab === 'reviews'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            Đánh giá khách hàng ({reviewSummary.totalReviews}{reviewSummary.isDemo ? ' mẫu' : ''})
          </button>
        </div>

        {activeTab === 'specs' ? (
          <SpecsTable attributes={{
            ...product.attributes,
            ...(selectedStorage && {
              storage: selectedStorage + (product.attributes?.storage || '').replace(/^\d+\s*(?:GB|TB)/i, ''),
            }),
            ...(selectedOptions['Dung lượng RAM'] && {
              ram: (product.attributes?.ram || '').replace(/^\d+\s*GB/i, selectedOptions['Dung lượng RAM']) || selectedOptions['Dung lượng RAM'],
            }),
          }} />
        ) : activeTab === 'desc' ? (
          <div className="prose prose-sm max-w-none text-slate-600 leading-relaxed">
            <p className="text-base font-semibold text-slate-900 mb-3">
              {product.name} — Trải nghiệm đỉnh cao thế hệ mới
            </p>
            <p>{product.description}</p>
          </div>
        ) : (
          <ProductReviews feedback={feedback} key={feedback.session} />
        )}
      </div>

      <AccessoryRecommendations
        productIds={[product._id || product.id]}
        branchId={selectedBranch?.branchId || selectedBranch?._id || null}
      />

      <section className="my-12">
        <h3 className="text-xl sm:text-2xl font-black text-slate-900 mb-6">
          Sản phẩm liên quan cùng phân khúc
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {relatedProducts.map((p) => (
            <ProductCard key={p._id || p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};

export default ProductDetailPage;
