import React, { useState, useEffect } from 'react';
import * as styles from './AdminMessages.styles';

interface ReadByEntry {
  user_email?: string;
  user_name?: string;
  seen_at?: string;
}

interface MessageListProps {
  activeThread: any;
  chatContainerRef: React.RefObject<HTMLDivElement>;
  getDateLabel: (dateInput?: string | number | Date) => string;
  currentUserEmail?: string;
}

const formatSeenTime = (seenAt?: string): string => {
  if (!seenAt) return '';
  const parsed = new Date(seenAt);
  if (isNaN(parsed.getTime())) return '';

  const now = new Date();
  const isSameDay =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();

  const timePart = parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  if (isSameDay) return timePart;

  const datePart = parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${datePart}, ${timePart}`;
};

export const MessageList: React.FC<MessageListProps> = ({
  activeThread,
  chatContainerRef,
  getDateLabel,
  currentUserEmail,
}) => {
  let lastRenderedDate: string | null = null;
  const isGroupChat = activeThread?.id === 'all_staff';
  const [activeSeenTooltip, setActiveSeenTooltip] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSeenTooltip) return;
    const handleOutsideClick = () => setActiveSeenTooltip(null);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [activeSeenTooltip]);

  return (
    <div ref={chatContainerRef} style={styles.chatFeedStyle}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {activeThread?.messages?.map((msg: any) => {
          const senderEmail = (
            msg.senderEmail ||
            msg.sender_email ||
            msg.sender ||
            ''
          )
            .trim()
            .toLowerCase();
          const currentEmail = (currentUserEmail || '').trim().toLowerCase();

          const isMe = currentEmail
            ? senderEmail === currentEmail
            : msg.sender === 'ADMIN';

          const rawDate =
            msg.createdAt ||
            msg.created_at ||
            msg.date ||
            activeThread?.lastMessageTime ||
            msg.timestamp;

          const currentDateLabel = getDateLabel(rawDate);
          let showDateDivider = false;
          if (currentDateLabel && currentDateLabel !== lastRenderedDate) {
            showDateDivider = true;
            lastRenderedDate = currentDateLabel;
          }

          const displayTime = (() => {
            if (
              typeof msg.timestamp === 'string' &&
              (msg.timestamp.includes('AM') ||
                msg.timestamp.includes('PM') ||
                msg.timestamp.includes(':'))
            ) {
              return msg.timestamp;
            }
            const parsed = new Date(rawDate);
            if (!isNaN(parsed.getTime())) {
              return parsed.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
              });
            }
            return msg.timestamp || '';
          })();

          const senderName =
            msg.senderName ||
            msg.sender_name ||
            (isMe ? 'You' : activeThread?.userName || 'Staff');
          const senderDesignation =
            msg.senderDesignation || msg.sender_designation || '';

          const rawReadBy: ReadByEntry[] = Array.isArray(msg.read_by)
            ? msg.read_by
            : Array.isArray(msg.readBy)
            ? msg.readBy
            : [];

          const readByList = rawReadBy.filter((item) => {
            const itemEmail = (item.user_email || '').trim().toLowerCase();
            if (!itemEmail) return false;
            if (isGroupChat) {
              return itemEmail !== senderEmail;
            }
            return itemEmail !== currentEmail;
          });

          const seenCount = readByList.length;
          const isSending = !msg.id || String(msg.id).startsWith('temp_');
          const isSeenDirect = !isGroupChat && isMe && seenCount > 0;
          const latestSeenAt = readByList.reduce<string | undefined>((latest, entry) => {
            if (!entry.seen_at) return latest;
            if (!latest) return entry.seen_at;
            return new Date(entry.seen_at).getTime() > new Date(latest).getTime()
              ? entry.seen_at
              : latest;
          }, undefined);

          const tickLabel = isSending ? '✓' : '✓✓';
          const tickColor = isSending
            ? '#71717a'
            : isSeenDirect
            ? '#38bdf8'
            : '#a1a1aa';

          const tooltipKey = String(msg.id);

          return (
            <React.Fragment key={msg.id}>
              {showDateDivider && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    margin: '14px 0 6px 0',
                  }}
                >
                  <span
                    style={{
                      fontSize: '10px',
                      fontWeight: 500,
                      color: '#dddddd',
                      backgroundColor: 'rgba(255, 255, 255, 0.12)',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      letterSpacing: '0.4px',
                    }}
                  >
                    {currentDateLabel}
                  </span>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isMe ? 'flex-end' : 'flex-start',
                  position: 'relative',
                }}
              >
                {isGroupChat && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: '6px',
                      marginBottom: '3px',
                      padding: '0 4px',
                    }}
                  >
                    {senderName && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#ffffff',
                          letterSpacing: '0.2px',
                        }}
                      >
                        {senderName}
                      </span>
                    )}
                    {senderDesignation && (
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 500,
                          color: '#d4d4d8',
                        }}
                      >
                        • {senderDesignation}
                      </span>
                    )}
                  </div>
                )}

                <div
                  style={{
                    maxWidth: '85%',
                    padding: '10px 14px',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    fontWeight: 300,
                    backgroundColor: isMe
                      ? 'rgba(255, 255, 255, 0.14)'
                      : 'rgba(255, 255, 255, 0.08)',
                    color: '#ffffff',
                    borderRadius: isMe
                      ? '14px 14px 2px 14px'
                      : '14px 14px 14px 2px',
                    border: isMe
                      ? '1px solid rgba(255, 255, 255, 0.2)'
                      : '1px solid rgba(255, 255, 255, 0.1)',
                    wordBreak: 'break-word',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {msg.text}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    marginTop: '3px',
                    padding: '0 2px',
                    position: 'relative',
                  }}
                >
                  <span
                    style={{
                      fontSize: '10.5px',
                      color: '#aaaaaa',
                      fontWeight: 400,
                    }}
                  >
                    {displayTime}
                  </span>

                  {isMe && !isGroupChat && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveSeenTooltip(
                          activeSeenTooltip === tooltipKey ? null : tooltipKey
                        );
                      }}
                      title={
                        isSeenDirect
                          ? `Seen${latestSeenAt ? ` · ${formatSeenTime(latestSeenAt)}` : ''}`
                          : isSending
                          ? 'Sending'
                          : 'Delivered'
                      }
                      style={{
                        fontSize: '10.5px',
                        color: tickColor,
                        fontWeight: 600,
                        letterSpacing: '-1px',
                        cursor: isSeenDirect ? 'pointer' : 'default',
                        userSelect: 'none',
                      }}
                    >
                      {tickLabel}
                    </span>
                  )}

                  {isSeenDirect && latestSeenAt && (
                    <span
                      style={{
                        fontSize: '10px',
                        color: '#7dd3fc',
                        fontWeight: 400,
                      }}
                    >
                      Seen {formatSeenTime(latestSeenAt)}
                    </span>
                  )}

                  {isGroupChat && (
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveSeenTooltip(
                            activeSeenTooltip === tooltipKey ? null : tooltipKey
                          );
                        }}
                        style={{
                          fontSize: '10px',
                          color: seenCount > 0 ? '#818cf8' : '#666666',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        • {seenCount > 0 ? `Seen by ${seenCount}` : 'Unseen'}
                      </span>

                      {activeSeenTooltip === tooltipKey && seenCount > 0 && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            position: 'absolute',
                            bottom: '18px',
                            right: isMe ? 0 : 'auto',
                            left: isMe ? 'auto' : 0,
                            backgroundColor: '#18181b',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            minWidth: '180px',
                            zIndex: 10,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              color: '#ffffff',
                              marginBottom: '6px',
                              borderBottom: '1px solid #333',
                              paddingBottom: '4px',
                            }}
                          >
                            SEEN BY
                          </div>
                          {readByList.map((item, idx) => (
                            <div
                              key={idx}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                gap: '8px',
                                fontSize: '10px',
                                color: '#ccc',
                                marginBottom: '3px',
                              }}
                            >
                              <span style={{ color: '#fff', fontWeight: 500 }}>
                                {item.user_name || item.user_email}
                              </span>
                              <span style={{ color: '#888', fontSize: '9px' }}>
                                {formatSeenTime(item.seen_at)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {!isGroupChat &&
                    activeSeenTooltip === tooltipKey &&
                    isSeenDirect && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          bottom: '20px',
                          right: 0,
                          backgroundColor: '#18181b',
                          border: '1px solid rgba(255, 255, 255, 0.2)',
                          borderRadius: '8px',
                          padding: '6px 10px',
                          minWidth: '165px',
                          zIndex: 10,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                          fontSize: '10px',
                          color: '#e4e4e7',
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: '2px' }}>
                          SEEN
                        </div>
                        {readByList.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: '8px',
                            }}
                          >
                            <span>{item.user_name || item.user_email}</span>
                            <span style={{ color: '#7dd3fc' }}>
                              {formatSeenTime(item.seen_at)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
