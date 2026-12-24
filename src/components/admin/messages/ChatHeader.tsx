import React, { useEffect, useState } from 'react';
import { BackIcon, GroupIcon } from '@/components/icons';
import { supabase } from '@/supabaseClient';
import * as styles from './AdminMessages.styles';
import { PauseAuditEntry } from './types';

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
  onTogglePause?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  activeThread,
  headerTitle,
  headerSubtitle,
  onBack,
  openDrawer,
  isMessagingPaused = false,
  togglingPause = false,
  onTogglePause,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [showAuditPopover, setShowAuditPopover] = useState(false);
  const [auditLogs, setAuditLogs] = useState<PauseAuditEntry[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const targetProfileId = activeThread?.profileId || activeThread?.id;
  const isGroupChat = activeThread?.id === 'all_staff';
  const paused = Boolean(isMessagingPaused ?? activeThread?.messagingPaused);

  useEffect(() => {
    setImageFailed(false);
    setShowAuditPopover(false);
    setAuditLogs([]);
  }, [activeThread?.avatarUrl, activeThread?.id]);

  const loadAuditLogs = async () => {
    if (!targetProfileId || isGroupChat) return;
    setLoadingAudit(true);
    try {
      const { data: logs, error } = await supabase
        .from('messaging_pause_audit_logs')
        .select('id, action, actor_profile_id, created_at')
        .eq('target_profile_id', targetProfileId)
        .order('created_at', { ascending: false })
        .limit(8);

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
          actor_name: actorMap[l.actor_profile_id]?.name || actorMap[l.actor_profile_id]?.email || 'Admin',
          actor_email: actorMap[l.actor_profile_id]?.email,
          created_at: l.created_at,
        }))
      );
    } finally {
      setLoadingAudit(false);
    }
  };

  const handleBadgeClick = () => {
    const next = !showAuditPopover;
    setShowAuditPopover(next);
    if (next) loadAuditLogs();
  };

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

      {!isGroupChat && activeThread?.id && onTogglePause && (
        <button
          type="button"
          disabled={togglingPause}
          onClick={handleBadgeClick}
          style={{
            padding: '5px 10px',
            borderRadius: '999px',
            fontSize: '11px',
            fontWeight: 600,
            cursor: togglingPause ? 'default' : 'pointer',
            flexShrink: 0,
            outline: 'none',
            border: paused
              ? '1px solid rgba(239, 68, 68, 0.55)'
              : '1px solid rgba(255, 255, 255, 0.16)',
            backgroundColor: paused
              ? 'rgba(239, 68, 68, 0.18)'
              : 'rgba(255, 255, 255, 0.06)',
            color: paused ? '#fca5a5' : '#e4e4e7',
          }}
        >
          {togglingPause ? '...' : paused ? 'Paused' : 'Pause'}
        </button>
      )}

      {showAuditPopover && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: '12px',
            marginTop: '6px',
            width: '270px',
            backgroundColor: '#09090b',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '10px',
            zIndex: 50,
            boxShadow: '0 12px 32px rgba(0,0,0,0.65)',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#e4e4e7' }}>
              Pause / Resume Log
            </span>
            <button
              type="button"
              disabled={togglingPause}
              onClick={async () => {
                if (!onTogglePause) return;
                await onTogglePause();
                await loadAuditLogs();
              }}
              style={{
                padding: '3px 8px',
                borderRadius: '8px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid #3f3f46',
                backgroundColor: paused ? '#18181b' : 'rgba(239, 68, 68, 0.18)',
                color: paused ? '#ffffff' : '#fca5a5',
              }}
            >
              {paused ? 'Resume' : 'Pause Now'}
            </button>
          </div>

          {loadingAudit ? (
            <div style={{ fontSize: '11px', color: '#71717a', padding: '6px 0' }}>Loading...</div>
          ) : auditLogs.length === 0 ? (
            <div style={{ fontSize: '11px', color: '#71717a', padding: '6px 0' }}>
              No pause/resume history yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '180px', overflowY: 'auto' }}>
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    fontSize: '10px',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    backgroundColor: '#121214',
                    border: '1px solid #27272a',
                    color: '#d4d4d8',
                  }}
                >
                  <div style={{ fontWeight: 600, color: log.action === 'PAUSED' ? '#fca5a5' : '#86efac' }}>
                    {log.action} by {log.actor_name}
                  </div>
                  <div style={{ color: '#71717a', marginTop: '2px' }}>
                    {new Date(log.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
