import { confirmAction } from '../components/common/confirm.js';
import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { 
  Store, 
  Layers, 
  Wrench, 
  ExternalLink, 
  Menu, 
  X, 
  LogOut, 
  ShoppingBag,
  Box,
  Barcode,
  Truck,
  ShieldCheck,
  BarChart3,
  ArrowLeftRight,
  ShieldAlert,
  Coins,
  CreditCard,
  Users,
  AlertTriangle,
  Calendar,
  BellRing,
  ChevronDown,
  KeyRound,
  CheckCircle2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { logout } from '../store/slices/authSlice.js';
import { resetAllPosOrders } from '../store/slices/posCartSlice.js';
import axiosClient from '../services/axiosClient.js';
import { Button, ErrorBoundary, Input, Modal } from '../components/common/index.js';
import OrderAlertBell from '../features/orders/components/OrderAlertBell.jsx';
import ApprovalAlertBell from '../features/approvals/components/ApprovalAlertBell.jsx';
import posShiftService from '../features/pos/services/posShiftService.js';
import { userService } from '../features/users/services/userService.js';

export const PortalLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('techone_portal_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('techone_portal_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };
  const [branchMonitorOpen, setBranchMonitorOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const authUser = useSelector((state) => state.auth?.user);
  const hasPosItems = useSelector((state) => state.posCart.orders.some((o) => o.items.length || o.returnItems?.length));

  // If on POS Page, POS has its own specialized fullscreen layout
  const isPosPage = location.pathname.includes('/portal/pos');

  const userRole = authUser?.role || 'STAFF';
  const displayName = authUser?.fullName || 'Nhân sự TechOne';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'TO';

  const checkOpenShiftBeforeLogout = async () => {
    if (authUser?.role !== 'STAFF') return true;
    try {
      const activeShift = await posShiftService.getCurrentShift({ branchId: localStorage.getItem('techone_portal_branch_id') || undefined });
      if (activeShift && activeShift.status === 'OPEN') {
        const expectedCash = Number(activeShift.expectedEndingBalance || 0).toLocaleString('vi-VN');
        const goToPos = await confirmAction(
          `Bạn vẫn còn ca thu ngân ${activeShift.shiftCode} đang mở (Quỹ dự kiến: ${expectedCash} ₫).\n\nVui lòng chốt ca & đếm tiền két trước khi đăng xuất. Bấm OK để mở trang POS chốt ca ngay.`
        );
        if (goToPos) {
          navigate('/portal/pos');
        }
        return false;
      }
    } catch {
      // Nếu lỗi mạng khi kiểm tra ca, vẫn cho phép xử lý đăng xuất an toàn
    }
    return true;
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    if (!(await checkOpenShiftBeforeLogout())) return;
    if (hasPosItems) {
      const confirmed = await confirmAction(
        'Giỏ hàng hiện tại đang có sản phẩm. Bạn có chắc chắn muốn đăng xuất và hủy giỏ hàng này không?'
      );
      if (!confirmed) return;
    }
    setLoggingOut(true);
    try {
      await axiosClient.post('/auth/logout');
    } catch {
      // Kịch bản phụ 2.a: Mất kết nối mạng vẫn xóa phiên cục bộ
    } finally {
      dispatch(resetAllPosOrders());
      dispatch(logout());
      setLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  const handleLogoutAllDevices = async () => {
    if (loggingOut) return;
    if (!(await checkOpenShiftBeforeLogout())) return;
    if (!await confirmAction('Bạn có chắc chắn muốn đăng xuất khỏi TẤT CẢ thiết bị đang đăng nhập không?')) {
      return;
    }
    setLoggingOut(true);
    try {
      await axiosClient.post('/auth/logout-all');
    } catch {
      // Kịch bản phụ 2.a: Mất kết nối mạng vẫn xóa phiên cục bộ
    } finally {
      dispatch(resetAllPosOrders());
      dispatch(logout());
      setLoggingOut(false);
      navigate('/login', { replace: true });
    }
  };

  const operationsLinks = [
    {
      to: '/portal/delivery',
      label: 'Giao hàng và COD',
      icon: Truck,
      roles: ['SHIPPER', 'STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/cashflow',
      label: 'Dòng tiền chi nhánh',
      icon: Coins,
      roles: ['BRANCH_MANAGER']
    },
    {
      to: '/portal/pos',
      label: 'Bán Hàng Tại Quầy (POS)',
      icon: ShoppingBag,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/inventory',
      label: 'Tồn Kho Chi Nhánh',
      icon: Layers,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/warranty-reception',
      label: 'Tiếp Nhận Bảo Hành',
      icon: Wrench,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/branch/orders',
      label: 'Đơn Hàng Chi Nhánh',
      icon: ShoppingBag,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/admin/orders-dispatch',
      label: 'Điều Phối Đơn Online',
      icon: Truck,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/shifts',
      label: userRole === 'STAFF' ? 'Ca Thu Ngân & Quỹ Tiền' : 'Ca, Quỹ & Chi Phí (OPEX)',
      icon: Coins,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/my-performance',
      label: 'Doanh Số & Thưởng Cá Nhân',
      icon: BarChart3,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/manager/approvals',
      label: userRole === 'STAFF' ? 'Yêu Cầu Chờ Duyệt' : 'Phê Duyệt Yêu Cầu',
      icon: ShieldCheck,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    }
  ].filter((item) => item.roles.includes(userRole));

  const hqAdminLinks = [
    {
      to: '/portal/hq/command-center',
      label: 'Trung Tâm Điều Hành HQ',
      icon: BellRing,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/hq/procurement',
      label: 'Kho Tổng & Nhà Cung Cấp',
      icon: Truck,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/hq/supply-chain',
      label: 'Điều Phối & Dự Báo Hàng',
      icon: ArrowLeftRight,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/branch/staff',
      label: 'Nhân Sự & KPI Chi Nhánh',
      icon: Users,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/branch/analytics',
      label: 'Báo Cáo & Phân Tích Chi Nhánh',
      icon: BarChart3,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/branch/complaints',
      label: 'Khiếu Nại & Hậu Mãi',
      icon: AlertTriangle,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/branch/roster',
      label: 'Lịch Ca & Chấm Công',
      icon: Calendar,
      roles: ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/settlements',
      label: 'Đối Soát Liên Chi Nhánh',
      icon: CreditCard,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    },
    {
      to: '/portal/admin/products',
      label: 'Danh Mục Sản Phẩm',
      icon: Box,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/admin/import-serials',
      label: 'Nhập Tồn Kho Excel',
      icon: Barcode,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/admin/branches-rbac',
      label: 'Chi Nhánh & Phân Quyền',
      icon: Store,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/admin/analytics',
      label: 'Báo Cáo Doanh Thu & Lãi Lỗ',
      icon: BarChart3,
      roles: ['SUPER_ADMIN']
    },
    {
      to: '/portal/admin/audit-logs',
      label: 'Nhật Ký Hệ Thống',
      icon: ShieldAlert,
      roles: ['BRANCH_MANAGER', 'SUPER_ADMIN']
    }
  ].filter((item) => item.roles.includes(userRole));

  const superAdminExecutiveLinks = [
    { to: '/portal/hq/command-center', label: 'Trung Tâm Điều Hành HQ', icon: BellRing },
    { to: '/portal/cashflow', label: 'Dòng tiền chi nhánh', icon: Coins },
    { to: '/portal/admin/analytics', label: 'Báo Cáo Doanh Thu & Lãi Lỗ', icon: BarChart3 },
    { to: '/portal/settlements', label: 'Đối Soát Liên Chi Nhánh', icon: CreditCard },
    { to: '/portal/admin/audit-logs', label: 'Nhật Ký Hệ Thống', icon: ShieldAlert }
  ];

  const superAdminSupplyLinks = [
    { to: '/portal/delivery', label: 'Giao hàng và COD', icon: Truck },
    { to: '/portal/hq/procurement', label: 'Kho Tổng & Nhà Cung Cấp', icon: Truck },
    { to: '/portal/hq/supply-chain', label: 'Điều Phối & Dự Báo Hàng', icon: ArrowLeftRight },
    { to: '/portal/admin/orders-dispatch', label: 'Điều Phối Đơn Online', icon: Truck }
  ];

  const superAdminMasterLinks = [
    { to: '/portal/admin/promotions', label: 'Mã giảm giá và khuyến mãi', icon: Coins },
    { to: '/portal/admin/loyalty', label: 'Tích điểm và phần thưởng', icon: ShieldCheck },
    { to: '/portal/admin/products', label: 'Danh Mục Sản Phẩm', icon: Box },
    { to: '/portal/admin/branches-rbac', label: 'Chi Nhánh & Phân Quyền', icon: Store },
    { to: '/portal/admin/import-serials', label: 'Nhập Tồn Kho Excel', icon: Barcode }
  ];

  const superAdminBranchMonitorLinks = [
    ...operationsLinks.filter((item) => ['/portal/pos', '/portal/warranty-reception', '/portal/my-performance'].includes(item.to)),
    ...hqAdminLinks.filter((item) => item.to.startsWith('/portal/branch/')),
    { to: '/portal/inventory', label: 'Tồn Kho Chi Nhánh', icon: Layers },
    { to: '/portal/branch/orders', label: 'Đơn Hàng Chi Nhánh', icon: ShoppingBag },
    { to: '/portal/shifts', label: 'Ca, Quỹ & Chi Phí (OPEX)', icon: Coins },
    { to: '/portal/manager/approvals', label: 'Phê Duyệt Yêu Cầu', icon: ShieldCheck }
  ];

  const renderNavLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        title={sidebarCollapsed ? item.label : undefined}
        aria-label={item.label}
        onClick={() => setSidebarOpen(false)}
        className={({ isActive }) =>
          `flex items-center ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''} px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all whitespace-nowrap ${
            isActive
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
              : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
          }`
        }
      >
        <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:gap-0' : ''}`}>
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
        </div>
      </NavLink>
    );
  };

  if (isPosPage) {
    return <Outlet />;
  }

  return (
    <div className="portal-theme min-h-screen bg-[#090d16] text-slate-100 flex font-sans">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs lg:hidden"
        ></div>
      )}

      {/* Main Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-50 w-64 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-64'
        } bg-slate-900 border-r border-slate-800/90 flex flex-col justify-between transition-all duration-200 ease-in-out h-screen shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand & Scrollable Navigation */}
        <div className="flex-1 flex flex-col min-h-0">
          {/* Brand */}
          <div className={`p-4 border-b border-slate-800/90 flex items-center ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between'} shrink-0 gap-2`}>
            <div className={`flex items-center gap-3 min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center font-black text-lg text-white shadow-md shadow-blue-600/30 shrink-0">
                T
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-sm tracking-wide text-white truncate">TECHONE PORTAL</h2>
                <p className="text-xs text-slate-400 font-medium truncate">Operations &amp; Admin</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              aria-label={sidebarCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              className="hidden lg:inline-flex p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Đóng menu"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Links scrollable */}
          <div className="flex-1 overflow-y-auto scrollbar-thin p-2.5 space-y-4">
            {userRole === 'SUPER_ADMIN' ? (
              <>
                <div>
                  <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Điều hành &amp; Báo cáo</span>
                  </div>
                  <nav className="space-y-1 mt-1">
                    {superAdminExecutiveLinks.map((item) => renderNavLink(item))}
                  </nav>
                </div>

                <div className={sidebarCollapsed ? 'lg:pt-2 lg:border-t lg:border-slate-800/80' : ''}>
                  <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Kho Tổng &amp; Chuỗi
                  </div>
                  <nav className="space-y-1 mt-1">
                    {superAdminSupplyLinks.map((item) => renderNavLink(item))}
                  </nav>
                </div>

                <div className={sidebarCollapsed ? 'lg:pt-2 lg:border-t lg:border-slate-800/80' : ''}>
                  <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Danh mục &amp; Hệ thống
                  </div>
                  <nav className="space-y-1 mt-1">
                    {superAdminMasterLinks.map((item) => renderNavLink(item))}
                  </nav>
                </div>

                <div className="pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setBranchMonitorOpen((prev) => !prev)}
                    title="Giám sát Chi nhánh"
                    className={`w-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200 flex items-center justify-between cursor-pointer ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : ''}`}
                  >
                    <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Giám sát Chi nhánh ({superAdminBranchMonitorLinks.length})</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${branchMonitorOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {branchMonitorOpen && (
                    <nav className="space-y-1 mt-1">
                      {superAdminBranchMonitorLinks.map((item) => renderNavLink(item))}
                    </nav>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Nhóm 1: Vận hành quầy & kho */}
                <div>
                  <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                    Vận hành quầy &amp; kho
                  </div>
                  <nav className="space-y-1 mt-1">
                    {operationsLinks.map((item) => renderNavLink(item))}
                  </nav>
                </div>

                {/* Nhóm 2: Điều vận / Quản trị chi nhánh */}
                {hqAdminLinks.length > 0 && (
                  <div className={sidebarCollapsed ? 'lg:pt-2 lg:border-t lg:border-slate-800/80' : ''}>
                    <div className={`px-3 py-1 text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Quản lý Chi Nhánh</span>
                    </div>
                    <nav className="space-y-1 mt-1">
                      {hqAdminLinks.map((item) => renderNavLink(item))}
                    </nav>
                  </div>
                )}
              </>
            )}

            {/* Nhóm 3: Storefront B2C Link */}
            <div className="pt-2 border-t border-slate-800/80">
              <NavLink
                to="/"
                title="Trang Bán Hàng"
                aria-label="Trang Bán Hàng"
                className={`flex items-center ${sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'gap-2.5 px-3'} py-2.5 rounded-xl text-[13px] font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap`}
              >
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
                <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Trang Bán Hàng</span>
              </NavLink>
            </div>
          </div>
        </div>

        {/* User profile footer */}
        <div className="p-3 border-t border-slate-800/90 bg-slate-950/80 shrink-0">
          <div className={`flex items-center ${sidebarCollapsed ? 'lg:flex-col lg:gap-2' : 'justify-between gap-2'}`}>
            <div className={`flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? 'lg:justify-center' : ''}`}>
              <div
                title={`${displayName} (${userRole})`}
                className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300 shrink-0 font-bold text-xs"
              >
                {initials}
              </div>
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <p className="text-xs font-bold text-slate-100 truncate" title={displayName}>
                  {displayName}
                </p>
                <p className="text-xs text-blue-400 font-mono font-semibold truncate">{userRole}</p>
              </div>
            </div>
            <div className={`flex items-center gap-1 ${sidebarCollapsed ? 'lg:flex-col' : 'shrink-0'}`}>
              <button
                type="button"
                onClick={() => {
                  setPwdModalOpen(true);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                  setPwdError('');
                  setPwdSuccess('');
                }}
                title="Đổi mật khẩu nhanh"
                aria-label="Đổi mật khẩu nhanh"
                className="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogoutAllDevices}
                disabled={loggingOut}
                title="Đăng xuất khỏi mọi thiết bị"
                aria-label="Đăng xuất khỏi mọi thiết bị"
                className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <ShieldAlert className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-14 border-b border-slate-800/90 bg-slate-900/75 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở menu điều hướng"
              className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-[13px] min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true"></span>
              <span className="font-semibold text-slate-200 truncate">Hệ Thống Trụ Sở &amp; Quản Trị Chuỗi TechOne</span>
            </div>
          </div>

          {userRole !== 'SHIPPER' && (
            <div className="flex items-center gap-2.5 shrink-0">
              <NavLink
                to="/portal/pos"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Mở Màn Hình POS</span>
              </NavLink>
              <ApprovalAlertBell />
              <OrderAlertBell compact />
            </div>
          )}
        </header>

        {/* Content Outlet */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto max-w-[1600px] w-full mx-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>

      {/* Modal Đổi mật khẩu nhanh trong Portal */}
      <Modal
        isOpen={pwdModalOpen}
        onClose={() => setPwdModalOpen(false)}
        title="Đổi mật khẩu tài khoản"
        subtitle="Mật khẩu mới yêu cầu tối thiểu 6 ký tự"
        size="sm"
        theme="dark"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPwdError('');
            setPwdSuccess('');
            if (newPassword.length < 6) {
              setPwdError('Mật khẩu mới phải có ít nhất 6 ký tự.');
              return;
            }
            if (newPassword !== confirmPassword) {
              setPwdError('Xác nhận mật khẩu mới không khớp.');
              return;
            }
            setPwdLoading(true);
            try {
              await userService.changePassword({ currentPassword, newPassword });
              setPwdSuccess('Đổi mật khẩu thành công!');
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              setTimeout(() => setPwdModalOpen(false), 1200);
            } catch (err) {
              setPwdError(
                err?.response?.data?.error?.message ||
                  err?.response?.data?.message ||
                  err?.message ||
                  'Đổi mật khẩu thất bại.'
              );
            } finally {
              setPwdLoading(false);
            }
          }}
          className="space-y-4"
        >
          <Input
            theme="dark"
            label="Mật khẩu hiện tại"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            theme="dark"
            label="Mật khẩu mới (tối thiểu 6 ký tự)"
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            theme="dark"
            label="Xác nhận mật khẩu mới"
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />

          {pwdError && (
            <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium">
              {pwdError}
            </div>
          )}
          {pwdSuccess && (
            <div role="status" className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{pwdSuccess}</span>
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" theme="dark" size="md" onClick={() => setPwdModalOpen(false)}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" theme="dark" size="md" isLoading={pwdLoading}>
              Cập nhật mật khẩu
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default PortalLayout;
