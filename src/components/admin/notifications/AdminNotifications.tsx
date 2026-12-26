import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import {
  HistoryIcon,
  PlusIcon,
  CloseIcon,
  CheckIcon,
} from '@/components/icons';
import NotificationLogs from './NotificationLogs';
import RecipientPickerModal, {
  NotificationUserProfile,
} from './RecipientPickerModal';
import {
  CategoryType,
  dispatchNotificationRecord,
  resolveTargetAudience,
} from './dispatchService';
import { OfficialNoticesPanel } from '@/components/admin/notices/OfficialNoticesPanel';
import type { OfficialNotice } from '@/components/admin/notices/types';

interface AdminNotificationsProps {
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  onSearchVisibilityChange?: (visible: boolean) => void;
  onRecipientModalChange?: (open: boolean) => void;
  onComposerOpenChange?: (open: boolean) => void;
  onCloseSearch?: () => void;
}

export default function AdminNotifications({
  searchQuery = '',
  onSearchVisibilityChange,
  onRecipientModalChange,
  onComposerOpenChange,
  onCloseSearch,
}: AdminNotificationsProps) {
  const [view, setView] = useState<'create' | 'logs' | 'notices'>('create');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<NotificationUserProfile[]>([]);
  const [, setLoadingUsers] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<CategoryType | null>(null);
  const [link, setLink] = useState('');
  const [sendPush, setSendPush] = useState(true);

  const [btnState, setBtnState] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const [btnErrorText, setBtnErrorText] = useState('');

  const mutedText = '#9A9AA2';
  const softText = '#C4C4CC';

  useEffect(() => {
    const visible = view === 'logs' || view === 'notices' || isModalOpen;
    onSearchVisibilityChange?.(visible);
    if (!visible) {
      onCloseSearch?.();
    }
  }, [view, isModalOpen, onSearchVisibilityChange, onCloseSearch]);

  useEffect(() => {
    onRecipientModalChange?.(isModalOpen);
  }, [isModalOpen, onRecipientModalChange]);

  useEffect(() => {
    if (view !== 'notices') {
      onComposerOpenChange?.(false);
    }
  }, [view, onComposerOpenChange]);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, name, role');

      if (error) throw error;
      if (data) setAllUsers(data);
    } catch (err: any) {
      console.error('Error fetching users:', err.message);
    } finally {
      setLoadingUsers(false);
    }
  };

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((uId) => uId !== id) : [...prev, id]
    );
  };

  const triggerError = (msg: string) => {
    setBtnErrorText(msg);
    setBtnState('error');
    setTimeout(() => {
      setBtnState('idle');
      setBtnErrorText('');
    }, 2500);
  };

  const handleOfficialNoticePublished = async (notice: OfficialNotice) => {
    const roles = Array.isArray(notice.audience_roles)
      ? notice.audience_roles.map((r) => String(r).toUpperCase())
      : [];

    if (roles.length === 0) {
      throw new Error('NO AUDIENCE ROLES RETURNED FROM PUBLISH');
    }

    const { data: matchedProfiles, error: profileErr } = await supabase
      .from('profiles')
      .select('id, role');

    if (profileErr) {
      throw new Error(profileErr.message || 'FAILED TO LOAD RECIPIENTS');
    }

    const recipientIds = (matchedProfiles || [])
      .filter((u) => roles.includes((u.role || '').toUpperCase()))
      .map((u) => u.id);

    if (recipientIds.length === 0) {
      throw new Error(`NO USERS FOUND FOR ROLES: ${roles.join(', ')}`);
    }

    const { pushFailed } = await dispatchNotificationRecord({
      title: `Official Notice: ${notice.title}`,
      message: `${notice.memo_no} — ${notice.subject}`,
      type: 'ALERT',
      link: '/notifications',
      recipientUserIds: recipientIds,
      targetAudience: 'SPECIFIC',
      sendPush: true,
    });

    if (pushFailed) {
      throw new Error('NOTICE SAVED, BUT PUSH DELIVERY FAILED');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedUserIds.length === 0) {
      triggerError('SELECT RECIPIENTS');
      return;
    }
    if (!type) {
      triggerError('SELECT A CATEGORY');
      return;
    }
    if (!title.trim() || !message.trim()) {
      triggerError('TITLE & MESSAGE REQUIRED');
      return;
    }

    setBtnState('loading');

    try {
      const targetAudience = resolveTargetAudience(
        allUsers,
        selectedUserIds,
        roleFilter
      );

      const { pushFailed } = await dispatchNotificationRecord({
        title,
        message,
        type,
        link,
        recipientUserIds: selectedUserIds,
        targetAudience,
        sendPush,
      });

      if (pushFailed) {
        triggerError('SAVED, PUSH FAILED');
        return;
      }

      setBtnState('success');
      setTitle('');
      setMessage('');
      setLink('');
      setType(null);
      setSendPush(true);
      setSelectedUserIds([]);

      setTimeout(() => {
        setBtnState('idle');
      }, 2500);
    } catch (err: any) {
      triggerError(
        err.message ? err.message.toUpperCase() : 'FAILED TO DISPATCH'
      );
    }
  };

  const underlineInputStyle: React.CSSProperties = {
    width: '100%',
    background: 'transparent',
    border: 'none',
    borderBottom: '1px solid #2A2A30',
    padding: '12px 0',
    color: '#FFFFFF',
    fontSize: '13px',
    lineHeight: '1.5',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
    borderRadius: 0,
    transition: 'border-color 0.2s ease',
  };

  if (view === 'logs') {
    return (
      <NotificationLogs
        searchQuery={searchQuery}
        onBack={() => {
          onCloseSearch?.();
          setView('create');
        }}
      />
    );
  }

  return (
    <div
      style={{
        maxWidth: '540px',
        margin: '0 auto',
        color: '#FFF',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        padding: '16px 12px',
        paddingBottom: '120px',
      }}
    >
      <style>{`
        input::placeholder, textarea::placeholder { color: ${mutedText} !important; opacity: 1 !important; }
        textarea::-webkit-scrollbar, .sheet-scroll::-webkit-scrollbar { width: 2px; }
        textarea::-webkit-scrollbar-thumb, .sheet-scroll::-webkit-scrollbar-thumb { background: #34343C; }
      `}</style>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={() => {
              onCloseSearch?.();
              setView('create');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              fontSize: '11px',
              fontWeight: '700',
              letterSpacing: '2px',
              color: view === 'create' ? '#FFF' : mutedText,
              cursor: 'pointer',
            }}
          >
            DISPATCH
          </button>

          <button
            type="button"
            onClick={() => {
              onCloseSearch?.();
              setView('notices');
            }}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              fontSize: '11px',
              fontWeight: '700',
              letterSpacing: '2px',
              color: view === 'notices' ? '#FFF' : mutedText,
              cursor: 'pointer',
            }}
          >
            NOTICES
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseSearch?.();
            setView('logs');
          }}
          style={{
            background: 'transparent',
            border: 'none',
            color: softText,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '10px',
            fontWeight: '600',
            letterSpacing: '1px',
            cursor: 'pointer',
            padding: '2px 0',
            transition: 'color 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#FFF')}
          onMouseLeave={(e) => (e.currentTarget.style.color = softText)}
        >
          <HistoryIcon style={{ width: 13, height: 13 }} />
          <span>LOGS</span>
        </button>
      </div>

      {view === 'notices' ? (
        <OfficialNoticesPanel
          isAdmin={true}
          searchQuery={searchQuery}
          onComposerOpenChange={onComposerOpenChange}
          onNoticePublished={handleOfficialNoticePublished}
        />
      ) : (
        <form
          onSubmit={handleSend}
          style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}
        >
          <div>
            <span
              style={{
                display: 'block',
                fontSize: '9.5px',
                color: softText,
                fontWeight: '700',
                letterSpacing: '1.5px',
                marginBottom: '8px',
              }}
            >
              RECIPIENTS
            </span>

            <div
              style={{
                background: '#0A0A0D',
                border: '1px solid #222228',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span
                  style={{
                    fontSize: '11.5px',
                    color: selectedUserIds.length > 0 ? '#FFF' : softText,
                    fontWeight: '500',
                  }}
                >
                  {selectedUserIds.length === 0
                    ? 'No recipients selected'
                    : `${selectedUserIds.length} recipient(s)`}
                </span>

                <div
                  style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
                >
                  {selectedUserIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: softText,
                        fontSize: '9.5px',
                        fontWeight: '700',
                        letterSpacing: '1px',
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      CLEAR
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onCloseSearch?.();
                      setIsModalOpen(true);
                    }}
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      background: '#16161B',
                      border: '1px solid #303038',
                      color: '#FFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <PlusIcon style={{ width: 11, height: 11 }} />
                  </button>
                </div>
              </div>

              {selectedUserIds.length > 0 && (
                <div
                  className="sheet-scroll"
                  style={{
                    maxHeight: '90px',
                    overflowY: 'auto',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '6px',
                    paddingTop: '4px',
                  }}
                >
                  {selectedUserIds.map((id) => {
                    const u = allUsers.find((x) => x.id === id);
                    return (
                      <div
                        key={id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#15151A',
                          border: '1px solid #2E2E36',
                          borderRadius: '12px',
                          padding: '3px 8px',
                          fontSize: '10px',
                          color: '#E6E6EC',
                        }}
                      >
                        <span>{u?.name || u?.email || id}</span>
                        <button
                          type="button"
                          onClick={() => toggleSelectUser(id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: softText,
                            cursor: 'pointer',
                            padding: '0 1px',
                            display: 'flex',
                            alignItems: 'center',
                          }}
                        >
                          <CloseIcon style={{ width: 9, height: 9 }} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div>
            <span
              style={{
                display: 'block',
                fontSize: '9.5px',
                color: softText,
                fontWeight: '700',
                letterSpacing: '1.5px',
                marginBottom: '8px',
              }}
            >
              CATEGORY
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {(['INFO', 'PROMO', 'ALERT', 'SYSTEM'] as const).map((cat) => {
                const active = type === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setType(cat)}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      fontSize: '10px',
                      fontWeight: '700',
                      letterSpacing: '1px',
                      background: active ? '#141419' : 'transparent',
                      color: active ? '#FFFFFF' : softText,
                      border: `1px solid ${active ? '#FFFFFF' : '#24242B'}`,
                      borderRadius: '6px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            placeholder="Notification title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={underlineInputStyle}
          />

          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '9.5px',
                  color: softText,
                  fontWeight: '700',
                  letterSpacing: '1.5px',
                }}
              >
                MESSAGE
              </span>
              <span style={{ fontSize: '9.5px', color: mutedText }}>
                {message.length} chars
              </span>
            </div>
            <textarea
              rows={2}
              placeholder="Message content..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              style={{ ...underlineInputStyle, resize: 'none', minHeight: '44px' }}
            />
          </div>

          <input
            type="url"
            placeholder="Action link (optional)"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            style={underlineInputStyle}
          />

          <div>
            <span
              style={{
                display: 'block',
                fontSize: '9.5px',
                color: softText,
                fontWeight: '700',
                letterSpacing: '1.5px',
                marginBottom: '8px',
              }}
            >
              PREVIEW
            </span>
            <div
              style={{
                background: '#0A0A0D',
                border: '1px solid #222228',
                borderRadius: '8px',
                padding: '12px 14px',
                display: 'flex',
                gap: '10px',
                alignItems: 'flex-start',
              }}
            >
              <div
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: type ? '#FFFFFF' : '#555560',
                  marginTop: '5px',
                }}
              />
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span
                    style={{ fontSize: '11.5px', fontWeight: '600', color: '#FFF' }}
                  >
                    {title || 'Notification Title'}
                  </span>
                  <span style={{ fontSize: '9.5px', color: mutedText }}>Now</span>
                </div>
                <p
                  style={{
                    margin: '3px 0 0 0',
                    fontSize: '11.5px',
                    color: softText,
                    lineHeight: '1.45',
                  }}
                >
                  {message || 'Notification content will appear here...'}
                </p>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              marginTop: '2px',
            }}
          >
            <div
              onClick={() => setSendPush((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: sendPush ? '#101015' : '#0A0A0D',
                border: `1px solid ${sendPush ? '#353540' : '#222228'}`,
                borderRadius: '8px',
                padding: '11px 14px',
                cursor: 'pointer',
                userSelect: 'none',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: '700',
                    letterSpacing: '1.5px',
                    color: sendPush ? '#FFFFFF' : softText,
                  }}
                >
                  SEND PUSH NOTIFICATION
                </span>
                <span style={{ fontSize: '10.5px', color: mutedText }}>
                  {sendPush
                    ? 'Delivers to active subscribed devices'
                    : 'In-app notification center only'}
                </span>
              </div>

              <div
                style={{
                  width: '17px',
                  height: '17px',
                  borderRadius: '4px',
                  border: `1px solid ${sendPush ? '#FFFFFF' : '#52525C'}`,
                  background: sendPush ? '#FFFFFF' : 'transparent',
                  color: '#000000',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                {sendPush && <CheckIcon style={{ width: 10, height: 10 }} />}
              </div>
            </div>

            <button
              type="submit"
              disabled={btnState !== 'idle'}
              style={{
                padding: '13px',
                background: btnState === 'success' ? '#FFFFFF' : '#111116',
                color: btnState === 'success' ? '#000000' : '#FFFFFF',
                fontWeight: '700',
                fontSize: '10.5px',
                letterSpacing: '2px',
                border: `1px solid ${
                  btnState === 'success'
                    ? '#FFFFFF'
                    : btnState === 'error'
                      ? '#A1A1AA'
                      : '#3A3A44'
                }`,
                borderRadius: '6px',
                cursor: btnState !== 'idle' ? 'default' : 'pointer',
                opacity: btnState === 'loading' ? 0.65 : 1,
                transition: 'all 0.25s ease',
              }}
            >
              {btnState === 'loading' && 'SENDING...'}
              {btnState === 'success' && 'SENT SUCCESSFULLY'}
              {btnState === 'error' && (btnErrorText || 'FAILED')}
              {btnState === 'idle' && `DISPATCH (${selectedUserIds.length})`}
            </button>
          </div>
        </form>
      )}

      <RecipientPickerModal
        isOpen={isModalOpen}
        onClose={() => {
          onCloseSearch?.();
          setIsModalOpen(false);
        }}
        allUsers={allUsers}
        selectedUserIds={selectedUserIds}
        onToggleUser={toggleSelectUser}
        onSetSelectedUserIds={setSelectedUserIds}
        searchQuery={searchQuery}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
      />
    </div>
  );
}
