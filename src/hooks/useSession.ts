import { useState, useEffect, useCallback, useRef } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF'];

export const useSession = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const currentUserIdRef = useRef<string | null>(null);
  const hasInitializedRef = useRef<boolean>(false);
  const syncedInviteTokensRef = useRef<Set<string>>(new Set());

  const syncPendingPartnerInvite = useCallback(async (activeSession: Session | null) => {
    const user = activeSession?.user;
    if (!user?.id) return;

    const inviteToken =
      typeof user.user_metadata?.invite_token === 'string'
        ? user.user_metadata.invite_token.trim()
        : '';

    if (!inviteToken) return;

    const syncKey = `${user.id}:${inviteToken}`;
    if (syncedInviteTokensRef.current.has(syncKey)) return;

    try {
      const { data: inviteRow } = await supabase
        .from('affiliate_partners')
        .select('id, is_registered, display_name')
        .eq('token', inviteToken)
        .maybeSingle();

      if (!inviteRow || inviteRow.is_registered) {
        syncedInviteTokensRef.current.add(syncKey);
        return;
      }

      const metaName =
        typeof user.user_metadata?.full_name === 'string' &&
        user.user_metadata.full_name.trim()
          ? user.user_metadata.full_name.trim()
          : inviteRow.display_name || null;

      const { data: rpcRes, error: rpcErr } = await supabase.rpc(
        'complete_partner_registration',
        {
          invite_token: inviteToken,
          new_user_id: user.id,
          user_email: user.email || null,
          user_name: metaName,
        }
      );

      if (!rpcErr && rpcRes?.success) {
        await supabase
          .from('affiliate_partners')
          .update({
            is_registered: true,
            status: 'completed',
            claimed_at: new Date().toISOString(),
          })
          .eq('id', inviteRow.id);

        syncedInviteTokensRef.current.add(syncKey);
      }
    } catch (err) {
      console.error('Error syncing partner invite:', err);
    }
  }, []);

  const fetchUserRole = useCallback(async (userId: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (error) {
        return null;
      }

      return data?.role ? String(data.role).toUpperCase().trim() : null;
    } catch (error) {
      console.error('Error fetching user role:', error);
      return null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const applySession = async (nextSession: Session | null, showLoader: boolean) => {
      if (!isMounted) return;

      const nextUserId = nextSession?.user?.id ?? null;
      const isSameUser = currentUserIdRef.current !== null && currentUserIdRef.current === nextUserId;

      setSession(nextSession);

      if (!nextUserId) {
        currentUserIdRef.current = null;
        setRole(null);
        setLoading(false);
        hasInitializedRef.current = true;
        return;
      }

      if (showLoader && !isSameUser) {
        setLoading(true);
      }

      await syncPendingPartnerInvite(nextSession);
      if (!isMounted) return;

      const resolvedRole = await fetchUserRole(nextUserId);
      if (!isMounted) return;

      currentUserIdRef.current = nextUserId;
      if (resolvedRole !== null || !isSameUser) {
        setRole(resolvedRole);
      }
      setLoading(false);
      hasInitializedRef.current = true;
    };

    const getInitialSession = async () => {
      try {
        setLoading(true);
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        await applySession(initialSession, true);
      } catch (error) {
        console.error('Error fetching session:', error);
        if (isMounted) {
          currentUserIdRef.current = null;
          setRole(null);
          setLoading(false);
          hasInitializedRef.current = true;
        }
      }
    };

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!isMounted) return;

      if (event === 'TOKEN_REFRESHED' && hasInitializedRef.current) {
        setSession(nextSession);
        return;
      }

      const nextUserId = nextSession?.user?.id ?? null;
      const isSameUser = currentUserIdRef.current !== null && currentUserIdRef.current === nextUserId;
      const shouldShowLoader = !hasInitializedRef.current || !isSameUser;

      void applySession(nextSession, shouldShowLoader);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserRole, syncPendingPartnerInvite]);

  const normalizedRole = role ? role.toUpperCase().trim() : null;
  const isStaff = Boolean(normalizedRole && STAFF_ROLES.includes(normalizedRole));

  return {
    session,
    user: session?.user ?? null,
    role: normalizedRole,
    isStaff,
    loading,
  };
};
