import { useState, useEffect, useRef, RefObject } from 'react';
import {
  isUserSubscribed,
  subscribeUserToPush,
  unsubscribeUserFromPush,
} from '@/utils/pushManager';
import { isReservedSlug } from '@/reservedSlugs';
import PartnerAvatarSheet from './PartnerAvatarSheet';
import PartnerChangePasswordSheet from './PartnerChangePasswordSheet';

interface AffiliatePartnerSettingsProps {
  profile: any;
  avatarUrl: string | null;
  uploadingAvatar: boolean;
  avatarFeedback?: { type: 'success' | 'error'; text: string } | null;
  clearAvatarFeedback?: () => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  newName: string;
  newEmail: string;
  currentPassword: string;
  setCurrentPassword: (val: string) => void;
  newPassword: string;
  currentSlug?: string;
  newSlug: string;
  setNewSlug: (val: string) => void;
  checkingSlug?: boolean;
  isSlugTaken?: boolean;
  slugCheckError?: boolean;
  payoutMethod: string;
  setPayoutMethod: (val: string) => void;
  currentPayoutDetails?: string;
  newPayoutNumber: string;
  setNewPayoutNumber: (val: string) => void;
  setNewName: (val: string) => void;
  setNewEmail: (val: string) => void;
  setNewPassword: (val: string) => void;
  getInitials: (name?: string, email?: string) => string;
  handleDeleteAvatar: () => void;
  handleUpdate: () => void | Promise<void>;
  handleSignOut: () => void;
  setShowConfirm: (val: boolean) => void;
  onChangeView: (view: 'profile' | 'settings') => void;
  settingsFeedback?: { type: 'success' | 'error'; text: string } | null;
  clearSettingsFeedback?: () => void;
  fieldErrors?: {
    name?: string;
    email?: string;
    slug?: string;
    payoutNumber?: string;
    password?: string;
  };
  clearFieldError?: (
    field: 'name' | 'email' | 'slug' | 'payoutNumber' | 'password'
  ) => void;
  loading?: boolean;
}

const LoadingDots = ({
  dotSize = '3.5px',
  gap = '3px',
}: {
  dotSize?: string;
  gap?: string;
}) => (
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

function cleanSlugEdges(slug: string): string {
  return slug
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AffiliatePartnerSettings({
  profile,
  avatarUrl,
  uploadingAvatar,
  avatarFeedback,
  clearAvatarFeedback,
  fileInputRef,
  newName,
  newEmail,
  currentPassword,
  setCurrentPassword,
  newPassword,
  currentSlug = '',
  newSlug,
  setNewSlug,
  checkingSlug = false,
  isSlugTaken = false,
  slugCheckError = false,
  payoutMethod,
  setPayoutMethod,
  currentPayoutDetails = '',
  newPayoutNumber,
  setNewPayoutNumber,
  setNewName,
  setNewEmail,
  setNewPassword,
  getInitials,
  handleDeleteAvatar,
  handleUpdate,
  handleSignOut,
  setShowConfirm,
  onChangeView,
  clearSettingsFeedback,
  fieldErrors = {},
  clearFieldError,
  loading = false,
}: AffiliatePartnerSettingsProps) {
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
    slug?: string;
    password?: string;
  }>({});

  const [isAvatarSheetOpen, setIsAvatarSheetOpen] = useState(false);
  const [isPasswordSheetOpen, setIsPasswordSheetOpen] = useState(false);
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [viewportBox, setViewportBox] = useState<{
    top: number;
    height: number;
  }>(() => ({
    top: 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
  }));

  const headerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    let rafId = 0;

    const update = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      rafId = requestAnimationFrame(() => {
        const nextTop = Math.max(0, vv.offsetTop);
        const nextHeight = vv.height;
        const offset = Math.max(
          0,
          window.innerHeight - vv.height - vv.offsetTop
        );

        setViewportBox((prev) =>
          prev.top === nextTop && prev.height === nextHeight
            ? prev
            : { top: nextTop, height: nextHeight }
        );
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
    const originalBodyOverflow = document.body.style.overflow;
    const originalHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalBodyOverflow;
      document.documentElement.style.overflow = originalHtmlOverflow;
    };
  }, []);

  useEffect(() => {
    if (!avatarFeedback || !clearAvatarFeedback) return;
    const timer = window.setTimeout(() => clearAvatarFeedback(), 3500);
    return () => window.clearTimeout(timer);
  }, [avatarFeedback, clearAvatarFeedback]);

  useEffect(() => {
    if (!pushStatus) return;
    const timer = window.setTimeout(() => setPushStatus(null), 3500);
    return () => window.clearTimeout(timer);
  }, [pushStatus]);

  useEffect(() => {
    if (
      !localFieldErrors.name &&
      !localFieldErrors.email &&
      !localFieldErrors.password
    ) {
      return;
    }
    const timer = window.setTimeout(
      () =>
        setLocalFieldErrors((prev) => ({
          ...prev,
          name: undefined,
          email: undefined,
          password: undefined,
        })),
      3500
    );
    return () => window.clearTimeout(timer);
  }, [localFieldErrors.name, localFieldErrors.email, localFieldErrors.password]);

  useEffect(() => {
    const activeField = (
      ['name', 'email', 'payoutNumber', 'password'] as const
    ).find((key) => Boolean(fieldErrors[key]));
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

  const cleanPayoutNumber = (details?: string) => {
    if (!details) return '';
    return details.includes(':') ? details.split(':')[1].trim() : details;
  };

  const normalizedNewSlug = newSlug ? cleanSlugEdges(newSlug) : '';
  const normalizedCurrentSlug = currentSlug ? cleanSlugEdges(currentSlug) : '';
  const hasSlugChange = Boolean(
    newSlug && normalizedNewSlug !== normalizedCurrentSlug
  );
  const isEmailChanging = Boolean(newEmail && newEmail !== profile?.email);

  const isDirty = Boolean(
    (newName && newName !== profile?.name) ||
      isEmailChanging ||
      hasSlugChange ||
      (newPayoutNumber &&
        newPayoutNumber !== cleanPayoutNumber(currentPayoutDetails))
  );

  const isPasswordDirty = currentPassword.length > 0 && newPassword.length > 0;

  const slugError =
    localFieldErrors.slug ||
    fieldErrors.slug ||
    (newSlug && isReservedSlug(normalizedNewSlug)
      ? 'This name is reserved by system. Please choose another.'
      : newSlug && normalizedNewSlug.length < 3
        ? 'Slug must be at least 3 characters long.'
        : newSlug && normalizedNewSlug.length > 20
          ? 'Slug must be 20 characters or fewer.'
          : hasSlugChange && slugCheckError
            ? 'Unable to verify slug availability right now. Please try again.'
            : hasSlugChange && isSlugTaken
              ? 'This URL slug is already taken.'
              : undefined);

  const slugBlocksSave = Boolean(
    hasSlugChange &&
      (checkingSlug || isSlugTaken || slugCheckError || Boolean(slugError))
  );
  const canSave = isDirty && !slugBlocksSave && !isSaving;
  const showSaveButton = Boolean(profile) && (canSave || isSaving);

  const triggerSaveAction = async () => {
    if (!canSave) return;
    setLocalFieldErrors({});
    clearSettingsFeedback?.();

    const nextLocalErrors: {
      name?: string;
      email?: string;
      slug?: string;
      password?: string;
    } = {};

    if (newName && newName.trim().length < 2) {
      nextLocalErrors.name = 'Name must be at least 2 characters long.';
    }

    if (newEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      nextLocalErrors.email = 'Please enter a valid email address.';
    }

    if (isEmailChanging && !currentPassword) {
      nextLocalErrors.password = 'Current password is required to change email.';
    }

    if (newSlug) {
      if (isReservedSlug(normalizedNewSlug)) {
        nextLocalErrors.slug =
          'This name is reserved by system. Please choose another.';
      } else if (normalizedNewSlug.length < 3) {
        nextLocalErrors.slug = 'Slug must be at least 3 characters long.';
      } else if (normalizedNewSlug.length > 20) {
        nextLocalErrors.slug = 'Slug must be 20 characters or fewer.';
      } else if (hasSlugChange && slugCheckError) {
        nextLocalErrors.slug =
          'Unable to verify slug availability right now. Please try again.';
      } else if (hasSlugChange && isSlugTaken) {
        nextLocalErrors.slug = 'This URL slug is already taken.';
      }
    }

    if (Object.keys(nextLocalErrors).length > 0) {
      setLocalFieldErrors(nextLocalErrors);
      return;
    }

    if (newSlug && normalizedNewSlug !== newSlug) {
      setNewSlug(normalizedNewSlug);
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
    scrollMarginTop: '84px',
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
    color: '#F87171',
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

  const payoutOptions = ['bKash', 'Nagad', 'Rocket', 'Card'];
  const activeSlug = normalizedNewSlug || currentSlug || 'slug';

  const openAvatarSheet = () => {
    if (uploadingAvatar) return;
    clearAvatarFeedback?.();
    setIsAvatarSheetOpen(true);
  };

  const closeAvatarSheet = () => {
    setIsAvatarSheetOpen(false);
  };

  const handleChangeAvatarClick = () => {
    closeAvatarSheet();
    fileInputRef.current?.click();
  };

  const handleRemoveAvatarClick = () => {
    closeAvatarSheet();
    handleDeleteAvatar();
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

  const nameError = localFieldErrors.name || fieldErrors.name;
  const emailError = localFieldErrors.email || fieldErrors.email;
  const passwordError = localFieldErrors.password || fieldErrors.password;

  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        top: `${viewportBox.top}px`,
        height: viewportBox.height > 0 ? `${viewportBox.height}px` : '100dvh',
        backgroundColor: loading ? 'transparent' : '#000000',
        zIndex: 999,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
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
          position: 'relative',
          width: '100%',
          zIndex: 1000,
          backgroundColor: '#000000',
          padding: '12px 20px',
          paddingTop: 'max(12px, env(safe-area-inset-top))',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #1A1A1A',
          boxSizing: 'border-box',
          flexShrink: 0,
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
            disabled={!canSave}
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
              cursor: isSaving ? 'wait' : canSave ? 'pointer' : 'default',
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
        ref={scrollRef}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          paddingTop: '24px',
          paddingLeft: '20px',
          paddingRight: '20px',
          paddingBottom: 'calc(40px + env(safe-area-inset-bottom))',
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: 'contain',
          visibility: loading ? 'hidden' : 'visible',
          pointerEvents: loading ? 'none' : 'auto',
        }}
      >
        <div
          style={{
            marginBottom: '24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={openAvatarSheet}
            aria-label="Profile picture options"
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              backgroundColor: '#111111',
              border: '1px solid #333333',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '600',
              color: '#FFFFFF',
              padding: 0,
              cursor: uploadingAvatar ? 'wait' : 'pointer',
              opacity: uploadingAvatar ? 0.7 : 1,
              flexShrink: 0,
            }}
          >
            {uploadingAvatar ? (
              <LoadingDots dotSize="4px" gap="3.5px" />
            ) : avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Avatar"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span style={{ fontSize: '20px', fontWeight: '500' }}>
                {getInitials(profile?.name, profile?.email)}
              </span>
            )}
          </button>

          {avatarFeedback && (
            <p
              style={{
                margin: '8px 0 0 0',
                fontSize: '11px',
                color:
                  avatarFeedback.type === 'success' ? '#4ADE80' : '#F87171',
                letterSpacing: '0.4px',
                textAlign: 'center',
              }}
            >
              {avatarFeedback.text}
            </p>
          )}
        </div>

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
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <p style={labelStyle}>STORE SLUG</p>
          <span style={{ fontSize: '10px', color: '#888888', marginBottom: '4px' }}>
            /{activeSlug}
          </span>
        </div>
        <input
          placeholder={currentSlug || 'slug-name'}
          value={newSlug}
          onChange={(e) => {
            const formattedSlug = e.target.value
              .toLowerCase()
              .replace(/\s+/g, '-')
              .replace(/[^a-z0-9-]/g, '')
              .replace(/-{2,}/g, '-');
            setNewSlug(formattedSlug);
            clearFieldError?.('slug');
            clearSettingsFeedback?.();
            setLocalFieldErrors((prev) => ({ ...prev, slug: undefined }));
          }}
          style={getInputStyle(Boolean(slugError))}
        />

        {checkingSlug && hasSlugChange && !slugError && (
          <p style={{ ...inlineErrorStyle, color: '#9CA3AF' }}>
            Checking slug availability...
          </p>
        )}
        {slugError && (
          <p style={{ ...inlineErrorStyle, color: slugCheckError ? '#FBBF24' : '#F87171' }}>
            {slugError}
          </p>
        )}

        <p style={labelStyle}>DEFAULT PAYOUT METHOD</p>
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '6px',
            marginBottom: '16px',
            scrollbarWidth: 'none',
          }}
        >
          {payoutOptions.map((option) => {
            const isSelected =
              Boolean(payoutMethod) &&
              (payoutMethod === option || payoutMethod.startsWith(option));
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setPayoutMethod(option);
                  clearSettingsFeedback?.();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '20px',
                  background: isSelected ? '#1A1A1A' : 'transparent',
                  color: '#FFFFFF',
                  border: isSelected ? '1px solid #FFFFFF' : '1px solid #222222',
                  fontSize: '11px',
                  fontWeight: isSelected ? '500' : '400',
                  letterSpacing: '1px',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  opacity: isSelected ? 1 : 0.6,
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: '5px',
                    height: '5px',
                    borderRadius: '50%',
                    background: isSelected ? '#FFFFFF' : 'transparent',
                    border: isSelected ? '1px solid #FFFFFF' : '1px solid #666666',
                  }}
                />
                {option}
              </button>
            );
          })}
        </div>

        <p style={labelStyle}>PAYOUT NUMBER</p>
        <input
          placeholder={cleanPayoutNumber(currentPayoutDetails) || '017XXXXXXXX'}
          value={newPayoutNumber}
          onChange={(e) => {
            setNewPayoutNumber(e.target.value);
            clearFieldError?.('payoutNumber');
            clearSettingsFeedback?.();
          }}
          style={getInputStyle(Boolean(fieldErrors.payoutNumber))}
        />
        {fieldErrors.payoutNumber && (
          <p style={inlineErrorStyle}>{fieldErrors.payoutNumber}</p>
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
                ? '1px solid #FFFFFF'
                : '1px solid #333333',
              backgroundColor: pushEnabled ? '#FFFFFF' : '#141414',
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
              color: pushStatus.type === 'success' ? '#FFFFFF' : '#F87171',
            }}
          >
            {pushStatus.text}
          </p>
        )}

        <div
          style={{
            borderTop: '1px solid #1C1C1E',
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

          <button type="button" onClick={handleSignOut} style={navButtonStyle}>
            <span>SIGN OUT</span>
          </button>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            style={actionButtonStyle}
          >
            DELETE ACCOUNT
          </button>
        </div>
      </div>

      <PartnerAvatarSheet
        isOpen={isAvatarSheetOpen}
        avatarUrl={avatarUrl}
        onClose={closeAvatarSheet}
        onChangeAvatar={handleChangeAvatarClick}
        onRemoveAvatar={handleRemoveAvatarClick}
      />

      <PartnerChangePasswordSheet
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
