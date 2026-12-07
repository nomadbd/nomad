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
  const [isPasswordDrawerOpen, setIsPasswordDrawerOpen] = useState(false);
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
      setIsPasswordDrawerOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isPasswordDrawerOpen) {
          setIsPasswordDrawerOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPasswordDrawerOpen, onClose]);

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
      setIsPasswordDrawerOpen(false);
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
            border: '1px solid #262626',
            borderLeft: `4px solid ${toastBorderColor}`,
            fontSize: '12px',
            fontWeight: 500,
            boxShadow: '0 12px 30px rgba(0,0,0,0.75)',
            zIndex: 100005,
            maxWidth: '340px',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Top Header: Only Staff profile & Actions (Settings + Close) */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          height: '60px',
          padding: '0 20px',
          backgroundColor: 'rgba(8, 8, 8, 0.94)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid #1b1b1b',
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
            onClick={() => setIsPasswordDrawerOpen((prev) => !prev)}
            aria-label="Password settings"
            title="Password Settings"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: isPasswordDrawerOpen ? '#1e1e1e' : '#141414',
              border: isPasswordDrawerOpen
                ? '1px solid #444444'
                : '1px solid #2a2a2a',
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
              stroke={isPasswordDrawerOpen ? '#ffffff' : '#bbbbbb'}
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
              backgroundColor: '#141414',
              border: '1px solid #2a2a2a',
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

      {/* Main Centered Profile Content (No Cover Photo) */}
      <div
        style={{
          maxWidth: '520px',
          margin: '0 auto',
          padding: '32px 16px 48px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {/* Centered Avatar + Name + Designation */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            width: '100%',
            marginBottom: '28px',
          }}
        >
          <div
            style={{
              width: '112px',
              height: '112px',
              borderRadius: '50%',
              border: '2px solid #262626',
              backgroundColor: '#141414',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              fontWeight: 700,
              color: '#ffffff',
              marginBottom: '14px',
              boxShadow: '0 10px 28px rgba(0, 0, 0, 0.65)',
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

          <h2
            style={{
              margin: 0,
              fontSize: '21px',
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '-0.2px',
            }}
          >
            {displayName}
          </h2>

          {profile?.designation && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: '13px',
                fontWeight: 500,
                color: '#a3a3a3',
              }}
            >
              {profile.designation}
            </p>
          )}

          <div
            style={{
              marginTop: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span
              style={{
                backgroundColor: '#121c26',
                color: '#4ea8de',
                border: '1px solid #20364b',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '1px',
                padding: '3px 10px',
                borderRadius: '999px',
                fontFamily: 'monospace, sans-serif',
              }}
            >
              {formatRole(profile?.role)}
            </span>

            {profile?.email && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#777777',
                }}
              >
                {profile.email}
              </span>
            )}
          </div>
        </div>

        {/* Account Details Card (Ordered sequentially) */}
        <div
          style={{
            width: '100%',
            backgroundColor: '#0d0d0d',
            border: '1px solid #1e1e1e',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '18px',
          }}
        >
          <h3
            style={{
              margin: '0 0 16px 0',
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                padding: '12px 14px',
                backgroundColor: '#070707',
                border: '1px solid #181818',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  color: '#777777',
                  letterSpacing: '1px',
                  fontWeight: 600,
                  fontFamily: 'monospace, sans-serif',
                }}
              >
                ACCOUNT CREATED
              </span>
              <span
                style={{
                  fontSize: '13px',
                  color: '#e6e6e6',
                  fontWeight: 500,
                }}
              >
                {formatDate(profile?.created_at)}
              </span>
            </div>

            <div
              style={{
                padding: '12px 14px',
                backgroundColor: '#070707',
                border: '1px solid #181818',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  color: '#777777',
                  letterSpacing: '1px',
                  fontWeight: 600,
                  fontFamily: 'monospace, sans-serif',
                }}
              >
                ROLE ASSIGNED
              </span>
              <span
                style={{
                  fontSize: '13px',
                  color: '#e6e6e6',
                  fontWeight: 500,
                }}
              >
                {formatDate(profile?.role_assigned_at || profile?.created_at)}
              </span>
            </div>

            <div
              style={{
                padding: '12px 14px',
                backgroundColor: '#070707',
                border: '1px solid #181818',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  color: '#777777',
                  letterSpacing: '1px',
                  fontWeight: 600,
                  fontFamily: 'monospace, sans-serif',
                }}
              >
                TIME CONNECTED
              </span>
              <span
                style={{
                  fontSize: '13px',
                  color: '#2ecc71',
                  fontWeight: 600,
                }}
              >
                {calculateTenure(profile?.created_at)}
              </span>
            </div>
          </div>
        </div>

        {/* Sign Out Button */}
        <button
          type="button"
          onClick={handleSignOut}
          style={{
            width: '100%',
            padding: '12px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255, 77, 77, 0.08)',
            border: '1px solid rgba(255, 77, 77, 0.28)',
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

      {/* Password Drawer (Opened from Header SettingsIcon) */}
      {isPasswordDrawerOpen && (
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
          onClick={() => setIsPasswordDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '380px',
              height: '100dvh',
              backgroundColor: '#0c0c0c',
              borderLeft: '1px solid #1f1f1f',
              padding: '20px',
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
                  marginBottom: '18px',
                  borderBottom: '1px solid #1b1b1b',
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
                  PASSWORD SETTINGS
                </span>

                <button
                  type="button"
                  onClick={() => setIsPasswordDrawerOpen(false)}
                  aria-label="Close password settings"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    backgroundColor: '#141414',
                    border: '1px solid #282828',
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

              <p
                style={{
                  margin: '0 0 18px 0',
                  fontSize: '12px',
                  color: '#888888',
                  lineHeight: 1.5,
                }}
              >
                Enter your current password to verify your identity before setting a new password.
              </p>

              <form
                onSubmit={handlePasswordUpdate}
                style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div>
                  <label
                    style={{
                      fontSize: '10px',
                      color: '#999',
                      letterSpacing: '0.8px',
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      fontFamily: 'monospace, sans-serif',
                    }}
                  >
                    CURRENT PASSWORD
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      backgroundColor: '#070707',
                      border: '1px solid #242424',
                      color: '#ffffff',
                      fontSize: '13px',
                      borderRadius: '8px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: '10px',
                      color: '#999',
                      letterSpacing: '0.8px',
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      fontFamily: 'monospace, sans-serif',
                    }}
                  >
                    NEW PASSWORD
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 chars)"
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      backgroundColor: '#070707',
                      border: '1px solid #242424',
                      color: '#ffffff',
                      fontSize: '13px',
                      borderRadius: '8px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      fontSize: '10px',
                      color: '#999',
                      letterSpacing: '0.8px',
                      display: 'block',
                      marginBottom: '6px',
                      fontWeight: 600,
                      fontFamily: 'monospace, sans-serif',
                    }}
                  >
                    CONFIRM NEW PASSWORD
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    style={{
                      width: '100%',
                      padding: '11px 12px',
                      backgroundColor: '#070707',
                      border: '1px solid #242424',
                      color: '#ffffff',
                      fontSize: '13px',
                      borderRadius: '8px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    marginTop: '6px',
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
          </div>
        </div>
      )}
    </div>
  );
}
