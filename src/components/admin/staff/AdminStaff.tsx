import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { StaffBottomSheet, StaffMember } from './StaffBottomSheet';
import { StaffFilterBar } from './StaffFilterBar';
import { StaffCard } from './StaffCard';
import { AppointMemberModal } from './AppointMemberModal';
import type { AdminStaffProps, EmailCheckInfo } from './staff.types';

export default function AdminStaff({
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
  onNavigateToTab,
}: AdminStaffProps) {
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

  const fetchCurrentUser = async () => {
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
  };

  const fetchStaff = async () => {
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
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchStaff();
  }, []);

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

  const assignableRoles = isPrimaryOwner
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

  const requiresRoleConfirmation =
    newRole === 'ADMIN' || newRole === 'SUPER_ADMIN';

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

  const handleOpenChat = (staff: StaffMember, e: React.MouseEvent) => {
    e.stopPropagation();
    const recipientId = staff.id;

    if (onNavigateToTab) {
      onNavigateToTab('messages', {
        userId: recipientId,
        recipientId: recipientId,
        email: staff.email || '',
      });
    } else {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('tab', 'messages');
      currentUrl.searchParams.set('userId', recipientId);
      window.history.pushState({}, '', currentUrl.toString());
      window.dispatchEvent(new Event('popstate'));
    }
  };

  const handleSendMail = (staff: StaffMember, e: React.MouseEvent) => {
    e.stopPropagation();
    if (staff.email) {
      window.location.href = `mailto:${staff.email}`;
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

  const rolesList = isPrimaryOwner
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

  return (
    <div style={{ color: '#fff', width: '100%', boxSizing: 'border-box' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '14px',
              fontWeight: '800',
              letterSpacing: '1.2px',
              margin: 0,
              textTransform: 'uppercase',
              color: '#ffffff',
            }}
          >
            STAFF MANAGEMENT
          </h2>
          <span
            style={{
              fontSize: '10px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
            }}
          >
            TOTAL MEMBERS: {filteredStaff.length}
          </span>
        </div>
      </div>

      <StaffFilterBar
        isFilterOpen={isFilterOpen}
        rolesList={rolesList}
        roleFilter={roleFilter}
        onSelectRole={setRoleFilter}
      />

      {loading ? (
        <div
          style={{
            fontSize: '11px',
            color: '#71717a',
            padding: '24px 0',
            textAlign: 'center',
            fontFamily: 'monospace',
          }}
        >
          LOADING STAFF DATA...
        </div>
      ) : filteredStaff.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '24px',
            color: '#71717a',
            fontSize: '11px',
            fontFamily: 'monospace',
            backgroundColor: '#09090b',
            border: '1px solid #1f1f23',
            borderRadius: '8px',
          }}
        >
          NO STAFF MEMBERS FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredStaff.map((staff) => (
            <StaffCard
              key={staff.id}
              staff={staff}
              isSelfCard={currentUserId !== null && staff.id === currentUserId}
              isPrimaryOwner={isPrimaryOwner}
              onSelect={setBottomSheetStaff}
              onOpenChat={handleOpenChat}
              onSendMail={handleSendMail}
            />
          ))}
        </div>
      )}

      {bottomSheetStaff && (
        <StaffBottomSheet
          staff={bottomSheetStaff}
          onClose={() => setBottomSheetStaff(null)}
          onUpdateSuccess={() => {
            fetchStaff();
            setBottomSheetStaff(null);
          }}
        />
      )}

      <AppointMemberModal
        isOpen={isAddOpen}
        newEmail={newEmail}
        newName={newName}
        newDesignation={newDesignation}
        newRole={newRole}
        checkingEmail={checkingEmail}
        emailCheckInfo={emailCheckInfo}
        assignableRoles={assignableRoles}
        requiresRoleConfirmation={requiresRoleConfirmation}
        adminConfirmInput={adminConfirmInput}
        isSubmitDisabled={isSubmitDisabled}
        actionLoading={actionLoading}
        onEmailChange={setNewEmail}
        onNameChange={setNewName}
        onDesignationChange={setNewDesignation}
        onRoleSelect={handleRoleSelect}
        onConfirmInputChange={setAdminConfirmInput}
        onSubmit={handleAddStaff}
        onCancel={handleCancelAppoint}
      />
    </div>
  );
}
