import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { CloseIcon } from '@/components/icons';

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
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'warn' } | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [profile?.avatar_url, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showToast = (message: string, type: 'success' | 'error' | 'warn' = 'success') => {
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
            top: '18px',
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
            zIndex: 100001,
            maxWidth: '360px',
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Top Navigation Bar */}
      <div
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 20,
          height: '60px',
          padding: '0 20px',
          backgroundColor: 'rgba(8, 8, 8, 0.92)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: '1px solid #1b1b1b',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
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
          {profile?.designation && (
            <span
              style={{
                fontSize: '11px',
                color: '#888888',
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: '#121212',
                border: '1px solid #242424',
              }}
            >
              {profile.designation}
            </span>
          )}
        </div>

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

      {/* Main Profile Container */}
      <div
        style={{
          maxWidth: '920px',
          margin: '0 auto',
          padding: '0 16px 48px 16px',
        }}
      >
        {/* Cover + Avatar + Identity Header (Facebook Profile Style) */}
        <div
          style={{
            backgroundColor: '#0d0d0d',
            border: '1px solid #1e1e1e',
            borderTop: 'none',
            borderBottomLeftRadius: '14px',
            borderBottomRightRadius: '14px',
            overflow: 'hidden',
            marginBottom: '20px',
          }}
        >
          {/* Cover Banner */}
          <div
            style={{
              height: '180px',
              width: '100%',
              background:
                'linear-gradient(135deg, #16181d 0%, #0d1017 48%, #1a1224 100%)',
              borderBottom: '1px solid #1d1d1d',
              position: 'relative',
            }}
          />

          {/* Profile Info Row */}
          <div
            style={{
              padding: '0 24px 24px 24px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                gap: '18px',
                marginTop: '-56px',
              }}
            >
              {/* Avatar */}
              <div
                style={{
                  width: '112px',
                  height: '112px',
                  borderRadius: '50%',
                  border: '4px solid #0d0d0d',
                  backgroundColor: '#161616',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '36px',
                  fontWeight: 700,
                  color: '#ffffff',
                  flexShrink: 0,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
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

              {/* Name, Designation, Role & Email */}
              <div style={{ paddingTop: '8px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <h2
                    style={{
                      margin: 0,
                      fontSize: '22px',
                      fontWeight: 700,
                      color: '#ffffff',
                      letterSpacing: '-0.2px',
                    }}
                  >
                    {displayName}
                  </h2>
                  <span
                    style={{
                      backgroundColor: '#121c26',
                      color: '#4ea8de',
                      border: '1px solid #20364b',
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '1px',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontFamily: 'monospace, sans-serif',
                    }}
                  >
                    {formatRole(profile?.role)}
                  </span>
                </div>

                {profile?.designation && (
                  <p
                    style={{
                      margin: '4px 0 2px 0',
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#bbbbbb',
                    }}
                  >
                    {profile.designation}
                  </p>
                )}

                {profile?.email && (
                  <p
                    style={{
                      margin: '2px 0 0 0',
                      fontSize: '12px',
                      color: '#7c7c7c',
                    }}
                  >
                    {profile.email}
                  </p>
                )}
              </div>
            </div>

            {/* Sign Out Action */}
            <div>
              <button
                type="button"
                onClick={handleSignOut}
                style={{
                  padding: '9px 16px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 77, 77, 0.08)',
                  border: '1px solid rgba(255, 77, 77, 0.28)',
                  color: '#ff5c5c',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.8px',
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

        {/* Content Grid: Service & Account Details + Security */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
            alignItems: 'start',
          }}
        >
          {/* Left Card: Tenure & Meta Info */}
          <div
            style={{
              backgroundColor: '#0d0d0d',
              border: '1px solid #1e1e1e',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                color: '#e5e5e5',
                fontFamily: 'monospace, sans-serif',
              }}
            >
              SERVICE & ACCOUNT DETAILS
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#070707',
                  border: '1px solid #181818',
                  borderRadius: '8px',
                }}
              >
                <p
                  style={{
                    margin: '0 0 4px 0',
                    fontSize: '10px',
                    color: '#777',
                    letterSpacing: '1px',
                    fontWeight: 600,
                    fontFamily: 'monospace, sans-serif',
                  }}
                >
                  ACCOUNT CREATED
                </p>
                <p style={{ margin: 0, fontSize: '13px', color: '#e6e6e6', fontWeight: 500 }}>
                  {formatDate(profile?.created_at)}
                </p>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#070707',
                  border: '1px solid #181818',
                  borderRadius: '8px',
                }}
              >
                <p
                  style={{
                    margin: '0 0 4px 0',
                    fontSize: '10px',
                    color: '#777',
                    letterSpacing: '1px',
                    fontWeight: 600,
                    fontFamily: 'monospace, sans-serif',
                  }}
                >
                  ROLE ASSIGNED
                </p>
                <p style={{ margin: 0, fontSize: '13px', color: '#e6e6e6', fontWeight: 500 }}>
                  {formatDate(profile?.role_assigned_at || profile?.created_at)}
                </p>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  backgroundColor: '#070707',
                  border: '1px solid #181818',
                  borderRadius: '8px',
                }}
              >
                <p
                  style={{
                    margin: '0 0 4px 0',
                    fontSize: '10px',
                    color: '#777',
                    letterSpacing: '1px',
                    fontWeight: 600,
                    fontFamily: 'monospace, sans-serif',
                  }}
                >
                  TOTAL TENURE (SERVICE TIME)
                </p>
                <p style={{ margin: 0, fontSize: '14px', color: '#2ecc71', fontWeight: 600 }}>
                  {calculateTenure(profile?.created_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Right Card: Change Password (Requires Current Password) */}
          <div
            style={{
              backgroundColor: '#0d0d0d',
              border: '1px solid #1e1e1e',
              borderRadius: '12px',
              padding: '20px',
            }}
          >
            <h3
              style={{
                margin: '0 0 6px 0',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                color: '#e5e5e5',
                fontFamily: 'monospace, sans-serif',
              }}
            >
              CHANGE PASSWORD
            </h3>
            <p
              style={{
                margin: '0 0 16px 0',
                fontSize: '12px',
                color: '#7a7a7a',
                lineHeight: 1.5,
              }}
            >
              Verify your current password before setting a new one.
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
                  marginTop: '4px',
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
    </div>
  );
}
