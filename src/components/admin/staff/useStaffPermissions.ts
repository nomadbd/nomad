import { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import type { PendingStaffAction, StaffMember } from './staffBottomSheet.types';

interface UseStaffPermissionsParams {
  staff: StaffMember;
  pendingAction: PendingStaffAction;
  nameInput: string;
  emailInput: string;
  designationInput: string;
  roleInput: string;
}

export const useStaffPermissions = ({
  staff,
  pendingAction,
  nameInput,
  emailInput,
  designationInput,
  roleInput,
}: UseStaffPermissionsParams) => {
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserIsOwner, setCurrentUserIsOwner] = useState<boolean>(false);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setCurrentAdminId(user.id);
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('role, is_owner')
          .eq('id', user.id)
          .single();
        if (userProfile) {
          setCurrentUserRole((userProfile.role || '').toUpperCase());
          setCurrentUserIsOwner(Boolean(userProfile.is_owner));
        }
      }
    };
    fetchCurrentUser();
  }, []);

  const isActive = staff.status === 'ACTIVE';
  const isSelf = currentAdminId === staff.id;
  const isPrimaryOwner =
    currentUserRole === 'SUPER_ADMIN' && currentUserIsOwner;
  const isSuperAdminActor = currentUserRole === 'SUPER_ADMIN';
  const isAdminActor = currentUserRole === 'ADMIN';
  const targetIsOwner = Boolean(staff.is_owner);
  const targetRole = (staff.role || '').toUpperCase();
  const isTargetSuperAdmin = targetRole === 'SUPER_ADMIN';

  const canViewSuperAdminRecord = isPrimaryOwner || isSelf;
  const canViewAuditLogs = canViewSuperAdminRecord || !isTargetSuperAdmin;

  const canManageTarget = (() => {
    if (!currentAdminId) return false;
    if (isSelf) return true;
    if (isPrimaryOwner) return true;
    if (isTargetSuperAdmin) return false;
    if (isSuperAdminActor) return !targetIsOwner;
    if (isAdminActor) {
      return (
        !targetIsOwner &&
        ['MANAGER', 'STAFF', 'PARTNER', 'CUSTOMER'].includes(targetRole)
      );
    }
    return false;
  })();

  const canEditIdentity =
    (isPrimaryOwner ||
      (isSuperAdminActor && !targetIsOwner && !isTargetSuperAdmin)) &&
    canManageTarget;
  const canEditDesignation = canManageTarget;
  const canEditRole = !isSelf && canManageTarget;
  const canToggleStatus = !isSelf && canManageTarget;
  const canToggleOwner = !isSelf && isPrimaryOwner;
  const canManageAvatar = canManageTarget && (isSuperAdminActor || isAdminActor);

  const allowedRoles = isPrimaryOwner
    ? ['STAFF', 'MANAGER', 'ADMIN', 'SUPER_ADMIN']
    : ['STAFF', 'MANAGER', 'ADMIN'];

  const displayRolePlaceholder =
    !canViewSuperAdminRecord && isTargetSuperAdmin
      ? 'ADMIN'
      : staff.role || 'Role';

  const ownerConfirmPhrase = targetIsOwner
    ? 'REVOKE OWNER ACCESS'
    : 'GRANT OWNER ACCESS';

  const requiredConfirmPhrase =
    pendingAction === 'TOGGLE_OWNER' ? ownerConfirmPhrase : 'CONFIRM';

  const finalName =
    nameInput.trim() !== '' ? nameInput.trim() : staff.name || '';
  const finalEmail =
    emailInput.trim() !== ''
      ? emailInput.trim().toLowerCase()
      : (staff.email || '').toLowerCase();
  const finalDesignation =
    designationInput.trim() !== ''
      ? designationInput.trim()
      : staff.designation || '';
  const finalRole =
    roleInput.trim() !== '' ? roleInput.toUpperCase().trim() : staff.role;

  const hasChanges =
    (canEditIdentity && (staff.name || '') !== finalName) ||
    (canEditIdentity && (staff.email || '').toLowerCase() !== finalEmail) ||
    (canEditDesignation && (staff.designation || '') !== finalDesignation) ||
    (canEditRole && staff.role !== finalRole);

  return {
    isActive,
    isSelf,
    isPrimaryOwner,
    targetIsOwner,
    canViewAuditLogs,
    canManageTarget,
    canEditIdentity,
    canEditDesignation,
    canEditRole,
    canToggleStatus,
    canToggleOwner,
    canManageAvatar,
    allowedRoles,
    displayRolePlaceholder,
    requiredConfirmPhrase,
    finalName,
    finalEmail,
    finalDesignation,
    finalRole,
    hasChanges,
  };
};
