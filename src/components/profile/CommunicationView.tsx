import React, { useEffect, useState, useRef, useMemo, useLayoutEffect, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { BackIcon } from '../icons';

interface CommunicationViewProps {
  userId: string;
  userEmail?: string;
  userName?: string;
  onBack: () => void;
}

interface ReadReceiptEntry {
  user_email: string;
  user_name?: string;
  seen_at: string;
}

interface CommunicationMessage {
  id: string;
  channel_type: string;
  channel_id: string;
  sender_email?: string;
  sender_role: string;
  recipient_email?: string;
  message: string;
  is_read?: boolean;
  read_by?: ReadReceiptEntry[];
  created_at: string;
}

const PARTNER_ROLES = new Set(['PARTNER', 'AMBASSADOR']);
const isPartnerRole = (role?: string) => PARTNER_ROLES.has((role || '').trim().toUpperCase());

export default function CommunicationView({ userId, userEmail, userName, onBack }: CommunicationViewProps) {
  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [inputText, setInputText] = useState<string>('');
  const [sending, setSending] = useState<boolean>(false);
  const [viewportHeight, setViewportHeight] = useState<string>('100vh');
  const [messagingPaused, setMessagingPaused] = useState<boolean>(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const timeoutsRef = useRef<number[]>([]);
  const shouldStickToBottomRef = useRef<boolean>(true);
  const prevMessagesLengthRef = useRef<number>(0);

  const normalizedReaderEmail = (userEmail || userId || '').trim().toLowerCase();

  const registerTimeout = (fn: () => void, delay: number) => {
    const timerId = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter((id) => id !== timerId);
      fn();
    }, delay);
    timeoutsRef.current.push(timerId);
    return timerId;
  };

  useEffect(() => {
    return () => {
      timeoutsRef.current.forEach((id) => window.clearTimeout(id));
      timeoutsRef.current = [];
    };
  }, []);

  const jumpToBottom = useCallback((force = false) => {
    const container = chatContainerRef.current;
    if (!container) return;

    if (!force && !shouldStickToBottomRef.current) return;

    window.requestAnimationFrame(() => {
      if (!chatContainerRef.current) return;
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;

      window.requestAnimationFrame(() => {
        if (!chatContainerRef.current) return;
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      });
    });
  }, []);

  const handleChatScroll = () => {
    const container = chatContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom < 120;
  };

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleResize = () => {
      if (window.visualViewport) {
        setViewportHeight(`${window.visualViewport.height}px`);
        window.scrollTo(0, 0);
        if (shouldStickToBottomRef.current) {
          jumpToBottom(true);
        }
      }
    };

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
      window.visualViewport.addEventListener('scroll', handleResize);
      handleResize();
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
        window.visualViewport.removeEventListener('scroll', handleResize);
      }
    };
  }, [jumpToBottom]);

  const unreadMessageCount = useMemo(() => {
    return messages.filter((m) => !isPartnerRole(m.sender_role) && !m.is_read).length;
  }, [messages]);

  const awaitingAuthorityReply = useMemo(() => {
    if (messages.length === 0) return false;
    const lastMessage = messages[messages.length - 1];
    return isPartnerRole(lastMessage.sender_role);
  }, [messages]);

  const canSendMessage = !messagingPaused && !awaitingAuthorityReply && !sending;

  const markMessagesReadWithReceipt = useCallback(
    async (msgList: CommunicationMessage[]) => {
      const toMark = msgList.filter((m) => {
        if (isPartnerRole(m.sender_role)) return false;
        const existing = Array.isArray(m.read_by) ? m.read_by : [];
        const alreadyInReadBy =
          normalizedReaderEmail &&
          existing.some(
            (entry) => (entry?.user_email || '').trim().toLowerCase() === normalizedReaderEmail
          );
        return !m.is_read || !alreadyInReadBy;
      });

      if (toMark.length === 0) return;

      const nowIso = new Date().toISOString();

      try {
        await Promise.all(
          toMark.map(async (msg) => {
            const existing: ReadReceiptEntry[] = Array.isArray(msg.read_by) ? msg.read_by : [];
            const alreadyInReadBy =
              normalizedReaderEmail &&
              existing.some(
                (entry) => (entry?.user_email || '').trim().toLowerCase() === normalizedReaderEmail
              );

            const updatedReadBy: ReadReceiptEntry[] = alreadyInReadBy
              ? existing
              : [
                  ...existing,
                  {
                    user_email: normalizedReaderEmail,
                    user_name: userName || userEmail || 'Partner',
                    seen_at: nowIso,
                  },
                ];

            await supabase
              .from('communications')
              .update({
                is_read: true,
                read_by: updatedReadBy,
              })
              .eq('id', msg.id);
          })
        );

        const markedIds = new Set(toMark.map((m) => m.id));
        setMessages((prev) =>
          prev.map((m) => {
            if (!markedIds.has(m.id)) return m;
            const existing: ReadReceiptEntry[] = Array.isArray(m.read_by) ? m.read_by : [];
            const alreadyInReadBy =
              normalizedReaderEmail &&
              existing.some(
                (entry) => (entry?.user_email || '').trim().toLowerCase() === normalizedReaderEmail
              );
            return {
              ...m,
              is_read: true,
              read_by: alreadyInReadBy
                ? existing
                : [
                    ...existing,
                    {
                      user_email: normalizedReaderEmail,
                      user_name: userName || userEmail || 'Partner',
                      seen_at: nowIso,
                    },
                  ],
            };
          })
        );
      } catch (err) {
        console.error('Failed to mark messages as read:', err);
      }
    },
    [normalizedReaderEmail, userEmail, userName]
  );

  const fetchProfilePauseState = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('messaging_paused')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setMessagingPaused(Boolean(data.messaging_paused));
    }
  }, [userId]);

  const fetchMessages = useCallback(async () => {
    if (!userId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      await fetchProfilePauseState();

      const { data, error } = await supabase
        .from('communications')
        .select('*')
        .or(`channel_id.eq.${userId}${userEmail ? `,sender_email.eq.${userEmail},recipient_email.eq.${userEmail}` : ''}`)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const fetchedMessages = (data || []) as CommunicationMessage[];
      shouldStickToBottomRef.current = true;
      setMessages(fetchedMessages);

      registerTimeout(() => {
        markMessagesReadWithReceipt(fetchedMessages);
      }, 1000);
    } catch (err) {
      console.error('Error fetching communication messages:', err);
    } finally {
      setLoading(false);
    }
  }, [userId, userEmail, fetchProfilePauseState, markMessagesReadWithReceipt]);

  useEffect(() => {
    if (!userId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    fetchMessages();

    const chatChannel = supabase
      .channel(`user_communication_${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'communications',
          filter: `channel_id=eq.${userId}`,
        },
        (payload) => {
          const newMsg = payload.new as CommunicationMessage;
          setSendError(null);
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });

          if (!isPartnerRole(newMsg.sender_role)) {
            registerTimeout(() => {
              markMessagesReadWithReceipt([newMsg]);
            }, 1200);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'communications',
          filter: `channel_id=eq.${userId}`,
        },
        (payload) => {
          const updatedMsg = payload.new as CommunicationMessage;
          setMessages((prev) =>
            prev.map((m) => (m.id === updatedMsg.id ? { ...m, ...updatedMsg } : m))
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${userId}`,
        },
        (payload) => {
          const updatedProfile = payload.new as { messaging_paused?: boolean };
          const paused = Boolean(updatedProfile.messaging_paused);
          setMessagingPaused(paused);
          if (!paused) setSendError(null);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(chatChannel);
    };
  }, [userId, fetchMessages, markMessagesReadWithReceipt]);

  useLayoutEffect(() => {
    if (loading) return;

    const isNewMessageAdded = messages.length > prevMessagesLengthRef.current;
    prevMessagesLengthRef.current = messages.length;

    if (isNewMessageAdded || shouldStickToBottomRef.current) {
      shouldStickToBottomRef.current = true;
      jumpToBottom(true);
    }
  }, [messages, loading, jumpToBottom]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !canSendMessage) return;

    const messageText = inputText.trim();
    setInputText('');
    setSendError(null);
    setSending(true);
    shouldStickToBottomRef.current = true;

    try {
      const payload = {
        channel_type: 'partner',
        channel_id: userId,
        sender_email: userEmail || '',
        sender_role: 'partner',
        recipient_email: '',
        message: messageText,
        is_read: false,
        read_by: [],
      };

      const { data, error } = await supabase
        .from('communications')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === data.id)) return prev;
          return [...prev, data as CommunicationMessage];
        });
        jumpToBottom(true);
      }
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      setInputText(messageText);

      if (rawMsg.includes('MESSAGING_PAUSED_BY_AUTHORITY')) {
        setMessagingPaused(true);
        setSendError('Messaging is temporarily paused by Nomad Authority.');
      } else if (rawMsg.includes('AWAITING_AUTHORITY_REPLY')) {
        setSendError('Waiting for Nomad Authority reply.');
      } else {
        setSendError('Failed to send message. Try again.');
      }
    } finally {
      setSending(false);
    }
  };

  const handleInputFocus = () => {
    shouldStickToBottomRef.current = true;
    registerTimeout(() => {
      window.scrollTo(0, 0);
      jumpToBottom(true);
    }, 120);
    registerTimeout(() => {
      window.scrollTo(0, 0);
      jumpToBottom(true);
    }, 360);
  };

  const formatTime = (dateString: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getDateLabel = (dateInput?: string) => {
    if (!dateInput) return null;
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return null;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    if (date >= startOfToday) return 'Today';
    if (date >= startOfYesterday) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  let lastRenderedDate: string | null = null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: viewportHeight,
      width: '100vw',
      maxWidth: '600px',
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: loading ? 'transparent' : '#000000',
      color: '#FFFFFF',
      overflow: 'hidden',
      zIndex: 998
    }}>
      <div style={{
        flexShrink: 0,
        backgroundColor: 'rgba(9, 9, 11, 0.98)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        padding: '14px 16px',
        borderBottom: '1px solid #18181B',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            onClick={onBack}
            style={{
              background: '#121212',
              border: '1px solid #27272A',
              color: '#FFF',
              width: '38px',
              height: '38px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              outline: 'none'
            }}
            title="Back"
          >
            <BackIcon width={18} height={18} stroke="#FFFFFF" />
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, letterSpacing: '0.2px', color: '#FFFFFF' }}>
              Messages
            </h2>
            {unreadMessageCount > 0 && (
              <span style={{
                backgroundColor: '#3B82F6',
                color: '#FFFFFF',
                fontSize: '11px',
                fontWeight: '700',
                padding: '2px 7px',
                borderRadius: '10px',
                minWidth: '18px',
                textAlign: 'center'
              }}>
                {unreadMessageCount}
              </span>
            )}
          </div>
        </div>
      </div>

      <div
        ref={chatContainerRef}
        onScroll={handleChatScroll}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 12px 24px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          WebkitOverflowScrolling: 'touch',
          overflowAnchor: 'auto'
        }}
      >
        {loading ? (
          <>
            {[1, 2, 3].map((bubble) => (
              <div
                key={bubble}
                style={{
                  width: bubble % 2 === 0 ? '70%' : '55%',
                  alignSelf: bubble % 2 === 0 ? 'flex-end' : 'flex-start',
                  height: '54px',
                  borderRadius: '14px',
                  backgroundColor: '#0C0C0E',
                  border: '1px solid #1E1E22'
                }}
              />
            ))}
          </>
        ) : messages.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '80px 20px',
            textAlign: 'center',
            margin: 'auto 0'
          }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              backgroundColor: '#121212',
              border: '1px solid #27272A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#52525B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>

            <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#FFFFFF', fontWeight: '500', letterSpacing: '0.2px' }}>
              No Messages Yet
            </h3>

            <p style={{ margin: 0, fontSize: '12px', color: '#71717A', maxWidth: '270px', lineHeight: '1.5' }}>
              Send a query to Nomad Authority or wait for official notices and updates.
            </p>
          </div>
        ) : (
          messages.map((item) => {
            const isOwnMessage = isPartnerRole(item.sender_role);
            const currentDateLabel = getDateLabel(item.created_at);
            let showDateDivider = false;

            if (currentDateLabel && currentDateLabel !== lastRenderedDate) {
              showDateDivider = true;
              lastRenderedDate = currentDateLabel;
            }

            return (
              <React.Fragment key={item.id}>
                {showDateDivider && (
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0' }}>
                    <span style={{
                      fontSize: '10px',
                      color: '#71717A',
                      backgroundColor: '#121212',
                      border: '1px solid #27272A',
                      padding: '3px 10px',
                      borderRadius: '12px',
                      fontWeight: '500'
                    }}>
                      {currentDateLabel}
                    </span>
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isOwnMessage ? 'flex-end' : 'flex-start',
                    width: '100%'
                  }}
                >
                  <span style={{
                    fontSize: '10px',
                    color: '#52525B',
                    marginBottom: '4px',
                    fontWeight: '500',
                    paddingLeft: isOwnMessage ? '0' : '4px',
                    paddingRight: isOwnMessage ? '4px' : '0'
                  }}>
                    {isOwnMessage ? 'You' : 'Nomad Authority'}
                  </span>

                  <div style={{
                    maxWidth: '82%',
                    padding: '12px 16px',
                    borderRadius: isOwnMessage ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                    backgroundColor: isOwnMessage ? '#121212' : '#09090B',
                    border: '1px solid',
                    borderColor: isOwnMessage ? 'rgba(255, 255, 255, 0.2)' : '#27272A',
                    color: isOwnMessage ? '#FFFFFF' : '#E4E4E7',
                    fontSize: '13px',
                    lineHeight: '1.5',
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-line'
                  }}>
                    {item.message}
                  </div>

                  <span style={{
                    fontSize: '9px',
                    color: '#71717A',
                    marginTop: '4px',
                    paddingLeft: isOwnMessage ? '0' : '4px',
                    paddingRight: isOwnMessage ? '4px' : '0'
                  }}>
                    {formatTime(item.created_at)}
                  </span>
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={chatEndRef} />
      </div>

      {loading ? (
        <div
          aria-hidden="true"
          style={{
            flexShrink: 0,
            padding: '12px 14px',
            borderTop: '1px solid #18181B',
            backgroundColor: '#09090B',
            display: 'flex',
            gap: '10px',
            alignItems: 'center'
          }}
        >
          <div
            style={{
              flex: 1,
              height: '42px',
              borderRadius: '24px',
              backgroundColor: '#0C0C0E',
              border: '1px solid #1E1E22'
            }}
          />
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: '#0C0C0E',
              border: '1px solid #1E1E22',
              flexShrink: 0
            }}
          />
        </div>
      ) : (
        <form
          onSubmit={handleSendMessage}
          style={{
            flexShrink: 0,
            padding: '12px 14px',
            borderTop: '1px solid #18181B',
            backgroundColor: 'rgba(9, 9, 11, 0.98)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          {messagingPaused ? (
            <div
              role="status"
              style={{
                padding: '8px 12px',
                borderRadius: '10px',
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                color: '#fca5a5',
                fontSize: '11px',
                fontWeight: 500,
              }}
            >
              Messaging is temporarily paused by Nomad Authority.
            </div>
          ) : (awaitingAuthorityReply || sendError) ? (
            <div style={{ fontSize: '11px', color: '#A1A1AA', paddingLeft: '4px' }}>
              {sendError || 'Waiting for Nomad Authority reply.'}
            </div>
          ) : null}

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="text"
              value={inputText}
              disabled={messagingPaused || awaitingAuthorityReply || sending}
              onChange={(e) => setInputText(e.target.value)}
              onFocus={handleInputFocus}
              placeholder={
                messagingPaused
                  ? 'Messaging paused...'
                  : awaitingAuthorityReply
                    ? 'Waiting for reply...'
                    : 'Message Authority...'
              }
              style={{
                flex: 1,
                backgroundColor: '#121212',
                border: messagingPaused ? '1px solid rgba(239, 68, 68, 0.35)' : '1px solid #27272A',
                borderRadius: '24px',
                padding: '12px 18px',
                color: '#FFFFFF',
                fontSize: '13px',
                outline: 'none',
                opacity: messagingPaused || awaitingAuthorityReply ? 0.55 : 1,
                transition: 'border-color 0.2s ease'
              }}
            />
            <button
              type="submit"
              disabled={!inputText.trim() || !canSendMessage}
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: inputText.trim() && canSendMessage ? '#FFFFFF' : '#121212',
                color: inputText.trim() && canSendMessage ? '#000000' : '#52525B',
                border: '1px solid #27272A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: inputText.trim() && canSendMessage ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
                flexShrink: 0,
                outline: 'none'
              }}
            >
              {sending ? (
                <span style={{ fontSize: '11px', fontWeight: '600' }}>...</span>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"></line>
                  <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                </svg>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
