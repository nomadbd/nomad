import { useState, useEffect, useRef } from 'react';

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
  const [isSaving, setIsSaving] = useState(false);
  const [localFieldErrors, setLocalFieldErrors] = useState<{ name?: string; email?: string }>({});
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
    if (!localFieldErrors.name && !localFieldErrors.email) return;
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

  if (!profile && !loading) {
    return null;
  }

  const isDirty = Boolean(
    (newName && newName !== profile?.name) ||
    (newEmail && newEmail !== profile?.email)
  );

  const isPasswordDirty = currentPassword.length > 0 && newPassword.length > 0;

  const triggerSaveAction = async () => {
    if (isSaving || !isDirty) return;
    setLocalFieldErrors({});
    clearSettingsFeedback?.();

    const nextLocalErrors: { name?: string; email?: string } = {};

    if (newName && newName.trim().length < 2) {
      nextLocalErrors.name = 'Name must be at least 2 characters long.';
    }

    if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      nextLocalErrors.email = 'Please enter a valid email address.';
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

      <div
        onClick={closePasswordSheet}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          zIndex: 1100,
          opacity: isPasswordSheetOpen ? 1 : 0,
          pointerEvents: isPasswordSheetOpen ? 'auto' : 'none',
          transition: 'opacity 0.3s ease',
        }}
      />

      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: keyboardOffset,
          zIndex: 1101,
          backgroundColor: '#111111',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '85vh',
          transform: isPasswordSheetOpen ? 'translateY(0)' : 'translateY(110%)',
          transition: 'transform 0.35s cubic-bezier(0.32, 0.72, 0, 1), bottom 0.25s ease',
          willChange: 'transform, bottom',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.5)',
        }}
      >
        <div
          style={{
            width: '40px',
            height: '4px',
            backgroundColor: '#333333',
            borderRadius: '2px',
            margin: '12px auto 8px',
            flexShrink: 0,
          }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 20px 16px',
            flexShrink: 0,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: '15px',
              fontWeight: '600',
              letterSpacing: '1.5px',
              color: '#FFFFFF',
            }}
          >
            CHANGE PASSWORD
          </h3>
          <button
            onClick={closePasswordSheet}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#888888',
              fontSize: '22px',
              cursor: 'pointer',
              padding: '4px 8px',
              lineHeight: 1,
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            padding: '0 20px',
            overflowY: 'auto',
            flex: 1,
          }}
        >
          <p style={labelStyle}>CURRENT PASSWORD</p>
          <input
            type="password"
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              clearFieldError?.('password');
            }}
            style={getInputStyle(Boolean(fieldErrors.password), '20px')}
          />

          <p style={labelStyle}>NEW PASSWORD</p>
          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              clearFieldError?.('password');
            }}
            style={getInputStyle(Boolean(fieldErrors.password), '8px')}
          />
          {fieldErrors.password && (
            <p style={{ ...inlineErrorStyle, marginBottom: '8px' }}>{fieldErrors.password}</p>
          )}
        </div>

        <div
          style={{
            padding: '16px 20px',
            paddingBottom: 'max(20px, env(safe-area-inset-bottom))',
            flexShrink: 0,
            borderTop: '1px solid #1A1A1A',
          }}
        >
          <button
            onClick={handlePasswordUpdate}
            disabled={!isPasswordDirty}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '12px',
              border: 'none',
              background: isPasswordDirty ? '#FFFFFF' : '#222222',
              color: isPasswordDirty ? '#000000' : '#666666',
              fontSize: '13px',
              fontWeight: '700',
              letterSpacing: '1.5px',
              cursor: isPasswordDirty ? 'pointer' : 'default',
              transition: 'all 0.2s ease',
            }}
          >
            UPDATE PASSWORD
          </button>
        </div>
      </div>
    </div>
  );
}
