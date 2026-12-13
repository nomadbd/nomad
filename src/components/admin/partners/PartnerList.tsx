import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import ProductManager from './ProductManager';
import PayoutManager from './PayoutManager';
import { PartnerCard, PartnerProfile } from './PartnerCard';
import { PartnerBottomSheet } from './PartnerBottomSheet';
import { PartnerTabs } from './PartnerTabs';
import { PartnerFilterBar } from './PartnerFilterBar';
import { PartnerSalesSheet } from './PartnerSalesSheet';

interface PartnerListProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  isApplicationsOpen?: boolean;
  onCloseApplications?: () => void;
  onOpenChat?: (partnerId: string, partnerEmail: string) => void;
}

export function PartnerList({
  searchQuery = '',
  isFilterOpen = true,
  isApplicationsOpen = false,
  onCloseApplications,
  onOpenChat,
}: PartnerListProps) {
  const navigate = useNavigate();

  const [activeSubTab, setActiveSubTab] = useState<'PARTNERS' | 'PAYOUTS'>('PARTNERS');
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [pendingPayoutCount, setPendingPayoutCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const [bottomSheetPartner, setBottomSheetPartner] = useState<PartnerProfile | null>(null);
  const [selectedPartnerForProducts, setSelectedPartnerForProducts] = useState<PartnerProfile | null>(null);
  const [selectedPartnerForSales, setSelectedPartnerForSales] = useState<PartnerProfile | null>(null);

  const [sortOrder, setSortOrder] = useState<'NEWEST' | 'OLDEST'>('NEWEST');

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const fetchPartnersAndStats = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          name,
          email,
          status,
          avatar_url,
          created_at,
          affiliate_partners!affiliate_partners_user_id_fkey (
            id,
            user_id,
            display_name,
            email,
            assigned_slug,
            total_sales,
            total_earned,
            commission_rate,
            discount_percent,
            unpaid_balance,
            pending_balance,
            is_active,
            status,
            created_at,
            affiliate_partner_products (
              id
            )
          )
        `)
        .ilike('role', 'partner')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const formattedData: PartnerProfile[] = data.map((item: any) => {
          const partnerRow = Array.isArray(item.affiliate_partners)
            ? item.affiliate_partners[0]
            : item.affiliate_partners;
          const productsList = partnerRow?.affiliate_partner_products || [];

          return {
            id: item.id,
            partner_id: partnerRow?.id || item.id,
            ambassador_id: partnerRow?.id || item.id,
            name: partnerRow?.display_name || item.name || 'Unnamed Partner',
            email: partnerRow?.email || item.email || 'No Email',
            status: partnerRow?.is_active ? 'ACTIVE' : 'INACTIVE',
            is_active: partnerRow?.is_active ?? true,
            avatar_url: item.avatar_url || null,
            assigned_slug: partnerRow?.assigned_slug || '',
            created_at: partnerRow?.created_at || item.created_at || '',
            total_sales: partnerRow?.total_sales || 0,
            total_earned: partnerRow?.total_earned || 0,
            commission_rate: partnerRow?.commission_rate || 0,
            discount_percent: partnerRow?.discount_percent || 0,
            unpaid_balance: partnerRow?.unpaid_balance || 0,
            pending_balance: partnerRow?.pending_balance || 0,
            assigned_products_count: productsList.length,
          };
        });
        setPartners(formattedData);
      }

      const { count } = await supabase
        .from('payout_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING');

      setPendingPayoutCount(count || 0);
    } catch (err: any) {
      console.error('Error fetching data:', err.message);
      setErrorMessage(err.message || 'Failed to fetch partners.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartnersAndStats();
  }, []);

  const handleSendMessage = (partner: PartnerProfile) => {
    setBottomSheetPartner(null);
    if (onOpenChat) {
      onOpenChat(partner.id, partner.email);
    } else {
      navigate(`/admin?tab=messages&userId=${partner.id}`);
    }
  };

  const handleOpenEmail = (email: string) => {
    if (!email || email === 'No Email') {
      alert('Email not available');
      return;
    }
    window.location.href = `mailto:${email}`;
  };

  const handleCopyLink = (e: React.MouseEvent, fullUrl: string, slug: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  const handleStatusUpdated = (updatedPartner: PartnerProfile) => {
    fetchPartnersAndStats();
    if (bottomSheetPartner) {
      setBottomSheetPartner(updatedPartner);
    }
  };

  const filteredPartners = partners
    .filter((partner) => {
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = partner.name?.toLowerCase().includes(query);
        const matchesEmail = partner.email?.toLowerCase().includes(query);
        const matchesSlug = partner.assigned_slug?.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesSlug) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = new Date(a.created_at || 0).getTime();
      const dateB = new Date(b.created_at || 0).getTime();
      return sortOrder === 'OLDEST' ? dateA - dateB : dateB - dateA;
    });

  return (
    <div style={{ width: '100%', color: '#ffffff', fontFamily: 'monospace, sans-serif' }}>
      <PartnerTabs
        activeSubTab={activeSubTab}
        setActiveSubTab={setActiveSubTab}
        partnerCount={partners.length}
        pendingPayoutCount={pendingPayoutCount}
      />

      {isApplicationsOpen && (
        <div
          style={{
            backgroundColor: '#09090b',
            border: '1px solid #27272a',
            borderRadius: '8px',
            padding: '14px 16px',
            marginBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '11px',
          }}
        >
          <span>PARTNER APPLICATIONS INBOX</span>
          {onCloseApplications && (
            <button
              type="button"
              onClick={onCloseApplications}
              style={{
                background: 'transparent',
                border: '1px solid #27272a',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: '4px',
                fontSize: '10px',
                cursor: 'pointer',
              }}
            >
              CLOSE
            </button>
          )}
        </div>
      )}

      {activeSubTab === 'PAYOUTS' ? (
        <PayoutManager isFilterOpen={isFilterOpen} />
      ) : (
        <>
          {isFilterOpen && (
            <PartnerFilterBar sortOrder={sortOrder} setSortOrder={setSortOrder} />
          )}

          {loading ? null : errorMessage ? (
            <div style={{ backgroundColor: '#110505', border: '1px solid #441111', color: '#ff6b6b', padding: '12px', borderRadius: '6px', fontSize: '11px', fontFamily: 'monospace' }}>
              ERROR: {errorMessage}
            </div>
          ) : filteredPartners.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#555', fontSize: '11px', fontFamily: 'monospace', backgroundColor: '#09090b', border: '1px solid #1f1f23', borderRadius: '8px' }}>
              NO PARTNERS FOUND MATCHING CRITERIA.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredPartners.map((partner) => (
                <PartnerCard
                  key={partner.id}
                  partner={partner}
                  baseUrl={baseUrl}
                  actionLoading={actionLoading}
                  copiedSlug={copiedSlug}
                  onSelect={setBottomSheetPartner}
                  onOpenProducts={setSelectedPartnerForProducts}
                  onOpenSalesBreakdown={(selected) => setSelectedPartnerForSales(selected)}
                  onOpenPayouts={() => setActiveSubTab('PAYOUTS')}
                  onCopyLink={handleCopyLink}
                />
              ))}
            </div>
          )}
        </>
      )}

      {bottomSheetPartner && (
        <PartnerBottomSheet
          partner={bottomSheetPartner}
          onClose={() => setBottomSheetPartner(null)}
          onSendMessage={handleSendMessage}
          onOpenEmail={handleOpenEmail}
          onOpenProducts={(partner) => {
            setBottomSheetPartner(null);
            setSelectedPartnerForProducts(partner);
          }}
          onOpenPayouts={() => {
            setBottomSheetPartner(null);
            setActiveSubTab('PAYOUTS');
          }}
          onToggleStatus={handleStatusUpdated}
          onUpdateSuccess={fetchPartnersAndStats}
        />
      )}

      {selectedPartnerForProducts && (
        <ProductManager
          partnerId={selectedPartnerForProducts.partner_id}
          ambassadorId={selectedPartnerForProducts.ambassador_id}
          partnerName={selectedPartnerForProducts.name}
          partnerSlug={selectedPartnerForProducts.assigned_slug}
          onClose={() => {
            setSelectedPartnerForProducts(null);
            fetchPartnersAndStats();
          }}
        />
      )}

      {selectedPartnerForSales && (
        <PartnerSalesSheet
          partner={selectedPartnerForSales}
          onClose={() => setSelectedPartnerForSales(null)}
        />
      )}
    </div>
  );
}
