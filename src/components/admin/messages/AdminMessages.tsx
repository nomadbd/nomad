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
import { MessagesErrorBoundary } from './MessagesErrorBoundary';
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

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const targetUserIdFromUrl = searchParams.get('userId') || searchParams.get('recipientId');

  const isOpenedExternally = useRef<boolean>(Boolean(targetUserIdFromUrl || propActiveThreadId));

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

  const handleTogglePause = async () => {
    if (!activeThread?.id || activeThread.id === 'all_staff' || togglingPause) return;
    setTogglingPause(true);
    try {
      await setThreadMessagingPaused(activeThread.id, !Boolean(activeThread.messagingPaused));
    } catch (err) {
      console.error('Failed to toggle pause:', err);
    } finally {
      setTogglingPause(false);
    }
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
    if (activeThreadId) {
      scrollToBottom();
      const t1 = setTimeout(scrollToBottom, 50);
      const t2 = setTimeout(scrollToBottom, 150);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [activeThreadId, activeThread?.messages?.length, viewportHeight]);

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
            isMessagingPaused={Boolean(activeThread?.messagingPaused)}
            togglingPause={togglingPause}
            onTogglePause={handleTogglePause}
          />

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
