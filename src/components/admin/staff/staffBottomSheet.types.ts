import type React from 'react';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  is_owner?: boolean;
  designation?: string | null;
  status: string;
  created_at: string;
  hired_at?: string | null;
  role_assigned_at?: string | null;
  updated_at?: string | null;
  avatar_url?: string | null;
}

export interface StaffBottomSheetProps {
  staff: StaffMember;
  onClose: () => void;
  onUpdateSuccess: () => void;
}

export type FeedbackTarget = 'main' | 'avatar' | 'confirm';

export interface InlineFeedback {
  text: string;
  type: 'success' | 'error';
  target: FeedbackTarget;
}

export type PendingStaffAction =
  | 'UPDATE_DETAILS'
  | 'TOGGLE_STATUS'
  | 'DELETE_AVATAR'
  | 'TOGGLE_OWNER'
  | null;

export interface AdminProfileSummary {
  name: string;
  designation?: string;
  email?: string;
  role?: string;
}

export const BASE_FONT =
  'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const CLEAN_INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  backgroundColor: 'transparent',
  border: 'none',
  borderBottom: '1px solid #262626',
  borderRadius: '0',
  padding: '10px 0',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 500,
  fontFamily: BASE_FONT,
  outline: 'none',
  boxSizing: 'border-box',
  overflowWrap: 'anywhere',
};

export const getStaffInitials = (name: string): string => {
  if (!name) return 'ST';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};
