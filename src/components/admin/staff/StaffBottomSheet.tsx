import React, { useState, useEffect, useRef } from 'react';
import { CloseIcon, HistoryIcon } from '@/components/icons';
import { supabase } from '@/supabaseClient';
import { logAuditActivity } from '@/utils/auditLogger';
import Toast from '@/components/ui/Toast';
import ImageCropModal from '@/components/ui/ImageCropModal';
import { uploadToCloudinary } from '@/cloudinary';

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  designation?: string | null;
  status: string;
  created_at: string;
  hired_at?: string | null;
  role_assigned_at?: string | null;
  updated_at?: string | null;
  avatar_url?: string | null;
}

interface StaffBottomSheetProps {
  staff: StaffMember;
  onClose: () => void;
  onUpdateSuccess: () => void;
}

export const StaffBottomSheet: React.FC<StaffBottomSheetProps> = ({
  staff,
  onClose,
  onUpdateSuccess,
}) => {
  const [currentView, setCurrentView] = useState<'main' | 'avatar_manage' | 'activity_logs'>('main');

  const [nameInput, setNameInput] = useState<string>('');
  const [emailInput, setEmailInput] = useState<string>('');
  const [designationInput, setDesignationInput] = useState<string>('');
  const [roleInput, setRoleInput] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [avatarReason, setAvatarReason] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [confirmText, setConfirmText] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<'UPDATE_DETAILS' | 'TOGGLE_STATUS' | 'DELETE_AVATAR' | null>(null);

  const [logs, setLogs] = useState<any[]>([]);
  const [adminProfiles, setAdminProfiles] = useState<Record<string, { name: string; designation?: string; email?: string; role?: string }>>({});
  const [loadingLogs, setLoadingLogs] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [selectedImageSrc, setSelectedImageSrc] = useState<string | null>(null);
  const [isCropModalOpen, setIsCropModalOpen] = useState<boolean>(false);
  const [uploadingAvatar, setUploadingAvatar] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isActive = staff.status === 'ACTIVE';

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setCurrentAdminId(user.id);
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single();
        if (userProfile) {
          setCurrentUserRole((userProfile.role || '').toUpperCase());
        }
      }
    };
    fetchCurrentUser();
  }, []);

  // বর্তমান সিস্টেমের ADMIN রোলকে সুপার অ্যাডমিন হিসেবে গণ্য করা
  const isSuperAdmin = currentUserRole === 'ADMIN' || currentUserRole === 'SUPER_ADMIN';
  const isSelf = currentAdminId === staff.id;

  const finalName = nameInput.trim() !== '' ? nameInput.trim() : (staff.name || '');
  const finalEmail = emailInput.trim() !== '' ? emailInput.trim().toLowerCase() : (staff.email || '').toLowerCase();
  const finalDesignation = designationInput.trim() !== '' ? designationInput.trim() : (staff.designation || '');
  const finalRole = roleInput.trim() !== '' ? roleInput.toUpperCase().trim() : staff.role;

  const hasChanges =
    (isSuperAdmin && (staff.name || '') !== finalName) ||
    (isSuperAdmin && (staff.email || '').toLowerCase() !== finalEmail) ||
    (staff.designation || '') !== finalDesignation ||
    staff.role !== finalRole;

  useEffect(() => {
    setCurrentView('main');
    setNameInput('');
    setEmailInput('');
    setDesignationInput('');
    setRoleInput('');
    setReason('');
    setAvatarReason('');
  }, [staff]);

  const getInitials = (name: string) => {
    if (!name) return 'ST';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const triggerSelectImage = () => {
    if (!avatarReason.trim()) {
      setToastMsg({ text: 'Please enter a reason before updating the photo!', type: 'error' });
      return;
    }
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
      const uploadedUrl = await uploadToCloudinary(croppedFile, 'staff_avatars', `avatar_${staff.id}`);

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

      setToastMsg({ text: 'Profile image updated successfully!', type: 'success' });
      setAvatarReason('');
      setCurrentView('main');
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err: any) {
      console.error('Avatar upload error:', err);
      setToastMsg({ text: err.message || 'Failed to upload image.', type: 'error' });
    } finally {
      setUploadingAvatar(false);
      setSelectedImageSrc(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const triggerDeleteAvatar = () => {
    if (!avatarReason.trim()) {
      setToastMsg({ text: 'Please enter a reason before deleting the photo!', type: 'error' });
      return;
    }
    setPendingAction('DELETE_AVATAR');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const fetchAuditLogs = async () => {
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

      const adminIds = Array.from(new Set(rawLogs.map((l) => l.performed_by).filter(Boolean)));

      if (adminIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, name, designation, email, role')
          .in('id', adminIds);

        if (profilesData) {
          const profileMap: Record<string, { name: string; designation?: string; email?: string; role?: string }> = {};
          profilesData.forEach((p) => {
            profileMap[p.id] = {
              name: p.name || 'Admin User',
              designation: p.designation || '',
              email: p.email || '',
              role: p.role || '',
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

    if ((isNameChanged || isEmailChanged) && !isSuperAdmin) {
      setToastMsg({ text: 'Only authorized admins can change name or email.', type: 'error' });
      return;
    }

    if (isNameChanged && !finalName) {
      setToastMsg({ text: 'Staff name cannot be empty.', type: 'error' });
      return;
    }

    if (isEmailChanged) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(finalEmail)) {
        setToastMsg({ text: 'Please enter a valid email address.', type: 'error' });
        return;
      }
    }

    if (!reason.trim()) {
      setToastMsg({ text: 'Please provide a reason for the change!', type: 'error' });
      return;
    }

    if (!['STAFF', 'MANAGER', 'ADMIN'].includes(finalRole)) {
      setToastMsg({ text: 'Invalid Role! Use STAFF, MANAGER, or ADMIN', type: 'error' });
      return;
    }

    setPendingAction('UPDATE_DETAILS');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const triggerToggleStatus = () => {
    if (!reason.trim()) {
      setToastMsg({ text: 'Please provide a reason before changing status!', type: 'error' });
      return;
    }
    setPendingAction('TOGGLE_STATUS');
    setConfirmText('');
    setShowConfirmModal(true);
  };

  const executeAction = async () => {
    if (confirmText.toUpperCase().trim() !== 'CONFIRM') {
      setToastMsg({ text: 'Please type "CONFIRM" correctly to proceed.', type: 'error' });
      return;
    }

    setIsSaving(true);
    const now = new Date().toISOString();

    try {
      if (pendingAction === 'UPDATE_DETAILS') {
        const isNameChanged = isSuperAdmin && (staff.name || '') !== finalName;
        const isEmailChanged = isSuperAdmin && (staff.email || '').toLowerCase() !== finalEmail;
        const isDesignationChanged = (staff.designation || '') !== finalDesignation;
        const isRoleChanged = staff.role !== finalRole;

        if (isEmailChanged) {
          const { data: existingEmailProfile, error: checkError } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', finalEmail)
            .neq('id', staff.id)
            .maybeSingle();

          if (checkError) throw checkError;

          if (existingEmailProfile?.id) {
            setToastMsg({ text: 'This email is already assigned to another account.', type: 'error' });
            setIsSaving(false);
            return;
          }
        }

        const updateData: any = { updated_at: now };
        if (isNameChanged) updateData.name = finalName;
        if (isEmailChanged) updateData.email = finalEmail;
        if (isDesignationChanged) updateData.designation = finalDesignation || null;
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

        setToastMsg({ text: 'Staff details updated successfully!', type: 'success' });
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

        setToastMsg({
          text: `Staff access ${nextStatus === 'ACTIVE' ? 'activated' : 'revoked'} successfully!`,
          type: 'success',
        });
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

        setToastMsg({ text: 'Profile image removed successfully!', type: 'success' });
        setAvatarReason('');
        setCurrentView('main');
      }

      setShowConfirmModal(false);
      setPendingAction(null);
      setReason('');
      setNameInput('');
      setEmailInput('');
      setDesignationInput('');
      setRoleInput('');
      setConfirmText('');
      if (onUpdateSuccess) onUpdateSuccess();
    } catch (err: any) {
      console.error('Error executing action:', err.message);
      setToastMsg({ text: err.message || 'Action failed.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const minimalFieldStyle: React.CSSProperties = {
    width: '100%',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid #262626',
    borderRadius: '0',
    padding: '8px 0',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: 600,
    fontFamily: 'monospace, sans-serif',
    outline: 'none',
    boxSizing: 'border-box',
    overflowWrap: 'anywhere',
  };

  return (
    <>
      {toastMsg && (
        <Toast
          message={toastMsg.text}
          type={toastMsg.type}
          onClose={() => setToastMsg(null)}
        />
      )}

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

      {showConfirmModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.9)', backdropFilter: 'blur(8px)', zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '380px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: '800', color: '#ffffff', fontFamily: 'monospace', letterSpacing: '1px' }}>
                SECURITY CONFIRMATION
              </div>
              <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '6px', lineHeight: '1.4', overflowWrap: 'anywhere' }}>
                Type <span style={{ color: '#ef4444', fontWeight: 'bold' }}>CONFIRM</span> to process changes for <strong style={{ color: '#fff' }}>{staff.name}</strong>.
              </div>
            </div>

            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="CONFIRM"
              style={{ width: '100%', backgroundColor: '#121215', border: '1px solid #3f3f46', borderRadius: '8px', padding: '10px', color: '#ef4444', fontSize: '12px', fontWeight: 'bold', fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box' }}
            />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={executeAction}
                disabled={isSaving || confirmText.toUpperCase().trim() !== 'CONFIRM'}
                style={{ flex: 1, backgroundColor: confirmText.toUpperCase().trim() === 'CONFIRM' ? '#ef4444' : '#27272a', color: '#ffffff', border: 'none', borderRadius: '8px', padding: '12px', fontWeight: 'bold', fontSize: '11px', fontFamily: 'monospace', cursor: isSaving ? 'not-allowed' : 'pointer' }}
              >
                {isSaving ? 'PROCESSING...' : 'EXECUTE'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  setPendingAction(null);
                }}
                style={{ flex: 1, backgroundColor: 'transparent', color: '#a1a1aa', border: '1px solid #27272a', borderRadius: '8px', padding: '12px', fontSize: '11px', fontFamily: 'monospace', cursor: 'pointer' }}
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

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
            padding: currentView === 'activity_logs' ? '0' : '24px 20px 44px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            maxHeight: '88dvh',
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {currentView === 'avatar_manage' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '18px', padding: '8px 0', width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#a1a1aa', fontFamily: 'monospace', letterSpacing: '1.2px', textTransform: 'uppercase' }}>
                  MEDIA PREVIEW
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentView('main')}
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#ffffff', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                >
                  <CloseIcon width={14} height={14} stroke="#ffffff" />
                </button>
              </div>

              <div
                style={{
                  width: '124px',
                  height: '124px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  backgroundColor: '#141414',
                  flexShrink: 0,
                }}
              >
                {staff.avatar_url ? (
                  <img
                    src={staff.avatar_url}
                    alt={staff.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                ) : (
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      color: '#ffffff',
                      fontSize: '34px',
                      fontWeight: 'bold',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'monospace',
                    }}
                  >
                    {getInitials(staff.name)}
                  </div>
                )}
              </div>

              {isSuperAdmin && (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                      REASON FOR CHANGE (REQUIRED)
                    </span>
                    <textarea
                      rows={2}
                      value={avatarReason}
                      onChange={(e) => setAvatarReason(e.target.value)}
                      placeholder="Enter reason for photo update or removal..."
                      style={{
                        ...minimalFieldStyle,
                        fontWeight: 400,
                        color: '#d4d4d8',
                        resize: 'none',
                        lineHeight: 1.45,
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={uploadingAvatar}
                      onClick={triggerSelectImage}
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#000000',
                        border: 'none',
                        borderRadius: '999px',
                        padding: '9px 20px',
                        fontSize: '11px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        cursor: 'pointer',
                        letterSpacing: '0.6px',
                      }}
                    >
                      {uploadingAvatar ? 'UPLOADING...' : 'EDIT PHOTO'}
                    </button>

                    {staff.avatar_url && (
                      <button
                        type="button"
                        onClick={triggerDeleteAvatar}
                        style={{
                          backgroundColor: 'transparent',
                          color: '#ef4444',
                          border: 'none',
                          padding: '9px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          fontFamily: 'monospace',
                          cursor: 'pointer',
                          letterSpacing: '0.6px',
                        }}
                      >
                        REMOVE PHOTO
                      </button>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setCurrentView('main')}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#777777',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  cursor: 'pointer',
                  alignSelf: 'flex-start',
                  padding: 0,
                }}
              >
                ← BACK TO DETAILS
              </button>
            </div>
          ) : currentView === 'activity_logs' ? (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '22px 20px 36px 20px', boxSizing: 'border-box', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <HistoryIcon style={{ width: '16px', height: '16px', color: '#38bdf8' }} />
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#ffffff', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    ACTIVITY & AUDIT LOGS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentView('main')}
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#ffffff', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                >
                  <CloseIcon width={14} height={14} stroke="#ffffff" />
                </button>
              </div>

              {loadingLogs ? (
                <div style={{ fontSize: '11px', color: '#71717a', padding: '24px 0', fontFamily: 'monospace' }}>
                  LOADING AUDIT LOGS...
                </div>
              ) : logs.length === 0 ? (
                <div style={{ fontSize: '11px', color: '#71717a', padding: '28px 0', fontFamily: 'monospace' }}>
                  No audit history found.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', overflowY: 'auto', maxHeight: '58dvh' }}>
                  {logs.map((log) => {
                    const fetchedAdmin = adminProfiles[log.performed_by];
                    const adminName = fetchedAdmin?.name || log.metadata?.admin_name || 'Admin User';
                    const adminEmail = fetchedAdmin?.email || log.metadata?.admin_email || '';
                    const adminRole = fetchedAdmin?.role || log.metadata?.admin_role || 'ADMIN';
                    const adminDesignation = fetchedAdmin?.designation || log.metadata?.admin_designation || '';

                    let changeItems: Array<{ label: string; oldVal: string; newVal: string }> = [];

                    if (log.changes && typeof log.changes === 'object') {
                      Object.entries(log.changes).forEach(([key, val]: [string, any]) => {
                        changeItems.push({
                          label: key,
                          oldVal: String(val.old ?? 'None'),
                          newVal: String(val.new ?? 'None'),
                        });
                      });
                    } else if (log.field_name) {
                      changeItems.push({
                        label: log.field_name.charAt(0).toUpperCase() + log.field_name.slice(1),
                        oldVal: String(log.old_value ?? 'None'),
                        newVal: String(log.new_value ?? 'None'),
                      });
                    }

                    return (
                      <div key={log.id} style={{ borderBottom: '1px solid #18181b', paddingBottom: '16px', fontSize: '11px', fontFamily: 'monospace', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: '#777777', fontSize: '10px', textTransform: 'uppercase' }}>{log.action_type || 'UPDATE'}</span>
                          <span style={{ color: '#777777', fontSize: '10px' }}>
                            {new Date(log.created_at).toLocaleString()}
                          </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          {changeItems.map((item, idx) => (
                            <div key={idx} style={{ color: '#d4d4d8', fontSize: '12px', lineHeight: 1.45, overflowWrap: 'anywhere' }}>
                              <span style={{ color: '#a1a1aa' }}>{item.label}: </span>
                              <span style={{ color: '#ef4444' }}>
                                {item.oldVal.startsWith('http') ? '[Previous Image]' : item.oldVal}
                              </span>
                              <span style={{ color: '#777777', margin: '0 6px' }}>→</span>
                              <span style={{ color: '#22c55e' }}>
                                {item.newVal.startsWith('http') ? '[Image Updated]' : item.newVal}
                              </span>
                            </div>
                          ))}
                        </div>

                        {log.reason && (
                          <div style={{ color: '#a1a1aa', fontSize: '11px', lineHeight: 1.45, overflowWrap: 'anywhere' }}>
                            <span style={{ color: '#777777' }}>Reason: </span>
                            {log.reason}
                          </div>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', color: '#a1a1aa', overflowWrap: 'anywhere' }}>
                          <div style={{ fontSize: '11px' }}>
                            <span style={{ color: '#777777' }}>By: </span>
                            <strong style={{ color: '#ffffff' }}>{adminName}</strong>
                          </div>
                          <div style={{ fontSize: '10px', color: '#38bdf8' }}>
                            {adminDesignation ? `${adminDesignation} • ${adminRole}` : adminRole}
                          </div>
                          {adminEmail && (
                            <div style={{ fontSize: '10px', color: '#777777' }}>
                              {adminEmail}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Header: Avatar Left + Name & Email Right + Close Button */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: 1, minWidth: 0 }}>
                  <div
                    onClick={() => setCurrentView('avatar_manage')}
                    style={{ cursor: 'pointer', flexShrink: 0 }}
                    title="Click to view or manage photo"
                  >
                    {staff.avatar_url ? (
                      <img
                        src={staff.avatar_url}
                        alt={staff.name}
                        style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                      />
                    ) : (
                      <div
                        style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#141414', color: '#f4f4f5', fontSize: '15px', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'monospace' }}
                      >
                        {getInitials(staff.name)}
                      </div>
                    )}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: '#ffffff', lineHeight: 1.3, overflowWrap: 'anywhere', wordBreak: 'break-word', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span>{staff.name}</span>
                      {isSelf && (
                        <span style={{ fontSize: '9px', color: '#38bdf8', fontFamily: 'monospace', letterSpacing: '0.8px' }}>YOU</span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '3px', lineHeight: 1.4, overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                      {staff.email}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close staff configuration"
                  style={{ backgroundColor: 'transparent', border: 'none', color: '#ffffff', width: '34px', height: '34px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
                >
                  <CloseIcon width={15} height={15} stroke="#ffffff" />
                </button>
              </div>

              {/* Minimal Vertical Configuration Sheet (Boxless / Full-Width) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#e5e5e5', fontFamily: 'monospace', letterSpacing: '1.2px', textTransform: 'uppercase' }}>
                    CONFIGURATION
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
                        fontSize: '11px',
                        fontWeight: 700,
                        fontFamily: 'monospace',
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                        letterSpacing: '0.6px',
                      }}
                    >
                      {isSaving ? 'SAVING...' : 'SAVE'}
                    </button>
                  )}
                </div>

                {/* NAME */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    NAME
                  </span>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    readOnly={!isSuperAdmin}
                    placeholder={staff.name || 'Enter full name'}
                    style={{
                      ...minimalFieldStyle,
                      color: isSuperAdmin ? '#ffffff' : '#777777',
                    }}
                  />
                </div>

                {/* EMAIL */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    EMAIL
                  </span>
                  <input
                    type="email"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    readOnly={!isSuperAdmin}
                    placeholder={staff.email || 'name@company.com'}
                    style={{
                      ...minimalFieldStyle,
                      color: isSuperAdmin ? '#ffffff' : '#777777',
                    }}
                  />
                </div>

                {/* DESIGNATION */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    DESIGNATION
                  </span>
                  <input
                    type="text"
                    value={designationInput}
                    onChange={(e) => setDesignationInput(e.target.value)}
                    placeholder={staff.designation || 'e.g. CEO'}
                    style={minimalFieldStyle}
                  />
                </div>

                {/* ROLE */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    ROLE
                  </span>
                  <input
                    type="text"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    placeholder={staff.role || 'STAFF'}
                    style={minimalFieldStyle}
                  />
                </div>

                {/* REASON FOR CHANGE */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <span style={{ fontSize: '10px', color: '#777777', fontFamily: 'monospace', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    REASON FOR CHANGE (REQUIRED)
                  </span>
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Write reason for updating details or access..."
                    style={{
                      ...minimalFieldStyle,
                      fontWeight: 400,
                      color: '#d4d4d8',
                      resize: 'none',
                      lineHeight: 1.45,
                    }}
                  />
                </div>
              </div>

              {/* Minimal Boxless Actions */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '18px', paddingTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('activity_logs');
                    fetchAuditLogs();
                  }}
                  style={{ backgroundColor: 'transparent', border: 'none', padding: 0, color: '#e5e5e5', fontSize: '13px', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', textAlign: 'left' }}
                >
                  <HistoryIcon style={{ width: '15px', height: '15px', color: '#38bdf8' }} />
                  <span>Activity & Audit Logs</span>
                </button>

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
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {isActive ? 'Revoke Staff Access' : 'Activate Staff Access'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};
