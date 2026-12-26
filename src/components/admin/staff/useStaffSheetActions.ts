import React, { useState, useRef, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { logAuditActivity } from '@/utils/auditLogger';
import { uploadToCloudinary } from '@/cloudinary';
import type {
  AdminProfileSummary,
  FeedbackTarget,
  InlineFeedback,
  PendingStaffAction,
  StaffMember,
} from './staffBottomSheet.types';

interface UseStaffSheetActionsParams {
  staff: StaffMember;
  isActive: boolean;
  isPrimaryOwner: boolean;
  targetIsOwner: boolean;
  canViewAuditLogs: boolean;
  canManageTarget: boolean;
  canEditIdentity: boolean;
  canEditDesignation: boolean;
  canEditRole: boolean;
  canToggleStatus: boolean;
  canToggleOwner: boolean;
  canManageAvatar: boolean;
  allowedRoles: string[];
  hasChanges: boolean;
  finalName: string;
  finalEmail: string;
  finalDesignation: string;
  finalRole: string;
  requiredConfirmPhrase: string;
  nameInput: string;
  emailInput: string;
  designationInput: string;
  roleInput: string;
  reason: string;
  avatarReason: string;
  setNameInput: (val: string) => void;
  setEmailInput: (val: string) => void;
  setDesignationInput: (val: string) => void;
  setRoleInput: (val: string) => void;
  setReason: (val: string) => void;
  setAvatarReason: (val: string) => void;
  setCurrentView: (view: 'main' | 'avatar_manage' | 'activity_logs') => void;
  onUpdateSuccess: () => void;
}

export const useStaffSheetActions = ({
  staff,
  isActive,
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
  hasChanges,
  finalName,
  finalEmail,
  finalDesignation,
  finalRole,
  requiredConfirmPhrase,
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
}: UseStaffSheetActionsParams) => {
  const [isSaving, setIsSaving] = useState<boolean>(false);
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

  const showInlineFeedback = useCallback(
    (text: string, type: 'success' | 'error', target: FeedbackTarget) => {
      setFeedback({ text, type, target });
    },
    []
  );

  const clearFeedbackFor = useCallback(
    (target: FeedbackTarget) => {
      if (feedback?.target === target) {
        setFeedback(null);
      }
    },
    [feedback]
  );

  const resetSheetFeedback = useCallback(() => {
    setFeedback(null);
  }, []);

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
          changesObject.Name = { old: staff.name || 'None', new: finalName };
        }
        if (isEmailChanged) {
          changesObject.Email = { old: staff.email || 'None', new: finalEmail };
        }
        if (isDesignationChanged) {
          changesObject.Designation = {
            old: staff.designation || 'None',
            new: finalDesignation || 'None',
          };
        }
        if (isRoleChanged) {
          changesObject.Role = { old: staff.role || 'None', new: finalRole };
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
          changes: { Status: { old: staff.status, new: nextStatus } },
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
          Owner: { old: String(targetIsOwner), new: String(nextOwnerState) },
        };
        if (nextOwnerState && staff.role !== 'SUPER_ADMIN') {
          changes.Role = { old: staff.role || 'None', new: 'SUPER_ADMIN' };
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
          changes: { Avatar: { old: '[Previous Image]', new: 'None' } },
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

  return {
    isSaving,
    showConfirmModal,
    confirmText,
    setConfirmText,
    pendingAction,
    setPendingAction,
    setShowConfirmModal,
    logs,
    adminProfiles,
    loadingLogs,
    feedback,
    clearFeedbackFor,
    resetSheetFeedback,
    selectedImageSrc,
    setSelectedImageSrc,
    isCropModalOpen,
    setIsCropModalOpen,
    uploadingAvatar,
    fileInputRef,
    triggerSelectImage,
    handleFileSelect,
    handleCropApply,
    triggerDeleteAvatar,
    fetchAuditLogs,
    triggerSaveDetails,
    triggerToggleStatus,
    triggerToggleOwner,
    executeAction,
    canManageTarget,
  };
};
