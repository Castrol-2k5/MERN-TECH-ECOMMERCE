import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import StorefrontLayout from '../layouts/StorefrontLayout.jsx';
const PortalLayout = lazy(() => import('../layouts/PortalLayout.jsx'));
import RoleProtectedRoute from '../components/common/RoleProtectedRoute.jsx';

// Storefront Pages (Phase 1)
import HomePage from '../pages/storefront/HomePage.jsx';
const CategoryPage = lazy(() => import('../pages/storefront/CategoryPage.jsx'));
const ProductDetailPage = lazy(() => import('../pages/storefront/ProductDetailPage.jsx'));
const CompareSpecsPage = lazy(() => import('../pages/storefront/CompareSpecsPage.jsx'));
const WarrantyCheckPage = lazy(() => import('../pages/storefront/WarrantyCheckPage.jsx'));
const OrderTrackingPage = lazy(() => import('../pages/storefront/OrderTrackingPage.jsx'));
const CartPage = lazy(() => import('../pages/storefront/CartPage.jsx'));
const CheckoutPage = lazy(() => import('../pages/storefront/CheckoutPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/storefront/NotFoundPage.jsx'));
const CheckoutSuccessPage = lazy(() => import('../pages/storefront/CheckoutSuccessPage.jsx'));

// Auth Pages (P-00, P-16, P-17)
const LoginPage = lazy(() => import('../pages/auth/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage.jsx'));

// Customer Account Pages (P-18)
const ProfilePage = lazy(() => import('../pages/account/ProfilePage.jsx'));
const OrdersPage = lazy(() => import('../pages/account/OrdersPage.jsx'));
const OrderDetailPage = lazy(() => import('../pages/account/OrderDetailPage.jsx'));

// Branch & POS Portal Pages (Phase 2 & P-20)
const PosPage = lazy(() => import('../pages/portal/PosPage.jsx'));
const BranchInventoryPage = lazy(() => import('../pages/portal/BranchInventoryPage.jsx'));
const WarrantyReceptionPage = lazy(() => import('../pages/portal/WarrantyReceptionPage.jsx'));
const BranchOrdersPage = lazy(() => import('../pages/portal/BranchOrdersPage.jsx'));

// HQ Admin & Operations Pages (Phase 3)
const AdminProductsPage = lazy(() => import('../pages/portal/AdminProductsPage.jsx'));
const SerialImportPage = lazy(() => import('../pages/portal/SerialImportPage.jsx'));
const OrderDispatchPage = lazy(() => import('../pages/portal/OrderDispatchPage.jsx'));
const AdminBranchesUsersPage = lazy(() => import('../pages/portal/AdminBranchesUsersPage.jsx'));
const AdminAnalyticsPage = lazy(() => import('../pages/portal/AdminAnalyticsPage.jsx'));
const PosShiftReportPage = lazy(() => import('../pages/portal/PosShiftReportPage.jsx'));
const InterBranchSettlementPage = lazy(() => import('../pages/portal/InterBranchSettlementPage.jsx'));
const AuditTrailPage = lazy(() => import('../pages/portal/AuditTrailPage.jsx'));
const MyPerformancePage = lazy(() => import('../pages/portal/MyPerformancePage.jsx'));
const BranchStaffPage = lazy(() => import('../pages/portal/BranchStaffPage.jsx'));
const ManagerApprovalsPage = lazy(() => import('../pages/portal/ManagerApprovalsPage.jsx'));
const BranchAnalyticsPage = lazy(() => import('../pages/portal/BranchAnalyticsPage.jsx'));
const BranchComplaintsPage = lazy(() => import('../pages/portal/BranchComplaintsPage.jsx'));
const BranchRosterPage = lazy(() => import('../pages/portal/BranchRosterPage.jsx'));
const HqCommandCenterPage = lazy(() => import('../pages/portal/HqCommandCenterPage.jsx'));
const HqProcurementPage = lazy(() => import('../pages/portal/HqProcurementPage.jsx'));
const HqSupplyChainPage = lazy(() => import('../pages/portal/HqSupplyChainPage.jsx'));
const BranchCashflowPage = lazy(() => import('../pages/portal/BranchCashflowPage.jsx'));
const DeliveryPage = lazy(() => import('../pages/portal/DeliveryPage.jsx'));
const AdminPromotionsPage = lazy(() => import('../pages/portal/AdminPromotionsPage.jsx'));
const LoyaltyAdminPage = lazy(() => import('../pages/portal/LoyaltyAdminPage.jsx'));
const LoyaltyPage = lazy(() => import('../pages/account/LoyaltyPage.jsx'));

const PortalIndexRedirect = () => {
  const user = useSelector((state) => state.auth?.user);
  if (user?.role === 'SUPER_ADMIN') {
    return <Navigate to="/portal/hq/command-center" replace />;
  }
  if (user?.role === 'SHIPPER') return <Navigate to="/portal/delivery" replace />;
  return <Navigate to="/portal/pos" replace />;
};

export const AppRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
    <Routes>
      {/* 1. Branch Portal & Web POS Routes (Phase 2 + Phase 3 + P-20) */}
      <Route element={<RoleProtectedRoute allowedRoles={['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN', 'SHIPPER']} />}>
        <Route path="/portal" element={<PortalLayout />}>
          <Route index element={<PortalIndexRedirect />} />
          <Route path="delivery" element={<DeliveryPage />} />

          {/* Operations & Counter (Phase 2) */}
          <Route element={<RoleProtectedRoute allowedRoles={['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']} />}>
            <Route path="pos" element={<PosPage />} />
            <Route path="warranty-reception" element={<WarrantyReceptionPage />} />
            <Route path="branch/orders" element={<BranchOrdersPage />} />
            <Route path="shifts" element={<PosShiftReportPage />} />
            <Route path="my-performance" element={<MyPerformancePage />} />
            <Route path="manager/approvals" element={<ManagerApprovalsPage />} />
            <Route path="branch/roster" element={<BranchRosterPage />} />
          </Route>

          {/* Branch Manager & Super Admin Operations */}
          <Route element={<RoleProtectedRoute allowedRoles={['BRANCH_MANAGER', 'SUPER_ADMIN']} />}>
            <Route path="inventory" element={<BranchInventoryPage />} />
            <Route path="branch/transfers" element={<Navigate to="/portal/inventory?tab=transfers" replace />} />
            <Route path="branch/stocktaking" element={<Navigate to="/portal/inventory?tab=stocktakes" replace />} />
            <Route path="branch/complaints" element={<BranchComplaintsPage />} />
            <Route path="settlements" element={<InterBranchSettlementPage />} />
            <Route path="cashflow" element={<BranchCashflowPage />} />
            <Route path="admin/audit-logs" element={<AuditTrailPage />} />
            <Route path="branch/staff" element={<BranchStaffPage />} />
            <Route path="branch/analytics" element={<BranchAnalyticsPage />} />
          </Route>

          {/* HQ Administration & Operations (SUPER_ADMIN Only) */}
          <Route element={<RoleProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
            <Route path="admin/orders-dispatch" element={<OrderDispatchPage />} />
            <Route path="hq/command-center" element={<HqCommandCenterPage />} />
            <Route path="hq/procurement" element={<HqProcurementPage />} />
            <Route path="hq/supply-chain" element={<HqSupplyChainPage />} />
            <Route path="admin/import-serials" element={<SerialImportPage />} />
            <Route path="admin/products" element={<AdminProductsPage />} />
            <Route path="admin/branches-rbac" element={<AdminBranchesUsersPage />} />
            <Route path="admin/analytics" element={<AdminAnalyticsPage />} />
            <Route path="admin/promotions" element={<AdminPromotionsPage />} />
            <Route path="admin/loyalty" element={<LoyaltyAdminPage />} />
          </Route>
        </Route>
      </Route>

      {/* 2. Storefront Layout Routes */}
      <Route element={<StorefrontLayout />}>
        {/* Public Storefront */}
        <Route path="/" element={<HomePage />} />
        <Route path="/category/:slug" element={<CategoryPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/compare" element={<CompareSpecsPage />} />
        <Route path="/warranty-check" element={<WarrantyCheckPage />} />
        <Route path="/order-tracking" element={<OrderTrackingPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/checkout/success" element={<CheckoutSuccessPage />} />

        {/* Public Auth Routes (P-00, P-16, P-17) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Customer Protected Account Routes (P-18) */}
        <Route element={<RoleProtectedRoute allowedRoles={['CUSTOMER', 'SUPER_ADMIN']} />}>
          <Route path="/account/profile" element={<ProfilePage />} />
          <Route path="/account/orders" element={<OrdersPage />} />
          <Route path="/account/orders/:id" element={<OrderDetailPage />} />
        </Route>
        <Route element={<RoleProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/account/loyalty" element={<LoyaltyPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  );
};

export default AppRoutes;

function PageLoader() {
  return <div role="status" className="p-12 text-center text-sm text-slate-500">Đang tải trang…</div>;
}
