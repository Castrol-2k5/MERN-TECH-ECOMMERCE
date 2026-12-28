import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { Store, Users, UserPlus } from 'lucide-react';
import { Button, PageHeader, Toast } from '../../components/common/index.js';
import BranchListCardGrid from '../../features/branches/components/BranchListCardGrid';
import BranchFormModal from '../../features/branches/components/BranchFormModal';
import UserRbacTable from '../../features/users/components/UserRbacTable';
import UserFormModal from '../../features/users/components/UserFormModal';
import { branchService } from '../../features/branches/services/branchService.js';
import { userService } from '../../features/users/services/userService.js';

export const AdminBranchesUsersPage = () => {
  const authUser = useSelector((state) => state.auth?.user);
  const currentUserId = authUser?._id || authUser?.id || '';
  const [activeTab, setActiveTab] = useState('BRANCHES'); // 'BRANCHES' | 'USERS'
  const [branches, setBranches] = useState([]);
  const [users, setUsers] = useState([]);
  const [editingBranch, setEditingBranch] = useState(null);
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (type, message) => {
    setToastMsg({ type, message });
  };

  const fetchBranches = useCallback(async () => {
    try {
      const list = await branchService.getBranches({ includeInactive: true });
      setBranches(list || []);
    } catch {
      setBranches([]);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      const list = await userService.getUsers();
      setUsers(list || []);
    } catch {
      setUsers([]);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    const init = async () => {
      await fetchBranches();
      if (!ignore) {
        await fetchUsers();
      }
    };
    init();
    return () => {
      ignore = true;
    };
  }, [fetchBranches, fetchUsers]);

  const handleSaveBranch = async (formData) => {
    if (editingBranch) {
      const saved = await branchService.updateBranch(editingBranch._id, formData);
      setBranches((prev) => prev.map((b) => (b._id === saved._id ? saved : b)));
      showToast('success', `Đã cập nhật chi nhánh ${saved.name}!`);
    } else {
      const saved = await branchService.createBranch(formData);
      setBranches((prev) => [saved, ...prev]);
      showToast('success', `Đã tạo mới chi nhánh ${saved.name}!`);
    }
    setEditingBranch(null);
    setShowBranchModal(false);
    await fetchBranches();
  };

  const handleCreateUser = async (userPayload) => {
    const created = await userService.createUser(userPayload);
    setUsers((prev) => [created, ...prev]);
    showToast('success', `Đã khởi tạo tài khoản ${created.fullName} thành công!`);
    await Promise.all([fetchUsers(), fetchBranches()]);
  };

  const handleUpdateUserRole = async (userId, role, currentBranchId) => {
    try {
      const payload = { role };
      if (['STAFF', 'BRANCH_MANAGER', 'SHIPPER'].includes(role) && !currentBranchId) {
        const defaultRetailBranch =
          branches.find((b) => !b.isHeadquarter && b.branchCode !== 'BR-HQ') || branches[0];
        if (defaultRetailBranch?._id) {
          payload.branchId = defaultRetailBranch._id;
        }
      } else if (role === 'SUPER_ADMIN' || role === 'CUSTOMER') {
        payload.branchId = null;
      }

      const updated = await userService.updateUser(userId, payload);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, ...updated } : u)));
      showToast('success', `Đã cập nhật quyền ${role} cho nhân sự!`);
      await fetchBranches();
    } catch (err) {
      showToast(
        'error',
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          err.message ||
          'Lỗi khi cập nhật vai trò'
      );
    }
  };

  const handleUpdateUserBranch = async (userId, branchId) => {
    try {
      const updated = await userService.updateUser(userId, { branchId: branchId || null });
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, ...updated } : u)));
      showToast('success', 'Đã phân bổ lại chi nhánh công tác!');
      await fetchBranches();
    } catch (err) {
      showToast(
        'error',
        err.response?.data?.errors?.[0]?.message ||
          err.response?.data?.message ||
          err.message ||
          'Lỗi khi phân bổ chi nhánh'
      );
    }
  };

  const handleToggleUserActive = async (userId, isActive) => {
    try {
      await userService.toggleUserStatus(userId, isActive);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, isActive } : u)));
      showToast(
        'success',
        `Đã ${isActive ? 'kích hoạt' : 'tạm khóa & thu hồi phiên đăng nhập của'} tài khoản nhân sự!`
      );
      await fetchBranches();
    } catch (err) {
      showToast('error', err.response?.data?.message || err.message || 'Lỗi khi cập nhật trạng thái');
    }
  };

  const handleResetUserPassword = async (userId, newPassword) => {
    await userService.updateUser(userId, { password: newPassword });
    showToast('success', 'Đã cấp lại mật khẩu mới cho tài khoản thành công!');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        theme="dark"
        title="Chi Nhánh & Phân Quyền"
        badge="RBAC"
        badgeVariant="info"
        subtitle="Quản lý thông tin cửa hàng, chỉ tiêu doanh thu, vị trí giao hàng và phân quyền tài khoản nhân sự toàn chuỗi"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {activeTab === 'USERS' && (
              <Button
                theme="dark"
                variant="primary"
                size="md"
                icon={UserPlus}
                onClick={() => setShowUserModal(true)}
              >
                Thêm Nhân Sự
              </Button>
            )}

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('BRANCHES')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'BRANCHES'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Mạng Lưới Chi Nhánh ({branches.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('USERS')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'USERS'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Nhân Sự &amp; Phân Quyền ({users.length})</span>
              </button>
            </div>
          </div>
        }
      />

      <Toast toast={toastMsg} onClose={() => setToastMsg(null)} />

      {/* Tab 1: Branches Grid */}
      {activeTab === 'BRANCHES' && (
        <BranchListCardGrid
          branches={branches}
          onAddNewBranch={() => {
            setEditingBranch(null);
            setShowBranchModal(true);
          }}
          onEditBranch={(b) => {
            setEditingBranch(b);
            setShowBranchModal(true);
          }}
        />
      )}

      {/* Tab 2: Users RBAC Table */}
      {activeTab === 'USERS' && (
        <UserRbacTable
          users={users}
          branches={branches}
          currentUserId={currentUserId}
          onUpdateUserRole={handleUpdateUserRole}
          onUpdateUserBranch={handleUpdateUserBranch}
          onToggleUserActive={handleToggleUserActive}
          onResetUserPassword={handleResetUserPassword}
        />
      )}

      {/* Branch Form Modal */}
      {showBranchModal && (
        <BranchFormModal
          key={editingBranch?._id || 'new-branch'}
          isOpen={showBranchModal}
          onClose={() => {
            setShowBranchModal(false);
            setEditingBranch(null);
          }}
          branch={editingBranch}
          branches={branches}
          onSaveBranch={handleSaveBranch}
        />
      )}

      {/* User Form Modal */}
      <UserFormModal
        isOpen={showUserModal}
        onClose={() => setShowUserModal(false)}
        branches={branches}
        onCreateUser={handleCreateUser}
      />
    </div>
  );
};

export default AdminBranchesUsersPage;
