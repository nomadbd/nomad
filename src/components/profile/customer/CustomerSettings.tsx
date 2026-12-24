import { useState, useEffect, useRef } from 'react';
import {
  isUserSubscribed,
  subscribeUserToPush,
  unsubscribeUserFromPush,
} from '@/utils/pushManager';
import ChangePasswordSheet from './ChangePasswordSheet';

interface CustomerSettingsProps {
  profile: any;
  newName: string;
  newEmail: string;
  currentPassword: string;
  setCurrentPassword: (val: string) => void;
  newPassword: string;
  setNewName: (val: string) => void;
  setNewEmail: (val: string) => void;
  setNewPassword: (val: string) => void;
  handleUpdate: () => void | Promise<void>;
  handleSignOut: () => void;
  setShowConfirm: (val: boolean) => void;
  onChangeView: (view: 'profile' | 'settings') => void;
  settingsFeedback?: { type: 'success' | 'error'; text: string } | null;
  clearSettingsFeedback?: () => void;
  fieldErrors?: {
    name?: string;
    email?: string;
    password?: string;
  };
  clearFieldError?: (field: 'name' | 'email' | 'password') => void;
  loading?: boolean;
}

const LoadingDots = ({ dotSize = '3.5px', gap = '3px' }: { dotSize?: string; gap?: string }) => (
  <span
    aria-label="Loading"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap,
      height: '10px',
    }}
  >
    <span
      style={{
        width: dotSize,
        height: dotSize,
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        animation: 'pushDotPulse 1s infinite ease-in-out',
        animationDelay: '0s',
      }}
    />
    <span
      style={{
        width: dotSize,
        height: dotSize,
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        animation: 'pushDotPulse 1s infinite ease-in-out',
        animationDelay: '0.18s',
      }}
    />
    <span
      style={{
        width: dotSize,
        height: dotSize,
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        animation: 'pushDotPulse 1s infinite ease-in-out',
        animationDelay: '0.36s',
      }}
    />
  </span>
);

export default function CustomerSettings({
  profile,
  newName,
  newEmail,
  currentPassword,
  setCurrentPassword,
  newPassword,
  setNewName,
  setNewEmail,
  setNewPassword,
  handleUpdate,
  handleSignOut,
  setShowConfirm,
  onChangeView,
  clearSettingsFeedback,
  fieldErrors = {},
  clearFieldError,
  loading = false,
}: CustomerSettingsProps) {
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushLoading, setPushLoading] = useState(true);
  const [pushStatus, setPushStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [localFieldErrors, setLocalFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});
  const [isPasswordSheetOpen, setIsPasswordSheetOpen] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    let rafId = 0;

    const update = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        if (headerRef.current) {
          headerRef.current.style.transform = `translateY(${vv.offsetTop}px)`;
        }

        const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        setKeyboardOffset(offset);
      });
    };

    update();

    vv.addEventListener('resize', update, { passive: true });
    vv.addEventListener('scroll', update, { passive: true });

    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);

  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  useEffect(() => {
    if (!pushStatus) return;
    const timer = window.setTimeout(() => setPushStatus(null), 3500);
    return () => window.clearTimeout(timer);
  }, [pushStatus]);

  useEffect(() => {
    if (!localFieldErrors.name && !localFieldErrors.email && !localFieldErrors.password) return;
    const timer = window.setTimeout(() => setLocalFieldErrors({}), 3500);
    return () => window.clearTimeout(timer);
  }, [localFieldErrors]);

  useEffect(() => {
    const activeField = (['name', 'email', 'password'] as const).find(
      (key) => Boolean(fieldErrors[key])
    );
    if (!activeField || !clearFieldError) return;
    const timer = window.setTimeout(() => clearFieldError(activeField), 3500);
    return () => window.clearTimeout(timer);
  }, [fieldErrors, clearFieldError]);

  useEffect(() => {
    let active = true;
    async function checkPushStatus() {
      try {
        const status = await isUserSubscribed();
        if (active) setPushEnabled(Boolean(status));
      } catch {
        if (active) setPushEnabled(false);
      } finally {
        if (active) setPushLoading(false);
      }
    }
    checkPushStatus();
    return () => {
      active = false;
    };
  }, []);

  if (!profile && !loading) {
    return null;
  }

  const handlePushToggle = async () => {
    if (pushLoading) return;
    setPushLoading(true);
    setPushStatus(null);

    try {
      if (pushEnabled) {
        const result: any = await unsubscribeUserFromPush();
        const isOk =
          typeof result === 'boolean' ? result : Boolean(result?.ok);
        if (isOk) {
          setPushEnabled(false);
          setPushStatus({
            type: 'error',
            text:
              (typeof result === 'object' && result?.message) ||
              'Push notifications disabled.',
          });
        } else {
          setPushStatus({
            type: 'error',
            text:
              (typeof result === 'object' && result?.message) ||
              'Failed to disable push notifications.',
          });
        }
      } else {
        const result: any = await subscribeUserToPush();
        const isOk =
          typeof result === 'boolean' ? result : Boolean(result?.ok);
        if (isOk) {
          setPushEnabled(true);
          setPushStatus({
            type: 'success',
            text:
              (typeof result === 'object' && result?.message) ||
              'Push notifications enabled.',
          });
        } else {
          setPushStatus({
            type: 'error',
            text:
              (typeof result === 'object' && result?.message) ||
              'Failed to enable push notifications.',
          });
        }
      }
    } catch (err: any) {
      setPushStatus({
        type: 'error',
        text: err?.message || 'Unexpected error updating notification preferences.',
      });
    } finally {
      setPushLoading(false);
    }
  };

  const isEmailChanging = Boolean(newEmail && newEmail !== profile?.email);
  const isDirty = Boolean(
    (newName && newName !== profile?.name) || isEmailChanging
  );

  const isPasswordDirty = currentPassword.length > 0 && newPassword.length > 0;

  const triggerSaveAction = async () => {
    if (isSaving || !isDirty) return;
    setLocalFieldErrors({});
    clearSettingsFeedback?.();

    const nextLocalErrors: { name?: string; email?: string; password?: string } = {};

    if (newName && newName.trim().length < 2) {
      nextLocalErrors.name = 'Name must be at least 2 characters long.';
    }

    if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      nextLocalErrors.email = 'Please enter a valid email address.';
    }

    if (isEmailChanging && !currentPassword) {
      nextLocalErrors.password = 'Current password is required to change email.';
    }

    if (Object.keys(nextLocalErrors).length > 0) {
      setLocalFieldErrors(nextLocalErrors);
      return;
    }

    setIsSaving(true);
    try {
      await Promise.resolve(handleUpdate());
    } finally {
      setIsSaving(false);
    }
  };

  const labelStyle = {
    fontSize: '10px',
    color: '#FFFFFF',
    letterSpacing: '1.5px',
    marginBottom: '4px',
    fontWeight: '500',
  };

  const baseInputStyle = {
    width: '100%',
    padding: '8px 0',
    background: 'transparent',
    border: 'none',
    borderBottom: '1px solid #282828',
    color: '#FFFFFF',
    outline: 'none',
    fontSize: '14px',
    transition: 'border-color 0.2s ease',
  };

  const getInputStyle = (hasError?: boolean, bottomMargin = '16px') => ({
    ...baseInputStyle,
    borderBottom: hasError ? '1px solid #F87171' : '1px solid #282828',
    marginBottom: hasError ? '6px' : bottomMargin,
  });

  const inlineErrorStyle = {
    color: '#F87171',
    fontSize: '11px',
    margin: '0 0 16px 0',
    letterSpacing: '0.4px',
    lineHeight: '1.4',
  };

  const navButtonStyle = {
    background: 'transparent',
    border: 'none',
    color: '#FFFFFF',
    cursor: 'pointer',
    fontSize: '12px',
    letterSpacing: '1px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    textAlign: 'left' as const,
    padding: '12px 0',
  };

  const actionButtonStyle = {
    background: 'transparent',
    border: 'none',
    color: '#FFFFFF',
    cursor: 'pointer',
    fontSize: '11px',
    letterSpacing: '1.5px',
    textTransform: 'uppercase' as const,
    display: 'block',
    width: '100%',
    textAlign: 'left' as const,
    fontWeight: '500',
    marginTop: '10px',
  };

  const openPasswordSheet = () => {
    clearFieldError?.('password');
    setIsPasswordSheetOpen(true);
  };

  const closePasswordSheet = () => {
    setIsPasswordSheetOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    clearFieldError?.('password');
  };

  const handlePasswordUpdate = async () => {
    if (!isPasswordDirty) return;
    await Promise.resolve(handleUpdate());
  };

  const showSaveButton = Boolean(profile) && (isDirty || isSaving);
  const nameError = localFieldErrors.name || fieldErrors.name;
  const emailError = localFieldErrors.email || fieldErrors.email;
  const passwordError = localFieldErrors.password || fieldErrors.password;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: loading ? 'transparent' : '#000000',
        zIndex: 999,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <style>{`
        @keyframes pushDotPulse {
          0%, 80%, 100% {
            transform: translateY(0);
            opacity: 0.35;
          }
          40% {
            transform: translateY(-2.5px);
            opacity: 1;
          }
        }
      `}</style>

      <div
        ref={headerRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          zIndex: 1000,
          backgroundColor: '#000000',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1A1A1A',
          boxSizing: 'border-box',
          transform: 'translateY(0)',
          willChange: 'transform',
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          backfaceVisibility: 'hidden',
        }}
      >
        <h2
          style={{
            fontWeight: '600',
            letterSpacing: '3px',
            fontSize: '15px',
            color: '#FFFFFF',
            margin: 0,
          }}
        >
          SETTINGS
        </h2>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={triggerSaveAction}
            disabled={!isDirty || isSaving}
            style={{
              background: isSaving ? '#E5E5E5' : '#FFFFFF',
              color: '#000000',
              border: '1px solid #FFFFFF',
              minWidth: '64px',
              height: '26px',
              padding: '0 14px',
              borderRadius: '16px',
              fontSize: '10px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: isSaving ? 'wait' : isDirty ? 'pointer' : 'default',
              opacity: showSaveButton ? 1 : 0,
              pointerEvents: showSaveButton ? 'auto' : 'none',
              transition: 'opacity 0.25s ease, background 0.15s ease',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          >
            {isSaving ? <LoadingDots dotSize="3px" gap="2.5px" /> : 'SAVE'}
          </button>

          <svg
            onClick={() => onChangeView('profile')}
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            cursor="pointer"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          paddingTop: 'calc(80px + env(safe-area-inset-top))',
          paddingLeft: '20px',
          paddingRight: '20px',
          paddingBottom: '40px',
          WebkitOverflowScrolling: 'touch',
          visibility: loading ? 'hidden' : 'visible',
          pointerEvents: loading ? 'none' : 'auto',
        }}
      >
        <p style={labelStyle}>NAME</p>
        <input
          placeholder={profile?.name || 'Full Name'}
          value={newName}
          onChange={(e) => {
            setNewName(e.target.value);
            clearFieldError?.('name');
            clearSettingsFeedback?.();
            setLocalFieldErrors((prev) => ({ ...prev, name: undefined }));
          }}
          style={getInputStyle(Boolean(nameError))}
        />
        {nameError && <p style={inlineErrorStyle}>{nameError}</p>}

        <p style={labelStyle}>EMAIL ADDRESS</p>
        <input
          placeholder={profile?.email || 'Email Address'}
          value={newEmail}
          onChange={(e) => {
            setNewEmail(e.target.value);
            clearFieldError?.('email');
            clearSettingsFeedback?.();
            setLocalFieldErrors((prev) => ({ ...prev, email: undefined }));
          }}
          style={getInputStyle(Boolean(emailError))}
        />
        {emailError && <p style={inlineErrorStyle}>{emailError}</p>}

        {isEmailChanging && (
          <>
            <p style={labelStyle}>CURRENT PASSWORD</p>
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                clearFieldError?.('password');
                clearSettingsFeedback?.();
                setLocalFieldErrors((prev) => ({ ...prev, password: undefined }));
              }}
              style={getInputStyle(Boolean(passwordError))}
            />
            {passwordError && <p style={inlineErrorStyle}>{passwordError}</p>}
          </>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '12px 0',
            marginBottom: pushStatus ? '4px' : '16px',
            borderBottom: '1px solid #282828',
          }}
        >
          <span style={{ ...labelStyle, marginBottom: 0 }}>
            PUSH NOTIFICATIONS
          </span>

          <button
            type="button"
            role="switch"
            aria-checked={pushEnabled}
            aria-label="Push notifications"
            disabled={pushLoading}
            onClick={handlePushToggle}
            style={{
              position: 'relative',
              width: '44px',
              height: '24px',
              padding: '2px',
              borderRadius: '999px',
              border: pushEnabled
                ? '1px solid #22C55E'
                : '1px solid #333333',
              backgroundColor: pushEnabled ? '#22C55E' : '#141414',
              cursor: pushLoading ? 'wait' : 'pointer',
              transition:
                'background-color 0.2s ease, border-color 0.2s ease',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: pushEnabled ? 'flex-end' : 'flex-start',
              flexShrink: 0,
              boxSizing: 'border-box',
              opacity: pushLoading ? 0.7 : 1,
            }}
          >
            {pushLoading ? (
              <span
                style={{
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'center',
                  color: pushEnabled ? '#000000' : '#FFFFFF',
                }}
              >
                <LoadingDots dotSize="3px" gap="2px" />
              </span>
            ) : (
              <span
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  backgroundColor: pushEnabled ? '#000000' : 'transparent',
                  border: pushEnabled
                    ? '1px solid #000000'
                    : '1px solid #555555',
                  transition: 'all 0.2s ease',
                  display: 'block',
                  boxSizing: 'border-box',
                }}
              />
            )}
          </button>
        </div>

        {pushStatus && (
          <p
            style={{
              ...inlineErrorStyle,
              color: pushStatus.type === 'success' ? '#4ADE80' : '#F87171',
            }}
          >
            {pushStatus.text}
          </p>
        )}

        <div
          style={{
            borderTop: 'none',
            paddingTop: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <button type="button" onClick={openPasswordSheet} style={navButtonStyle}>
            <span>CHANGE PASSWORD</span>
            <span style={{ fontSize: '14px', color: '#888888' }}>›</span>
          </button>

          <button onClick={handleSignOut} style={navButtonStyle}>
            <span>SIGN OUT</span>
          </button>
          <button onClick={() => setShowConfirm(true)} style={actionButtonStyle}>
            DELETE ACCOUNT
          </button>
        </div>
      </div>

      <ChangePasswordSheet
        isOpen={isPasswordSheetOpen}
        keyboardOffset={keyboardOffset}
        currentPassword={currentPassword}
        newPassword={newPassword}
        isPasswordDirty={isPasswordDirty}
        passwordError={fieldErrors.password}
        onClose={closePasswordSheet}
        onCurrentPasswordChange={(val) => {
          setCurrentPassword(val);
          clearFieldError?.('password');
        }}
        onNewPasswordChange={(val) => {
          setNewPassword(val);
          clearFieldError?.('password');
        }}
        onSubmit={handlePasswordUpdate}
        labelStyle={labelStyle}
        getInputStyle={getInputStyle}
        inlineErrorStyle={inlineErrorStyle}
      />
    </div>
  );
}

>
