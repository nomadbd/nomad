import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import {
  AdminMessagesProps,
  useAdminMessages,
  MessageSidebar,
  ChatHeader,
  MessageList,
  ChatInput,
  NewChatModal,
  UserDetailDrawer,
} from './index';
import { PauseAuditEntry } from './types';
import { MessagesErrorBoundary } from './MessagesErrorBoundary';
import { supabase } from '@/supabaseClient';
import * as styles from './AdminMessages.styles';

type ThreadViewMode = 'chat' | 'history' | 'settings';

interface ExtendedAdminMessagesProps extends AdminMessagesProps {
  isAddOpen?: boolean;
  onCloseAdd?: () => void;
  isSearchOpen?: boolean;
}

const AdminMessagesContent: React.FC<ExtendedAdminMessagesProps> = ({
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
  activeThreadId: propActiveThreadId = null,
  onSelectThread,
  onNavigateToTab,
}) => {
  const {
    activeThreadId,
    activeThread,
    filteredThreads,
    allUsers,
    roleFilter,
    setRoleFilter,
    inputText,
    setInputText,
    loading,
    errorMsg,
    isDrawerOpen,
    openDrawer,
    closeDrawer,
    handleSelectThread,
    handleSendMessage,
    setThreadMessagingPaused,
    fetchCommunicationsAndUsers,
    adminEmail,
  } = useAdminMessages(searchQuery, propActiveThreadId, onSelectThread);

  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const [newChatSearch, setNewChatSearch] = useState<string>('');
  const [readThreadIds, setReadThreadIds] = useState<Record<string, boolean>>({});
  const [togglingPause, setTogglingPause] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<ThreadViewMode>('chat');
  const [reasonInput, setReasonInput] = useState<string>('');
  const [auditLogs, setAuditLogs] = useState<PauseAuditEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState<boolean>(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevMessageCountRef = useRef<number>(0);
  const prevThreadIdRef = useRef<string | null>(null);
  const viewModeRef = useRef<ThreadViewMode>('chat');

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const targetUserIdFromUrl = searchParams.get('userId') || searchParams.get('recipientId');

  const isOpenedExternally = useRef<boolean>(Boolean(targetUserIdFromUrl || propActiveThreadId));

  const targetProfileId = activeThread?.profileId || activeThread?.id;
  const paused = Boolean(activeThread?.messagingPaused);

  useEffect(() => {
    const currentId = activeThread?.id || null;
    const messages = activeThread?.messages || [];
    const currentCount = messages.length;

    if (prevThreadIdRef.current !== currentId) {
      prevThreadIdRef.current = currentId;
      prevMessageCountRef.current = currentCount;
      return;
    }

    if (targetProfileId && currentCount > prevMessageCountRef.current) {
      const latestMsg = messages[currentCount - 1];
      if (latestMsg && latestMsg.sender === 'ADMIN') {
        const preview = latestMsg.text || '';
        const targetUrl = '/messages';
        supabase.functions
          .invoke('send-push', {
            body: {
              notification_id: `msg_${latestMsg.id}`,
              title: 'New Message from Admin',
              body: preview.length > 80 ? `${preview.slice(0, 80)}...` : preview,
              url: targetUrl,
              type: 'MESSAGE',
              tag: `chat-${activeThread.id}`,
              renotify: true,
              user_ids: [targetProfileId],
            },
          })
          .catch((err) => console.error('Message push error:', err));
      }
    }

    prevMessageCountRef.current = currentCount;
  }, [activeThread?.id, activeThread?.messages, targetProfileId]);

  const loadAuditLogs = useCallback(async () => {
    if (!targetProfileId) return;
    setLoadingAudit(true);
    try {
      const { data: logs, error } = await supabase
        .from('messaging_pause_audit_logs')
        .select('id, action, actor_profile_id, reason, created_at')
        .eq('target_profile_id', targetProfileId)
        .order('created_at', { ascending: false })
        .limit(30);

      if (error || !logs) return;

      const actorIds = Array.from(new Set(logs.map((l) => l.actor_profile_id).filter(Boolean)));
      let actorMap: Record<
        string,
        { name?: string; email?: string; avatar_url?: string | null; designation?: string | null }
      > = {};

      if (actorIds.length > 0) {
        const { data: actors } = await supabase
          .from('profiles')
          .select('id, name, email, avatar_url, designation')
          .in('id', actorIds);

        if (actors) {
          actorMap = actors.reduce(
            (acc, a) => {
              const cleanAvatar =
                a.avatar_url && a.avatar_url !== 'NULL' && String(a.avatar_url).trim() !== ''
                  ? String(a.avatar_url).trim()
                  : null;
              const cleanDesignation =
                a.designation && String(a.designation).trim() !== ''
                  ? String(a.designation).trim()
                  : null;
              acc[a.id] = {
                name: a.name,
                email: a.email,
                avatar_url: cleanAvatar,
                designation: cleanDesignation,
              };
              return acc;
            },
            {} as Record<
              string,
              { name?: string; email?: string; avatar_url?: string | null; designation?: string | null }
            >
          );
        }
      }

      setAuditLogs(
        logs.map((l) => {
          const actor = actorMap[l.actor_profile_id];
          return {
            id: l.id,
            action: l.action,
            actor_profile_id: l.actor_profile_id,
            actor_name: actor?.name || actor?.email || 'Admin',
            actor_email: actor?.email,
            actor_avatar_url: actor?.avatar_url ?? null,
            actor_designation: actor?.designation ?? null,
            reason: l.reason,
            created_at: l.created_at,
          };
        })
      );
    } finally {
      setLoadingAudit(false);
    }
  }, [targetProfileId]);

  useEffect(() => {
    setViewMode('chat');
    setReasonInput('');
    setAuditLogs([]);
  }, [activeThreadId]);

  const handleToggleHistoryMode = () => {
    if (viewMode === 'history') {
      setViewMode('chat');
      return;
    }
    setViewMode('history');
    loadAuditLogs();
  };

  const handleToggleControlPanel = () => {
    setViewMode((prev) => (prev === 'settings' ? 'chat' : 'settings'));
  };

  const handleConfirmPauseChange = async () => {
    if (!activeThread?.id || togglingPause) return;
    setTogglingPause(true);
    try {
      await setThreadMessagingPaused(activeThread.id, !paused, reasonInput);
      setReasonInput('');
      setViewMode('history');
      await loadAuditLogs();
    } catch (err) {
      console.error('Failed to update pause state:', err);
    } finally {
      setTogglingPause(false);
    }
  };

  const clearUserIdParam = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('userId') || url.searchParams.has('recipientId')) {
      url.searchParams.delete('userId');
      url.searchParams.delete('recipientId');
      window.history.replaceState(window.history.state, '', url.pathname + url.search);
    }
  };

  const formatThreadTime = (dateInput?: string | number | Date) => {
    if (!dateInput) return '';
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    if (date >= startOfToday) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
    if (date >= startOfYesterday) {
      return 'Yesterday';
    }
    const diffDays = Math.floor(
      (startOfToday.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 6) return date.toLocaleDateString('en-US', { weekday: 'short' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDateLabel = (dateInput?: string | number | Date) => {
    if (!dateInput) return 'Today';
    if (
      typeof dateInput === 'string' &&
      /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i.test(dateInput.trim())
    ) {
      return 'Today';
    }

    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return 'Today';

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    if (date >= startOfToday) return 'Today';
    if (date >= startOfYesterday) return 'Yesterday';
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleThreadClick = (thread: any) => {
    isOpenedExternally.current = false;
    setReadThreadIds((prev) => ({ ...prev, [thread.id]: true }));
    handleSelectThread(thread);
    if (onCloseAdd) onCloseAdd();
  };

  useEffect(() => {
    if (!activeThreadId) return;

    const handleViewportChange = () => {
      if (window.visualViewport) {
        setViewportHeight(window.visualViewport.height);
        window.scrollTo(0, 0);
      }
    };

    if (window.visualViewport) {
      setViewportHeight(window.visualViewport.height);
      window.visualViewport.addEventListener('resize', handleViewportChange);
      window.visualViewport.addEventListener('scroll', handleViewportChange);
    }

    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;
    const originalWidth = document.body.style.width;
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';

    return () => {
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleViewportChange);
        window.visualViewport.removeEventListener('scroll', handleViewportChange);
      }
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.width = originalWidth;
    };
  }, [activeThreadId]);

  const handleBackAction = useCallback(() => {
    if (viewModeRef.current !== 'chat') {
      setViewMode('chat');
      setReasonInput('');
      return;
    }

    clearUserIdParam();

    if (isOpenedExternally.current) {
      if (onNavigateToTab) {
        onNavigateToTab('staff');
      } else {
        window.history.back();
      }
    } else {
      handleSelectThread(null);
    }
  }, [handleSelectThread, onNavigateToTab]);

  useEffect(() => {
    if (!activeThreadId) return;

    if (!window.history.state?.chatOpenState) {
      window.history.pushState({ chatOpenState: true, threadId: activeThreadId }, '');
    }

    const handlePopState = (e: PopStateEvent) => {
      e.stopImmediatePropagation();
      if (viewModeRef.current !== 'chat') {
        setViewMode('chat');
        setReasonInput('');
        window.history.pushState({ chatOpenState: true, threadId: activeThreadId }, '');
        return;
      }
      handleBackAction();
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [activeThreadId, handleBackAction]);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useLayoutEffect(() => {
    if (activeThreadId && viewMode === 'chat') {
      scrollToBottom();
      const t1 = setTimeout(scrollToBottom, 50);
      const t2 = setTimeout(scrollToBottom, 150);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [activeThreadId, activeThread?.messages?.length, viewportHeight, viewMode]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getResolvedName = (thread: any) => {
    if (!thread) return '';
    if (thread.displayName && thread.displayName.trim()) return thread.displayName;
    if (
      thread.userName &&
      thread.userName.trim() &&
      thread.userName !== thread.assigned_slug &&
      thread.userName !== thread.token
    ) {
      return thread.userName;
    }
    return (
      thread.displayName || thread.userName || thread.userEmail || thread.userPhone || 'GUEST'
    );
  };

  const resolvedThreadName = getResolvedName(activeThread);

  const isEmailSameAsName =
    !resolvedThreadName ||
    resolvedThreadName.toLowerCase().trim() === activeThread?.userEmail?.toLowerCase().trim();

  const headerTitle = isEmailSameAsName
    ? activeThread?.userEmail || activeThread?.userPhone || resolvedThreadName
    : resolvedThreadName;

  const headerSubtitle = isEmailSameAsName
    ? activeThread?.userEmail
      ? activeThread?.userPhone || ''
      : ''
    : activeThread?.userEmail || activeThread?.userPhone || '';

  const enhancedThreads = filteredThreads
    .filter((t) => t.id !== 'all_staff')
    .map((t) => ({
      ...t,
      userName: getResolvedName(t),
    }));

  const sourceUsers = allUsers && allUsers.length > 0 ? allUsers : enhancedThreads;

  const newChatUsers = sourceUsers.filter((t) => {
    if (t.id === 'all_staff') return false;
    const userRole = (t.role || '').toUpperCase();
    if (userRole === 'CUSTOMER') return false;

    if (!newChatSearch.trim()) return true;
    const q = newChatSearch.toLowerCase().trim();
    return (
      t.userName?.toLowerCase().includes(q) ||
      t.userEmail?.toLowerCase().includes(q) ||
      t.userPhone?.toLowerCase().includes(q) ||
      t.designation?.toLowerCase().includes(q) ||
      t.role?.toLowerCase().includes(q)
    );
  });

  const isOpeningDirectChat = Boolean(activeThreadId || targetUserIdFromUrl || propActiveThreadId);

  if (loading || (isOpeningDirectChat && !activeThread)) {
    return (
      <div
        style={{
          ...styles.containerStyle,
          padding: 0,
          minHeight: '100dvh',
          backgroundColor: styles.theme.bgVoid,
        }}
      />
    );
  }

  if (errorMsg) {
    return (
      <div style={{ ...styles.statusContainerStyle, color: '#f87171' }}>
        <span>ERROR: {errorMsg}</span>
        <button type="button" onClick={fetchCommunicationsAndUsers} style={styles.retryBtnStyle}>
          RETRY
        </button>
      </div>
    );
  }

  return (
    <div style={{ ...styles.containerStyle, padding: 0, position: 'relative' }}>
      {!activeThreadId ? (
        <MessageSidebar
          isFilterOpen={isFilterOpen}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          filteredThreads={enhancedThreads}
          readThreadIds={readThreadIds}
          handleThreadClick={handleThreadClick}
          formatThreadTime={formatThreadTime}
          activeThreadId={activeThreadId}
        />
      ) : (
        <div
          style={{
            ...styles.chatScreenContainerStyle,
            height: viewportHeight ? `${viewportHeight}px` : '100dvh',
          }}
        >
          <ChatHeader
            activeThread={activeThread}
            headerTitle={headerTitle}
            headerSubtitle={headerSubtitle}
            onBack={handleBackAction}
            openDrawer={openDrawer}
            isMessagingPaused={paused}
            togglingPause={togglingPause}
            isHistoryMode={viewMode === 'history'}
            isControlOpen={viewMode === 'settings'}
            onToggleHistoryMode={handleToggleHistoryMode}
            onToggleControlPanel={handleToggleControlPanel}
          />

          {viewMode === 'settings' ? (
            <div style={styles.focusPaneStyle}>
              <div style={styles.controlCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
                      {paused ? 'Resume Partner Messaging' : 'Pause Partner Messaging'}
                    </div>
                    <div style={{ fontSize: '11px', color: '#a1a1aa', marginTop: '3px' }}>
                      {paused
                        ? 'Partner is currently locked. Admin messages remain active.'
                        : 'Locks partner messaging immediately while keeping admin access.'}
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '10px',
                      fontWeight: 700,
                      backgroundColor: paused ? styles.theme.dangerBg : styles.theme.successBg,
                      border: `1px solid ${paused ? styles.theme.dangerBorder : styles.theme.successBorder}`,
                      color: paused ? styles.theme.dangerText : styles.theme.successText,
                      flexShrink: 0,
                    }}
                  >
                    {paused ? 'PAUSED' : 'ACTIVE'}
                  </span>
                </div>

                <input
                  type="text"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder={
                    paused
                      ? 'Optional resume note...'
                      : 'Optional reason (e.g., Policy review)...'
                  }
                  style={styles.reasonInputStyle}
                />

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                  <button
                    type="button"
                    disabled={togglingPause}
                    onClick={() => {
                      setViewMode('chat');
                      setReasonInput('');
                    }}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      backgroundColor: styles.theme.bgElevated,
                      color: styles.theme.textSecondary,
                      border: `1px solid ${styles.theme.borderDefault}`,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={togglingPause}
                    onClick={handleConfirmPauseChange}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      backgroundColor: paused ? styles.theme.successSolid : styles.theme.dangerSolid,
                      color: styles.theme.textPrimary,
                      border: 'none',
                      cursor: togglingPause ? 'default' : 'pointer',
                    }}
                  >
                    {togglingPause ? 'Saving...' : paused ? 'Confirm Resume' : 'Confirm Pause'}
                  </button>
                </div>
              </div>
            </div>
          ) : viewMode === 'history' ? (
            <div style={styles.focusPaneStyle}>
              {loadingAudit ? (
                <div style={{ fontSize: '12px', color: '#71717a', padding: '16px 0' }}>
                  Loading history...
                </div>
              ) : auditLogs.length === 0 ? (
                <div style={{ fontSize: '12px', color: '#71717a', padding: '16px 0' }}>
                  No pause/resume history yet.
                </div>
              ) : (
                auditLogs.map((log) => {
                  const isPausedLog = log.action === 'PAUSED';
                  const actorInitial = (log.actor_name || 'A').charAt(0).toUpperCase();
                  return (
                    <div
                      key={log.id}
                      style={{
                        alignSelf: isPausedLog ? 'flex-start' : 'flex-end',
                        maxWidth: '90%',
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: isPausedLog
                          ? '14px 14px 14px 2px'
                          : '14px 14px 2px 14px',
                        backgroundColor: isPausedLog
                          ? styles.theme.dangerBg
                          : styles.theme.successBg,
                        border: `1px solid ${isPausedLog ? styles.theme.dangerBorder : styles.theme.successBorder}`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '8px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              backgroundColor: 'rgba(255, 255, 255, 0.12)',
                              border: '1px solid rgba(255, 255, 255, 0.2)',
                              color: '#ffffff',
                              fontSize: '12px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {log.actor_avatar_url ? (
                              <img
                                src={log.actor_avatar_url}
                                alt={log.actor_name || 'Actor'}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              actorInitial
                            )}
                          </div>

                          <div style={{ minWidth: 0 }}>
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                flexWrap: 'wrap',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: '999px',
                                  backgroundColor: isPausedLog
                                    ? 'rgba(248, 113, 113, 0.18)'
                                    : 'rgba(74, 222, 128, 0.18)',
                                  color: isPausedLog
                                    ? styles.theme.dangerText
                                    : styles.theme.successText,
                                  flexShrink: 0,
                                }}
                              >
                                {log.action}
                              </span>
                              <span
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  color: '#ffffff',
                                }}
                              >
                                {log.actor_name}
                              </span>
                            </div>

                            {log.actor_designation && (
                              <div
                                style={{
                                  fontSize: '10.5px',
                                  color: '#d4d4d8',
                                  marginTop: '2px',
                                }}
                              >
                                {log.actor_designation}
                              </div>
                            )}
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: '10px',
                            color: styles.theme.textSecondary,
                            flexShrink: 0,
                            textAlign: 'right',
                          }}
                        >
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>

                      <div
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          backgroundColor: isPausedLog
                            ? 'rgba(127, 29, 29, 0.25)'
                            : 'rgba(20, 83, 45, 0.25)',
                          border: `1px solid ${isPausedLog ? 'rgba(248, 113, 113, 0.30)' : 'rgba(74, 222, 128, 0.30)'}`,
                          fontSize: '12px',
                          color: '#f4f4f5',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            marginRight: '6px',
                            color: isPausedLog ? styles.theme.dangerText : styles.theme.successText,
                          }}
                        >
                          Reason:
                        </span>
                        {log.reason || 'No reason recorded'}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <MessageList
                activeThread={activeThread}
                chatContainerRef={chatContainerRef as React.RefObject<HTMLDivElement>}
                getDateLabel={getDateLabel}
                currentUserEmail={adminEmail}
              />

              <ChatInput
                inputText={inputText}
                setInputText={setInputText}
                handleSendMessage={handleSendMessage}
                textareaRef={textareaRef as React.RefObject<HTMLTextAreaElement>}
                scrollToBottom={scrollToBottom}
              />
            </>
          )}
        </div>
      )}

      <NewChatModal
        isAddOpen={isAddOpen}
        onCloseAdd={onCloseAdd}
        newChatSearch={newChatSearch}
        setNewChatSearch={setNewChatSearch}
        newChatUsers={newChatUsers}
        handleThreadClick={handleThreadClick}
      />

      <UserDetailDrawer
        isDrawerOpen={isDrawerOpen}
        activeThread={activeThread}
        closeDrawer={closeDrawer}
        headerTitle={headerTitle}
        formatDate={formatDate}
        onNavigateToTab={onNavigateToTab}
      />
    </div>
  );
};

export const AdminMessages: React.FC<ExtendedAdminMessagesProps> = (props) => {
  return (
    <MessagesErrorBoundary>
      <AdminMessagesContent {...props} />
    </MessagesErrorBoundary>
  );
};

export default AdminMessages;
