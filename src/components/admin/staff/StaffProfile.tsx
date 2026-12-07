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
  const [isPasswordExpanded, setIsPasswordExpanded] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [updatedSuccess, setUpdatedSuccess] = useState(false);
  const [dotCount, setDotCount] = useState(1);
  const [imgError, setImgError] = useState(false);
  const [inlineMessage, setInlineMessage] = useState<{
    text: string;
    type: 'success' | 'error' | 'warn';
  } | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [profile?.avatar_url, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setIsPasswordExpanded(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setInlineMessage(null);
      setUpdatedSuccess(false);
      setLoading(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!loading) {
      setDotCount(1);
      return;
    }
    const interval = setInterval(() => {
      setDotCount((prev) => (prev >= 3 ? 1 : prev + 1));
    }, 360);
    return () => clearInterval(interval);
  }, [loading]);

  if (!isOpen) return null;

  const setFeedback = (
    text: string,
    type: 'success' | 'error' | 'warn'
  ) => {
    setInlineMessage({ text, type });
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

  const resetPasswordFormState = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setInlineMessage(null);
    setUpdatedSuccess(false);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setUpdatedSuccess(false);

    if (!currentPassword) {
      setFeedback('Please enter your current password first.', 'warn');
      return;
    }

    if (!newPassword) {
      setFeedback('Please enter a new password.', 'warn');
      return;
    }

    if (newPassword.length < 6) {
      setFeedback('New password must be at least 6 characters.', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedback('New password and confirmation do not match.', 'error');
      return;
    }

    const emailToVerify = profile?.email;
    if (!emailToVerify) {
      setFeedback('Account email not found for verification.', 'error');
      return;
    }

    setInlineMessage(null);
    setLoading(true);

    try {
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: emailToVerify,
        password: currentPassword,
      });

      if (reauthError) {
        setFeedback('Current password is incorrect.', 'error');
        setLoading(false);
        return;
      }

      const { error: passError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (passError) throw passError;

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setUpdatedSuccess(true);
      setFeedback('Password updated successfully.', 'success');

      setTimeout(() => {
        setUpdatedSuccess(false);
        setInlineMessage(null);
        setIsPasswordExpanded(false);
      }, 1500);
    } catch (err: any) {
      setFeedback(err?.message || 'Failed to update password.', 'error');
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

  const feedbackColor =
    inlineMessage?.type === 'success'
      ? '#2ecc71'
      : inlineMessage?.type === 'warn'
      ? '#ffbb00'
      : '#ff5c5c';

  const underlineInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px 0',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '1px solid #262626',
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

  const buttonLabel = loading
    ? '.'.repeat(dotCount)
    : updatedSuccess
    ? 'Updated'
    : 'Update Password';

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
            lineHeight: '20px',
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            color: '#ffffff',
            fontFamily: 'monospace, sans-serif',
            whiteSpace: 'nowrap',
          }}
        >
          STAFF PROFILE
        </span>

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

      {/* Main Unlined Sheet Content */}
      <div
        style={{
          maxWidth: '540px',
          margin: '0 auto',
          padding: '28px 20px 64px 20px',
          boxSizing: 'border-box',
        }}
      >
        {/* Avatar on Left, Name & Designation on Right */}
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
            marginBottom: '38px',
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

        {/* Boxless / Cardless Actions: Smooth Expandable Change Password + Sign Out */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '22px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setIsPasswordExpanded((prev) => {
                  const next = !prev;
                  if (!next) {
                    resetPasswordFormState();
                  }
                  return next;
                });
              }}
              style={{
                padding: 0,
                backgroundColor: 'transparent',
                border: 'none',
                color: '#e5e5e5',
                fontSize: '13px',
                fontWeight: 600,
                letterSpacing: '0.2px',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              Change Password
            </button>

            {/* Smooth Expandable Wrapper */}
            <div
              style={{
                width: '100%',
                display: 'grid',
                gridTemplateRows: isPasswordExpanded ? '1fr' : '0fr',
                opacity: isPasswordExpanded ? 1 : 0,
                marginTop: isPasswordExpanded ? '14px' : '0px',
                transition:
                  'grid-template-rows 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease, margin-top 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <div style={{ overflow: 'hidden' }}>
                <form
                  onSubmit={handlePasswordUpdate}
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    paddingBottom: '4px',
                  }}
                >
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (inlineMessage) setInlineMessage(null);
                    }}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    style={underlineInputStyle}
                  />

                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (inlineMessage) setInlineMessage(null);
                    }}
                    placeholder="Enter new password (min 6 chars)"
                    autoComplete="new-password"
                    style={underlineInputStyle}
                  />

                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (inlineMessage) setInlineMessage(null);
                    }}
                    placeholder="Confirm your new password"
                    autoComplete="new-password"
                    style={underlineInputStyle}
                  />

                  {/* Inline Feedback Right Near Input Section */}
                  {inlineMessage && (
                    <p
                      style={{
                        margin: '2px 0 0 0',
                        fontSize: '12px',
                        lineHeight: 1.45,
                        color: feedbackColor,
                        fontWeight: 500,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {inlineMessage.text}
                    </p>
                  )}

                  <div
                    style={{
                      marginTop: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        minWidth: '156px',
                        height: '38px',
                        padding: '0 22px',
                        backgroundColor: updatedSuccess ? '#1a2e22' : '#ffffff',
                        color: updatedSuccess ? '#2ecc71' : '#000000',
                        border: 'none',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 700,
                        letterSpacing: '0.4px',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        whiteSpace: 'nowrap',
                        boxSizing: 'border-box',
                        transition: 'background-color 0.2s ease, color 0.2s ease',
                      }}
                    >
                      {buttonLabel}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPasswordExpanded(false);
                        resetPasswordFormState();
                      }}
                      style={{
                        height: '38px',
                        padding: '0 10px',
                        backgroundColor: 'transparent',
                        border: 'none',
                        color: '#777777',
                        fontSize: '12px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Sign Out (Boxless / Cardless) */}
          <button
            type="button"
            onClick={handleSignOut}
            style={{
              padding: 0,
              backgroundColor: 'transparent',
              border: 'none',
              color: '#ff5c5c',
              fontSize: '13px',
              fontWeight: 600,
              letterSpacing: '0.2px',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
