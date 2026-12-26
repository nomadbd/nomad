import React, { useState, useEffect, useRef } from 'react';
import { CloseIcon, HistoryIcon } from '@/components/icons';
import { supabase } from '@/supabaseClient';
import { logAuditActivity } from '@/utils/auditLogger';
import ImageCropModal from '@/components/ui/ImageCropModal';
import { uploadToCloudinary } from '@/cloudinary';
import {
  BASE_FONT,
  CLEAN_INPUT_STYLE,
  getStaffInitials,
  type AdminProfileSummary,
  type FeedbackTarget,
  type InlineFeedback,
  type PendingStaffAction,
  type StaffBottomSheetProps,
  type StaffMember,
} from './staffBottomSheet.types';
import { StaffSecurityConfirmModal } from './StaffSecurityConfirmModal';
import { StaffAvatarView } from './StaffAvatarView';
import { StaffAuditLogsView } from './StaffAuditLogsView';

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
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserIsOwner, setCurrentUserIsOwner] = useState<boolean>(false);

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [confirmText, setConfirmText] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<PendingStaffAction>(null);

  const [logs, setLogs] = useState<any[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<
    Record<string, AdminProfileSummary>
  >({});
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<InlineFeedback | null>(null);

  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isActive = staff.status === 'ACTIVE';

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

  useEffect(() => {
    setCurrentView('main');
    setNameInput('');
    setEmailInput('');
    setDesignationInput('');
    setRoleInput('');
    setReason('');
    setAvatarReason('');
    setFeedback(null);
  }, [staff]);

  const showInlineFeedback = (
    text: string,
    type: 'success' | 'error',
    target: FeedbackTarget
  ) => {
    setFeedback({ text, type, target });
  };

  const clearFeedbackFor = (target: FeedbackTarget) => {
    if (feedback?.target === target) {
      setFeedback(null);
    }
  };

  const triggerSelectImage = () => {
    if (!canManageAvatar) return;
    if (!avatarReason.trim()) {
      showInlineFeedback(
        'Please enter a reason before updating the photo.',
        'error',
        'avatar'
      );
      return;
    }
    clearFeedbackFor('avatar');
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = () => {
        setSelectedImageSrc(reader.result as string);
        setIsCropModalOpen(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropApply = async (croppedFile: File) => {
    setIsCropModalOpen(false);
    setUploadingAvatar(true);
    try {
      const uploadedUrl = await uploadToCloudinary(
        croppedFile,
        'staff_avatars',
        `avatar_${staff.id}`
      );

      const now = new Date().toISOString();
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: uploadedUrl, updated_at: now })
        .eq('id', staff.id);

      if (error) throw error;

      await logAuditActivity({
        entityType: 'profile',
        entityId: staff.id,
        actionType: 'PROFILE_UPDATE',
        reason: avatarReason.trim() || 'Updated avatar image via Admin panel',
        changes: {
          Avatar: {
            old: staff.avatar_url ? '[Previous Image]' : 'None',
            new: '[Image Updated]',
          },
        },
      });

      setAvatarReason('');
      setCurrentView('main');
      showInlineFeedback(
        'Profile image updated successfully.',
        'success',
        'main'
      );
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      showInlineFeedback(
        err.message || 'Failed to upload image.',
        'error',
        'avatar'
      );
    } finally {
      setUploadingAvatar(false);
      setSelectedImageSrc(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerDeleteAvatar = () => {
    if (!canManageAvatar) return;
    if (!avatarReason.trim()) {
      showInlineFeedback(
        'Please enter a reason before deleting the photo.',
        'error',
        'avatar'
      );
      return;
    }
    clearFeedbackFor('avatar');
    setPendingAction('DELETE_AVATAR');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const fetchAuditLogs = async () => {
    if (!canViewAuditLogs) {
      setLogs([]);
      return;
    }
    setLoadingLogs(true);
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .eq('entity_type', 'profile')
        .eq('profile_id', staff.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const rawLogs = data || [];
      setLogs(rawLogs);

      const adminIds = Array.from(
        new Set(rawLogs.map((l) => l.performed_by).filter(Boolean))
      );

      if (adminIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, name, designation, email, role')
          .in('id', adminIds);

        if (profilesData) {
          const profileMap: Record<string, AdminProfileSummary> = {};
          profilesData.forEach((p) => {
            profileMap[p.id] = {
              name: p.name || 'Admin User',
              designation: p.designation || '',
              email: p.email || '',
              role:
                !isPrimaryOwner && p.role === 'SUPER_ADMIN'
                  ? 'ADMIN'
                  : p.role || '',
            };
          });
          setAdminProfiles(profileMap);
        }
      }
    } catch (err: any) {
      console.error('Error fetching logs:', err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const triggerSaveDetails = () => {
    if (!hasChanges) return;

    const isNameChanged = (staff.name || '') !== finalName;
    const isEmailChanged = (staff.email || '').toLowerCase() !== finalEmail;
    const isRoleChanged = staff.role !== finalRole;

    if ((isNameChanged || isEmailChanged) && !canEditIdentity) {
      showInlineFeedback(
        'You do not have permission to change name or email.',
        'error',
        'main'
      );
      return;
    }

    if (isNameChanged && !finalName) {
      showInlineFeedback('Staff name cannot be empty.', 'error', 'main');
      return;
    }

    if (isEmailChanged) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(finalEmail)) {
        showInlineFeedback(
          'Please enter a valid email address.',
          'error',
          'main'
        );
        return;
      }
    }

    if (isRoleChanged && !canEditRole) {
      showInlineFeedback('You cannot modify this role.', 'error', 'main');
      return;
    }

    if (isRoleChanged && !allowedRoles.includes(finalRole)) {
      showInlineFeedback(
        `Invalid role. Allowed: ${allowedRoles.join(', ')}.`,
        'error',
        'main'
      );
      return;
    }

    if (!reason.trim()) {
      showInlineFeedback(
        'Please provide a reason for the change.',
        'error',
        'main'
      );
      return;
    }

    clearFeedbackFor('main');
    setPendingAction('UPDATE_DETAILS');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const triggerToggleStatus = () => {
    if (!canToggleStatus) return;
    if (!reason.trim()) {
      showInlineFeedback(
        'Please provide a reason before changing status.',
        'error',
        'main'
      );
      return;
    }
    clearFeedbackFor('main');
    setPendingAction('TOGGLE_STATUS');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const triggerToggleOwner = () => {
    if (!canToggleOwner) return;
    if (!reason.trim()) {
      showInlineFeedback(
        'Please provide a reason before modifying owner privileges.',
        'error',
        'main'
      );
      return;
    }
    clearFeedbackFor('main');
    setPendingAction('TOGGLE_OWNER');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const executeAction = async () => {
    if (confirmText.toUpperCase().trim() !== requiredConfirmPhrase) {
      showInlineFeedback(
        `Please type "${requiredConfirmPhrase}" correctly to proceed.`,
        'error',
        'confirm'
      );
      return;
    }

    setIsSaving(true);
    const now = new Date().toISOString();

    try {
      if (pendingAction === 'UPDATE_DETAILS') {
        const isNameChanged =
          canEditIdentity && (staff.name || '') !== finalName;
        const isEmailChanged =
          canEditIdentity && (staff.email || '').toLowerCase() !== finalEmail;
        const isDesignationChanged =
          canEditDesignation && (staff.designation || '') !== finalDesignation;
        const isRoleChanged = canEditRole && staff.role !== finalRole;

        if (isEmailChanged) {
          const { data: existingEmailProfile, error: checkError } =
            await supabase
              .from('profiles')
              .select('id')
              .eq('email', finalEmail)
              .neq('id', staff.id)
              .maybeSingle();

          if (checkError) throw checkError;

          if (existingEmailProfile?.id) {
            showInlineFeedback(
              'This email is already assigned to another account.',
              'error',
              'confirm'
            );
            setIsSaving(false);
            return;
          }
        }

        const updateData: any = { updated_at: now };
        if (isNameChanged) updateData.name = finalName;
        if (isEmailChanged) updateData.email = finalEmail;
        if (isDesignationChanged)
          updateData.designation = finalDesignation || null;
        if (isRoleChanged) {
          updateData.role = finalRole;
          updateData.role_assigned_at = now;
        }

        const { error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('id', staff.id);

        if (error) throw error;

        const changesObject: Record<string, { old: string; new: string }> = {};

        if (isNameChanged) {
          changesObject.Name = {
            old: staff.name || 'None',
            new: finalName,
          };
        }

        if (isEmailChanged) {
          changesObject.Email = {
            old: staff.email || 'None',
            new: finalEmail,
          };
        }

        if (isDesignationChanged) {
          changesObject.Designation = {
            old: staff.designation || 'None',
            new: finalDesignation || 'None',
          };
        }

        if (isRoleChanged) {
          changesObject.Role = {
            old: staff.role || 'None',
            new: finalRole,
          };
        }

        await logAuditActivity({
          entityType: 'profile',
          entityId: staff.id,
          actionType: 'PROFILE_UPDATE',
          reason: reason.trim(),
          changes: changesObject,
        });

        setShowConfirmModal(false);
        setPendingAction(null);
        setReason('');
        setNameInput('');
        setEmailInput('');
        setDesignationInput('');
        setRoleInput('');
        setConfirmText('');
        showInlineFeedback(
          'Staff details updated successfully.',
          'success',
          'main'
        );
        if (onUpdateSuccess) onUpdateSuccess();
      } else if (pendingAction === 'TOGGLE_STATUS') {
        const nextStatus = isActive ? 'INACTIVE' : 'ACTIVE';

        const { error } = await supabase
          .from('profiles')
          .update({ status: nextStatus, updated_at: now })
          .eq('id', staff.id);

        if (error) throw error;

        await logAuditActivity({
          entityType: 'profile',
          entityId: staff.id,
          actionType: 'STATUS_CHANGE',
          reason: reason.trim(),
          changes: {
            Status: {
              old: staff.status,
              new: nextStatus,
            },
          },
        });

        setShowConfirmModal(false);
        setPendingAction(null);
        setReason('');
        setConfirmText('');
        showInlineFeedback(
          `Staff access ${
            nextStatus === 'ACTIVE' ? 'activated' : 'revoked'
          } successfully.`,
          'success',
          'main'
        );
        if (onUpdateSuccess) onUpdateSuccess();
      } else if (pendingAction === 'TOGGLE_OWNER') {
        const nextOwnerState = !targetIsOwner;
        const updatePayload: any = {
          is_owner: nextOwnerState,
          updated_at: now,
        };
        if (nextOwnerState && staff.role !== 'SUPER_ADMIN') {
          updatePayload.role = 'SUPER_ADMIN';
          updatePayload.role_assigned_at = now;
        }

        const { error } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', staff.id);

        if (error) throw error;

        const changes: Record<string, { old: string; new: string }> = {
          Owner: {
            old: String(targetIsOwner),
            new: String(nextOwnerState),
          },
        };
        if (nextOwnerState && staff.role !== 'SUPER_ADMIN') {
          changes.Role = {
            old: staff.role || 'None',
            new: 'SUPER_ADMIN',
          };
        }

        await logAuditActivity({
          entityType: 'profile',
          entityId: staff.id,
          actionType: 'OWNER_CHANGE',
          reason: reason.trim(),
          changes,
        });

        setShowConfirmModal(false);
        setPendingAction(null);
        setReason('');
        setConfirmText('');
        showInlineFeedback(
          nextOwnerState
            ? 'Owner privileges granted successfully.'
            : 'Owner privileges revoked successfully.',
          'success',
          'main'
        );
        if (onUpdateSuccess) onUpdateSuccess();
      } else if (pendingAction === 'DELETE_AVATAR') {
        const { error } = await supabase
          .from('profiles')
          .update({ avatar_url: null, updated_at: now })
          .eq('id', staff.id);

        if (error) throw error;

        await logAuditActivity({
          entityType: 'profile',
          entityId: staff.id,
          actionType: 'PROFILE_UPDATE',
          reason: avatarReason.trim() || 'Removed profile image via Admin',
          changes: {
            Avatar: {
              old: '[Previous Image]',
              new: 'None',
            },
          },
        });

        setShowConfirmModal(false);
        setPendingAction(null);
        setAvatarReason('');
        setConfirmText('');
        setCurrentView('main');
        showInlineFeedback(
          'Profile image removed successfully.',
          'success',
          'main'
        );
        if (onUpdateSuccess) onUpdateSuccess();
      }
    } catch (err: any) {
      console.error('Error executing action:', err.message);
      showInlineFeedback(err.message || 'Action failed.', 'error', 'confirm');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      <ImageCropModal
        isOpen={isCropModalOpen}
        selectedImageSrc={selectedImageSrc}
        isAmbassadorActive={false}
        onClose={() => {
          setIsCropModalOpen(false);
          setSelectedImageSrc(null);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }}
        onApply={handleCropApply}
      />

      <StaffSecurityConfirmModal
        isOpen={showConfirmModal}
        staffName={staff.name}
        pendingAction={pendingAction}
        requiredConfirmPhrase={requiredConfirmPhrase}
        confirmText={confirmText}
        isSaving={isSaving}
        feedback={feedback}
        onConfirmTextChange={(value) => {
          setConfirmText(value);
          clearFeedbackFor('confirm');
        }}
        onExecute={executeAction}
        onCancel={() => {
          setShowConfirmModal(false);
          setPendingAction(null);
          clearFeedbackFor('confirm');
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
              canManageAvatar={canManageAvatar}
              avatarReason={avatarReason}
              uploadingAvatar={uploadingAvatar}
              feedback={feedback}
              onReasonChange={(value) => {
                setAvatarReason(value);
                clearFeedbackFor('avatar');
              }}
              onSelectImage={triggerSelectImage}
              onDeleteAvatar={triggerDeleteAvatar}
              onBack={() => {
                clearFeedbackFor('avatar');
                setCurrentView('main');
              }}
            />
          ) : currentView === 'activity_logs' && canViewAuditLogs ? (
            <StaffAuditLogsView
              logs={logs}
              adminProfiles={adminProfiles}
              loadingLogs={loadingLogs}
              isPrimaryOwner={isPrimaryOwner}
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
                    if (!canManageAvatar) return;
                    clearFeedbackFor('avatar');
                    setCurrentView('avatar_manage');
                  }}
                  style={{
                    cursor: canManageAvatar ? 'pointer' : 'default',
                    flexShrink: 0,
                  }}
                  title={canManageAvatar ? 'View or manage photo' : undefined}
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

                  {hasChanges && (
                    <button
                      type="button"
                      onClick={triggerSaveDetails}
                      disabled={isSaving}
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#000000',
                        border: 'none',
                        borderRadius: '999px',
                        padding: '6px 16px',
                        fontSize: '12px',
                        fontWeight: 600,
                        fontFamily: BASE_FONT,
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isSaving ? 'Saving...' : 'Save'}
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    clearFeedbackFor('main');
                  }}
                  readOnly={!canEditIdentity}
                  placeholder={staff.name || 'Name'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: canEditIdentity ? '#ffffff' : '#a1a1aa',
                  }}
                />

                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    clearFeedbackFor('main');
                  }}
                  readOnly={!canEditIdentity}
                  placeholder={staff.email || 'Email'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: canEditIdentity ? '#ffffff' : '#a1a1aa',
                  }}
                />

                <input
                  type="text"
                  value={designationInput}
                  onChange={(e) => {
                    setDesignationInput(e.target.value);
                    clearFeedbackFor('main');
                  }}
                  readOnly={!canEditDesignation}
                  placeholder={staff.designation || 'Designation'}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: canEditDesignation ? '#ffffff' : '#a1a1aa',
                  }}
                />

                <input
                  type="text"
                  value={roleInput}
                  onChange={(e) => {
                    setRoleInput(e.target.value);
                    clearFeedbackFor('main');
                  }}
                  readOnly={!canEditRole}
                  placeholder={displayRolePlaceholder}
                  style={{
                    ...CLEAN_INPUT_STYLE,
                    color: canEditRole ? '#ffffff' : '#a1a1aa',
                  }}
                />

                {canManageTarget && (
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      clearFeedbackFor('main');
                    }}
                    placeholder="Reason"
                    style={{
                      ...CLEAN_INPUT_STYLE,
                      color: '#e5e5e5',
                    }}
                  />
                )}

                {feedback && feedback.target === 'main' && (
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 500,
                      lineHeight: 1.45,
                      color:
                        feedback.type === 'success' ? '#22c55e' : '#ef4444',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {feedback.text}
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
                {canViewAuditLogs && (
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedbackFor('main');
                      setCurrentView('activity_logs');
                      fetchAuditLogs();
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
                    {isSelf && (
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

                {canToggleStatus && (
                  <button
                    type="button"
                    onClick={triggerToggleStatus}
                    disabled={isSaving}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: isActive ? '#ef4444' : '#22c55e',
                      fontSize: '13px',
                      fontWeight: 600,
                      fontFamily: BASE_FONT,
                      cursor: isSaving ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {isActive ? 'Revoke Staff Access' : 'Activate Staff Access'}
                  </button>
                )}

                {canToggleOwner && (
                  <button
                    type="button"
                    onClick={triggerToggleOwner}
                    disabled={isSaving}
                    style={{
                      backgroundColor: 'transparent',
                      border: 'none',
                      padding: 0,
                      color: '#f59e0b',
                      fontSize: '12px',
                      fontWeight: 600,
                      fontFamily: BASE_FONT,
                      cursor: isSaving ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {targetIsOwner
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
