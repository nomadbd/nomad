import type { StaffMember } from './StaffBottomSheet';

export interface AdminStaffProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  isSearchOpen?: boolean;
  dateFormat?: string;
  isAddOpen?: boolean;
  onCloseAdd?: () => void;
  onNavigateToTab?: (tab: string, params?: Record<string, string>) => void;
}

export interface RoleOption {
  label: string;
  value: string;
}

export interface AssignableRoleOption {
  roleKey: string;
  label: string;
}

export interface EmailCheckInfo {
  found: boolean;
  role?: string;
}

export type StaffListItem = StaffMember;

export const formatStaffDate = (dateStr?: string | null): string => {
  if (!dateStr) return 'N/A';
  try {
    return new Date(dateStr).toLocaleDateString();
  } catch {
    return 'N/A';
  }
};
