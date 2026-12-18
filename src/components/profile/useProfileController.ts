import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import {
  ActiveView,
  PortalMode,
  getInitials,
  parsePayoutMethod,
} from '@/components/profile/profileTypes';
import { useCustomerSettings } from '@/components/profile/customer/useCustomerSettings';
import { usePartnerSettings } from '@/components/profile/partners/usePartnerSettings';
import { useAvatar } from '@/components/profile/partners/useAvatar';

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
  const [partnerData, setPartnerData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [isPartner, setIsPartner] = useState(false);
  const [partnerMode, setPartnerMode] = useState<PortalMode>(() => {
    const saved = localStorage.getItem('portalMode');
    return saved === 'partner' || saved === 'ambassador' ? 'partner' : 'customer';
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

      const { data: pData } = await supabase
        .from('affiliate_partners')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      const blockedPartnerStatuses = [
        'pending_review',
        'deleted',
        'revoked',
        'inactive',
      ];
      const isPartnerRecordActive =
        Boolean(pData) &&
        pData.is_active !== false &&
        !blockedPartnerStatuses.includes(
          String(pData.status || '').toLowerCase()
        );

      const hasPartnerRole =
        String(profileData?.role || '').toUpperCase() === 'PARTNER' &&
        String(profileData?.status || '').toUpperCase() === 'ACTIVE';

      if (isPartnerRecordActive && (pData?.is_registered || hasPartnerRole)) {
        setIsPartner(true);
        setPartnerData(pData);
        setCurrentSlug(pData?.assigned_slug || '');

        if (pData?.payout_details) {
          setCurrentPayoutDetails(pData.payout_details);
          setPayoutMethod(parsePayoutMethod(pData.payout_details));
        }

        const savedMode = localStorage.getItem('portalMode');
        if (savedMode !== 'customer') {
          setPartnerMode('partner');
          localStorage.setItem('portalMode', 'partner');
        }
      } else {
        setIsPartner(false);
        setPartnerData(null);
        setPartnerMode('customer');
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

  const partnerSettings = usePartnerSettings({
    profile,
    isPartner,
    currentSlug,
    payoutMethod,
    resetFormFields: () => {
      avatar.setAvatarFeedback(null);
    },
    fetchUserData,
  });

  const isPartnerActive = isPartner && partnerMode === 'partner';

  const togglePortalMode = () => {
    if (!isPartner) return;

    const nextMode: PortalMode =
      partnerMode === 'customer' ? 'partner' : 'customer';

    setPartnerMode(nextMode);
    localStorage.setItem('portalMode', nextMode);

    customerSettings.setSettingsFeedback(null);
    customerSettings.setFieldErrors({});
    partnerSettings.setSettingsFeedback(null);
    partnerSettings.setFieldErrors({});
    avatar.setAvatarFeedback(null);
  };

  return {
    profile,
    partnerData,
    ambassadorData: partnerData,
    loading,
    isPartner,
    isPartnerActive,
    isAmbassador: isPartner,
    isAmbassadorActive: isPartnerActive,
    partnerMode,
    portalMode: partnerMode,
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
    partnerSettings,
    ambassadorSettings: partnerSettings,
  };
}
