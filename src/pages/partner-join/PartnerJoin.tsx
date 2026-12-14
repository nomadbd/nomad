import React, { useEffect, useState, useRef } from 'react';
import { supabase } from '@/supabaseClient';
import { PartnerJoinProps } from './types';
import { HeroHeader } from './HeroHeader';
import { BenefitCards } from './BenefitCards';
import { ExpiredNotice } from './ExpiredNotice';
import { JoinSheet } from './JoinSheet';
import { ConciergeModal } from './ConciergeModal';
import { JoinFooter } from './JoinFooter';
import PartnerProfileForm from './PartnerProfileForm';

interface PolicySection {
  heading?: string;
  body?: string;
}

interface PolicyDoc {
  slug: string;
  title: string;
  subtitle?: string;
  sections?: PolicySection[];
}

const toTitleCase = (str: string) => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export default function PartnerJoin({ initialInviteData }: PartnerJoinProps) {
  const [inviteData, setInviteData] = useState<any>(initialInviteData);
  const [isExpired, setIsExpired] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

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

  const [isConciergeOpen, setIsConciergeOpen] = useState(false);
  const [isModalAnimating, setIsModalAnimating] = useState(false);
  const [supportMsg, setSupportMsg] = useState('');
  const [customSupportEmail, setCustomSupportEmail] = useState('');
  const [isSendingSupport, setIsSendingSupport] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  const [hasUnread, setHasUnread] = useState(false);
  const isConciergeOpenRef = useRef(isConciergeOpen);

  // Policy modal state (from policy_pages: 'terms-and-conditions' | 'privacy-policy')
  const [activePolicySlug, setActivePolicySlug] = useState<
    'terms-and-conditions' | 'privacy-policy' | null
  >(null);
  const [policyDoc, setPolicyDoc] = useState<PolicyDoc | null>(null);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [policyError, setPolicyError] = useState<string | null>(null);

  const [viewportStyle, setViewportStyle] = useState<React.CSSProperties>({});

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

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
    inviteData?.status === 'profile_pending';

  useEffect(() => {
    setInviteData(initialInviteData);
  }, [initialInviteData]);

  useEffect(() => {
    isConciergeOpenRef.current = isConciergeOpen;
    if (isConciergeOpen) {
      setHasUnread(false);
    }
  }, [isConciergeOpen]);

  useEffect(() => {
    setIsPageMounted(true);
  }, []);

  const handleOpenPolicy = async (
    slug: 'terms-and-conditions' | 'privacy-policy'
  ) => {
    setActivePolicySlug(slug);
    setPolicyLoading(true);
    setPolicyError(null);
    setPolicyDoc(null);

    try {
      const { data, error } = await supabase
        .from('policy_pages')
        .select('slug, title, subtitle, sections')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error('POLICY NOT FOUND');
      }

      setPolicyDoc({
        slug: data.slug,
        title: data.title,
        subtitle: data.subtitle,
        sections: Array.isArray(data.sections) ? data.sections : [],
      });
    } catch (err: any) {
      setPolicyError(err?.message || 'FAILED TO LOAD POLICY');
    } finally {
      setPolicyLoading(false);
    }
  };

  const handleClosePolicy = () => {
    setActivePolicySlug(null);
    setPolicyDoc(null);
    setPolicyError(null);
  };

  const scrollToBottom = (smooth = false) => {
    requestAnimationFrame(() => {
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTo({
          top: chatContainerRef.current.scrollHeight,
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
    });
  };

  useEffect(() => {
    const isModalActive =
      isConciergeOpen || isJoinSheetOpen || Boolean(activePolicySlug);
    if (!isModalActive) return;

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
        if (isConciergeOpen) {
          scrollToBottom(false);
        }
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
  }, [isConciergeOpen, isJoinSheetOpen, activePolicySlug]);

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

  const handleOpenConcierge = () => {
    setHasUnread(false);
    setIsConciergeOpen(true);
    setTimeout(() => {
      setIsModalAnimating(true);
      scrollToBottom(false);
    }, 20);
  };

  const handleCloseConcierge = () => {
    setIsModalAnimating(false);
    setTimeout(() => {
      setIsConciergeOpen(false);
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

  const fetchMessages = async () => {
    const activeEmail = (
      email.trim() ||
      defaultEmail ||
      customSupportEmail.trim()
    ).toLowerCase();
    const token = inviteData?.token;

    if (!token && !activeEmail) return;

    setIsLoadingMessages(true);
    try {
      let query = supabase.from('communications').select('*');

      if (token) {
        query = query.eq('channel_id', token);
      } else if (activeEmail) {
        query = query.or(
          `channel_id.eq.${activeEmail},sender_email.eq.${activeEmail},recipient_email.eq.${activeEmail}`
        );
      }

      const { data, error } = await query.order('created_at', {
        ascending: true,
      });

      if (!error && data) {
        setMessages(data);

        const lastMsg = data[data.length - 1];
        if (
          lastMsg &&
          (lastMsg.sender_role === 'admin' ||
            lastMsg.sender_role === 'support') &&
          !isConciergeOpenRef.current
        ) {
          setHasUnread(true);
        }
      }
    } catch (err) {
      console.error('Error fetching chat history:', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, [email, defaultEmail, customSupportEmail, inviteData]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchMessages();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', fetchMessages);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', fetchMessages);
    };
  }, [email, defaultEmail, customSupportEmail, inviteData]);

  useEffect(() => {
    const activeEmail = (
      email.trim() ||
      defaultEmail ||
      customSupportEmail.trim()
    ).toLowerCase();
    const token = inviteData?.token || '';

    if (!token && !activeEmail) return;

    const channelKey = token || activeEmail;

    const channel = supabase
      .channel(`concierge_realtime:${channelKey}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'communications',
        },
        (payload) => {
          const newMsg = payload.new;
          const msgSender = (newMsg.sender_email || '').toLowerCase();
          const msgRecipient = (newMsg.recipient_email || '').toLowerCase();
          const msgChannel = newMsg.channel_id || '';

          const isTargetMsg = token
            ? msgChannel === token
            : activeEmail &&
              (msgChannel === activeEmail ||
                msgSender === activeEmail ||
                msgRecipient === activeEmail);

          if (isTargetMsg) {
            setMessages((prev) => {
              const exists = prev.some((m) => m.id === newMsg.id);
              if (exists) return prev;
              return [...prev, newMsg];
            });

            const isAdmin =
              newMsg.sender_role === 'admin' ||
              newMsg.sender_role === 'support';

            if (isAdmin && !isConciergeOpenRef.current) {
              setHasUnread(true);
            }

            if (isConciergeOpenRef.current) {
              scrollToBottom(false);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [email, defaultEmail, customSupportEmail, inviteData]);

  useEffect(() => {
    if (isConciergeOpen && messages.length > 0) {
      scrollToBottom(false);
    }
  }, [messages, isConciergeOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteData || submitting) return;

    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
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

  const handleSendSupportMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supportMsg.trim() || isSendingSupport) return;

    setIsSendingSupport(true);
    const activeEmail = (
      email.trim() ||
      defaultEmail ||
      customSupportEmail.trim()
    ).toLowerCase();
    const currentText = supportMsg.trim();
    const targetChannelId =
      inviteData?.token || activeEmail || 'general_inquiry';

    try {
      const newMessagePayload = {
        channel_type: 'partner',
        channel_id: targetChannelId,
        sender_email: activeEmail || null,
        sender_role: 'partner',
        message: currentText,
      };

      const { data, error } = await supabase
        .from('communications')
        .insert([newMessagePayload])
        .select();

      if (!error) {
        setSupportMsg('');
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
        }

        const userMsg =
          data && data.length > 0
            ? data[0]
            : {
                id: 'user-' + Date.now(),
                sender_role: 'partner',
                message: currentText,
              };

        setMessages((prev) => {
          const exists = prev.some((m) => m.id === userMsg.id);
          return exists ? prev : [...prev, userMsg];
        });
        scrollToBottom(false);
      }
    } catch (err) {
      console.error('Support message submission failed', err);
    } finally {
      setIsSendingSupport(false);
    }
  };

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
          transform: isPageMounted ? 'translateY(0)' : 'translateY(24px)',
          opacity: isPageMounted ? 1 : 0,
          transition:
            'transform 0.65s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.65s ease',
        }}
      >
        {isProfileStepRequired ? (
          <>
            <PartnerProfileForm
              inviteData={inviteData}
              onSubmitted={(submittedSlug) => {
                setInviteData((prev: any) => ({
                  ...prev,
                  status: 'invite_ready',
                  assigned_slug: submittedSlug || prev?.assigned_slug,
                }));
              }}
            />

            <div style={policyLinksRowStyle}>
              <button
                type="button"
                style={policyLinkBtnStyle}
                onClick={() => handleOpenPolicy('terms-and-conditions')}
              >
                TERMS
              </button>
              <span style={policyDotStyle}>·</span>
              <button
                type="button"
                style={policyLinkBtnStyle}
                onClick={() => handleOpenPolicy('privacy-policy')}
              >
                PRIVACY
              </button>
            </div>
          </>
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

            <JoinFooter
              handleOpenConcierge={handleOpenConcierge}
              hasUnread={hasUnread}
            />
          </>
        )}
      </div>

      {activePolicySlug && (
        <div style={policyBackdropStyle} onClick={handleClosePolicy}>
          <div
            style={policyModalStyle}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={policyModalHeaderStyle}>
              <div>
                <div style={policyModalEyebrowStyle}>NOMAD LEGAL</div>
                <h2 style={policyModalTitleStyle}>
                  {policyDoc?.title ||
                    (activePolicySlug === 'terms-and-conditions'
                      ? 'TERMS & CONDITIONS'
                      : 'PRIVACY POLICY')}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClosePolicy}
                style={policyCloseBtnStyle}
              >
                CLOSE
              </button>
            </div>

            {policyDoc?.subtitle && (
              <p style={policyModalSubtitleStyle}>{policyDoc.subtitle}</p>
            )}

            <div style={policyScrollBodyStyle}>
              {policyLoading && (
                <div style={policyMetaTextStyle}>LOADING...</div>
              )}

              {policyError && (
                <div style={policyErrorTextStyle}>{policyError}</div>
              )}

              {!policyLoading &&
                !policyError &&
                policyDoc?.sections?.map((sec, idx) => (
                  <div key={idx} style={policySectionStyle}>
                    {sec.heading && (
                      <h3 style={policySectionHeadingStyle}>{sec.heading}</h3>
                    )}
                    {sec.body && (
                      <p style={policySectionBodyStyle}>{sec.body}</p>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {!isProfileStepRequired && (
        <>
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

          <ConciergeModal
            isConciergeOpen={isConciergeOpen}
            isModalAnimating={isModalAnimating}
            viewportStyle={viewportStyle}
            handleCloseConcierge={handleCloseConcierge}
            email={email}
            defaultEmail={defaultEmail}
            customSupportEmail={customSupportEmail}
            setCustomSupportEmail={setCustomSupportEmail}
            chatContainerRef={chatContainerRef}
            textareaRef={textareaRef}
            isLoadingMessages={isLoadingMessages}
            messages={messages}
            supportMsg={supportMsg}
            setSupportMsg={setSupportMsg}
            handleSendSupportMessage={handleSendSupportMessage}
            isSendingSupport={isSendingSupport}
            scrollToBottom={scrollToBottom}
          />
        </>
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
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
  boxSizing: 'border-box',
};

const mainWrapperStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '390px',
  display: 'flex',
  flexDirection: 'column',
  gap: '24px',
};

const pillButtonStyle: React.CSSProperties = {
  padding: '12px 32px',
  backgroundColor: '#ffffff',
  color: '#000000',
  border: 'none',
  borderRadius: '9999px',
  fontWeight: 600,
  cursor: 'pointer',
  fontSize: '10px',
  letterSpacing: '2.5px',
  outline: 'none',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'transform 0.15s ease, opacity 0.15s ease',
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
  color: '#71717a',
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '1.8px',
  textTransform: 'uppercase',
  cursor: 'pointer',
  padding: '4px 2px',
};

const policyDotStyle: React.CSSProperties = {
  color: '#3f3f46',
  fontSize: '10px',
};

const policyBackdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.82)',
  backdropFilter: 'blur(6px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  zIndex: 999,
};

const policyModalStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '560px',
  maxHeight: '82vh',
  backgroundColor: '#09090b',
  border: '1px solid #27272a',
  borderRadius: '10px',
  padding: '22px',
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
  color: '#e5e5e5',
};

const policyModalHeaderStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: '12px',
};

const policyModalEyebrowStyle: React.CSSProperties = {
  fontSize: '9px',
  fontWeight: 700,
  letterSpacing: '2px',
  color: '#71717a',
  marginBottom: '4px',
};

const policyModalTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '16px',
  fontWeight: 600,
  letterSpacing: '1px',
  color: '#ffffff',
};

const policyCloseBtnStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid #27272a',
  color: '#d4d4d8',
  fontSize: '9px',
  fontWeight: 700,
  letterSpacing: '1.5px',
  padding: '6px 10px',
  borderRadius: '9999px',
  cursor: 'pointer',
};

const policyModalSubtitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '11px',
  lineHeight: 1.5,
  color: '#a1a1aa',
  paddingBottom: '8px',
  borderBottom: '1px solid #18181b',
};

const policyScrollBodyStyle: React.CSSProperties = {
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
  paddingRight: '4px',
};

const policySectionStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '6px',
};

const policySectionHeadingStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '1.2px',
  color: '#ffffff',
};

const policySectionBodyStyle: React.CSSProperties = {
  margin: 0,
  fontSize: '12px',
  lineHeight: 1.65,
  color: '#d4d4d8',
  whiteSpace: 'pre-line',
};

const policyMetaTextStyle: React.CSSProperties = {
  fontSize: '11px',
  letterSpacing: '1.5px',
  color: '#71717a',
  textAlign: 'center',
  padding: '20px 0',
};

const policyErrorTextStyle: React.CSSProperties = {
  fontSize: '11px',
  letterSpacing: '1px',
  color: '#f87171',
  textAlign: 'center',
  padding: '20px 0',
};
