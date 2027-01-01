import { useState, useMemo } from 'react';
import { KeyRound } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  FilterBar,
  Input,
  Modal,
  Select
} from '../../../components/common/index.js';

const getRoleStyle = (role) => {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'bg-violet-500/15 text-violet-300 border-violet-500/30';
    case 'BRANCH_MANAGER':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
    case 'CUSTOMER':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'SHIPPER':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    default:
      return 'bg-slate-800 text-slate-200 border-slate-700';
  }
};

export const UserRbacTable = ({
  users = [],
  branches = [],
  currentUserId = '',
  onUpdateUserRole,
  onUpdateUserBranch,
  onToggleUserActive,
  onResetUserPassword
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Branch transfer confirmation state
  const [pendingBranchChange, setPendingBranchChange] = useState(null);

  // Quick password reset modal state
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return users.filter((u) => {
      const matchSearch =
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.phone?.includes(searchTerm);
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const uBranchId =
        typeof u.branchId === 'object' ? u.branchId?._id || '' : u.branchId || '';
      const matchBranch =
        branchFilter === 'ALL'
          ? true
          : branchFilter === 'NONE'
          ? !uBranchId
          : String(uBranchId) === String(branchFilter);
      return matchSearch && matchRole && matchBranch;
    });
  }, [users, searchTerm, roleFilter, branchFilter]);

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  const hasFilters = Boolean(searchTerm || roleFilter !== 'ALL' || branchFilter !== 'ALL');

  const columns = [
    {
      key: 'fullName',
      header: 'Nhân sự / Tài khoản',
      truncate: true,
      maxWidth: 'max-w-[240px]',
      title: (u) => u.fullName,
      render: (user) => (
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-slate-200 shrink-0">
            {user.fullName?.slice(0, 2).toUpperCase() || 'NV'}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-100 truncate">{user.fullName}</div>
            <div className="text-xs text-slate-400 font-mono">
              ID: {user._id?.slice(-6) || '------'}
            </div>
          </div>
        </div>
      )
    },
    {
      key: 'contact',
      header: 'Liên hệ',
      render: (user) => (
        <div className="leading-snug">
          <div className="text-slate-200">{user.email}</div>
          <div className="text-xs text-slate-400 font-mono">{user.phone || 'Chưa cập nhật'}</div>
        </div>
      )
    },
    {
      key: 'branchId',
      header: 'Chi nhánh công tác',
      render: (user) => {
        const currentBranchId =
          typeof user.branchId === 'object' ? user.branchId?._id || '' : user.branchId || '';
        const isBranchDisabled = user.role === 'SUPER_ADMIN' || user.role === 'CUSTOMER';
        const selectableBranches = branches.filter(
          (b) => b.isActive !== false || String(b._id) === String(currentBranchId)
        );

        return (
          <select
            aria-label={`Chi nhánh của ${user.fullName}`}
            value={isBranchDisabled ? '' : currentBranchId}
            disabled={isBranchDisabled}
            onChange={(e) => {
              const nextBranchId = e.target.value || null;
              if (String(nextBranchId || '') === String(currentBranchId || '')) return;
              const nextBranchObj = branches.find((b) => String(b._id) === String(nextBranchId));
              setPendingBranchChange({
                user,
                nextBranchId,
                nextBranchName: nextBranchObj
                  ? `${nextBranchObj.name} (${nextBranchObj.branchCode})`
                  : 'Chưa phân chi nhánh'
              });
            }}
            className="h-9 max-w-[230px] px-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs font-medium text-slate-100 focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="" className="bg-slate-900">
              {user.role === 'CUSTOMER' ? '-- Khách hàng toàn hệ thống --' : '-- Toàn chuỗi (HQ) --'}
            </option>
            {selectableBranches.map((b) => (
              <option key={b._id} value={b._id} className="bg-slate-900">
                {b.name} ({b.branchCode})
                {b.isActive === false ? ' [Ngừng HĐ]' : ''}
              </option>
            ))}
          </select>
        );
      }
    },
    {
      key: 'role',
      header: 'Vai trò RBAC',
      render: (user) => {
        const isSelf = currentUserId && String(user._id) === String(currentUserId);
        const currentBranchId =
          typeof user.branchId === 'object' ? user.branchId?._id || '' : user.branchId || '';

        return (
          <select
            aria-label={`Vai trò của ${user.fullName}`}
            value={user.role}
            disabled={isSelf}
            title={isSelf ? 'Không thể tự thay đổi vai trò của chính mình' : undefined}
            onChange={(e) => onUpdateUserRole(user._id, e.target.value, currentBranchId)}
            className={`h-8 px-2.5 rounded-xl text-xs font-bold border focus:outline-none cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${getRoleStyle(
              user.role
            )}`}
          >
            <option value="STAFF" className="bg-slate-900 text-slate-200">
              STAFF
            </option>
            <option value="SHIPPER" className="bg-slate-900 text-amber-300">
              SHIPPER
            </option>
            <option value="BRANCH_MANAGER" className="bg-slate-900 text-blue-300">
              BRANCH_MANAGER
            </option>
            <option value="SUPER_ADMIN" className="bg-slate-900 text-violet-300">
              SUPER_ADMIN
            </option>
            <option value="CUSTOMER" className="bg-slate-900 text-emerald-300">
              CUSTOMER
            </option>
          </select>
        );
      }
    },
    {
      key: 'isActive',
      header: 'Trạng thái',
      align: 'center',
      render: (user) => {
        const isActive = user.isActive !== false;
        const isSelf = currentUserId && String(user._id) === String(currentUserId);
        return (
          <button
            type="button"
            disabled={isSelf}
            title={isSelf ? 'Không thể tự khóa tài khoản đang đăng nhập' : 'Nhấn để đổi trạng thái'}
            onClick={() => onToggleUserActive(user._id, !isActive)}
            className="cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Badge
              theme="dark"
              variant={isActive ? 'success' : 'danger'}
              size="sm"
              dot
            >
              {isActive ? 'Hoạt động' : 'Tạm khóa'}
            </Badge>
          </button>
        );
      }
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (user) =>
        onResetUserPassword ? (
          <Button
            theme="dark"
            variant="secondary"
            size="sm"
            icon={KeyRound}
            onClick={() => {
              setPasswordTarget(user);
              setNewPassword('');
              setConfirmPassword('');
              setPwdError('');
            }}
          >
            Đổi MK
          </Button>
        ) : null
    }
  ];

  return (
    <div className="space-y-4">
      <FilterBar
        theme="dark"
        searchValue={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Tìm theo tên, email, SĐT nhân sự..."
        showReset={hasFilters}
        onReset={() => {
          setSearchTerm('');
          setRoleFilter('ALL');
          setBranchFilter('ALL');
          setCurrentPage(1);
        }}
      >
        <div className="w-56">
          <Select
            theme="dark"
            aria-label="Lọc theo chi nhánh"
            value={branchFilter}
            onChange={(e) => {
              setBranchFilter(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả chi nhánh' },
              { value: 'NONE', label: 'Toàn chuỗi (HQ) / Khách B2C' },
              ...branches.map((b) => ({
                value: b._id,
                label: `${b.name} (${b.branchCode})`
              }))
            ]}
          />
        </div>

        <div className="w-56">
          <Select
            theme="dark"
            aria-label="Lọc theo vai trò"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setCurrentPage(1);
            }}
            options={[
              { value: 'ALL', label: 'Tất cả vai trò' },
              { value: 'SUPER_ADMIN', label: 'SUPER_ADMIN (Trụ sở)' },
              { value: 'BRANCH_MANAGER', label: 'BRANCH_MANAGER (Quản lý)' },
              { value: 'STAFF', label: 'STAFF (Thu ngân / KTV)' },
              { value: 'SHIPPER', label: 'SHIPPER (Giao hàng)' },
              { value: 'CUSTOMER', label: 'CUSTOMER (Khách B2C)' }
            ]}
          />
        </div>
      </FilterBar>

      <DataTable
        theme="dark"
        ariaLabel="Bảng nhân sự và phân quyền RBAC"
        columns={columns}
        data={paginatedUsers}
        rowKey={(u) => u._id || u.email}
        emptyTitle="Không tìm thấy tài khoản phù hợp"
        emptyDescription="Thử điều chỉnh từ khóa tìm kiếm hoặc bộ lọc chi nhánh / vai trò."
        pagination={{
          currentPage,
          pageSize,
          totalItems: filteredUsers.length,
          onPageChange: setCurrentPage,
          onPageSizeChange: (newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          },
          itemName: 'tài khoản'
        }}
      />

      {/* Confirm Branch Transfer Modal */}
      <Modal
        isOpen={Boolean(pendingBranchChange)}
        onClose={() => setPendingBranchChange(null)}
        title="Xác nhận điều chuyển chi nhánh"
        size="sm"
        theme="dark"
      >
        {pendingBranchChange && (
          <div className="space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              Điều chuyển nhân sự{' '}
              <strong className="text-white">{pendingBranchChange.user.fullName}</strong> sang{' '}
              <strong className="text-blue-300">{pendingBranchChange.nextBranchName}</strong>? Các lịch ca tương lai ở chi nhánh cũ (nếu có) sẽ được tự động hủy và hệ thống sẽ chặn nếu đang có ca POS chưa chốt.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                theme="dark"
                variant="secondary"
                size="md"
                onClick={() => setPendingBranchChange(null)}
              >
                Hủy
              </Button>
              <Button
                theme="dark"
                variant="primary"
                size="md"
                onClick={async () => {
                  const target = pendingBranchChange;
                  setPendingBranchChange(null);
                  await onUpdateUserBranch(target.user._id, target.nextBranchId);
                }}
              >
                Xác nhận chuyển
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Quick Password Reset Modal */}
      <Modal
        isOpen={Boolean(passwordTarget)}
        onClose={() => setPasswordTarget(null)}
        title={passwordTarget ? `Cấp lại mật khẩu: ${passwordTarget.fullName}` : 'Cấp lại mật khẩu'}
        subtitle="Mật khẩu mới yêu cầu tối thiểu 6 ký tự"
        size="sm"
        theme="dark"
      >
        {passwordTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setPwdError('');
              if (newPassword.length < 6) {
                setPwdError('Mật khẩu mới phải có ít nhất 6 ký tự.');
                return;
              }
              if (newPassword !== confirmPassword) {
                setPwdError('Mật khẩu xác nhận không khớp.');
                return;
              }
              setPwdSaving(true);
              try {
                await onResetUserPassword(passwordTarget._id, newPassword);
                setPasswordTarget(null);
              } catch (err) {
                setPwdError(err.response?.data?.message || err.message || 'Lỗi đổi mật khẩu.');
              } finally {
                setPwdSaving(false);
              }
            }}
            className="space-y-4"
          >
            {pwdError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-300">
                {pwdError}
              </div>
            )}
            <Input
              theme="dark"
              label="Mật khẩu mới (tối thiểu 6 ký tự)"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••"
            />
            <Input
              theme="dark"
              label="Xác nhận mật khẩu mới"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••"
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                theme="dark"
                variant="secondary"
                size="md"
                onClick={() => setPasswordTarget(null)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                theme="dark"
                variant="primary"
                size="md"
                isLoading={pwdSaving}
              >
                Lưu mật khẩu mới
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default UserRbacTable;
