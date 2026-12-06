import { useState, useEffect, useCallback } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF'];

export const useSession = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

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

    const syncSessionAndRole = async (nextSession: Session | null) => {
      if (!isMounted) return;

      setSession(nextSession);

      if (!nextSession?.user?.id) {
        setRole(null);
        setLoading(false);
        return;
      }

      const resolvedRole = await fetchUserRole(nextSession.user.id);
      if (!isMounted) return;

      setRole(resolvedRole);
      setLoading(false);
    };

    const getInitialSession = async () => {
      try {
        setLoading(true);
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        await syncSessionAndRole(initialSession);
      } catch (error) {
        console.error('Error fetching session:', error);
        if (isMounted) {
          setRole(null);
          setLoading(false);
        }
      }
    };

    getInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setLoading(true);
      void syncSessionAndRole(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchUserRole]);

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
