import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import RoleProtectedRoute from '../../components/common/RoleProtectedRoute.jsx';

const renderWithAuth = (authState, allowedRoles = ['STAFF', 'BRANCH_MANAGER', 'SUPER_ADMIN']) => {
  const store = configureStore({
    reducer: {
      auth: () => authState,
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/portal/pos']}>
        <Routes>
          <Route path="/" element={<div>Trang chủ Storefront</div>} />
          <Route path="/login" element={<div>Trang Đăng nhập</div>} />
          <Route element={<RoleProtectedRoute allowedRoles={allowedRoles} />}>
            <Route path="/portal/pos" element={<div>Màn hình POS Thu ngân</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>
  );
};

describe('RoleProtectedRoute component', () => {
  it('hiển thị spinner khôi phục phiên khi isInitialized = false (ca biên)', () => {
    renderWithAuth({ user: null, isAuthenticated: false, isInitialized: false });
    expect(screen.getByText(/Đang khôi phục phiên làm việc/i)).toBeInTheDocument();
  });

  it('chuyển hướng về /login khi chưa đăng nhập (ca âm)', () => {
    renderWithAuth({ user: null, isAuthenticated: false, isInitialized: true });
    expect(screen.getByText('Trang Đăng nhập')).toBeInTheDocument();
  });

  it('chuyển hướng về / khi đăng nhập sai vai trò CUSTOMER vào route POS (ca âm RBAC)', () => {
    renderWithAuth({
      user: { _id: 'u1', role: 'CUSTOMER' },
      isAuthenticated: true,
      isInitialized: true,
    });
    expect(screen.getByText('Trang chủ Storefront')).toBeInTheDocument();
  });

  it('cho phép truy cập nội dung bảo vệ khi đúng vai trò STAFF (ca dương)', () => {
    renderWithAuth({
      user: { _id: 'u2', role: 'STAFF' },
      isAuthenticated: true,
      isInitialized: true,
    });
    expect(screen.getByText('Màn hình POS Thu ngân')).toBeInTheDocument();
  });
});
