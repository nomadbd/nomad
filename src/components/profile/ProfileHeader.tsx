import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageIcon, NotificationIcon, SettingsIcon } from '@/components/icons';
import { supabase } from '@/supabaseClient';

const animatedProfiles = new Set<string>();

interface ProfileHeaderProps {
  profile: any;
  avatarUrl: string | null;
  isPartner?: boolean;
  isPartnerActive?: boolean;
  isAmbassador?: boolean;
  isAmbassadorActive?: boolean;
  togglePortalMode: () => void;
  getInitials: (name?: string, email?: string) => string;
  onChangeView: (
    view: 'profile' | 'settings' | 'notifications' | 'communication'
  ) => void;
  onOpenMessages?: () => void;
  onOpenNotifications?: () => void;
  onOpenCommunication?: () => void;
  onOpenProfileDetails?: () => void;
  unreadCount?: number;
  hasUnread?: boolean;
  unreadMessagesCount?: number;
  unreadNotifCount?: number;
  hasUnreadNotif?: boolean;
  loading?: boolean;
}

export default function ProfileHeader({
  profile,
  avatarUrl,
  isPartner,
  isPartnerActive,
  isAmbassador,
  isAmbassadorActive,
  togglePortalMode,
  getInitials,
  onChangeView,
  onOpenMessages,
  onOpenNotifications,
  onOpenCommunication,
  onOpenProfileDetails,
  unreadCount = 0,
  hasUnread = false,
  unreadMessagesCount,
  unreadNotifCount,
  hasUnreadNotif,
  loading = false,
}: ProfileHeaderProps) {
  const partnerFlag = Boolean(isPartner ?? isAmbassador);
  const partnerActiveFlag = Boolean(isPartnerActive ?? isAmbassadorActive);

  const resolvedName =
    profile?.name?.trim() || profile?.full_name?.trim() || '';
  const displayTitle = resolvedName || (loading ? '' : 'MEMBER');
  const profileKey = profile?.id || profile?.email || 'default_user';

  const hasAlreadyAnimated = animatedProfiles.has(profileKey);

  const [showGreeting, setShowGreeting] = useState(!hasAlreadyAnimated);
  const [titleVisible, setTitleVisible] = useState(true);
  const [subtitleVisible, setSubtitleVisible] = useState(false);
  const [liveUnreadMessages, setLiveUnreadMessages] = useState<number>(0);
  const [liveUnreadNotifications, setLiveUnreadNotifications] = useState<number>(0);

  const timersRef = useRef<number[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  const userId = profile?.id ? String(profile.id) : '';
  const userEmail = profile?.email ? String(profile.email).trim().toLowerCase() : '';

  const fetchLiveUnreadMessages = useCallback(async () => {
    if (!partnerActiveFlag || (!userId && !userEmail)) {
      setLiveUnreadMessages(0);
      return;
    }

    try {
      let query = supabase
        .from('communications')
        .select('id, channel_id, sender_email, sender_role, recipient_email, is_read')
        .eq('is_read', false);

      if (userId && userEmail) {
        query = query.or(
          `channel_id.eq.${userId},recipient_email.eq.${userEmail}`
        );
      } else if (userId) {
        query = query.eq('channel_id', userId);
      } else if (userEmail) {
        query = query.eq('recipient_email', userEmail);
      }

      const { data, error } = await query;
      if (error || !data) return;

      const count = data.filter((row: any) => {
        const sender = String(row.sender_email || '').trim().toLowerCase();
        if (userEmail && sender === userEmail) return false;
        return row.sender_role !== 'ambassador';
      }).length;

      setLiveUnreadMessages(count);
    } catch (err) {
      console.error('Failed to fetch header unread messages:', err);
    }
  }, [partnerActiveFlag, userId, userEmail]);

  const fetchLiveUnreadNotifications = useCallback(async () => {
    if (!userId) {
      setLiveUnreadNotifications(0);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('notification_recipients')
        .select('id')
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error || !data) return;
      setLiveUnreadNotifications(data.length);
    } catch (err) {
      console.error('Failed to fetch header unread notifications:', err);
    }
  }, [userId]);

  useEffect(() => {
    if (!partnerActiveFlag || (!userId && !userEmail)) {
      setLiveUnreadMessages(0);
      return;
    }

    fetchLiveUnreadMessages();

    const channel = supabase
      .channel(`profile-header-unread-${userId || userEmail}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'communications' },
        () => {
          fetchLiveUnreadMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [partnerActiveFlag, userId, userEmail, fetchLiveUnreadMessages]);

  useEffect(() => {
    if (!userId) {
      setLiveUnreadNotifications(0);
      return;
    }

    fetchLiveUnreadNotifications();

    const channel = supabase
      .channel(`profile-header-notifs-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notification_recipients',
          filter: `user_id=eq.${userId}`,
        },
        () => {
          fetchLiveUnreadNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchLiveUnreadNotifications]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];

      if (animationFrameRef.current !== null) {
        window.cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (loading || !profile) {
      setShowGreeting(true);
      setTitleVisible(true);
      setSubtitleVisible(false);
      return;
    }

    if (hasAlreadyAnimated) {
      setShowGreeting(false);
      setTitleVisible(true);
      setSubtitleVisible(true);
      return;
    }

    setShowGreeting(true);
    setTitleVisible(true);
    setSubtitleVisible(false);

    animationFrameRef.current = window.requestAnimationFrame(() => {
      const subtitleTimer = window.setTimeout(() => {
        setSubtitleVisible(true);
      }, 220);

      timersRef.current.push(subtitleTimer);
    });

    const greetingTimer = window.setTimeout(() => {
      setTitleVisible(false);
      setSubtitleVisible(false);

      const finishTimer = window.setTimeout(() => {
        setShowGreeting(false);

        animationFrameRef.current = window.requestAnimationFrame(() => {
          setTitleVisible(true);
          setSubtitleVisible(true);
          animatedProfiles.add(profileKey);
        });
      }, 450);

      timersRef.current.push(finishTimer);
    }, 3000);

    timersRef.current.push(greetingTimer);

    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
    };
  }, [profileKey, hasAlreadyAnimated, loading, profile]);

  if (!profile && !loading) {
    return null;
  }

  const handleIconClick = () => {
    if (partnerActiveFlag) {
      if (onOpenCommunication) {
        onOpenCommunication();
      } else if (onOpenMessages) {
        onOpenMessages();
      }
    } else if (onOpenNotifications) {
      onOpenNotifications();
    } else if (onOpenMessages) {
      onOpenMessages();
    }
  };

  const propMsgCount =
    unreadMessagesCount !== undefined
      ? unreadMessagesCount
      : partnerActiveFlag
        ? unreadCount
        : 0;

  const msgCount = partnerActiveFlag
    ? Math.max(liveUnreadMessages, propMsgCount)
    : 0;

  const propNotifCount =
    unreadNotifCount !== undefined
      ? unreadNotifCount
      : !partnerActiveFlag
        ? unreadCount
        : 0;

  const notifCount = !partnerActiveFlag
    ? Math.max(liveUnreadNotifications, propNotifCount)
    : 0;

  const isNotifUnread =
    hasUnreadNotif !== undefined
      ? hasUnreadNotif
      : notifCount > 0 || hasUnread;

  const titleTransitionStyle: React.CSSProperties = {
    opacity: titleVisible ? 1 : 0,
    filter: titleVisible ? 'blur(0px)' : 'blur(3px)',
    transform: titleVisible ? 'translateY(0)' : 'translateY(-2px)',
    transition:
      'opacity 450ms ease-in-out, filter 450ms ease-in-out, transform 450ms ease-in-out',
    willChange: 'opacity, transform, filter',
  };

  const subtitleTransitionStyle: React.CSSProperties = {
    opacity: subtitleVisible ? 1 : 0,
    filter: subtitleVisible ? 'blur(0px)' : 'blur(3px)',
    transform: subtitleVisible ? 'translateY(0)' : 'translateY(-2px)',
    transition:
      'opacity 450ms ease-in-out, filter 450ms ease-in-out, transform 450ms ease-in-out',
    willChange: 'opacity, transform, filter',
  };

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.94)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid #1F1F22',
        paddingTop: 'calc(10px + env(safe-area-inset-top, 0px))',
        paddingBottom: '10px',
        paddingLeft: '16px',
        paddingRight: '16px',
        minHeight: '62px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        boxSizing: 'border-box',
        transform: 'translateZ(0)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          flex: 1,
          minWidth: 0,
          marginRight: '8px',
        }}
      >
        <div
          onClick={partnerFlag ? togglePortalMode : undefined}
          title={
            partnerFlag ? 'Click to switch profile mode' : 'Profile Picture'
          }
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#121212',
            border: partnerActiveFlag
              ? '1.5px solid #FFFFFF'
              : '1px solid #27272A',
            boxShadow: partnerActiveFlag
              ? '0 0 8px rgba(255, 255, 255, 0.2)'
              : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 600,
            fontSize: '13px',
            color: '#FFFFFF',
            flexShrink: 0,
            cursor: partnerFlag ? 'pointer' : 'default',
            userSelect: 'none',
            transition: 'all 0.2s ease',
            overflow: 'hidden',
          }}
        >
          {avatarUrl && partnerActiveFlag ? (
            <img
              src={avatarUrl}
              alt="Avatar"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            getInitials(resolvedName || profile?.email, profile?.email)
          )}
        </div>

        <div
          onClick={onOpenProfileDetails}
          title="Click to view full details"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            height: '40px',
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            cursor: 'pointer',
            userSelect: 'none',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '15px',
              fontWeight: 600,
              color: '#FFFFFF',
              letterSpacing: showGreeting ? '0.8px' : '0.2px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: '1.2',
              width: '100%',
              height: '18px',
              ...titleTransitionStyle,
            }}
          >
            {showGreeting ? 'WELCOME' : displayTitle}
          </h2>

          {partnerActiveFlag ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                marginTop: '2px',
                height: '14px',
                minWidth: 0,
                overflow: 'hidden',
                ...subtitleTransitionStyle,
              }}
            >
              {!showGreeting && (
                <span
                  style={{
                    width: '5px',
                    height: '5px',
                    borderRadius: '50%',
                    backgroundColor: '#10B981',
                    flexShrink: 0,
                  }}
                />
              )}

              <span
                style={{
                  fontSize: '10px',
                  color: '#A1A1AA',
                  fontWeight: 500,
                  letterSpacing: '0.6px',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: 'block',
                  maxWidth: '100%',
                }}
              >
                PARTNER
              </span>
            </div>
          ) : (
            <span
              style={{
                fontSize: '10px',
                color: '#A1A1AA',
                marginTop: '2px',
                height: '14px',
                letterSpacing: showGreeting ? '0.6px' : '0.2px',
                textTransform: showGreeting ? 'uppercase' : 'none',
                fontWeight: showGreeting ? 500 : 400,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                display: 'block',
                maxWidth: '100%',
                ...subtitleTransitionStyle,
              }}
            >
              {showGreeting ? 'MEMBER' : profile?.email || ''}
            </span>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={handleIconClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            background: '#121212',
            border: '1px solid #27272A',
            borderRadius: '50%',
            width: '35px',
            height: '35px',
            color: '#FFFFFF',
            outline: 'none',
            position: 'relative',
          }}
          title={partnerActiveFlag ? 'Communication' : 'Notifications'}
        >
          {partnerActiveFlag ? (
            <MessageIcon width={17} height={17} stroke="#FFFFFF" />
          ) : (
            <NotificationIcon width={17} height={17} stroke="#FFFFFF" />
          )}

          {partnerActiveFlag ? (
            msgCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-3px',
                  right: '-3px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  borderRadius: '10px',
                  minWidth: '15px',
                  height: '15px',
                  padding: '0 3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1.5px solid #000000',
                  lineHeight: 1,
                }}
              >
                {msgCount > 99 ? '99+' : msgCount}
              </span>
            )
          ) : notifCount > 0 ? (
            <span
              style={{
                position: 'absolute',
                top: '-3px',
                right: '-3px',
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                fontSize: '9px',
                fontWeight: 'bold',
                borderRadius: '10px',
                minWidth: '15px',
                height: '15px',
                padding: '0 3px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1.5px solid #000000',
                lineHeight: 1,
              }}
            >
              {notifCount > 99 ? '99+' : notifCount}
            </span>
          ) : isNotifUnread ? (
            <span
              style={{
                position: 'absolute',
                top: '2px',
                right: '2px',
                width: '8px',
                height: '8px',
                backgroundColor: '#EF4444',
                borderRadius: '50%',
                border: '1.5px solid #000000',
              }}
            />
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => onChangeView('settings')}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            background: '#121212',
            border: '1px solid #27272A',
            borderRadius: '50%',
            width: '35px',
            height: '35px',
            color: '#FFFFFF',
            outline: 'none',
          }}
          title="Settings"
        >
          <SettingsIcon
            width={17}
            height={17}
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />
        </button>
      </div>
    </header>
  );
}
