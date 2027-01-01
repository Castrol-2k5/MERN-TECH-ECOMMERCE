import { formatVND as formatPrice } from '../../utils/formatters.js';
import { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ShieldCheck,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import {
  removeFromCart,
  updateQuantity,
  clearCart
} from '../../store/slices/cartSlice.js';
import { cartService } from '../../features/cart/services/cartService.js';
import AccessoryRecommendations from '../../features/products/components/AccessoryRecommendations.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';

export const CartPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, totalQuantity } = useSelector((state) => state.cart);
  const [excluded, setExcluded] = useState([]);
  const authUser = useSelector((state) => state.auth?.user);
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  const [liveCart, setLiveCart] = useState(null);
  const [checkingStock, setCheckingStock] = useState(false);

  const itemsSignature = useMemo(
    () =>
      JSON.stringify(
        items.map((i) => ({
          productId: i.productId,
          productSkuId: i.productSkuId,
          quantity: i.quantity
        }))
      ),
    [items]
  );

  // Đối chiếu giá bán và tồn kho thời gian thực toàn chuỗi
  useEffect(() => {
    if (items.length === 0) {
      return;
    }

    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setCheckingStock(true);
        return cartService.previewCart(items, null);
      })
      .then((preview) => {
        if (!cancelled && preview) {
          setLiveCart(preview);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLiveCart(null);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingStock(false);
      });

    return () => {
      cancelled = true;
    };
  }, [itemsSignature, items]);

  const liveItemMap = useMemo(() => {
    const map = new Map();
    if (liveCart?.items) {
      for (const li of liveCart.items) {
        map.set(String(li.productSkuId), li);
      }
    }
    return map;
  }, [liveCart]);

  const selected = items.filter((item) => !excluded.includes(item.productSkuId));
  const selectedQuantity = selected.reduce((sum, item) => sum + item.quantity, 0);
  const effectiveTotalAmount = selected.reduce((sum, item) => {
    const price = liveItemMap.get(String(item.productSkuId))?.unitPrice ?? item.price;
    return sum + price * item.quantity;
  }, 0);
  const isInternalAccount = Boolean(isAuthenticated && authUser?.role && authUser.role !== 'CUSTOMER');
  const hasStockIssue = selected.some((item) => liveItemMap.get(String(item.productSkuId))?.isExceedingStock);
  const checkoutDisabled = !selected.length || hasStockIssue || checkingStock || isInternalAccount;

  const handleProceedToCheckout = () => {
    if (checkoutDisabled) return;
    navigate('/checkout', { state: { selectedSkuIds: selected.map((item) => item.productSkuId) } });
  };

  const renderStockBadge = (liveInfo) => {
    if (!liveInfo) {
      return checkingStock ? (
        <span className="inline-flex items-center gap-1 text-xs text-slate-500 mt-1 whitespace-nowrap">
          <RefreshCw className="w-3 h-3 animate-spin" />
          Đang kiểm tra tồn kho...
        </span>
      ) : null;
    }

    if (!liveInfo.isActive) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg mt-1 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3" />
          SKU ngừng kinh doanh
        </span>
      );
    }

    if (liveInfo.availableStock <= 0) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg mt-1 whitespace-nowrap">
          <AlertTriangle className="w-3 h-3" />
          Tạm hết hàng trên toàn hệ thống
        </span>
      );
    }

    if (liveInfo.isExceedingStock) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg mt-1 whitespace-nowrap tabular-nums">
          <AlertTriangle className="w-3 h-3" />
          Vượt tồn kho khả dụng (Chỉ còn {liveInfo.availableStock} sản phẩm)
        </span>
      );
    }

    if (liveInfo.stockStatus === 'LOW_STOCK') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg mt-1 whitespace-nowrap tabular-nums">
          <CheckCircle2 className="w-3 h-3" />
          Sắp hết • Còn {liveInfo.availableStock} sản phẩm trên hệ thống
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-lg mt-1 whitespace-nowrap tabular-nums">
        <CheckCircle2 className="w-3 h-3" />
        Sẵn sàng • Còn {liveInfo.availableStock} sản phẩm trên hệ thống
      </span>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-12 py-8">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-500 mb-6 flex items-center gap-1.5">
        <Link to="/" className="hover:text-blue-600 transition-colors">
          Trang chủ
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-bold">Giỏ hàng của bạn</span>
      </nav>

      {isInternalAccount && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <span>
            Bạn đang đăng nhập bằng tài khoản nội bộ (<strong>{authUser.role}</strong>) — chỉ dùng để xem sản phẩm và tồn kho. Vui lòng đăng xuất hoặc dùng tài khoản <strong>Khách hàng</strong> để đặt mua trực tuyến.
          </span>
          <Link
            to={authUser.role === 'SHIPPER' ? '/portal/delivery' : '/portal'}
            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold whitespace-nowrap"
          >
            Về Cổng Quản Lý
          </Link>
        </div>
      )}

      <div className="flex items-center justify-between pb-6 border-b border-slate-200 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
              Giỏ hàng ({totalQuantity} sản phẩm)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tồn kho &amp; giá bán cập nhật đồng bộ toàn chuỗi
              {isAuthenticated && authUser?.role === 'CUSTOMER' && ' • Đã đồng bộ tài khoản'}
            </p>
          </div>
        </div>

        {items.length > 0 && (
          <button
            onClick={() => dispatch(clearCart())}
            className="text-xs text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
          >
            Xóa toàn bộ
          </button>
        )}
      </div>

      {hasStockIssue && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-3 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Một số sản phẩm không đủ tồn kho khả dụng</p>
            <p className="text-rose-700 mt-0.5">
              Vui lòng điều chỉnh số lượng hoặc bỏ chọn sản phẩm không đủ hàng để tiếp tục thanh toán.
            </p>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          theme="light"
          icon={ShoppingBag}
          title="Giỏ hàng của bạn đang trống"
          description="Hãy khám phá các thiết bị công nghệ đỉnh cao và thêm vào giỏ hàng ngay!"
          actionLabel="Tiếp tục mua sắm"
          onAction={() => navigate('/')}
          className="bg-white rounded-3xl border border-slate-200 py-16 shadow-xs"
        />
      ) : (
        <>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items List */}
          <div className="lg:col-span-8 space-y-4">
            <label className="flex items-center gap-3 px-4 sm:px-5 text-sm font-semibold text-slate-800 cursor-pointer tabular-nums">
              <input
                type="checkbox"
                className="size-4 accent-blue-600 cursor-pointer"
                checked={selected.length === items.length}
                ref={(node) => { if (node) node.indeterminate = selected.length > 0 && selected.length < items.length; }}
                onChange={(event) => setExcluded(event.target.checked ? [] : items.map((item) => item.productSkuId))}
              />
              Chọn tất cả ({selected.length}/{items.length})
            </label>
            {items.map((item) => {
              const liveInfo = liveItemMap.get(String(item.productSkuId));
              const displayPrice = liveInfo?.unitPrice ?? item.price;

              return (
                <div
                  key={item.productSkuId}
                  className={`bg-white rounded-3xl border p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs ${
                    liveInfo?.isExceedingStock ? 'border-rose-300 bg-rose-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      className="size-4 shrink-0 accent-blue-600 cursor-pointer"
                      aria-label={`Chọn ${item.productName} (${item.sku})`}
                      checked={!excluded.includes(item.productSkuId)}
                      onChange={() => setExcluded((prev) => prev.includes(item.productSkuId)
                        ? prev.filter((id) => id !== item.productSkuId)
                        : [...prev, item.productSkuId])}
                    />
                    <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-100 p-2 shrink-0 flex items-center justify-center">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.productName}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <ShoppingBag className="w-8 h-8 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 line-clamp-1">
                        {item.productName}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        SKU: {item.sku}
                      </p>
                      <p className="text-xs font-semibold text-blue-600 mt-1 tabular-nums">
                        {formatPrice(displayPrice)}
                      </p>
                      {renderStockBadge(liveInfo)}
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
                      <button
                        aria-label="Giảm số lượng"
                        onClick={() =>
                          dispatch(
                            updateQuantity({
                              productSkuId: item.productSkuId,
                              quantity: item.quantity - 1
                            })
                          )
                        }
                        className="p-1 rounded-lg bg-white text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-slate-900 tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        aria-label="Tăng số lượng"
                        onClick={() =>
                          dispatch(
                            updateQuantity({
                              productSkuId: item.productSkuId,
                              quantity: item.quantity + 1
                            })
                          )
                        }
                        className="p-1 rounded-lg bg-white text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-black text-sm text-slate-900 min-w-[100px] text-right tabular-nums">
                      {formatPrice(displayPrice * item.quantity)}
                    </span>

                    <button
                      onClick={() => dispatch(removeFromCart(item.productSkuId))}
                      className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="Xóa khỏi giỏ"
                      aria-label={`Xóa ${item.productName} khỏi giỏ`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cart Summary Card */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col gap-5 sticky top-28">
            <h3 className="font-bold text-base text-slate-900 pb-3 border-b border-slate-100">
              Tóm tắt đơn hàng
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between text-slate-600">
                <span className="tabular-nums">Tạm tính ({selectedQuantity} món):</span>
                <span className="font-bold text-slate-900 tabular-nums">{formatPrice(effectiveTotalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Gói bảo vệ:</span>
                <span className="font-bold text-slate-900">TechOne Care Chính hãng</span>
              </div>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                Phương thức <strong>Giao tận nơi</strong> hoặc <strong>Nhận tại cửa hàng</strong> được chọn ở bước Thanh toán tiếp theo.
              </div>
              <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline">
                <span className="text-sm font-bold text-slate-900">Tổng thanh toán:</span>
                <span className="text-2xl font-black text-blue-600 tabular-nums">
                  {formatPrice(effectiveTotalAmount)}
                </span>
              </div>
            </div>

            <button
              onClick={handleProceedToCheckout}
              disabled={checkoutDisabled}
              className={`w-full py-3.5 rounded-2xl font-black text-sm transition-colors flex items-center justify-center gap-2 ${
                checkoutDisabled
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-lg shadow-blue-600/25'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>{isInternalAccount ? 'TÀI KHOẢN NỘI BỘ KHÔNG ĐẶT MUA' : !selected.length ? 'CHỌN SẢN PHẨM ĐỂ THANH TOÁN' : hasStockIssue ? 'KHÔNG ĐỦ TỒN KHO' : 'TIẾN HÀNH THANH TOÁN'}</span>
            </button>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Thanh toán bảo mật SSL 256-bit</span>
            </div>
          </div>
        </div>

        <AccessoryRecommendations
          productIds={items.map((i) => i.productId)}
          branchId={null}
        />
        </>
      )}
    </div>
  );
};

export default CartPage;
