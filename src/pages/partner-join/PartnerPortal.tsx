import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import PartnerJoin from './PartnerJoin';
import PartnerDashboard from '@/components/profile/partners/PartnerDashboard';

export default function PartnerPortal() {
  const { slug } = useParams<{ slug: string }>();
  const [loading, setLoading] = useState(true);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;

    async function init() {
      if (!slug) {
        if (isMounted) setLoading(false);
        return;
      }

      if (isMounted) setLoading(true);

      const cleanSlug = slug.trim().toLowerCase();

      const [
        {
          data: { user },
        },
        byTokenRes,
        bySlugRes,
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('affiliate_partners')
          .select('*')
          .eq('token', cleanSlug)
          .maybeSingle(),
        supabase
          .from('affiliate_partners')
          .select('*')
          .eq('assigned_slug', cleanSlug)
          .maybeSingle(),
      ]);

      if (!isMounted) return;

      const resolvedData = byTokenRes.data || bySlugRes.data || null;
      const resolvedError = byTokenRes.error || bySlugRes.error;

      if (resolvedError && !resolvedData) {
        console.error('Error fetching partner data:', resolvedError);
      }

      setCurrentUser(user);
      setPartnerData(resolvedData);
      setLoading(false);
    }

    init();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div style={statusContainerStyle}>
        <p style={{ letterSpacing: '3px', fontSize: '11px', color: '#888888' }}>
          VERIFYING ACCESS...
        </p>
      </div>
    );
  }

  if (!partnerData) {
    return (
      <div style={statusContainerStyle}>
        <div style={cardStyle}>
          <h2
            style={{
              fontSize: '14px',
              letterSpacing: '2px',
              color: '#ef4444',
              margin: 0,
            }}
          >
            INVITATION NOT FOUND
          </h2>
          <p
            style={{
              color: '#888888',
              fontSize: '11px',
              marginTop: '12px',
              lineHeight: '1.6',
            }}
          >
            This private invitation link or storefront is invalid or does not
            exist.
          </p>
        </div>
      </div>
    );
  }

  if (!partnerData.is_registered) {
    const isExpired =
      partnerData.is_active === false ||
      (partnerData.expires_at && new Date(partnerData.expires_at) < new Date());

    if (isExpired) {
      return (
        <div style={statusContainerStyle}>
          <div style={cardStyle}>
            <h2
              style={{
                fontSize: '14px',
                letterSpacing: '2px',
                color: '#ef4444',
                margin: 0,
              }}
            >
              INVITATION EXPIRED
            </h2>
            <p
              style={{
                color: '#888888',
                fontSize: '11px',
                marginTop: '12px',
                lineHeight: '1.6',
              }}
            >
              This private invitation link has expired. Please request a new
              invitation link from the administrator.
            </p>
          </div>
        </div>
      );
    }

    return <PartnerJoin initialInviteData={partnerData} />;
  }

  const isOwner = Boolean(
    currentUser &&
      ((partnerData.user_id && currentUser.id === partnerData.user_id) ||
        (partnerData.email &&
          currentUser.email &&
          partnerData.email.toLowerCase() === currentUser.email.toLowerCase()))
  );

  return (
    <PartnerDashboard
      partnerData={partnerData}
      profile={currentUser}
      isOwner={isOwner}
      partnerState={{
        unpaidBalance: partnerData.unpaid_balance || 0,
        totalEarned: partnerData.total_earned || 0,
        slug: partnerData.assigned_slug,
      }}
    />
  );
}

const statusContainerStyle: React.CSSProperties = {
  minHeight: '100vh',
  backgroundColor: '#000000',
  color: '#ffffff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  fontFamily: 'monospace, sans-serif',
};

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '380px',
  border: '1px solid #1a1a1a',
  backgroundColor: '#050505',
  padding: '32px 24px',
  textAlign: 'center',
};
