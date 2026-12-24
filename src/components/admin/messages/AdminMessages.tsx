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

  const [isHistoryMode, setIsHistoryMode] = useState<boolean>(false);
  const [isControlOpen, setIsControlOpen] = useState<boolean>(false);
  const [reasonInput, setReasonInput] = useState<string>('');
  const [auditLogs, setAuditLogs] = useState<PauseAuditEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState<boolean>(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const targetUserIdFromUrl = searchParams.get('userId') || searchParams.get('recipientId');

  const isOpenedExternally = useRef<boolean>(Boolean(targetUserIdFromUrl || propActiveThreadId));

  const targetProfileId = activeThread?.profileId || activeThread?.id;
  const isGroupChat = activeThread?.id === 'all_staff';
  const paused = Boolean(activeThread?.messagingPaused);

  const loadAuditLogs = useCallback(async () => {
    if (!targetProfileId || isGroupChat) return;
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
      let actorMap: Record<string, { name?: string; email?: string }> = {};

      if (actorIds.length > 0) {
        const { data: actors } = await supabase
          .from('profiles')
          .select('id, name, email')
          .in('id', actorIds);

        if (actors) {
          actorMap = actors.reduce((acc, a) => {
            acc[a.id] = { name: a.name, email: a.email };
            return acc;
          }, {} as Record<string, { name?: string; email?: string }>);
        }
      }

      setAuditLogs(
        logs.map((l) => ({
          id: l.id,
          action: l.action,
          actor_profile_id: l.actor_profile_id,
          actor_name:
            actorMap[l.actor_profile_id]?.name || actorMap[l.actor_profile_id]?.email || 'Admin',
          actor_email: actorMap[l.actor_profile_id]?.email,
          reason: l.reason,
          created_at: l.created_at,
        }))
      );
    } finally {
      setLoadingAudit(false);
    }
  }, [targetProfileId, isGroupChat]);

  useEffect(() => {
    setIsHistoryMode(false);
    setIsControlOpen(false);
    setReasonInput('');
    setAuditLogs([]);
  }, [activeThreadId]);

  const handleToggleHistoryMode = () => {
    const next = !isHistoryMode;
    setIsHistoryMode(next);
    setIsControlOpen(false);
    if (next) loadAuditLogs();
  };

  const handleToggleControlPanel = () => {
    setIsControlOpen((prev) => !prev);
  };

  const handleConfirmPauseChange = async () => {
    if (!activeThread?.id || isGroupChat || togglingPause) return;
    setTogglingPause(true);
    try {
      await setThreadMessagingPaused(activeThread.id, !paused, reasonInput);
      setReasonInput('');
      setIsControlOpen(false);
      if (isHistoryMode) await loadAuditLogs();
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
    if (activeThreadId && !isHistoryMode) {
      scrollToBottom();
      const t1 = setTimeout(scrollToBottom, 50);
      const t2 = setTimeout(scrollToBottom, 150);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [activeThreadId, activeThread?.messages?.length, viewportHeight, isHistoryMode]);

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

  const enhancedThreads = filteredThreads.map((t) => ({
    ...t,
    userName: getResolvedName(t),
  }));

  const sourceUsers = allUsers && allUsers.length > 0 ? allUsers : enhancedThreads;

  const newChatUsers = sourceUsers.filter((t) => {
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
          backgroundColor: '#000000',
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
            isHistoryMode={isHistoryMode}
            isControlOpen={isControlOpen}
            onToggleHistoryMode={handleToggleHistoryMode}
            onToggleControlPanel={handleToggleControlPanel}
          />

          {isControlOpen && !isGroupChat && (
            <div
              style={{
                padding: '12px 14px',
                borderBottom: '1px solid #27272a',
                backgroundColor: '#09090b',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#e4e4e7' }}>
                  {paused ? 'Confirm Resume Messaging' : 'Confirm Pause Messaging'}
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    color: paused ? '#fca5a5' : '#86efac',
                  }}
                >
                  {paused ? 'Currently Paused' : 'Active'}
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
                style={{
                  width: '100%',
                  backgroundColor: '#121214',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                  padding: '9px 12px',
                  color: '#ffffff',
                  fontSize: '12px',
                  outline: 'none',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  disabled={togglingPause}
                  onClick={() => {
                    setIsControlOpen(false);
                    setReasonInput('');
                  }}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: '#18181b',
                    color: '#a1a1aa',
                    border: '1px solid #27272a',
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
                    padding: '6px 12px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: paused ? '#16a34a' : '#dc2626',
                    color: '#ffffff',
                    border: 'none',
                    cursor: togglingPause ? 'default' : 'pointer',
                  }}
                >
                  {togglingPause ? 'Saving...' : paused ? 'Confirm Resume' : 'Confirm Pause'}
                </button>
              </div>
            </div>
          )}

          {isHistoryMode ? (
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '16px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                backgroundColor: '#000000',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '8px',
                  borderBottom: '1px solid #18181b',
                }}
              >
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#e4e4e7' }}>
                  Pause / Resume History
                </span>
                <button
                  type="button"
                  onClick={() => setIsHistoryMode(false)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: '#121214',
                    color: '#ffffff',
                    border: '1px solid #27272a',
                    cursor: 'pointer',
                  }}
                >
                  Back to Chat
                </button>
              </div>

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
                  return (
                    <div
                      key={log.id}
                      style={{
                        alignSelf: isPausedLog ? 'flex-start' : 'flex-end',
                        maxWidth: '88%',
                        width: '100%',
                        padding: '12px 14px',
                        borderRadius: isPausedLog
                          ? '14px 14px 14px 2px'
                          : '14px 14px 2px 14px',
                        backgroundColor: isPausedLog
                          ? 'rgba(239, 68, 68, 0.10)'
                          : 'rgba(34, 197, 94, 0.10)',
                        border: isPausedLog
                          ? '1px solid rgba(239, 68, 68, 0.40)'
                          : '1px solid rgba(34, 197, 94, 0.40)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: isPausedLog ? '#fca5a5' : '#86efac',
                          }}
                        >
                          {log.action} by {log.actor_name}
                        </span>
                        <span style={{ fontSize: '10px', color: '#a1a1aa' }}>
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
                          border: isPausedLog
                            ? '1px solid rgba(248, 113, 113, 0.30)'
                            : '1px solid rgba(74, 222, 128, 0.30)',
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
                            color: isPausedLog ? '#fca5a5' : '#86efac',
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
