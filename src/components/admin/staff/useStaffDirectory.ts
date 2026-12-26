import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import type { StaffMember } from './StaffBottomSheet';
import type {
  AssignableRoleOption,
  EmailCheckInfo,
  RoleOption,
} from './staff.types';

interface UseStaffDirectoryParams {
  searchQuery: string;
  onCloseAdd?: () => void;
}

export const useStaffDirectory = ({
  searchQuery,
  onCloseAdd,
}: UseStaffDirectoryParams) => {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserIsOwner, setCurrentUserIsOwner] = useState<boolean>(false);

  const [bottomSheetStaff, setBottomSheetStaff] = useState<StaffMember | null>(
    null
  );

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('STAFF');
  const [newDesignation, setNewDesignation] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [emailCheckInfo, setEmailCheckInfo] = useState<EmailCheckInfo | null>(
    null
  );
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [adminConfirmInput, setAdminConfirmInput] = useState('');

  const isPrimaryOwner =
    currentUserRole === 'SUPER_ADMIN' && currentUserIsOwner;

  const fetchCurrentUser = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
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
    } catch (err) {
      console.error('Error fetching current user:', err);
    }
  }, []);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaffList(data || []);
    } catch (err) {
      console.error('Error fetching staff:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    fetchStaff();
  }, [fetchCurrentUser, fetchStaff]);

  useEffect(() => {
    if (!newEmail.trim() || !newEmail.includes('@')) {
      setEmailCheckInfo(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingEmail(true);
      const cleanEmail = newEmail.trim().toLowerCase();

      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (profileData) {
          const rawRole = (profileData.role || 'CUSTOMER').toUpperCase();
          setEmailCheckInfo({
            found: true,
            role:
              rawRole === 'SUPER_ADMIN' && !isPrimaryOwner ? 'ADMIN' : rawRole,
          });
          setCheckingEmail(false);
          return;
        }

        const { data: ambData } = await supabase
          .from('ambassador')
          .select('is_registered')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (ambData) {
          setEmailCheckInfo({
            found: true,
            role: ambData.is_registered ? 'AMBASSADOR' : 'INVITED AMBASSADOR',
          });
          setCheckingEmail(false);
          return;
        }

        setEmailCheckInfo({ found: false });
      } catch {
        setEmailCheckInfo(null);
      } finally {
        setCheckingEmail(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [newEmail, isPrimaryOwner]);

  const assignableRoles: AssignableRoleOption[] = isPrimaryOwner
    ? [
        { roleKey: 'STAFF', label: 'STAFF' },
        { roleKey: 'MANAGER', label: 'MANAGER' },
        { roleKey: 'ADMIN', label: 'ADMIN' },
        { roleKey: 'SUPER_ADMIN', label: 'SUPER ADMIN' },
      ]
    : [
        { roleKey: 'STAFF', label: 'STAFF' },
        { roleKey: 'MANAGER', label: 'MANAGER' },
        { roleKey: 'ADMIN', label: 'ADMIN' },
      ];

  const rolesList: RoleOption[] = isPrimaryOwner
    ? [
        { label: 'ALL ROLES', value: 'ALL' },
        { label: 'STAFF', value: 'STAFF' },
        { label: 'MANAGER', value: 'MANAGER' },
        { label: 'ADMIN', value: 'ADMIN' },
        { label: 'SUPER ADMIN', value: 'SUPER_ADMIN' },
      ]
    : [
        { label: 'ALL ROLES', value: 'ALL' },
        { label: 'STAFF', value: 'STAFF' },
        { label: 'MANAGER', value: 'MANAGER' },
        { label: 'ADMIN', value: 'ADMIN' },
      ];

  const requiresRoleConfirmation =
    newRole === 'ADMIN' || newRole === 'SUPER_ADMIN';

  const isSubmitDisabled =
    actionLoading ||
    (newRole === 'ADMIN' && adminConfirmInput.trim() !== 'ADMIN') ||
    (newRole === 'SUPER_ADMIN' && adminConfirmInput.trim() !== 'SUPER_ADMIN');

  const handleRoleSelect = (roleKey: string) => {
    setNewRole(roleKey);
    if (roleKey !== 'ADMIN' && roleKey !== 'SUPER_ADMIN') {
      setAdminConfirmInput('');
    }
  };

  const handleCancelAppoint = () => {
    if (onCloseAdd) onCloseAdd();
    setEmailCheckInfo(null);
    setAdminConfirmInput('');
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newName) return;

    const targetRole =
      newRole === 'SUPER_ADMIN' && !isPrimaryOwner ? 'ADMIN' : newRole;

    if (targetRole === 'ADMIN' && adminConfirmInput.trim() !== 'ADMIN') {
      return;
    }

    if (
      targetRole === 'SUPER_ADMIN' &&
      adminConfirmInput.trim() !== 'SUPER_ADMIN'
    ) {
      return;
    }

    setActionLoading(true);
    const cleanEmail = newEmail.trim().toLowerCase();
    const finalName = newName.trim();
    const now = new Date().toISOString();

    try {
      const { data: existingProfile, error: searchError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (searchError) throw searchError;

      if (existingProfile?.id) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            name: finalName,
            role: targetRole,
            designation: newDesignation.trim() ? newDesignation.trim() : null,
            status: 'ACTIVE',
            hired_at: now,
            role_assigned_at: now,
            updated_at: now,
          })
          .eq('id', existingProfile.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('profiles').insert([
          {
            name: finalName,
            email: cleanEmail,
            role: targetRole,
            designation: newDesignation.trim() ? newDesignation.trim() : null,
            status: 'ACTIVE',
            hired_at: now,
            role_assigned_at: now,
            updated_at: now,
          },
        ]);

        if (insertError) throw insertError;
      }

      if (onCloseAdd) onCloseAdd();
      setNewName('');
      setNewEmail('');
      setNewDesignation('');
      setNewRole('STAFF');
      setEmailCheckInfo(null);
      setAdminConfirmInput('');
      fetchStaff();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const filteredStaff = staffList
    .filter((staff) => {
      if (!isPrimaryOwner && staff.role === 'SUPER_ADMIN') {
        return false;
      }
      const matchesSearch =
        staff.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.designation?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'ALL' || staff.role === roleFilter;
      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      const aIsSelf = currentUserId !== null && a.id === currentUserId;
      const bIsSelf = currentUserId !== null && b.id === currentUserId;
      if (aIsSelf && !bIsSelf) return -1;
      if (!aIsSelf && bIsSelf) return 1;
      return 0;
    });

  return {
    loading,
    roleFilter,
    setRoleFilter,
    currentUserId,
    isPrimaryOwner,
    bottomSheetStaff,
    setBottomSheetStaff,
    filteredStaff,
    rolesList,
    assignableRoles,
    requiresRoleConfirmation,
    isSubmitDisabled,
    actionLoading,
    newName,
    setNewName,
    newEmail,
    setNewEmail,
    newRole,
    newDesignation,
    setNewDesignation,
    emailCheckInfo,
    checkingEmail,
    adminConfirmInput,
    setAdminConfirmInput,
    handleRoleSelect,
    handleCancelAppoint,
    handleAddStaff,
    fetchStaff,
  };
};
