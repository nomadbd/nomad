import React from 'react';
import { StaffBottomSheet, StaffMember } from './StaffBottomSheet';
import { StaffFilterBar } from './StaffFilterBar';
import { StaffCard } from './StaffCard';
import { AppointMemberModal } from './AppointMemberModal';
import { StaffErrorBoundary } from './StaffErrorBoundary';
import type { AdminStaffProps } from './staff.types';
import { useStaffDirectory } from './useStaffDirectory';

function AdminStaffContent({
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
  onNavigateToTab,
}: AdminStaffProps) {
  const {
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
  } = useStaffDirectory({ searchQuery, onCloseAdd });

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
        <StaffErrorBoundary
          title="STAFF SHEET ERROR"
          onReset={() => setBottomSheetStaff(null)}
        >
          <StaffBottomSheet
            staff={bottomSheetStaff}
            onClose={() => setBottomSheetStaff(null)}
            onUpdateSuccess={() => {
              fetchStaff();
              setBottomSheetStaff(null);
            }}
          />
        </StaffErrorBoundary>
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

export default function AdminStaff(props: AdminStaffProps) {
  return (
    <StaffErrorBoundary title="STAFF MANAGEMENT ERROR">
      <AdminStaffContent {...props} />
    </StaffErrorBoundary>
  );
}
