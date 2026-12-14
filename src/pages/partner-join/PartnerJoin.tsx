import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import {
  verifyAndLockInviteDevice,
  InviteBlockReason,
} from '@/utils/inviteDeviceGuard';
import { PartnerJoinProps } from './types';
import { HeroHeader } from './HeroHeader';
import { BenefitCards } from './BenefitCards';
import { ExpiredNotice } from './ExpiredNotice';
import { JoinSheet } from './JoinSheet';
import PartnerProfileForm, {
  PartnerProfileSubmitPayload,
} from './PartnerProfileForm';

const INVITE_RETURN_STORAGE_KEY = 'nomad_invite_return_to';

const toTitleCase = (str: string) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

function getJoinBlockMessage(reason: InviteBlockReason | null): string {
  switch (reason) {
    case 'BLOCKED_BY_ADMIN':
      return 'THIS INVITATION LINK HAS BEEN BLOCKED BY ADMIN.';
    case 'EXPIRED':
      return 'THIS INVITATION LINK HAS EXPIRED.';
    case 'ALREADY_USED':
      return 'THIS INVITATION LINK HAS ALREADY BEEN USED.';
    case 'OTHER_DEVICE_BLOCKED':
      return 'THIS INVITATION LINK IS LOCKED TO ANOTHER DEVICE AND CANNOT BE FORWARDED.';
    case 'INVALID_INVITE':
    default:
      return 'INVALID OR UNAVAILABLE INVITATION LINK.';
  }
}

export default function PartnerJoin({ initialInviteData }: PartnerJoinProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [inviteData, setInviteData] = useState<any>(initialInviteData);
  const [isExpired, setIsExpired] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [guardLoading, setGuardLoading] = useState(true);
  const [guardAllowed, setGuardAllowed] = useState(false);
  const [blockReason, setBlockReason] = useState<InviteBlockReason | null>(null);

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reissueMsg, setReissueMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reissueSubmitted, setReissueSubmitted] = useState(false);

  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [accountFound, setAccountFound] = useState<boolean | null>(null);

  const [isPageMounted, setIsPageMounted] = useState(false);

  const [isJoinSheetOpen, setIsJoinSheetOpen] = useState(false);
  const [isJoinSheetAnimating, setIsJoinSheetAnimating] = useState(false);

  const [viewportStyle, setViewportStyle] = useState<React.CSSProperties>({});

  const rawDisplayName =
    inviteData?.display_name || inviteData?.full_name || 'PARTNER';
  const headerDisplayName = rawDisplayName.toUpperCase();
  const defaultTitleName = toTitleCase(rawDisplayName);

  const defaultEmail = (
    inviteData?.email ||
    (inviteData?.recipient_identifier &&
    inviteData?.recipient_identifier.includes('@')
      ? inviteData.recipient_identifier
      : '')
  ).toLowerCase();

  const commissionRate = inviteData?.commission_rate ?? 15;
  const discountPercent = inviteData?.discount_percent ?? 10;

  const isProfileStepRequired =
    Boolean(inviteData) &&
    !inviteData?.is_registered &&
    (inviteData?.status === 'profile_pending' ||
      inviteData?.status === 'claimed');

  useEffect(() => {
    setInviteData(initialInviteData);
  }, [initialInviteData]);

  useEffect(() => {
    let active = true;

    const runInitialDeviceGuard = async () => {
      setGuardLoading(true);

      const tokenToCheck = inviteData?.token || initialInviteData?.token;
      const res = await verifyAndLockInviteDevice(tokenToCheck);

      if (!active) return;

      if (res.invite) {
        setInviteData((prev: any) => ({ ...prev, ...res.invite }));
      }
      setGuardAllowed(res.allowed);
      setBlockReason(res.reason || null);
      setGuardLoading(false);
    };

    runInitialDeviceGuard();

    return () => {
      active = false;
    };
  }, [inviteData?.token, initialInviteData?.token]);

  useEffect(() => {
    try {
      sessionStorage.removeItem(INVITE_RETURN_STORAGE_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    if (guardLoading) {
      setIsPageMounted(false);
      return;
    }

    const frame = requestAnimationFrame(() => {
      setIsPageMounted(true);
    });

    return () => cancelAnimationFrame(frame);
  }, [guardLoading, isProfileStepRequired, isExpired, guardAllowed]);

  const handleOpenPolicyRoute = (
    slug: 'terms-and-conditions' | 'privacy-policy'
  ) => {
    try {
      sessionStorage.setItem(
        INVITE_RETURN_STORAGE_KEY,
        `${location.pathname}${location.search}`
      );
    } catch {}
    navigate(`/policy/${slug}`);
  };

  const handleProfileSubmitted = ({
    preferredSlug,
    fullName: submittedName,
    email: submittedEmail,
    phone: submittedPhone,
  }: PartnerProfileSubmitPayload) => {
    setIsPageMounted(false);
    setInviteData((prev: any) => ({
      ...prev,
      status: 'invite_ready',
      assigned_slug: preferredSlug || prev?.assigned_slug,
      full_name: submittedName,
      display_name: submittedName,
      email: submittedEmail,
      phone: submittedPhone ?? prev?.phone,
    }));
    setFullName(toTitleCase(submittedName));
    setEmail(submittedEmail);
    requestAnimationFrame(() => {
      setIsPageMounted(true);
    });
  };

  useEffect(() => {
    if (!isJoinSheetOpen) return;

    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';

    const updateViewport = () => {
      if (window.visualViewport) {
        setViewportStyle({
          height: `${window.visualViewport.height}px`,
          top: `${window.visualViewport.offsetTop}px`,
        });
      }
    };

    updateViewport();

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateViewport);
      window.visualViewport.addEventListener('scroll', updateViewport);
    }

    return () => {
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      document.body.style.overflow = '';
      window.scrollTo(0, scrollY);

      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', updateViewport);
        window.visualViewport.removeEventListener('scroll', updateViewport);
      }
    };
  }, [isJoinSheetOpen]);

  const handleOpenJoinSheet = () => {
    setIsJoinSheetOpen(true);
    setTimeout(() => {
      setIsJoinSheetAnimating(true);
    }, 20);
  };

  const handleCloseJoinSheet = () => {
    setIsJoinSheetAnimating(false);
    setTimeout(() => {
      setIsJoinSheetOpen(false);
    }, 350);
  };

  const checkEmailExistence = async (emailToCheck: string) => {
    const cleanEmail = emailToCheck.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAccountFound(null);
      return;
    }

    setIsCheckingEmail(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (!error && data) {
        setAccountFound(true);
        setMode('login');
      } else {
        setAccountFound(false);
        setMode('signup');
      }
    } catch (e) {
      setAccountFound(null);
    } finally {
      setIsCheckingEmail(false);
    }
  };

  useEffect(() => {
    if (!inviteData) return;

    const isTimeExpired =
      inviteData.expires_at && new Date(inviteData.expires_at) < new Date();

    if (defaultEmail) {
      checkEmailExistence(defaultEmail);
    }

    if (isTimeExpired || inviteData.is_registered) {
      setIsExpired(true);
      if (inviteData.reissue_requested) setReissueSubmitted(true);
    } else {
      setIsExpired(false);
    }
  }, [inviteData, defaultEmail]);

  useEffect(() => {
    const activeEmail = email.trim() || defaultEmail;
    if (!activeEmail || !activeEmail.includes('@') || activeEmail.length < 5) {
      setAccountFound(null);
      return;
    }

    const timer = setTimeout(() => {
      checkEmailExistence(activeEmail);
    }, 800);

    return () => clearTimeout(timer);
  }, [email, defaultEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteData || submitting || !guardAllowed) return;

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const recheck = await verifyAndLockInviteDevice(inviteData.token);
      if (!recheck.allowed) {
        setGuardAllowed(false);
        setBlockReason(recheck.reason || 'OTHER_DEVICE_BLOCKED');
        throw new Error(
          getJoinBlockMessage(recheck.reason || 'OTHER_DEVICE_BLOCKED')
        );
      }

      const userEmail = (email.trim() || defaultEmail).toLowerCase();
      const userName = fullName.trim()
        ? toTitleCase(fullName.trim())
        : defaultTitleName;

      if (!userEmail) {
        throw new Error('PLEASE ENTER A VALID EMAIL ADDRESS');
      }

      if (mode === 'signup') {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: userEmail,
          password,
          options: {
            data: {
              full_name: userName,
              invite_token: inviteData.token,
            },
          },
        });

        if (authError) {
          throw new Error(authError.message || 'SIGN UP FAILED');
        }

        if (authData.user && authData.session === null) {
          setSuccessMessage(
            'CONFIRMATION LINK SENT TO YOUR EMAIL. PLEASE VERIFY TO ACTIVATE.'
          );
          return;
        }

        if (authData.user && authData.session) {
          const { data: rpcRes, error: rpcErr } = await supabase.rpc(
            'complete_partner_registration',
            {
              invite_token: inviteData.token,
              new_user_id: authData.user.id,
              user_email: userEmail,
              user_name: userName,
            }
          );

          if (rpcErr || !rpcRes?.success) {
            throw new Error(
              rpcRes?.message || rpcErr?.message || 'REGISTRATION FAILED'
            );
          }

          window.location.reload();
        }
      } else {
        const { data: authData, error: authError } =
          await supabase.auth.signInWithPassword({
            email: userEmail,
            password,
          });

        if (authError || !authData.user) {
          throw new Error('INVALID EMAIL OR PASSWORD');
        }

        const { data: rpcRes, error: rpcErr } = await supabase.rpc(
          'complete_partner_registration',
          {
            invite_token: inviteData.token,
            new_user_id: authData.user.id,
            user_email: authData.user.email || userEmail,
            user_name: userName,
          }
        );

        if (rpcErr || !rpcRes?.success) {
          throw new Error(
            rpcRes?.message || rpcErr?.message || 'REGISTRATION FAILED'
          );
        }

        window.location.reload();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'SOMETHING WENT WRONG');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReissueRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteData?.token || !reissueMsg.trim() || submitting) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc(
        'request_partner_invite_reissue',
        {
          invite_token: inviteData.token,
          user_message: reissueMsg,
        }
      );

      if (error || !data?.success) {
        setErrorMessage(data?.message || 'FAILED TO SUBMIT REQUEST');
      } else {
        setReissueSubmitted(true);
      }
    } catch (err) {
      setErrorMessage('AN UNEXPECTED ERROR OCCURRED');
    } finally {
      setSubmitting(false);
    }
  };

  if (guardLoading) {
    return <div style={containerStyle} />;
  }

  if (!guardAllowed) {
    return (
      <div style={containerStyle}>
        <div
          style={{
            ...mainWrapperStyle,
            transform: isPageMounted ? 'translateY(0)' : 'translateY(18px)',
            opacity: isPageMounted ? 1 : 0,
            transition:
              'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease',
          }}
        >
          <div style={blockedEyebrowStyle}>ACCESS RESTRICTED</div>
          <h1 style={blockedTitleStyle}>Invitation Unavailable</h1>
          <div style={blockedBoxStyle} role="alert">
            {getJoinBlockMessage(blockReason)}
          </div>
        </div>
      </div>
    );
  }

  if (isExpired) {
    return (
      <ExpiredNotice
        isPageMounted={isPageMounted}
        reissueSubmitted={reissueSubmitted}
        reissueMsg={reissueMsg}
        setReissueMsg={setReissueMsg}
        handleReissueRequest={handleReissueRequest}
        submitting={submitting}
      />
    );
  }

  return (
    <div style={containerStyle}>
      <div
        style={{
          ...mainWrapperStyle,
          maxWidth: isProfileStepRequired ? '640px' : '390px',
          transform: isPageMounted ? 'translateY(0)' : 'translateY(18px)',
          opacity: isPageMounted ? 1 : 0,
          transition:
            'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease',
        }}
      >
        {isProfileStepRequired ? (
          <PartnerProfileForm
            inviteData={inviteData}
            onSubmitted={handleProfileSubmitted}
          />
        ) : (
          <>
            <HeroHeader displayName={headerDisplayName} />

            <BenefitCards
              commissionRate={commissionRate}
              discountPercent={discountPercent}
            />

            <div
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                marginTop: '10px',
              }}
            >
              <button
                type="button"
                onClick={handleOpenJoinSheet}
                style={pillButtonStyle}
              >
                JOIN CIRCLE
              </button>
            </div>
          </>
        )}

        <div style={policyLinksRowStyle}>
          <button
            type="button"
            style={policyLinkBtnStyle}
            onClick={() => handleOpenPolicyRoute('terms-and-conditions')}
          >
            TERMS
          </button>
          <span style={policyDotStyle}>·</span>
          <button
            type="button"
            style={policyLinkBtnStyle}
            onClick={() => handleOpenPolicyRoute('privacy-policy')}
          >
            PRIVACY
          </button>
        </div>
      </div>

      {!isProfileStepRequired && (
        <JoinSheet
          isJoinSheetOpen={isJoinSheetOpen}
          isJoinSheetAnimating={isJoinSheetAnimating}
          viewportStyle={viewportStyle}
          handleCloseJoinSheet={handleCloseJoinSheet}
          mode={mode}
          setMode={setMode}
          isCheckingEmail={isCheckingEmail}
          accountFound={accountFound}
          errorMessage={errorMessage}
          successMessage={successMessage}
          handleSubmit={handleSubmit}
          fullName={fullName}
          setFullName={setFullName}
          defaultTitleName={defaultTitleName}
          email={email}
          setEmail={setEmail}
          defaultEmail={defaultEmail}
          password={password}
          setPassword={setPassword}
          submitting={submitting}
        />
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  minHeight: '100vh',
  backgroundColor: '#000000',
  color: '#ffffff',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '40px 20px',
  fontFamily:
    "'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
  boxSizing: 'border-box',
};

const mainWrapperStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '390px',
  display: 'flex',
  flexDirection: 'column',
  gap: '24px',
};

const blockedEyebrowStyle: React.CSSProperties = {
  fontSize: '10px',
  letterSpacing: '2.2px',
  textTransform: 'uppercase',
  color: '#a1a1aa',
  fontWeight: 700,
};

const blockedTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '24px',
  fontWeight: 300,
  letterSpacing: '0.6px',
  color: '#ffffff',
};

const blockedBoxStyle: React.CSSProperties = {
  backgroundColor: 'rgba(239, 68, 68, 0.1)',
  border: '1px solid rgba(239, 68, 68, 0.35)',
  color: '#fca5a5',
  padding: '12px 14px',
  borderRadius: '10px',
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.8px',
  lineHeight: 1.5,
};

const pillButtonStyle: React.CSSProperties = {
  padding: '13px 34px',
  backgroundColor: '#ffffff',
  color: '#000000',
  border: '1px solid #ffffff',
  borderRadius: '9999px',
  fontWeight: 700,
  cursor: 'pointer',
  fontSize: '10px',
  letterSpacing: '2.4px',
  textTransform: 'uppercase',
  outline: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.15s ease, opacity 0.2s ease',
  boxShadow: '0 4px 15px rgba(255, 255, 255, 0.1)',
};

const policyLinksRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '10px',
  marginTop: '4px',
};

const policyLinkBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#a1a1aa',
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '1.8px',
  textTransform: 'uppercase',
  cursor: 'pointer',
  padding: '4px 2px',
};

const policyDotStyle: React.CSSProperties = {
  color: '#71717a',
  fontSize: '10px',
};
