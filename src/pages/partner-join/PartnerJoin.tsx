import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import {
  verifyAndLockInviteDevice,
  markInviteCompleted,
  InviteBlockReason,
} from '@/utils/inviteDeviceGuard';
import { PartnerJoinProps } from './types';
import { HeroHeader } from './HeroHeader';
import { BenefitCards } from './BenefitCards';
import { ExpiredNotice } from './ExpiredNotice';
import { JoinSheet } from './JoinSheet';
import { JoinFooter } from './JoinFooter';
import PartnerProfileForm, {
  PartnerProfileSubmitPayload,
} from './PartnerProfileForm';
import onboardingStyles from './PartnerOnboarding.module.css';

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
      return 'THIS INVITATION LINK HAS ALREADY BEEN CLAIMED AND ACTIVATED.';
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
  const [isAlreadyUsed, setIsAlreadyUsed] = useState(false);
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
    if (!inviteData) return;

    if (defaultTitleName && !fullName) {
      setFullName(defaultTitleName);
    }

    if (defaultEmail && !email) {
      setEmail(defaultEmail);
    }
  }, [inviteData, defaultTitleName, defaultEmail, fullName, email]);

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
  }, [guardLoading, isProfileStepRequired, isExpired, isAlreadyUsed, guardAllowed]);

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
    window.scrollTo(0, 0);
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
    setEmail(submittedEmail.toLowerCase());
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
    if (defaultTitleName && !fullName) {
      setFullName(defaultTitleName);
    }
    if (defaultEmail && !email) {
      setEmail(defaultEmail);
    }
    setErrorMessage('');
    setSuccessMessage('');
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

    const alreadyRegistered =
      inviteData.is_registered === true || inviteData.status === 'completed';

    if (alreadyRegistered) {
      setIsAlreadyUsed(true);
      setIsExpired(false);
      return;
    }

    setIsAlreadyUsed(false);

    const isTimeExpired =
      inviteData.expires_at && new Date(inviteData.expires_at) < new Date();

    if (isTimeExpired) {
      setIsExpired(true);
      if (inviteData.reissue_requested) setReissueSubmitted(true);
    } else {
      setIsExpired(false);
    }
  }, [inviteData]);

  useEffect(() => {
    const activeEmail = (email.trim() || defaultEmail).toLowerCase();
    if (!activeEmail || !activeEmail.includes('@') || activeEmail.length < 5) {
      setAccountFound(null);
      return;
    }

    const timer = setTimeout(() => {
      checkEmailExistence(activeEmail);
    }, 500);

    return () => clearTimeout(timer);
  }, [email, defaultEmail]);

  const finalizePartnerRegistration = async (
    userId: string,
    userEmail: string,
    userName: string
  ) => {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc(
      'complete_partner_registration',
      {
        invite_token: inviteData.token,
        new_user_id: userId,
        user_email: userEmail,
        user_name: userName,
      }
    );

    if (rpcErr || !rpcRes?.success) {
      throw new Error(
        rpcRes?.message || rpcErr?.message || 'REGISTRATION FAILED'
      );
    }

    if (inviteData?.id) {
      await markInviteCompleted(inviteData.id);
    }

    window.location.reload();
  };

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
          await finalizePartnerRegistration(authData.user.id, userEmail, userName);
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

        await finalizePartnerRegistration(
          authData.user.id,
          authData.user.email || userEmail,
          userName
        );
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
    return <div style={containerStyle} className={onboardingStyles.partnerFont} />;
  }

  if (isAlreadyUsed || blockReason === 'ALREADY_USED') {
    return (
      <div style={containerStyle} className={onboardingStyles.partnerFont}>
        <div
          style={{
            ...mainWrapperStyle,
            transform: isPageMounted ? 'translateY(0)' : 'translateY(18px)',
            opacity: isPageMounted ? 1 : 0,
            transition:
              'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease',
          }}
        >
          <div style={blockedEyebrowStyle}>INVITATION COMPLETED</div>
          <h1 style={blockedTitleStyle}>Link Already Claimed</h1>
          <p style={usedDescriptionStyle}>
            This private invitation link has already been used to activate a
            NOMAD Partner account and cannot be reused. If you are the account
            owner, please sign in to access your Partner Portal.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className={onboardingStyles.primaryBtn}
          >
            RETURN TO NOMAD
          </button>
          <JoinFooter onOpenPolicy={handleOpenPolicyRoute} />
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

  if (!guardAllowed) {
    return (
      <div style={containerStyle} className={onboardingStyles.partnerFont}>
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
          <JoinFooter onOpenPolicy={handleOpenPolicyRoute} />
        </div>
      </div>
    );
  }

  return (
    <div style={containerStyle} className={onboardingStyles.partnerFont}>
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
                marginTop: '4px',
              }}
            >
              <button
                type="button"
                onClick={handleOpenJoinSheet}
                className={onboardingStyles.primaryBtn}
              >
                JOIN CIRCLE
              </button>
            </div>
          </>
        )}

        <JoinFooter onOpenPolicy={handleOpenPolicyRoute} />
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

const usedDescriptionStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '13px',
  fontWeight: 400,
  lineHeight: 1.65,
  color: '#a1a1aa',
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
