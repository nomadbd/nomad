import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import {
  ActiveView,
  PortalMode,
  getInitials,
  parsePayoutMethod,
} from '@/components/profile/profileTypes';
import { useCustomerSettings } from '@/components/profile/customer/useCustomerSettings';
import { useAmbassadorSettings } from '@/components/profile/ambassador/useAmbassadorSettings';
import { useAvatar } from '@/components/profile/ambassador/useAvatar';

const VALID_VIEWS: ActiveView[] = [
  'profile',
  'settings',
  'notifications',
  'communication',
];

function getInitialView(): ActiveView {
  const savedView = localStorage.getItem('currentView') as ActiveView | null;
  if (savedView && VALID_VIEWS.includes(savedView)) {
    return savedView;
  }
  return 'profile';
}

export function useProfileController() {
  const [profile, setProfile] = useState<any>(null);
  const [ambassadorData, setAmbassadorData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [isAmbassador, setIsAmbassador] = useState(false);
  const [portalMode, setPortalMode] = useState<PortalMode>(() => {
    const saved = localStorage.getItem('portalMode');
    return saved === 'ambassador' ? 'ambassador' : 'customer';
  });

  const [activeView, setActiveView] = useState<ActiveView>(getInitialView);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [currentSlug, setCurrentSlug] = useState('');
  const [payoutMethod, setPayoutMethod] = useState('bKash');
  const [currentPayoutDetails, setCurrentPayoutDetails] = useState('');

  const handleSetActiveView = useCallback((view: ActiveView) => {
    setActiveView(view);
    localStorage.setItem('currentView', view);

    if (typeof window !== 'undefined') {
      const nextState = { ...(window.history.state || {}), profileSubView: view };
      if (view !== 'profile') {
        window.history.pushState(nextState, '', window.location.href);
      } else {
        window.history.replaceState(nextState, '', window.location.href);
      }
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (activeView !== 'profile') {
        setActiveView('profile');
        localStorage.setItem('currentView', 'profile');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeView]);

  useEffect(() => {
    return () => {
      localStorage.setItem('currentView', 'profile');
    };
  }, []);

  const fetchUserData = useCallback(async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
        setAvatarUrl(profileData.avatar_url || null);
      }

      const { data: ambData } = await supabase
        .from('ambassador')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (ambData && ambData.status === 'active') {
        setIsAmbassador(true);
        setAmbassadorData(ambData);
        setCurrentSlug(ambData.assigned_slug || '');

        if (ambData.payout_details) {
          setCurrentPayoutDetails(ambData.payout_details);
          setPayoutMethod(parsePayoutMethod(ambData.payout_details));
        }
      } else {
        setIsAmbassador(false);
        setAmbassadorData(null);
        setPortalMode('customer');
        localStorage.setItem('portalMode', 'customer');
      }
    } catch (err) {
      console.error('Error loading profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const avatar = useAvatar({
    profile,
    setProfile,
    avatarUrl,
    setAvatarUrl,
  });

  const customerSettings = useCustomerSettings({
    profile,
    resetFormFields: () => {
      avatar.setAvatarFeedback(null);
    },
    fetchUserData,
  });

  const ambassadorSettings = useAmbassadorSettings({
    profile,
    isAmbassador,
    currentSlug,
    payoutMethod,
    resetFormFields: () => {
      avatar.setAvatarFeedback(null);
    },
    fetchUserData,
  });

  const isAmbassadorActive = isAmbassador && portalMode === 'ambassador';

  const togglePortalMode = () => {
    if (!isAmbassador) return;

    const nextMode: PortalMode =
      portalMode === 'customer' ? 'ambassador' : 'customer';

    setPortalMode(nextMode);
    localStorage.setItem('portalMode', nextMode);

    customerSettings.setSettingsFeedback(null);
    customerSettings.setFieldErrors({});
    ambassadorSettings.setSettingsFeedback(null);
    ambassadorSettings.setFieldErrors({});
    avatar.setAvatarFeedback(null);
  };

  return {
    profile,
    ambassadorData,
    loading,
    isAmbassador,
    isAmbassadorActive,
    portalMode,
    togglePortalMode,
    activeView,
    handleSetActiveView,
    avatarUrl,
    currentSlug,
    payoutMethod,
    setPayoutMethod,
    currentPayoutDetails,
    getInitials,
    avatar,
    customerSettings,
    ambassadorSettings,
  };
}
