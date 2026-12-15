import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import PartnerJoin from './PartnerJoin';
import PartnerDashboard from '@/components/profile/partners/PartnerDashboard';

export default function PartnerPortal() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [partnerData, setPartnerData] = useState<any>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [publicProducts, setPublicProducts] = useState<any[]>([]);
  const [loadingStorefront, setLoadingStorefront] = useState(false);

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

  const isOwner = Boolean(
    partnerData?.is_registered &&
      currentUser &&
      ((partnerData.user_id && currentUser.id === partnerData.user_id) ||
        (partnerData.email &&
          currentUser.email &&
          partnerData.email.toLowerCase() === currentUser.email.toLowerCase()))
  );

  useEffect(() => {
    let active = true;

    async function loadPublicStorefront() {
      if (!partnerData?.is_registered || isOwner) return;

      setLoadingStorefront(true);
      try {
        const targetIds = [partnerData.id, partnerData.user_id].filter(Boolean);
        if (targetIds.length === 0) {
          if (active) setPublicProducts([]);
          return;
        }

        const { data: assignedRows, error: assignErr } = await supabase
          .from('affiliate_partner_products')
          .select('product_id, is_visible')
          .in('partner_id', targetIds)
          .eq('is_visible', true);

        if (assignErr) throw assignErr;

        const visibleIds = (assignedRows || []).map((r: any) => r.product_id);
        if (visibleIds.length === 0) {
          if (active) setPublicProducts([]);
          return;
        }

        const { data: prods, error: prodErr } = await supabase
          .from('products')
          .select('id, name, price, category, status')
          .in('id', visibleIds);

        if (prodErr) throw prodErr;

        const { data: mediaRows } = await supabase
          .from('product_media')
          .select('product_id, media_url, sort_order')
          .in('product_id', visibleIds)
          .order('sort_order', { ascending: true });

        const discountPct = Number(partnerData.discount_percent ?? 0);
        const formatted = (prods || []).map((p: any) => {
          const basePrice = Number(p.price || 0);
          const discountedPrice =
            discountPct > 0
              ? Math.max(0, Math.round(basePrice - (basePrice * discountPct) / 100))
              : basePrice;
          const media = (mediaRows || []).find((m: any) => m.product_id === p.id);

          return {
            id: p.id,
            title: p.name || 'Untitled Product',
            price: discountedPrice,
            regularPrice: basePrice,
            hasDiscount: discountPct > 0 && discountedPrice < basePrice,
            discountPct,
            category: p.category || '',
            imageUrl: media?.media_url || '',
          };
        });

        if (active) {
          setPublicProducts(formatted);
        }
      } catch (e) {
        console.error('Error loading storefront products:', e);
      } finally {
        if (active) setLoadingStorefront(false);
      }
    }

    loadPublicStorefront();

    return () => {
      active = false;
    };
  }, [partnerData, isOwner]);

  if (loading) {
    return <div style={silentScreenStyle} />;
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
            STOREFRONT NOT FOUND
          </h2>
          <p
            style={{
              color: '#888888',
              fontSize: '11px',
              marginTop: '12px',
              lineHeight: '1.6',
            }}
          >
            The storefront or invitation link you accessed does not exist or is
            unavailable.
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
              This private invitation link is no longer active because its
              validity period has ended.
            </p>
          </div>
        </div>
      );
    }

    return <PartnerJoin initialInviteData={partnerData} />;
  }

  if (isOwner) {
    return (
      <PartnerDashboard
        partnerData={partnerData}
        profile={currentUser}
        isOwner={true}
        partnerState={{
          unpaidBalance: partnerData.unpaid_balance || 0,
          totalEarned: partnerData.total_earned || 0,
          slug: partnerData.assigned_slug,
        }}
      />
    );
  }

  const storefrontOwnerName = (
    partnerData.display_name ||
    partnerData.full_name ||
    partnerData.assigned_slug ||
    'PARTNER'
  ).toUpperCase();

  return (
    <div style={storefrontContainerStyle}>
      <div style={storefrontInnerStyle}>
        <header style={storefrontHeaderStyle}>
          <span style={storefrontEyebrowStyle}>CURATED COLLECTION</span>
          <h1 style={storefrontTitleStyle}>{storefrontOwnerName}</h1>
          {Number(partnerData.discount_percent ?? 0) > 0 && (
            <div style={discountBadgeStyle}>
              {Number(partnerData.discount_percent)}% PARTNER PRIVILEGE APPLIED
            </div>
          )}
        </header>

        {loadingStorefront ? (
          <div style={storefrontGridStyle}>
            {[1, 2, 3, 4].map((item) => (
              <div key={item} style={productCardStyle}>
                <div style={skeletonBoxStyle} />
              </div>
            ))}
          </div>
        ) : publicProducts.length === 0 ? (
          <div style={emptyStorefrontStyle}>
            <p style={{ color: '#888888', fontSize: '12px', margin: 0 }}>
              NO PRODUCTS AVAILABLE IN THIS COLLECTION RIGHT NOW.
            </p>
          </div>
        ) : (
          <div style={storefrontGridStyle}>
            {publicProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() =>
                  navigate(
                    prod.category
                      ? `/${encodeURIComponent(prod.category.toLowerCase().replace(/\s+/g, '-'))}`
                      : '/'
                  )
                }
                style={productCardStyle}
              >
                <div style={imageWrapStyle}>
                  {prod.imageUrl ? (
                    <img
                      src={prod.imageUrl}
                      alt={prod.title}
                      style={productImgStyle}
                    />
                  ) : null}
                </div>
                <div style={productTitleStyle}>{prod.title}</div>
                <div style={priceRowStyle}>
                  <span style={currentPriceStyle}>৳{prod.price}</span>
                  {prod.hasDiscount && (
                    <span style={oldPriceStyle}>৳{prod.regularPrice}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const silentScreenStyle: React.CSSProperties = {
  minHeight: '100vh',
  width: '100%',
  backgroundColor: '#000000',
};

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

const storefrontContainerStyle: React.CSSProperties = {
  minHeight: '100vh',
  backgroundColor: '#000000',
  color: '#ffffff',
  padding: '28px 16px 64px 16px',
  boxSizing: 'border-box',
};

const storefrontInnerStyle: React.CSSProperties = {
  maxWidth: '1080px',
  margin: '0 auto',
};

const storefrontHeaderStyle: React.CSSProperties = {
  borderBottom: '1px solid #1a1a1a',
  paddingBottom: '22px',
  marginBottom: '24px',
  textAlign: 'center',
};

const storefrontEyebrowStyle: React.CSSProperties = {
  fontSize: '10px',
  color: '#888888',
  letterSpacing: '2.5px',
  textTransform: 'uppercase',
  display: 'block',
};

const storefrontTitleStyle: React.CSSProperties = {
  fontSize: '22px',
  fontWeight: 500,
  letterSpacing: '1.8px',
  margin: '8px 0 0 0',
  color: '#ffffff',
};

const discountBadgeStyle: React.CSSProperties = {
  display: 'inline-block',
  marginTop: '10px',
  padding: '4px 10px',
  fontSize: '10px',
  letterSpacing: '1px',
  color: '#34d399',
  border: '1px solid rgba(52, 211, 153, 0.3)',
  borderRadius: '999px',
};

const storefrontGridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
  gap: '14px',
};

const productCardStyle: React.CSSProperties = {
  backgroundColor: '#070708',
  border: '1px solid #18181b',
  borderRadius: '10px',
  padding: '10px',
  cursor: 'pointer',
  boxSizing: 'border-box',
};

const imageWrapStyle: React.CSSProperties = {
  width: '100%',
  aspectRatio: '3 / 4',
  backgroundColor: '#111113',
  borderRadius: '7px',
  overflow: 'hidden',
  marginBottom: '10px',
};

const productImgStyle: React.CSSProperties = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
};

const skeletonBoxStyle: React.CSSProperties = {
  width: '100%',
  aspectRatio: '3 / 4',
  backgroundColor: '#141418',
  borderRadius: '7px',
};

const productTitleStyle: React.CSSProperties = {
  fontSize: '12px',
  color: '#ffffff',
  marginBottom: '4px',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

const priceRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
};

const currentPriceStyle: React.CSSProperties = {
  fontSize: '13px',
  fontWeight: 700,
  color: '#34d399',
};

const oldPriceStyle: React.CSSProperties = {
  fontSize: '11px',
  color: '#71717a',
  textDecoration: 'line-through',
};

const emptyStorefrontStyle: React.CSSProperties = {
  padding: '48px 16px',
  textAlign: 'center',
  border: '1px dashed #222222',
  backgroundColor: '#050505',
  borderRadius: '10px',
};
