import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { CloseIcon, SettingsIcon } from '@/components/icons';

interface StaffProfileProps {
  isOpen: boolean;
  onClose: () => void;
  profile: any;
  onRefreshProfile?: () => void;
}

export default function StaffProfile({
  isOpen,
  onClose,
  profile,
}: StaffProfileProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error' | 'warn';
  } | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [profile?.avatar_url, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsSettingsOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSettingsOpen, onClose]);

  if (!isOpen) return null;

  const showToast = (
    message: string,
    type: 'success' | 'error' | 'warn' = 'success'
  ) => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const calculateTenure = (startDateString?: string) => {
    if (!startDateString) return 'N/A';
    const start = new Date(startDateString);
    const now = new Date();

    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();

    if (months < 0) {
      years--;
      months += 12;
    }

    if (years === 0 && months === 0) return 'Joined this month';
    if (years === 0) return `${months} month${months > 1 ? 's' : ''}`;
    if (months === 0) return `${years} year${years > 1 ? 's' : ''}`;
    return `${years} yr${years > 1 ? 's' : ''} ${months} mo${months > 1 ? 's' : ''}`;
  };

  const formatRole = (role?: string) => {
    if (!role) return 'STAFF';
    return role.replace(/_/g, ' ').toUpperCase();
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      showToast('Please enter your current password first.', 'warn');
      return;
    }

    if (!newPassword) {
      showToast('Please enter a new password.', 'warn');
      return;
    }

    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('New password and confirmation do not match.', 'error');
      return;
    }

    const emailToVerify = profile?.email;
    if (!emailToVerify) {
      showToast('Account email not found for verification.', 'error');
      return;
    }

    setLoading(true);

    try {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: emailToVerify,
        password: currentPassword,
      });

      if (reauthError) {
        showToast('Current password is incorrect.', 'error');
        setLoading(false);
        return;
      }

      const { error: passError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (passError) throw passError;

      showToast('Password updated successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsSettingsOpen(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update password.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('currentView');
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const displayName = profile?.name || 'Staff User';
  const initialChar = displayName.charAt(0).toUpperCase() || 'U';
  const hasAvatar = Boolean(profile?.avatar_url) && !imgError;

  const toastBorderColor =
    toast?.type === 'success'
      ? '#2ecc71'
      : toast?.type === 'warn'
      ? '#ffbb00'
      : '#ff4d4d';

  const underlineInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 2px',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid #2e2e2e',
    color: '#ffffff',
    fontSize: '13px',
    borderRadius: 0,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const detailItems = [
    {
      label: 'ROLE',
      value: formatRole(profile?.role),
      valueColor: '#e6e6e6',
    },
    {
      label: 'EMAIL',
      value: profile?.email || 'N/A',
      valueColor: '#e6e6e6',
    },
    {
      label: 'ACCOUNT CREATED',
      value: formatDate(profile?.created_at),
      valueColor: '#e6e6e6',
    },
    {
      label: 'ROLE ASSIGNED',
      value: formatDate(profile?.role_assigned_at || profile?.created_at),
      valueColor: '#e6e6e6',
    },
    {
      label: 'TIME CONNECTED',
      value: calculateTenure(profile?.created_at),
      valueColor: '#2ecc71',
    },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100dvh',
        backgroundColor: '#050505',
        color: '#ffffff',
        zIndex: 99999,
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        fontFamily: 'sans-serif',
      }}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '72px',
            right: '18px',
            backgroundColor: '#141414',
            color: '#ffffff',
            padding: '12px 16px',
            borderRadius: '8px',
            borderLeft: `4px solid ${toastBorderColor}`,
            fontSize: '12px',
            fontWeight: 500,
            boxShadow: '0 12px 30px rgba(0,0,0,0.75)',
            zIndex: 100005,
            maxWidth: '340px',
            overflowWrap: 'anywhere',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Top Header */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          height: '60px',
          padding: '0 20px',
          backgroundColor: 'rgba(5, 5, 5, 0.94)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            color: '#ffffff',
            fontFamily: 'monospace, sans-serif',
          }}
        >
          STAFF PROFILE
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            aria-label="Settings"
            title="Settings"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: isSettingsOpen ? '#181818' : 'transparent',
              border: 'none',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <SettingsIcon
              width={16}
              height={16}
              stroke={isSettingsOpen ? '#ffffff' : '#bbbbbb'}
            />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'transparent',
              border: 'none',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <CloseIcon width={16} height={16} stroke="#ffffff" />
          </button>
        </div>
      </div>

      {/* Main Page Content (Borderless / Unlined Sheet Style) */}
      <div
        style={{
          maxWidth: '540px',
          margin: '0 auto',
          padding: '28px 20px 56px 20px',
          boxSizing: 'border-box',
        }}
      >
        {/* Avatar on Left, Name & Designation Aligned on Right */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginBottom: '36px',
            minWidth: 0,
          }}
        >
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              backgroundColor: '#141414',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              fontWeight: 700,
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            {hasAvatar ? (
              <img
                src={profile.avatar_url}
                alt={displayName}
                onError={() => setImgError(true)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                }}
              />
            ) : (
              <span>{initialChar}</span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              minWidth: 0,
              flex: 1,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: '20px',
                lineHeight: 1.28,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.2px',
                textAlign: 'left',
                overflowWrap: 'anywhere',
                wordBreak: 'break-word',
              }}
            >
              {displayName}
            </h2>

            {profile?.designation && (
              <p
                style={{
                  margin: '5px 0 0 0',
                  fontSize: '13px',
                  lineHeight: 1.45,
                  fontWeight: 500,
                  color: '#a3a3a3',
                  textAlign: 'left',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                }}
              >
                {profile.designation}
              </p>
            )}
          </div>
        </div>

        {/* Account Details Sequentially Without Borders or Cards */}
        <div
          style={{
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <h3
            style={{
              margin: '0 0 18px 0',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
              color: '#e5e5e5',
              fontFamily: 'monospace, sans-serif',
            }}
          >
            ACCOUNT DETAILS
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {detailItems.map((item) => (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    color: '#777777',
                    letterSpacing: '1px',
                    fontWeight: 600,
                    fontFamily: 'monospace, sans-serif',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {item.label}
                </span>
                <span
                  style={{
                    fontSize: '13px',
                    lineHeight: 1.5,
                    color: item.valueColor,
                    fontWeight: 500,
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                  }}
                >
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Settings Drawer (Password Change with Underlined Inputs + Sign Out) */}
      {isSettingsOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100002,
            display: 'flex',
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setIsSettingsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              height: '100dvh',
              backgroundColor: '#0a0a0a',
              padding: '20px',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              overflowY: 'auto',
              boxShadow: '-12px 0 36px rgba(0, 0, 0, 0.85)',
            }}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingBottom: '14px',
                  marginBottom: '20px',
                }}
              >
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    letterSpacing: '1.2px',
                    textTransform: 'uppercase',
                    color: '#ffffff',
                    fontFamily: 'monospace, sans-serif',
                  }}
                >
                  SETTINGS
                </span>

                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  aria-label="Close settings"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: 'transparent',
                    border: 'none',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <CloseIcon width={14} height={14} stroke="#ffffff" />
                </button>
              </div>

              <h4
                style={{
                  margin: '0 0 6px 0',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  color: '#cccccc',
                  fontFamily: 'monospace, sans-serif',
                }}
              >
                CHANGE PASSWORD
              </h4>

              <p
                style={{
                  margin: '0 0 18px 0',
                  fontSize: '12px',
                  color: '#777777',
                  lineHeight: 1.5,
                  overflowWrap: 'anywhere',
                }}
              >
                Verify your current password before setting a new one.
              </p>

              <form
                onSubmit={handlePasswordUpdate}
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your current password"
                  autoComplete="current-password"
                  style={underlineInputStyle}
                />

                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  autoComplete="new-password"
                  style={underlineInputStyle}
                />

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  style={underlineInputStyle}
                />

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: '10px',
                    width: '100%',
                    padding: '12px',
                    backgroundColor: '#ffffff',
                    color: '#000000',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '1px',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading ? 0.7 : 1,
                    fontFamily: 'monospace, sans-serif',
                  }}
                >
                  {loading ? 'VERIFYING & UPDATING...' : 'UPDATE PASSWORD'}
                </button>
              </form>
            </div>

            {/* Sign Out at bottom of Settings Drawer */}
            <div
              style={{
                paddingTop: '20px',
                marginTop: '28px',
              }}
            >
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 77, 77, 0.08)',
                  border: 'none',
                  color: '#ff5c5c',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  fontFamily: 'monospace, sans-serif',
                }}
              >
                SIGN OUT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
