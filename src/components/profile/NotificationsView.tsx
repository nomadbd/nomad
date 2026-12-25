import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '../../supabaseClient';
import { BackIcon, NotificationIcon, CloseIcon, CheckIcon } from '../icons';
import { OfficialNoticeModal } from '@/components/admin/notices/OfficialNoticeModal';
import {
  acknowledgeNotice,
  fetchAcknowledgedNoticeIds,
  fetchOfficialNoticeByMemoNo,
  fetchOfficialNotices,
} from '@/components/admin/notices/noticeService';
import type { OfficialNotice } from '@/components/admin/notices/types';

interface NotificationItem {
  recipient_id: string;
  notification_id: string;
  title: string;
  message: string;
  type: 'INFO' | 'PROMO' | 'SYSTEM' | 'ALERT';
  link?: string | null;
  target_audience: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationsViewProps {
  userId: string;
  onBack: () => void;
  targetAudience?: string[];
}

function extractMemoNo(text?: string | null): string | null {
  if (!text) return null;
  const match = text.match(/\bNOT-\d{4}-\d+\b/i);
  return match ? match[0].toUpperCase() : null;
}

function isOfficialNoticeItem(item: NotificationItem): boolean {
  return (
    item.title?.startsWith('Official Notice:') ||
    Boolean(extractMemoNo(item.message))
  );
}

export default function NotificationsView({
  userId,
  onBack,
  targetAudience
}: NotificationsViewProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeNotice, setActiveNotice] = useState<OfficialNotice | null>(null);
  const [loadingNoticeId, setLoadingNoticeId] = useState<string | null>(null);
  const [acknowledgedIds, setAcknowledgedIds] = useState<Set<string>>(
    () => new Set()
  );

  const activeAudiences = useMemo(() => {
    return targetAudience && targetAudience.length > 0
      ? targetAudience.map((a) => a.toUpperCase())
      : ['CUSTOMER', 'ALL', 'SPECIFIC', 'AMBASSADOR'];
  }, [targetAudience]);

  const getRelativeTime = (dateString: string) => {
    if (!dateString) return 'Recently';
    const now = new Date();
    const past = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays}d ago`;

    return past.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'PROMO':
        return { label: 'OFFER', bg: '#1C102B', color: '#C084FC', border: '#3B0764' };
      case 'ALERT':
        return { label: 'ALERT', bg: '#2A0808', color: '#F87171', border: '#450A0A' };
      case 'SYSTEM':
        return { label: 'SYSTEM', bg: '#0F172A', color: '#38BDF8', border: '#1E293B' };
      default:
        return { label: 'INFO', bg: '#18181B', color: '#A1A1AA', border: '#27272A' };
    }
  };

  const fetchNotifications = useCallback(
    async (isSilent = false) => {
      if (!isSilent) {
        setLoading(true);
      }

      try {
        if (!userId) {
          setNotifications([]);
          setAcknowledgedIds(new Set());
          return;
        }

        const [recipientsRes, ackIdsRes] = await Promise.all([
          supabase
            .from('notification_recipients')
            .select('id, notification_id, is_read')
            .eq('user_id', userId),
          fetchAcknowledgedNoticeIds(userId).catch((err) => {
            console.error('Fetch acknowledgements error:', err);
            return [] as string[];
          }),
        ]);

        setAcknowledgedIds(new Set(ackIdsRes));

        const { data: recipients, error: recipError } = recipientsRes;
        if (recipError) {
          console.error('Fetch recipient error:', recipError.message);
          setNotifications([]);
          return;
        }

        if (!recipients || recipients.length === 0) {
          setNotifications([]);
          return;
        }

        const notifIds = recipients.map((r) => r.notification_id);

        const { data: notifsData, error: notifError } = await supabase
          .from('notifications')
          .select('*')
          .in('id', notifIds)
          .in('target_audience', activeAudiences);

        if (notifError) {
          console.error('Fetch notification error:', notifError.message);
          return;
        }

        const recipMap = recipients.reduce((acc, item) => {
          acc[item.notification_id] = { is_read: item.is_read, recipient_id: item.id };
          return acc;
        }, {} as Record<string, { is_read: boolean; recipient_id: string }>);

        const formatted: NotificationItem[] = (notifsData || [])
          .map((notif) => {
            const userRecip = recipMap[notif.id];
            if (!userRecip) return null;
            return {
              recipient_id: userRecip.recipient_id,
              notification_id: notif.id,
              title: notif.title,
              message: notif.message,
              type: notif.type,
              link: notif.link,
              target_audience: notif.target_audience,
              is_read: userRecip.is_read,
              created_at: notif.created_at || new Date().toISOString(),
            };
          })
          .filter((item): item is NotificationItem => item !== null)
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        setNotifications(formatted);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        if (!isSilent) {
          setLoading(false);
        }
      }
    },
    [userId, activeAudiences]
  );

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setAcknowledgedIds(new Set());
      setLoading(false);
      return;
    }

    fetchNotifications(false);

    const channel = supabase
      .channel(`user_recipients_${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notification_recipients',
          filter: `user_id=eq.${userId}`
        },
        () => {
          fetchNotifications(true);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, fetchNotifications]);

  const markAsRead = async (recipientId: string, currentStatus: boolean) => {
    if (currentStatus) return;

    setNotifications((prev) =>
      prev.map((item) => (item.recipient_id === recipientId ? { ...item, is_read: true } : item))
    );

    const { error } = await supabase
      .from('notification_recipients')
      .update({ is_read: true })
      .eq('id', recipientId);

    if (error) {
      console.error('Failed to update recipient is_read status:', error.message);
    }
  };

  const markAllAsRead = async () => {
    const unreadRecipientIds = notifications.filter((n) => !n.is_read).map((n) => n.recipient_id);
    if (unreadRecipientIds.length === 0) return;

    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));

    const { error } = await supabase
      .from('notification_recipients')
      .update({ is_read: true })
      .in('id', unreadRecipientIds);

    if (error) {
      console.error('Failed to mark all notifications as read:', error.message);
    }
  };

  const deleteNotification = async (e: React.MouseEvent, recipientId: string) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((item) => item.recipient_id !== recipientId));
    if (expandedId === recipientId) setExpandedId(null);

    const { error } = await supabase
      .from('notification_recipients')
      .delete()
      .eq('id', recipientId);

    if (error) {
      console.error('Failed to delete notification:', error.message);
    }
  };

  const handleOpenOfficialNotice = async (e: React.MouseEvent, item: NotificationItem) => {
    e.stopPropagation();
    markAsRead(item.recipient_id, item.is_read);

    const memoNo = extractMemoNo(item.message);
    setLoadingNoticeId(item.recipient_id);
    try {
      let matched: OfficialNotice | null = null;
      if (memoNo) {
        matched = await fetchOfficialNoticeByMemoNo(memoNo);
      }
      if (!matched) {
        const list = await fetchOfficialNotices({
          query: item.title.replace(/^Official Notice:\s*/i, ''),
          status: 'PUBLISHED',
        });
        matched = list[0] || null;
      }

      if (matched) {
        setActiveNotice(matched);
      } else {
        setExpandedId(item.recipient_id);
      }
    } catch (err) {
      console.error('Failed to load official notice:', err);
      setExpandedId(item.recipient_id);
    } finally {
      setLoadingNoticeId(null);
    }
  };

  const handleCardClick = (item: NotificationItem) => {
    markAsRead(item.recipient_id, item.is_read);
    setExpandedId((prev) => (prev === item.recipient_id ? null : item.recipient_id));
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const filteredNotifications = notifications.filter((item) => {
    if (filter === 'unread') return !item.is_read;
    return true;
  });

  return (
    <div style={{
      maxWidth: '600px',
      margin: '0 auto',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: loading ? 'transparent' : '#000000',
      color: '#FFF',
      overflow: 'hidden'
    }}>
      <div style={{
        flexShrink: 0,
        backgroundColor: 'rgba(9, 9, 11, 0.95)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        padding: '16px 14px',
        borderBottom: '1px solid #18181B',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 50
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

          <h2 style={{ fontSize: '18px', fontWeight: '600', margin: 0, letterSpacing: '0.2px', color: '#FFFFFF' }}>
            Notifications
          </h2>
        </div>

        <button
          onClick={() => setFilter((prev) => (prev === 'unread' ? 'all' : 'unread'))}
          style={{
            padding: '6px 16px',
            borderRadius: '20px',
            fontSize: '12px',
            fontWeight: '500',
            border: filter === 'unread' ? '1px solid #FFFFFF' : '1px solid #27272A',
            background: filter === 'unread' ? 'rgba(255, 255, 255, 0.12)' : '#121212',
            color: filter === 'unread' ? '#FFFFFF' : '#71717A',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            outline: 'none'
          }}
        >
          Unread {unreadCount > 0 ? `(${unreadCount})` : ''}
        </button>
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 12px 32px 12px',
        WebkitOverflowScrolling: 'touch',
        visibility: loading ? 'hidden' : 'visible',
        pointerEvents: loading ? 'none' : 'auto',
      }}>
        {unreadCount > 0 && filter === 'all' && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px', paddingRight: '4px' }}>
            <button
              onClick={markAllAsRead}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#71717A',
                fontSize: '11px',
                fontWeight: '500',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <CheckIcon width={12} height={12} stroke="#71717A" />
              <span>Mark all read</span>
            </button>
          </div>
        )}

        {filteredNotifications.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '80px 20px',
            textAlign: 'center'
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
              <NotificationIcon width={22} height={22} stroke="#52525B" />
            </div>

            <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', color: '#FFFFFF', fontWeight: '500', letterSpacing: '0.2px' }}>
              No Notifications
            </h3>

            <p style={{ margin: 0, fontSize: '12px', color: '#71717A', maxWidth: '270px', lineHeight: '1.5' }}>
              Important announcements and updates will appear here when available.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {filteredNotifications.map((item) => {
              const badge = getTypeBadge(item.type);
              const isExpanded = expandedId === item.recipient_id;
              const isNotice = isOfficialNoticeItem(item);
              const isLoadingNotice = loadingNoticeId === item.recipient_id;

              return (
                <div
                  key={item.recipient_id}
                  onClick={() => handleCardClick(item)}
                  style={{
                    background: item.is_read ? '#09090B' : '#121212',
                    border: '1px solid',
                    borderColor: item.is_read ? '#27272A' : 'rgba(255, 255, 255, 0.35)',
                    borderRadius: '12px',
                    padding: '16px',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'border-color 0.25s ease, background-color 0.25s ease'
                  }}
                >
                  {!item.is_read && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '18px',
                        left: '8px',
                        width: '6px',
                        height: '6px',
                        borderRadius: '50%',
                        backgroundColor: '#3B82F6'
                      }}
                    />
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: '700',
                          padding: '3px 7px',
                          borderRadius: '4px',
                          backgroundColor: badge.bg,
                          color: badge.color,
                          border: `1px solid ${badge.border}`,
                          letterSpacing: '0.6px'
                        }}
                      >
                        {isNotice ? 'NOTICE' : badge.label}
                      </span>
                      <span style={{ fontSize: '11px', color: '#71717A' }}>
                        {getRelativeTime(item.created_at)}
                      </span>
                    </div>

                    <button
                      onClick={(e) => deleteNotification(e, item.recipient_id)}
                      title="Delete"
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#52525B',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        outline: 'none'
                      }}
                    >
                      <CloseIcon width={14} height={14} stroke="#71717A" />
                    </button>
                  </div>

                  <h3 style={{ margin: '0 0 6px 0', fontSize: '14px', fontWeight: '600', color: '#FFFFFF', lineHeight: '1.3' }}>
                    {item.title}
                  </h3>

                  <p style={{
                    margin: 0,
                    fontSize: '13px',
                    color: item.is_read ? '#8E8E93' : '#A1A1AA',
                    lineHeight: '1.5',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                    whiteSpace: isExpanded ? 'pre-line' : 'normal',
                    display: isExpanded ? '-webkit-box' : 'block',
                    WebkitLineClamp: isExpanded ? 'unset' : 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxHeight: isExpanded ? '1000px' : '58px',
                    transition: 'max-height 0.35s cubic-bezier(0.4, 0, 0.2, 1), color 0.25s ease'
                  }}>
                    {item.message}
                  </p>

                  {isNotice ? (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                      <button
                        type="button"
                        disabled={isLoadingNotice}
                        onClick={(e) => handleOpenOfficialNotice(e, item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '6px 14px',
                          borderRadius: '6px',
                          backgroundColor: '#18181B',
                          border: '1px solid #27272A',
                          color: '#FFFFFF',
                          fontSize: '12px',
                          fontWeight: '500',
                          cursor: isLoadingNotice ? 'default' : 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {isLoadingNotice ? 'Loading...' : 'View'}
                      </button>
                    </div>
                  ) : (
                    item.link && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            padding: '6px 14px',
                            borderRadius: '6px',
                            backgroundColor: '#18181B',
                            border: '1px solid #27272A',
                            color: '#FFFFFF',
                            fontSize: '12px',
                            fontWeight: '500',
                            textDecoration: 'none',
                            transition: 'all 0.2s ease'
                          }}
                        >
                          Explore
                        </a>
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <OfficialNoticeModal
        notice={activeNotice}
        onClose={() => setActiveNotice(null)}
        canAcknowledge={true}
        initialAcknowledged={
          activeNotice ? acknowledgedIds.has(activeNotice.id) : false
        }
        onAcknowledge={async (noticeId) => {
          await acknowledgeNotice(noticeId);
          setAcknowledgedIds((prev) => {
            const next = new Set(prev);
            next.add(noticeId);
            return next;
          });
        }}
      />
    </div>
  );
}
