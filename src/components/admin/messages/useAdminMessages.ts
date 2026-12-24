import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { Thread, Message } from './types';

export const useAdminMessages = (
  searchQuery: string,
  propActiveThreadId: string | null,
  onSelectThread?: (id: string | null, thread?: Thread | null) => void
) => {
  const getInitialThreadId = () => {
    if (propActiveThreadId) return propActiveThreadId;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('userId') || params.get('recipientId') || null;
    }
    return null;
  };

  const [threads, setThreads] = useState<Thread[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [internalActiveThreadId, setInternalActiveThreadId] = useState<string | null>(
    getInitialThreadId()
  );
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [inputText, setInputText] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [currentAdminId, setCurrentAdminId] = useState<string>('');

  const hasLoadedRef = useRef<boolean>(false);
  const adminEmailRef = useRef<string>('');
  const currentAdminIdRef = useRef<string>('');
  const activeThreadIdRef = useRef<string | null>(internalActiveThreadId);
  const pendingOptimisticRef = useRef<
    Record<string, { tempId: string; text: string; createdAtMs: number }>
  >({});

  const activeThreadId =
    propActiveThreadId !== undefined && propActiveThreadId !== null
      ? propActiveThreadId
      : internalActiveThreadId;

  useEffect(() => {
    activeThreadIdRef.current = activeThreadId;
  }, [activeThreadId]);

  useEffect(() => {
    adminEmailRef.current = adminEmail;
  }, [adminEmail]);

  useEffect(() => {
    currentAdminIdRef.current = currentAdminId;
  }, [currentAdminId]);

  useEffect(() => {
    if (propActiveThreadId !== undefined && propActiveThreadId !== null) {
      setInternalActiveThreadId(propActiveThreadId);
    }
  }, [propActiveThreadId]);

  useEffect(() => {
    const fetchCurrentAdmin = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        if (user.email) {
          const email = user.email.trim().toLowerCase();
          setAdminEmail(email);
          adminEmailRef.current = email;
        }
        setCurrentAdminId(user.id);
        currentAdminIdRef.current = user.id;
      }
    };
    fetchCurrentAdmin();
  }, []);

  const markThreadAsRead = async (thread: Thread) => {
    setThreads((prevThreads) =>
      prevThreads.map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t))
    );

    try {
      const query =
        thread.id === 'all_staff'
          ? supabase
              .from('communications')
              .update({ is_read: true })
              .eq('channel_type', 'staff_group')
              .eq('is_read', false)
          : supabase
              .from('communications')
              .update({ is_read: true })
              .eq('channel_id', thread.id)
              .eq('is_read', false);

      const { error } = await query;
      if (error) console.error('Failed to mark messages as read in DB:', error.message);
    } catch (err) {
      console.error('Failed to mark messages as read:', err);
    }
  };

  const handleSelectThread = async (thread: Thread | null) => {
    if (
      thread &&
      (thread.id === currentAdminIdRef.current ||
        thread.userEmail?.toLowerCase() === adminEmailRef.current.toLowerCase())
    ) {
      return;
    }

    const threadId = thread ? thread.id : null;
    setInternalActiveThreadId(threadId);
    activeThreadIdRef.current = threadId;

    if (onSelectThread) {
      onSelectThread(threadId, thread);
    }

    if (thread && !threads.some((t) => t.id === thread.id)) {
      setThreads((prev) => [thread, ...prev]);
    }

    if (thread && thread.unreadCount > 0) {
      markThreadAsRead(thread);
    }

    const myEmail = adminEmailRef.current;
    if (thread && myEmail && thread.messages) {
      const unreadMsgs = thread.messages.filter((m) => {
        const readBy = Array.isArray(m.read_by) ? m.read_by : [];
        return !readBy.some((r) => r.user_email?.trim().toLowerCase() === myEmail);
      });

      if (unreadMsgs.length > 0) {
        const msgIds = unreadMsgs.map((m) => m.id).filter((id) => !String(id).startsWith('temp_'));
        if (msgIds.length > 0) {
          const { data: commsData } = await supabase
            .from('communications')
            .select('id, read_by')
            .in('id', msgIds);
          if (commsData) {
            for (const comm of commsData) {
              const existingReadBy = Array.isArray(comm.read_by) ? comm.read_by : [];
              if (!existingReadBy.some((r: any) => r.user_email?.trim().toLowerCase() === myEmail)) {
                const updatedReadBy = [
                  ...existingReadBy,
                  { user_email: myEmail, seen_at: new Date().toISOString() },
                ];
                await supabase
                  .from('communications')
                  .update({ read_by: updatedReadBy, is_read: true })
                  .eq('id', comm.id);
              }
            }
          }
        }
      }
    }
  };

  const setThreadMessagingPaused = useCallback(
    async (threadId: string, paused: boolean, reason?: string) => {
      const target =
        threads.find((t) => t.id === threadId) || allUsers.find((u) => u.id === threadId);
      const profileId = target?.profileId || threadId;
      const cleanReason = reason?.trim() ? reason.trim() : null;

      const { error } = await supabase.rpc('set_messaging_pause_state', {
        p_target_profile_id: profileId,
        p_paused: paused,
        p_reason: cleanReason,
      });

      if (error) throw error;

      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId || t.profileId === profileId
            ? { ...t, messagingPaused: paused, messagingPausedReason: paused ? cleanReason : null }
            : t
        )
      );
      setAllUsers((prev) =>
        prev.map((u) =>
          u.id === threadId || u.profileId === profileId
            ? { ...u, messagingPaused: paused, messagingPausedReason: paused ? cleanReason : null }
            : u
        )
      );
    },
    [threads, allUsers]
  );

  const openDrawer = () => setIsDrawerOpen(true);
  const closeDrawer = () => setIsDrawerOpen(false);

  const fetchCommunicationsAndUsers = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground && !hasLoadedRef.current) {
        setLoading(true);
      }
      setErrorMsg(null);

      const [authRes, commsRes, profilesRes, ambRes] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from('communications').select('*').order('created_at', { ascending: true }),
        supabase
          .from('profiles')
          .select(
            'id, email, name, role, designation, avatar_url, created_at, status, messaging_paused, messaging_paused_reason'
          ),
        supabase
          .from('ambassador')
          .select(
            'id, user_id, display_name, email, phone, recipient_identifier, assigned_slug, token, invite_sent_at, expires_at, is_registered'
          ),
      ]);

      const currentAuthUser = authRes.data.user;
      const currentEmail = currentAuthUser?.email?.trim().toLowerCase() || adminEmailRef.current;
      const myId = currentAuthUser?.id || currentAdminIdRef.current;

      if (currentEmail) {
        setAdminEmail(currentEmail);
        adminEmailRef.current = currentEmail;
      }
      if (myId) {
        setCurrentAdminId(myId);
        currentAdminIdRef.current = myId;
      }

      if (commsRes.error) throw commsRes.error;

      const profilesByEmail: Record<string, any> = {};
      const profilesById: Record<string, any> = {};
      const masterUserMap: Record<string, any> = {};

      if (profilesRes.data) {
        profilesRes.data.forEach((p: any) => {
          const userRole = (p.role || 'CUSTOMER').toUpperCase();
          const pEmail = p.email ? p.email.trim().toLowerCase() : '';

          if (userRole === 'CUSTOMER' || p.id === myId || pEmail === currentEmail) {
            return;
          }

          const profileObj = {
            id: p.id,
            email: pEmail,
            name: p.name || '',
            role: userRole,
            designation: p.designation || '',
            avatarUrl:
              p.avatar_url && p.avatar_url !== 'NULL' && String(p.avatar_url).trim() !== ''
                ? String(p.avatar_url).trim()
                : '',
            messagingPaused: Boolean(p.messaging_paused),
            messagingPausedReason: p.messaging_paused_reason || null,
            createdAt: p.created_at || '',
          };

          if (profileObj.email) profilesByEmail[profileObj.email] = profileObj;
          if (p.id) profilesById[p.id] = profileObj;

          masterUserMap[profileObj.id] = {
            id: profileObj.id,
            profileId: profileObj.id,
            userName: profileObj.name || profileObj.email || 'User',
            displayName: profileObj.name || profileObj.email,
            userEmail: profileObj.email,
            userPhone: '',
            role: profileObj.role,
            designation: profileObj.designation,
            avatarUrl: profileObj.avatarUrl,
            messagingPaused: profileObj.messagingPaused,
            messagingPausedReason: profileObj.messagingPausedReason,
            createdAt: profileObj.createdAt,
            lastMessage: '',
            lastMessageTime: '',
            messages: [],
            unreadCount: 0,
          };
        });
      }

      const ambassadorBySlug: Record<string, any> = {};
      const now = new Date();

      if (ambRes.data) {
        ambRes.data.forEach((a: any) => {
          const isExpired = a.expires_at && new Date(a.expires_at) < now;
          if (!a.is_registered && isExpired) return;

          const ambEmail = a.email ? a.email.trim().toLowerCase() : '';
          if (ambEmail === currentEmail || a.user_id === myId) return;

          const linkedProfile =
            (a.user_id && profilesById[a.user_id]) || (ambEmail && profilesByEmail[ambEmail]) || null;

          const ambObj = {
            id: a.id,
            userId: a.user_id || linkedProfile?.id || '',
            displayName: a.display_name || a.assigned_slug || a.token || '',
            slug: a.assigned_slug || a.token || '',
            email: ambEmail,
            phone: a.phone || '',
            inviteSentAt: a.invite_sent_at || '',
            isRegistered: a.is_registered || false,
          };

          const keys = [a.assigned_slug, a.token, a.recipient_identifier, a.email, a.phone];
          keys.forEach((k) => {
            if (k && typeof k === 'string') {
              const cleanK = k.trim().toLowerCase();
              if (cleanK) ambassadorBySlug[cleanK] = ambObj;
            }
          });

          const ambKey = a.user_id || a.assigned_slug || a.token || a.id;
          if (ambKey && !masterUserMap[ambKey]) {
            masterUserMap[ambKey] = {
              id: ambKey,
              profileId: linkedProfile?.id || a.user_id || undefined,
              userName: a.display_name || a.assigned_slug || a.token || 'Ambassador',
              displayName: a.display_name || a.assigned_slug,
              userEmail: ambEmail,
              userPhone: a.phone || '',
              role: 'INVITED AMBASSADOR',
              designation: '',
              avatarUrl: linkedProfile?.avatarUrl || '',
              messagingPaused: Boolean(linkedProfile?.messagingPaused),
              messagingPausedReason: linkedProfile?.messagingPausedReason || null,
              createdAt: a.invite_sent_at || '',
              lastMessage: '',
              lastMessageTime: '',
              messages: [],
              unreadCount: 0,
            };
          }
        });
      }

      const threadMap: { [key: string]: Thread } = {
        all_staff: {
          id: 'all_staff',
          userName: 'Management Team',
          displayName: 'Management Team',
          userEmail: '',
          userPhone: '',
          role: 'GROUP',
          designation: '',
          avatarUrl: '',
          messagingPaused: false,
          messagingPausedReason: null,
          createdAt: '',
          inviteSentAt: '',
          unreadCount: 0,
          lastMessage: 'Core management workspace',
          lastMessageTime: new Date().toISOString(),
          messages: [],
        },
      };

      if (commsRes.data) {
        commsRes.data.forEach((item: any) => {
          const itemSenderEmail = (item.sender_email || '').trim().toLowerCase();
          const isMyOwnMessage = itemSenderEmail === currentEmail;
          const isGroupMsg = item.channel_type === 'staff_group' || item.channel_id === 'all_staff';

          const senderProfile = itemSenderEmail ? profilesByEmail[itemSenderEmail] : null;

          const rawCreatedAt = item.created_at || new Date().toISOString();
          const formattedTime = item.created_at
            ? new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : '';

          if (isGroupMsg) {
            threadMap['all_staff'].messages.push({
              id: String(item.id || Math.random()),
              sender: isMyOwnMessage ? 'ADMIN' : 'USER',
              senderEmail: itemSenderEmail,
              senderName:
                senderProfile?.name || item.sender_name || (isMyOwnMessage ? 'You' : 'Staff Member'),
              senderDesignation: senderProfile?.designation || item.sender_designation || '',
              text: item.message || '',
              timestamp: formattedTime,
              read_by: Array.isArray(item.read_by) ? item.read_by : [],
            });

            if (item.is_read === false && !isMyOwnMessage) {
              threadMap['all_staff'].unreadCount += 1;
            }

            threadMap['all_staff'].lastMessage = item.message || '';
            threadMap['all_staff'].lastMessageTime = rawCreatedAt;
            return;
          }

          const channelId = (item.channel_id || '').trim().toLowerCase();
          const threadId = channelId || 'general';

          const partnerEmail = isMyOwnMessage
            ? item.recipient_email && item.recipient_email !== 'EMPTY'
              ? item.recipient_email.trim().toLowerCase()
              : ''
            : itemSenderEmail;

          const targetProfile =
            partnerEmail && partnerEmail !== currentEmail
              ? profilesByEmail[partnerEmail]
              : profilesById[channelId] || null;

          if (targetProfile && targetProfile.role === 'CUSTOMER') return;

          const targetAmbassador =
            ambassadorBySlug[channelId] || (partnerEmail ? ambassadorBySlug[partnerEmail] : null);

          let displayName = '';
          let userRole = '';
          let userDesignation = '';
          let userAvatar = '';
          let userEmail = '';
          let userPhone = '';
          let profileId: string | undefined = targetProfile?.id;
          let messagingPaused = Boolean(targetProfile?.messagingPaused);
          let messagingPausedReason: string | null = targetProfile?.messagingPausedReason || null;

          if (targetProfile) {
            displayName = targetProfile.name || targetProfile.email || channelId;
            userRole = targetProfile.role;
            userDesignation = targetProfile.designation;
            userAvatar = targetProfile.avatarUrl;
            userEmail = targetProfile.email;
          } else if (targetAmbassador) {
            displayName = targetAmbassador.displayName || targetAmbassador.slug || channelId;
            userRole = 'INVITED AMBASSADOR';
            userDesignation = '';
            userAvatar = '';
            userEmail = targetAmbassador.email;
            userPhone = targetAmbassador.phone;
            profileId = targetAmbassador.userId || undefined;
            if (profileId && profilesById[profileId]) {
              messagingPaused = Boolean(profilesById[profileId].messagingPaused);
              messagingPausedReason = profilesById[profileId].messagingPausedReason || null;
            }
          } else {
            displayName = channelId || 'Guest';
            userRole = 'GUEST';
            userDesignation = '';
            userAvatar = '';
            userEmail = partnerEmail;
          }

          if (!threadMap[threadId]) {
            threadMap[threadId] = {
              id: threadId,
              profileId,
              userName: displayName,
              displayName: displayName,
              userEmail: userEmail,
              userPhone: userPhone,
              role: userRole,
              designation: userDesignation,
              avatarUrl: userAvatar,
              messagingPaused,
              messagingPausedReason,
              createdAt: targetProfile?.createdAt || '',
              inviteSentAt: targetAmbassador?.inviteSentAt || '',
              unreadCount: item.is_read === false && !isMyOwnMessage ? 1 : 0,
              lastMessage: item.message || '',
              lastMessageTime: rawCreatedAt,
              messages: [],
            };
          } else {
            if (item.is_read === false && !isMyOwnMessage) {
              threadMap[threadId].unreadCount += 1;
            }
            if (!threadMap[threadId].avatarUrl && userAvatar) {
              threadMap[threadId].avatarUrl = userAvatar;
            }
            if (!threadMap[threadId].designation && userDesignation) {
              threadMap[threadId].designation = userDesignation;
            }
            if (!threadMap[threadId].profileId && profileId) {
              threadMap[threadId].profileId = profileId;
              threadMap[threadId].messagingPaused = messagingPaused;
              threadMap[threadId].messagingPausedReason = messagingPausedReason;
            }
            if (displayName && threadMap[threadId].userName === threadId) {
              threadMap[threadId].userName = displayName;
              threadMap[threadId].displayName = displayName;
            }
          }

          threadMap[threadId].messages.push({
            id: String(item.id || Math.random()),
            sender: isMyOwnMessage ? 'ADMIN' : 'USER',
            senderEmail: itemSenderEmail,
            senderName: targetProfile?.name || displayName,
            senderDesignation: userDesignation,
            text: item.message || '',
            timestamp: formattedTime,
            read_by: Array.isArray(item.read_by) ? item.read_by : [],
          });

          threadMap[threadId].lastMessage = item.message || '';
          threadMap[threadId].lastMessageTime = rawCreatedAt;
        });
      }

      Object.values(masterUserMap).forEach((userObj: any) => {
        if (!threadMap[userObj.id]) {
          threadMap[userObj.id] = {
            id: userObj.id,
            profileId: userObj.profileId,
            userName: userObj.userName,
            displayName: userObj.displayName,
            userEmail: userObj.userEmail,
            userPhone: userObj.userPhone,
            role: userObj.role,
            designation: userObj.designation,
            avatarUrl: userObj.avatarUrl,
            messagingPaused: Boolean(userObj.messagingPaused),
            messagingPausedReason: userObj.messagingPausedReason || null,
            createdAt: userObj.createdAt,
            inviteSentAt: '',
            unreadCount: 0,
            lastMessage: '',
            lastMessageTime: '',
            messages: [],
          };
        }
      });

      const updatedThreads = Object.values(threadMap).sort((a, b) => {
        const timeA = new Date(a.lastMessageTime || 0).getTime();
        const timeB = new Date(b.lastMessageTime || 0).getTime();
        return timeB - timeA;
      });

      setThreads(updatedThreads);
      setAllUsers(Object.values(masterUserMap));
      hasLoadedRef.current = true;
    } catch (err: any) {
      console.error('Fetch error:', err);
      setErrorMsg(err.message || 'FAILED TO LOAD COMMUNICATIONS');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCommunicationsAndUsers(false);

    const channel = supabase
      .channel('public:communications_and_profiles')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'communications' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newMsg = payload.new;
            const senderEmail = (newMsg.sender_email || '').trim().toLowerCase();
            const myEmail = adminEmailRef.current.trim().toLowerCase();
            const openId = activeThreadIdRef.current;
            const incomingId = String(newMsg.id ?? '');
            const incomingText = newMsg.message || '';
            const incomingCreatedAt = newMsg.created_at || new Date().toISOString();
            const incomingTime = new Date(incomingCreatedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const incomingChannelId = String(newMsg.channel_id || '').trim().toLowerCase();

            setThreads((prevThreads) => {
              return prevThreads
                .map((t) => {
                  const isTargetThread =
                    (newMsg.channel_type === 'staff_group' && t.id === 'all_staff') ||
                    t.id.toLowerCase() === incomingChannelId ||
                    (t.userEmail && t.userEmail.toLowerCase() === senderEmail);

                  if (!isTargetThread) return t;

                  const isMyMsg = senderEmail === myEmail;
                  const isCurrentlyOpen = openId === t.id;
                  const currentMessages = t.messages || [];

                  const existingByIdIndex = incomingId
                    ? currentMessages.findIndex((m) => String(m.id) === incomingId)
                    : -1;

                  if (existingByIdIndex !== -1) {
                    const updatedMessages = currentMessages.map((m, idx) =>
                      idx === existingByIdIndex
                        ? { ...m, read_by: newMsg.read_by || m.read_by || [] }
                        : m
                    );
                    return {
                      ...t,
                      messages: updatedMessages,
                    };
                  }

                  const pendingMatchKey = Object.keys(pendingOptimisticRef.current).find((k) => {
                    const pending = pendingOptimisticRef.current[k];
                    const isWithinWindow =
                      Math.abs(new Date(incomingCreatedAt).getTime() - pending.createdAtMs) < 15000;
                    return pending.text === incomingText && isWithinWindow;
                  });

                  const tempIndex = pendingMatchKey
                    ? currentMessages.findIndex(
                        (m) => String(m.id) === pendingOptimisticRef.current[pendingMatchKey].tempId
                      )
                    : currentMessages.findIndex(
                        (m) =>
                          String(m.id).startsWith('temp_') &&
                          m.sender === 'ADMIN' &&
                          m.text === incomingText
                      );

                  if (pendingMatchKey) {
                    delete pendingOptimisticRef.current[pendingMatchKey];
                  }

                  const resolvedMessage: Message = {
                    id: incomingId || String(Date.now()),
                    sender: isMyMsg ? 'ADMIN' : 'USER',
                    senderEmail,
                    text: incomingText,
                    timestamp: incomingTime,
                    read_by: newMsg.read_by || [],
                  };

                  const nextMessages =
                    tempIndex !== -1
                      ? currentMessages.map((m, idx) => (idx === tempIndex ? resolvedMessage : m))
                      : [...currentMessages, resolvedMessage];

                  return {
                    ...t,
                    lastMessage: incomingText,
                    lastMessageTime: incomingCreatedAt,
                    unreadCount:
                      !isMyMsg && !isCurrentlyOpen ? t.unreadCount + 1 : t.unreadCount,
                    messages: nextMessages,
                  };
                })
                .sort(
                  (a, b) =>
                    new Date(b.lastMessageTime || 0).getTime() -
                    new Date(a.lastMessageTime || 0).getTime()
                );
            });
          } else {
            fetchCommunicationsAndUsers(true);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          const updatedProfile = payload.new as {
            id?: string;
            messaging_paused?: boolean;
            messaging_paused_reason?: string | null;
          };
          if (!updatedProfile?.id) return;
          const nextPaused = Boolean(updatedProfile.messaging_paused);
          const nextReason = updatedProfile.messaging_paused_reason ?? null;

          setThreads((prev) =>
            prev.map((t) =>
              t.id === updatedProfile.id || t.profileId === updatedProfile.id
                ? { ...t, messagingPaused: nextPaused, messagingPausedReason: nextReason }
                : t
            )
          );
          setAllUsers((prev) =>
            prev.map((u) =>
              u.id === updatedProfile.id || u.profileId === updatedProfile.id
                ? { ...u, messagingPaused: nextPaused, messagingPausedReason: nextReason }
                : u
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchCommunicationsAndUsers]);

  const filteredThreads = threads.filter((t) => {
    if (t.id === 'all_staff') return true;

    const threadRole = (t.role || '').toUpperCase();
    if (threadRole === 'CUSTOMER') return false;

    const filterRole = (roleFilter || 'ALL').toUpperCase();

    let matchesRole = false;
    if (filterRole === 'ALL') {
      matchesRole = true;
    } else if (filterRole === 'INVITED') {
      matchesRole = threadRole.includes('INVITED');
    } else {
      matchesRole = threadRole === filterRole;
    }

    const query = searchQuery.trim().toLowerCase();
    const userName = (t.userName || '').toLowerCase();
    const userEmail = (t.userEmail || '').toLowerCase();
    const userPhone = (t.userPhone || '').toLowerCase();
    const lastMsg = (t.lastMessage || '').toLowerCase();
    const designation = (t.designation || '').toLowerCase();

    const matchesSearch =
      !query ||
      userName.includes(query) ||
      userEmail.includes(query) ||
      userPhone.includes(query) ||
      designation.includes(query) ||
      lastMsg.includes(query);

    return matchesRole && matchesSearch;
  });

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ||
    allUsers.find((u) => u.id === activeThreadId) ||
    null;

  const handleSendMessage = async (
    e?: React.FormEvent,
    textareaRef?: React.RefObject<HTMLTextAreaElement>
  ) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || !activeThread) return;

    const messageText = inputText.trim();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const nowTime = new Date(nowMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const tempId = `temp_${nowMs}_${Math.random().toString(36).slice(2, 7)}`;

    const pendingKey = `${activeThread.id}_${tempId}`;
    pendingOptimisticRef.current[pendingKey] = {
      tempId,
      text: messageText,
      createdAtMs: nowMs,
    };

    const newMsg: Message = {
      id: tempId,
      sender: 'ADMIN',
      senderEmail: adminEmailRef.current,
      text: messageText,
      timestamp: nowTime,
      read_by: [],
    };

    setThreads((prevThreads) => {
      const exists = prevThreads.some((t) => t.id === activeThread.id);
      let updated: Thread[];

      if (exists) {
        updated = prevThreads.map((t) => {
          if (t.id === activeThread.id) {
            return {
              ...t,
              lastMessage: messageText,
              lastMessageTime: nowIso,
              messages: [...(t.messages || []), newMsg],
            };
          }
          return t;
        });
      } else {
        const newThreadObj: Thread = {
          ...activeThread,
          lastMessage: messageText,
          lastMessageTime: nowIso,
          messages: [newMsg],
          unreadCount: 0,
        };
        updated = [newThreadObj, ...prevThreads];
      }

      return updated.sort(
        (a, b) =>
          new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime()
      );
    });

    setInputText('');
    if (textareaRef?.current) {
      textareaRef.current.style.height = 'auto';
    }

    try {
      const isGroup = activeThread.id === 'all_staff';

      const payload = isGroup
        ? {
            sender_email: adminEmailRef.current || 'admin@nomadbd.com',
            sender_role: 'admin',
            recipient_email: null,
            message: messageText,
            channel_type: 'staff_group',
            channel_id: 'all_staff',
            is_read: false,
            read_by: [],
          }
        : {
            sender_email: adminEmailRef.current || 'admin@nomadbd.com',
            sender_role: 'admin',
            recipient_email: activeThread.userEmail || null,
            message: messageText,
            channel_type: (activeThread.role || '').toLowerCase(),
            channel_id: activeThread.id,
            is_read: false,
            read_by: [],
          };

      const { data, error } = await supabase
        .from('communications')
        .insert([payload])
        .select('id, created_at, read_by')
        .single();

      if (error) {
        delete pendingOptimisticRef.current[pendingKey];
        console.error('Send error:', error.message);
        setThreads((prevThreads) =>
          prevThreads.map((t) =>
            t.id === activeThread.id
              ? { ...t, messages: (t.messages || []).filter((m) => m.id !== tempId) }
              : t
          )
        );
        fetchCommunicationsAndUsers(true);
        return;
      }

      if (data?.id) {
        delete pendingOptimisticRef.current[pendingKey];
        const realId = String(data.id);
        setThreads((prevThreads) =>
          prevThreads.map((t) => {
            if (t.id !== activeThread.id) return t;
            const messages = t.messages || [];
            const alreadyHasRealId = messages.some((m) => String(m.id) === realId);
            const nextMessages = alreadyHasRealId
              ? messages.filter((m) => String(m.id) !== tempId)
              : messages.map((m) =>
                  String(m.id) === tempId
                    ? { ...m, id: realId, read_by: data.read_by || m.read_by || [] }
                    : m
                );
            return { ...t, messages: nextMessages };
          })
        );
      }
    } catch (err: any) {
      delete pendingOptimisticRef.current[pendingKey];
      console.error('Send error:', err);
    }
  };

  return {
    threads,
    allUsers,
    activeThreadId,
    activeThread,
    filteredThreads,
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
    currentAdminId,
  };
};
