import React, { useEffect, useState } from 'react';
import { BackIcon, GroupIcon, HistoryIcon, SettingsIcon } from '@/components/icons';
import * as styles from './AdminMessages.styles';

interface ChatThread {
  id?: string;
  profileId?: string;
  avatarUrl?: string | null;
  messagingPaused?: boolean;
}

interface ChatHeaderProps {
  activeThread: ChatThread | null | undefined;
  headerTitle?: string;
  headerSubtitle?: string;
  onBack: () => void;
  openDrawer: () => void;
  isMessagingPaused?: boolean;
  togglingPause?: boolean;
  isHistoryMode?: boolean;
  isControlOpen?: boolean;
  onToggleHistoryMode?: () => void;
  onToggleControlPanel?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  activeThread,
  headerTitle,
  headerSubtitle,
  onBack,
  openDrawer,
  isMessagingPaused = false,
  togglingPause = false,
  isHistoryMode = false,
  isControlOpen = false,
  onToggleHistoryMode,
  onToggleControlPanel,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  const isGroupChat = activeThread?.id === 'all_staff';
  const paused = Boolean(isMessagingPaused ?? activeThread?.messagingPaused);

  useEffect(() => {
    setImageFailed(false);
  }, [activeThread?.avatarUrl, activeThread?.id]);

  const handleBackClick = () => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const fromParam = params.get('from');
      const isFromAmbassador = fromParam === 'ambassadors' || fromParam === 'ambassador';

      if (isFromAmbassador) {
        const targetUrl = '/admin?tab=ambassadors';
        window.history.replaceState({}, '', targetUrl);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
    onBack();
  };

  const showAvatarImage = Boolean(activeThread?.avatarUrl) && !imageFailed && !isGroupChat;
  const fallbackInitial = headerTitle ? headerTitle.trim().charAt(0).toUpperCase() || 'U' : 'U';

  return (
    <div style={{ ...styles.whatsappHeaderStyle, position: 'relative' }}>
      <button type="button" onClick={handleBackClick} style={styles.backBtnStyle} aria-label="Back">
        <BackIcon />
      </button>

      <button
        type="button"
        onClick={openDrawer}
        aria-label={headerTitle ? `Open details for ${headerTitle}` : 'Open chat details'}
        style={{
          ...styles.headerAvatarStyle,
          overflow: 'hidden',
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        {isGroupChat ? (
          <GroupIcon size={18} color="#ffffff" />
        ) : showAvatarImage ? (
          <img
            src={activeThread?.avatarUrl || ''}
            alt={headerTitle || 'User avatar'}
            onError={() => setImageFailed(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <span style={{ color: '#ffffff', fontWeight: 600, fontSize: '13px', lineHeight: 1 }}>
            {fallbackInitial}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={openDrawer}
        style={{
          ...styles.headerInfoStyle,
          background: 'transparent',
          border: 'none',
          padding: 0,
          textAlign: 'left',
          cursor: 'pointer',
          minWidth: 0,
          flex: 1,
        }}
      >
        <span style={{ ...styles.headerNameTitle, color: '#ffffff', display: 'block' }}>
          {headerTitle || 'Conversation'}
        </span>
        {headerSubtitle && (
          <span style={{ ...styles.headerSubtitleStyle, color: '#bbbbbb', display: 'block' }}>
            {headerSubtitle}
          </span>
        )}
      </button>

      {!isGroupChat && activeThread?.id && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {onToggleHistoryMode && (
            <button
              type="button"
              onClick={onToggleHistoryMode}
              aria-label="Pause and resume history"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                border: isHistoryMode
                  ? '1px solid rgba(255, 255, 255, 0.45)'
                  : '1px solid rgba(255, 255, 255, 0.16)',
                backgroundColor: isHistoryMode
                  ? 'rgba(255, 255, 255, 0.16)'
                  : 'rgba(255, 255, 255, 0.06)',
                color: '#ffffff',
              }}
            >
              <HistoryIcon width={16} height={16} />
            </button>
          )}

          {onToggleControlPanel && (
            <button
              type="button"
              disabled={togglingPause}
              onClick={onToggleControlPanel}
              aria-label="Messaging pause settings"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: togglingPause ? 'default' : 'pointer',
                border: paused
                  ? '1px solid rgba(239, 68, 68, 0.65)'
                  : isControlOpen
                    ? '1px solid rgba(255, 255, 255, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.16)',
                backgroundColor: paused
                  ? 'rgba(239, 68, 68, 0.18)'
                  : 'rgba(255, 255, 255, 0.06)',
                color: paused ? '#fca5a5' : '#e4e4e7',
              }}
            >
              <SettingsIcon width={16} height={16} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
