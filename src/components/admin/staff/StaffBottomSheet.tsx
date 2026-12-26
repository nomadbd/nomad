import React, { useState, useEffect } from 'react';
import { CloseIcon, HistoryIcon } from '@/components/icons';
import ImageCropModal from '@/components/ui/ImageCropModal';
import {
  BASE_FONT,
  CLEAN_INPUT_STYLE,
  getStaffInitials,
  type StaffBottomSheetProps,
  type StaffMember,
} from './staffBottomSheet.types';
import { StaffSecurityConfirmModal } from './StaffSecurityConfirmModal';
import { StaffAvatarView } from './StaffAvatarView';
import { StaffAuditLogsView } from './StaffAuditLogsView';
import { useStaffPermissions } from './useStaffPermissions';
import { useStaffSheetActions } from './useStaffSheetActions';

export type { StaffMember };

export const StaffBottomSheet: React.FC<StaffBottomSheetProps> = ({
  staff,
  onClose,
  onUpdateSuccess,
}) => {
  const [currentView, setCurrentView] = useState<
    'main' | 'avatar_manage' | 'activity_logs'
  >('main');

  const [nameInput, setNameInput] = useState<string>('');
  const [emailInput, setEmailInput] = useState<string>('');
  const [designationInput, setDesignationInput] = useState<string>('');
  const [roleInput, setRoleInput] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [avatarReason, setAvatarReason] = useState<string>('');

  const [pendingActionForPhrase, setPendingActionForPhrase] = useState<
    'UPDATE_DETAILS' | 'TOGGLE_STATUS' | 'DELETE_AVATAR' | 'TOGGLE_OWNER' | null
  >(null);

  const permissions = useStaffPermissions({
    staff,
    pendingAction: pendingActionForPhrase,
    nameInput,
    emailInput,
    designationInput,
    roleInput,
  });

  const actions = useStaffSheetActions({
    staff,
    isActive: permissions.isActive,
    isPrimaryOwner: permissions.isPrimaryOwner,
    targetIsOwner: permissions.targetIsOwner,
    canViewAuditLogs: permissions.canViewAuditLogs,
    canManageTarget: permissions.canManageTarget,
    canEditIdentity: permissions.canEditIdentity,
    canEditDesignation: permissions.canEditDesignation,
    canEditRole: permissions.canEditRole,
    canToggleStatus: permissions.canToggleStatus,
    canToggleOwner: permissions.canToggleOwner,
    canManageAvatar: permissions.canManageAvatar,
    allowedRoles: permissions.allowedRoles,
    hasChanges: permissions.hasChanges,
    finalName: permissions.finalName,
    finalEmail: permissions.finalEmail,
    finalDesignation: permissions.finalDesignation,
    finalRole: permissions.finalRole,
    requiredConfirmPhrase: permissions.requiredConfirmPhrase,
    nameInput,
    emailInput,
    designationInput,
    roleInput,
    reason,
    avatarReason,
    setNameInput,
    setEmailInput,
    setDesignationInput,
    setRoleInput,
    setReason,
    setAvatarReason,
    setCurrentView,
    onUpdateSuccess,
  });

  useEffect(() => {
    setPendingActionForPhrase(actions.pendingAction);
  }, [actions.pendingAction]);

  useEffect(() => {
    setCurrentView('main');
    setNameInput('');
    setEmailInput('');
    setDesignationInput('');
    setRoleInput('');
    setReason('');
    setAvatarReason('');
    actions.resetSheetFeedback();
  }, [staff, actions.resetSheetFeedback]);

  return (
    <>
      <input
        type="file"
        ref={actions.fileInputRef}
        accept="image/*"
        onChange={actions.handleFileSelect}
        style={{ display: 'none' }}
      />

      <ImageCropModal
        isOpen={actions.isCropModalOpen}
        selectedImageSrc={actions.selectedImageSrc}
        isAmbassadorActive={false}
        onClose={() => {
          actions.setIsCropModalOpen(false);
          actions.setSelectedImageSrc(null);
          if (actions.fileInputRef.current) {
            actions.fileInputRef.current.value = '';
          }
        }}
        onApply={actions.handleCropApply}
      />

      <StaffSecurityConfirmModal
        isOpen={actions.showConfirmModal}
        staffName={staff.name}
        pendingAction={actions.pendingAction}
        requiredConfirmPhrase={permissions.requiredConfirmPhrase}
        confirmText={actions.confirmText}
        isSaving={actions.isSaving}
        feedback={actions.feedback}
        onConfirmTextChange={(value) => {
          actions.setConfirmText(value);
          actions.clearFeedbackFor('confirm');
        }}
        onExecute={actions.executeAction}
        onCancel={() => {
          actions.setShowConfirmModal(false);
          actions.setPendingAction(null);
          actions.clearFeedbackFor('confirm');
        }}
      />

      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(6px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          fontFamily: BASE_FONT,
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="staff-bottom-sheet"
          style={{
            width: '100%',
            maxWidth: '540px',
            backgroundColor: '#050505',
            borderTop: '1px solid #1f1f23',
            borderRadius: '20px 20px 0 0',
            padding:
              currentView === 'activity_logs' ? '0' : '22px 20px 44px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
            maxHeight: '88dvh',
            overflowY: 'auto',
            boxSizing: 'border-box',
            fontFamily: BASE_FONT,
          }}
        >
          {currentView === 'avatar_manage' ? (
            <StaffAvatarView
              staff={staff}
              canManageAvatar={permissions.canManageAvatar}
              avatarReason={avatarReason}
              uploadingAvatar={actions.uploadingAvatar}
              feedback={actions.feedback}
              onReasonChange={(value) => {
                setAvatarReason(value);
                actions.clearFeedbackFor('avatar');
              }}
              onSelectImage={actions.triggerSelectImage}
              onDeleteAvatar={actions.triggerDeleteAvatar}
              onBack={() => {
                actions.clearFeedbackFor('avatar');
                setCurrentView('main');
              }}
            />
          ) : currentView === 'activity_logs' && permissions.canViewAuditLogs ? (
            <StaffAuditLogsView
              logs={actions.logs}
              adminProfiles={actions.adminProfiles}
              loadingLogs={actions.loadingLogs}
              isPrimaryOwner={permissions.isPrimaryOwner}
              onBack={() => setCurrentView('main')}
            />
          ) : (
            <>
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  minHeight: '76px',
                }}
              >
                <div
                  onClick={() => {
                    if (!permissions.canManageAvatar) return;
                    actions.clearFeedbackFor('avatar');
                    setCurrentView('avatar_manage');
                  }}
                  style={{
                    cursor: permissions.canManageAvatar ? 'pointer' : 'default',
                    flexShrink: 0,
                  }}
                  title={
                    permissions.canManageAvatar
                      ? 'View or manage photo'
                      : undefined
                  }
                >
                  {staff.avatar_url ? (
                    <img
                      src={staff.avatar_url}
                      alt={staff.name}
                      style={{
                        width: '76px',
                        height: '76px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        display: 'block',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '76px',
                        height: '76px',
                        borderRadius: '50%',
                        backgroundColor: '#141414',
                        color: '#f4f4f5',
                        fontSize: '20px',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {getStaffInitials(staff.name)}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  style={{
                    position: 'absolute',
                    right: 0,
                    top: 0,
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    width: '34px',
                    height: '34px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CloseIcon width={15} height={15} stroke="#ffffff" />
                </button>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    minHeight: '28px',
                  }}
                >
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#e5e5e5',
                    }}
                  >
                    Configuration
                  </span>

                  {permissions.hasChanges && (
                    <button
                      type="button"
                      onClick={actions.triggerSaveDetails}
                      disabled={actions.isSaving}
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#000000',
                        border: 'none',
                        borderRadius: '999px',
                        padding: '6px 16px',
                        fontSize: '12px',
                        fontWeight: 600,
                        fontFamily: BASE_FONT,
                        cursor: actions.isSaving ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {actions.isSaving ? 'Saving...' : 'Save'}
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    actions.clearFeedbackFor('main');
                  }}
                  readOnly={!permissions.canEditIdentity}
                  placeholder={staff.name || 'Name'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: permissions.canEditIdentity ? '#ffffff' : '#a1a1aa',
                  }}
                />

                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    actions.clearFeedbackFor('main');
                  }}
                  readOnly={!permissions.canEditIdentity}
                  placeholder={staff.email || 'Email'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: permissions.canEditIdentity ? '#ffffff' : '#a1a1aa',
                  }}
                />

                <input
                  type="text"
                  value={designationInput}
                  onChange={(e) => {
                    setDesignationInput(e.target.value);
                    actions.clearFeedbackFor('main');
                  }}
                  readOnly={!permissions.canEditDesignation}
                  placeholder={staff.designation || 'Designation'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: permissions.canEditDesignation
                      ? '#ffffff'
                      : '#a1a1aa',
                  }}
                />

                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => {
                    setRoleInput(e.target.value);
                    actions.clearFeedbackFor('main');
                  }}
                  readOnly={!permissions.canEditRole}
                  placeholder={permissions.displayRolePlaceholder}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: permissions.canEditRole ? '#ffffff' : '#a1a1aa',
                  }}
                />

                {permissions.canManageTarget && (
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      actions.clearFeedbackFor('main');
                    }}
                    placeholder="Reason"
                    style={{
                      ...CLEAN_INPUT_STYLE,
                      color: '#e5e5e5',
                    }}
                  />
                )}

                {actions.feedback && actions.feedback.target === 'main' && (
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 500,
                      lineHeight: 1.45,
                      color:
                        actions.feedback.type === 'success'
                          ? '#22c55e'
                          : '#ef4444',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {actions.feedback.text}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: '18px',
                  paddingTop: '2px',
                }}
              >
                {permissions.canViewAuditLogs && (
                  <button
                    type="button"
                    onClick={() => {
                      actions.clearFeedbackFor('main');
                      setCurrentView('activity_logs');
                      actions.fetchAuditLogs();
                    }}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: '#e5e5e5',
                      fontSize: '13px',
                      fontWeight: 600,
                      fontFamily: BASE_FONT,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <HistoryIcon
                      style={{ width: '15px', height: '15px', color: '#38bdf8' }}
                    />
                    <span>Activity & Audit Logs</span>
                    {permissions.isSelf && (
                      <span
                        style={{
                          fontSize: '11px',
                          color: '#38bdf8',
                          fontWeight: 500,
                        }}
                      >
                        (You)
                      </span>
                    )}
                  </button>
                )}

                {permissions.canToggleStatus && (
                  <button
                    type="button"
                    onClick={actions.triggerToggleStatus}
                    disabled={actions.isSaving}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: permissions.isActive ? '#ef4444' : '#22c55e',
                      fontSize: '13px',
                      fontWeight: 600,
                      fontFamily: BASE_FONT,
                      cursor: actions.isSaving ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {permissions.isActive
                      ? 'Revoke Staff Access'
                      : 'Activate Staff Access'}
                  </button>
                )}

                {permissions.canToggleOwner && (
                  <button
                    type="button"
                    onClick={actions.triggerToggleOwner}
                    disabled={actions.isSaving}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: '#f59e0b',
                      fontSize: '12px',
                      fontWeight: 600,
                      fontFamily: BASE_FONT,
                      cursor: actions.isSaving ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {permissions.targetIsOwner
                      ? 'Revoke Owner Privileges'
                      : 'Grant Owner Privileges'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};
