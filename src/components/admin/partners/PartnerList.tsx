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
  onOpenChat?: (partnerId: string, partnerEmail: string) => void;
}

interface InviteLinkRecord {
  id: string;
  token: string;
  assigned_slug: string | null;
  commission_rate: number | null;
  discount_percent: number | null;
  is_registered: boolean;
  is_active: boolean;
  status: string | null;
  expires_at: string | null;
  locked_device_id: string | null;
  first_opened_at: string | null;
  claimed_at: string | null;
  blocked_attempts: number;
  last_blocked_at: string | null;
  created_at: string;
}

function getInviteUsageLabel(invite: InviteLinkRecord): {
  label: string;
  color: string;
  border: string;
  bg: string;
} {
  const isExpired =
    Boolean(invite.expires_at) &&
    new Date(invite.expires_at as string).getTime() <= Date.now();

  if (invite.is_active === false || invite.status === 'blocked') {
    return {
      label: 'BLOCKED',
      color: '#f87171',
      border: 'rgba(248, 113, 113, 0.3)',
      bg: 'rgba(248, 113, 113, 0.08)',
    };
  }

  if (invite.is_registered || invite.status === 'completed') {
    return {
      label: 'USED / COMPLETED',
      color: '#34d399',
      border: 'rgba(52, 211, 153, 0.3)',
      bg: 'rgba(52, 211, 153, 0.08)',
    };
  }

  if (isExpired) {
    return {
      label: 'EXPIRED',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.3)',
      bg: 'rgba(251, 191, 36, 0.08)',
    };
  }

  if (invite.locked_device_id) {
    return {
      label: 'LOCKED (IN PROGRESS)',
      color: '#60a5fa',
      border: 'rgba(96, 165, 250, 0.3)',
      bg: 'rgba(96, 165, 250, 0.08)',
    };
  }

  return {
    label: 'UNUSED',
    color: '#a1a1aa',
    border: 'rgba(255, 255, 255, 0.14)',
    bg: 'rgba(255, 255, 255, 0.04)',
  };
}

export function PartnerList({
  searchQuery = '',
  isFilterOpen = true,
  onOpenChat,
}: PartnerListProps) {
  const navigate = useNavigate();

  const [activeSubTab, setActiveSubTab] = useState<'PARTNERS' | 'PAYOUTS'>('PARTNERS');
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [inviteLinks, setInviteLinks] = useState<InviteLinkRecord[]>([]);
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

  const fetchInviteLinks = async () => {
    const { data, error } = await supabase
      .from('affiliate_partners')
      .select(
        `
        id,
        token,
        assigned_slug,
        commission_rate,
        discount_percent,
        is_registered,
        is_active,
        status,
        expires_at,
        locked_device_id,
        first_opened_at,
        claimed_at,
        blocked_attempts,
        last_blocked_at,
        created_at
      `
      )
      .not('token', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching invite links:', error.message);
      return;
    }

    setInviteLinks((data || []) as InviteLinkRecord[]);
  };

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

      await fetchInviteLinks();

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

  const handleToggleInviteBlock = async (invite: InviteLinkRecord) => {
    if (actionLoading) return;
    const currentlyBlocked = invite.is_active === false || invite.status === 'blocked';
    const nextActive = currentlyBlocked ? true : false;
    const nextStatus = currentlyBlocked
      ? invite.is_registered
        ? 'completed'
        : invite.locked_device_id
        ? 'claimed'
        : 'profile_pending'
      : 'blocked';

    setActionLoading(invite.id);
    setErrorMessage(null);

    try {
      const { error } = await supabase
        .from('affiliate_partners')
        .update({
          is_active: nextActive,
          status: nextStatus,
        })
        .eq('id', invite.id);

      if (error) throw error;

      setInviteLinks((prev) =>
        prev.map((item) =>
          item.id === invite.id
            ? { ...item, is_active: nextActive, status: nextStatus }
            : item
        )
      );
    } catch (err: any) {
      console.error('Error updating invite block status:', err.message);
      setErrorMessage(err.message || 'Failed to update invite block status.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCopyInviteUrl = (e: React.MouseEvent, invite: InviteLinkRecord) => {
    e.stopPropagation();
    const fullUrl = `${baseUrl}/invite/${invite.token}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(invite.token);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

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

  const filteredInviteLinks = inviteLinks
    .filter((invite) => {
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.trim().toLowerCase();
        return (
          invite.token?.toLowerCase().includes(query) ||
          invite.assigned_slug?.toLowerCase().includes(query) ||
          invite.status?.toLowerCase().includes(query)
        );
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
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* ইনভাইট লিংক স্ট্যাটাস ও ব্লক নিয়ন্ত্রণ সেকশন */}
              <div
                style={{
                  backgroundColor: '#09090b',
                  border: '1px solid #1f1f23',
                  borderRadius: '10px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    letterSpacing: '1.5px',
                    textTransform: 'uppercase',
                    color: '#a1a1aa',
                  }}
                >
                  <span>INVITE LINKS ({filteredInviteLinks.length})</span>
                  <span>DEVICE & SINGLE-USE GUARD</span>
                </div>

                {filteredInviteLinks.length === 0 ? (
                  <div style={{ fontSize: '11px', color: '#71717a', padding: '8px 0' }}>
                    NO INVITE LINKS FOUND.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {filteredInviteLinks.map((invite) => {
                      const badge = getInviteUsageLabel(invite);
                      const isBlocked =
                        invite.is_active === false || invite.status === 'blocked';
                      const shortToken =
                        invite.token.length > 10
                          ? `/invite/${invite.token.slice(0, 6)}...`
                          : `/invite/${invite.token}`;

                      return (
                        <div
                          key={invite.id}
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            backgroundColor: '#050507',
                            border: '1px solid rgba(255,255,255,0.07)',
                            fontSize: '11px',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ color: '#ffffff', fontWeight: 700 }}>
                                {shortToken}
                              </span>
                              <span
                                style={{
                                  fontSize: '9px',
                                  padding: '2px 7px',
                                  borderRadius: '9999px',
                                  color: badge.color,
                                  border: `1px solid ${badge.border}`,
                                  backgroundColor: badge.bg,
                                  letterSpacing: '0.8px',
                                }}
                              >
                                {badge.label}
                              </span>
                              {invite.blocked_attempts > 0 && (
                                <span
                                  style={{
                                    fontSize: '9px',
                                    color: '#f87171',
                                    letterSpacing: '0.6px',
                                  }}
                                >
                                  BLOCKED TRIES: {invite.blocked_attempts}
                                </span>
                              )}
                            </div>

                            <div style={{ fontSize: '10px', color: '#71717a' }}>
                              COMM: {invite.commission_rate ?? 0}% · DISC:{' '}
                              {invite.discount_percent ?? 0}% · DEVICE:{' '}
                              {invite.locked_device_id
                                ? `${invite.locked_device_id.slice(0, 8)}...`
                                : 'NONE'}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={(e) => handleCopyInviteUrl(e, invite)}
                              style={{
                                background: 'rgba(255,255,255,0.06)',
                                color: '#e4e4e7',
                                border: '1px solid rgba(255,255,255,0.14)',
                                borderRadius: '6px',
                                padding: '5px 9px',
                                fontSize: '9px',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                letterSpacing: '1px',
                              }}
                            >
                              {copiedSlug === invite.token ? 'COPIED' : 'COPY'}
                            </button>

                            <button
                              type="button"
                              disabled={actionLoading === invite.id}
                              onClick={() => handleToggleInviteBlock(invite)}
                              style={{
                                background: isBlocked
                                  ? 'rgba(52, 211, 153, 0.12)'
                                  : 'rgba(248, 113, 113, 0.12)',
                                color: isBlocked ? '#34d399' : '#f87171',
                                border: isBlocked
                                  ? '1px solid rgba(52, 211, 153, 0.35)'
                                  : '1px solid rgba(248, 113, 113, 0.35)',
                                borderRadius: '6px',
                                padding: '5px 10px',
                                fontSize: '9px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                                letterSpacing: '1px',
                              }}
                            >
                              {actionLoading === invite.id
                                ? '...'
                                : isBlocked
                                ? 'UNBLOCK'
                                : 'BLOCK'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* বিদ্যমান পার্টনার কার্ড লিস্ট */}
              {filteredPartners.length === 0 ? (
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
