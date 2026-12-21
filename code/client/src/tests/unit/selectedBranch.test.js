import { describe, it, expect, beforeEach } from 'vitest';
import { getSelectedBranchId, saveSelectedBranch } from '../../utils/selectedBranch.js';

describe('selectedBranch utils', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('trả về chuỗi rỗng khi localStorage chưa có chi nhánh nào (ca biên)', () => {
    expect(getSelectedBranchId()).toBe('');
  });

  it('lưu và đọc đúng _id chi nhánh từ object JSON (ca dương)', () => {
    saveSelectedBranch({ _id: 'branch-hcm-01', name: 'TechOne Quận 1' });
    expect(getSelectedBranchId()).toBe('branch-hcm-01');
  });

  it('đọc được khi localStorage lưu trực tiếp string hoặc raw text không phải JSON (ca âm / fallback)', () => {
    localStorage.setItem('techone_selected_branch', JSON.stringify('branch-hn-02'));
    expect(getSelectedBranchId()).toBe('branch-hn-02');

    localStorage.setItem('techone_selected_branch', 'raw-branch-id');
    expect(getSelectedBranchId()).toBe('raw-branch-id');
  });

  it('không lưu khi object branch không có _id (ca âm)', () => {
    saveSelectedBranch({ name: 'Invalid Branch' });
    expect(localStorage.getItem('techone_selected_branch')).toBeNull();
  });
});
