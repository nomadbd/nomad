import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import {
  HistoryIcon,
  PlusIcon,
  CloseIcon,
  CheckIcon,
} from '@/components/icons';
import NotificationLogs from './NotificationLogs';

interface UserProfile {
  id: string;
  email?: string;
  name?: string;
  role?: string;
}

type CategoryType = 'INFO' | 'PROMO' | 'SYSTEM' | 'ALERT' | null;

export default function AdminNotifications() {
  const [view, setView] = useState<'create' | 'logs'>('create');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [, setLoadingUsers] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<CategoryType>(null);
  const [link, setLink] = useState('');
  const [sendPush, setSendPush] = useState(true);

  const [btnState, setBtnState] = useState<
    'idle' | 'loading' | 'success' | 'error'
  >('idle');
  const [btnErrorText, setBtnErrorText] = useState('');

  const mutedText = '#9A9AA2';
  const softText = '#C4C4CC';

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

  const filteredUsers = useMemo(() => {
    return allUsers.filter((user) => {
      const userRole = (user.role || '').toUpperCase();

      if (roleFilter !== 'ALL') {
        if (roleFilter === 'INTERNAL') {
          if (!['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(userRole)) return false;
        } else if (userRole !== roleFilter) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const name = (user.name || '').toLowerCase();
        const email = (user.email || '').toLowerCase();
        const id = user.id.toLowerCase();
        return (
          name.includes(query) || email.includes(query) || id.includes(query)
        );
      }

      return true;
    });
  }, [allUsers, roleFilter, searchQuery]);

  const isAllFilteredSelected = useMemo(() => {
    if (filteredUsers.length === 0) return false;
    return filteredUsers.every((u) => selectedUserIds.includes(u.id));
  }, [filteredUsers, selectedUserIds]);

  const toggleSelectAllFiltered = () => {
    const filteredIds = filteredUsers.map((u) => u.id);
    if (isAllFilteredSelected) {
      setSelectedUserIds((prev) =>
        prev.filter((id) => !filteredIds.includes(id))
      );
    } else {
      setSelectedUserIds((prev) =>
        Array.from(new Set([...prev, ...filteredIds]))
      );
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
      const {
        data: { user: currentUser },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !currentUser) {
        throw new Error('AUTHENTICATION FAILED');
      }

      let targetAudience = 'SPECIFIC';
      const totalUsers = allUsers.length;
      const totalPartners = allUsers.filter(
        (u) => (u.role || '').toUpperCase() === 'PARTNER'
      ).length;
      const totalCustomers = allUsers.filter(
        (u) => (u.role || '').toUpperCase() === 'CUSTOMER'
      ).length;
      const totalInternal = allUsers.filter((u) =>
        ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(
          (u.role || '').toUpperCase()
        )
      ).length;

      if (totalUsers > 0 && selectedUserIds.length === totalUsers) {
        targetAudience = 'ALL';
      } else if (
        roleFilter === 'PARTNER' &&
        selectedUserIds.length === totalPartners &&
        totalPartners > 0
      ) {
        targetAudience = 'PARTNER';
      } else if (
        roleFilter === 'CUSTOMER' &&
        selectedUserIds.length === totalCustomers &&
        totalCustomers > 0
      ) {
        targetAudience = 'CUSTOMER';
      } else if (
        roleFilter === 'INTERNAL' &&
        selectedUserIds.length === totalInternal &&
        totalInternal > 0
      ) {
        targetAudience = 'INTERNAL';
      } else {
        targetAudience = 'SPECIFIC';
      }

      const rawLink = link.trim();
      const safePushUrl =
        rawLink && (rawLink.startsWith('/') || rawLink.startsWith('https://'))
          ? rawLink
          : '/notifications';

      const { data: notification, error: notifError } = await supabase
        .from('notifications')
        .insert([
          {
            title: title.trim(),
            message: message.trim(),
            type,
            link: rawLink || null,
            target_audience: targetAudience,
            created_by: currentUser.id,
          },
        ])
        .select()
        .single();

      if (notifError) throw notifError;

      const recipientData = selectedUserIds.map((userId) => ({
        notification_id: notification.id,
        user_id: userId,
        is_read: false,
      }));

      const { error: recipientError } = await supabase
        .from('notification_recipients')
        .insert(recipientData);

      if (recipientError) throw recipientError;

      if (sendPush) {
        const { error: pushError } = await supabase.functions.invoke(
          'send-push',
          {
            body: {
              notification_id: notification.id,
              title: title.trim(),
              body: message.trim(),
              url: safePushUrl,
              type,
              user_ids: selectedUserIds,
            },
          }
        );

        if (pushError) {
          console.error('Push dispatch error:', pushError);
          triggerError('SAVED, PUSH FAILED');
          return;
        }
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
    return <NotificationLogs onBack={() => setView('create')} />;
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
        <span
          style={{
            fontSize: '11px',
            fontWeight: '700',
            letterSpacing: '2px',
            color: '#FFF',
          }}
        >
          DISPATCH
        </span>

        <button
          type="button"
          onClick={() => setView('logs')}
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
                  onClick={() => setIsModalOpen(true)}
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

      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: '#050507',
            zIndex: 150,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #222228',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: '700',
                letterSpacing: '1.5px',
              }}
            >
              RECIPIENTS
            </span>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#FFF',
                padding: '4px',
                cursor: 'pointer',
              }}
            >
              <CloseIcon style={{ width: 13, height: 13 }} />
            </button>
          </div>

          <div
            style={{
              padding: '14px 20px',
              borderBottom: '1px solid #1C1C22',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                background: '#0E0E12',
                border: '1px solid #2A2A32',
                borderRadius: '6px',
                padding: '8px 12px',
                color: '#FFF',
                fontSize: '12px',
                outline: 'none',
              }}
            />

            <div style={{ display: 'flex', gap: '6px', overflowX: 'auto' }}>
              {['ALL', 'CUSTOMER', 'PARTNER', 'INTERNAL'].map((role) => {
                const active = roleFilter === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setRoleFilter(role)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '9.5px',
                      fontWeight: '700',
                      borderRadius: '12px',
                      background: active ? '#16161C' : 'transparent',
                      color: active ? '#FFF' : softText,
                      border: `1px solid ${active ? '#FFF' : '#2A2A32'}`,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {role}
                  </button>
                );
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '2px',
              }}
            >
              <span
                style={{
                  fontSize: '9.5px',
                  color: softText,
                  letterSpacing: '1px',
                  fontWeight: '600',
                }}
              >
                {filteredUsers.length} FOUND
              </span>
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: isAllFilteredSelected ? '#FFFFFF' : softText,
                  fontSize: '9.5px',
                  fontWeight: '700',
                  letterSpacing: '1.5px',
                  cursor: 'pointer',
                  padding: '2px 0',
                }}
              >
                {isAllFilteredSelected
                  ? 'DESELECT ALL'
                  : `SELECT ALL (${filteredUsers.length})`}
              </button>
            </div>
          </div>

          <div
            className="sheet-scroll"
            style={{ flex: 1, overflowY: 'auto', padding: '8px 20px' }}
          >
            {filteredUsers.map((user) => {
              const isSelected = selectedUserIds.includes(user.id);
              return (
                <div
                  key={user.id}
                  onClick={() => toggleSelectUser(user.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 0',
                    borderBottom: '1px solid #18181E',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        width: '15px',
                        height: '15px',
                        borderRadius: '3px',
                        border: `1px solid ${isSelected ? '#FFF' : '#4A4A54'}`,
                        background: isSelected ? '#FFF' : 'transparent',
                        color: '#000',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {isSelected && <CheckIcon style={{ width: 9, height: 9 }} />}
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: '500',
                          color: isSelected ? '#FFF' : '#D4D4DC',
                          display: 'block',
                        }}
                      >
                        {user.name || 'Unnamed User'}
                      </span>
                      <span style={{ fontSize: '10px', color: mutedText }}>
                        {user.email || user.id}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              padding: '14px 20px',
              borderTop: '1px solid #222228',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: '11px', color: softText }}>
              {selectedUserIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              style={{
                padding: '8px 20px',
                background: '#FFF',
                color: '#000',
                fontWeight: '700',
                fontSize: '10px',
                letterSpacing: '1px',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              DONE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
