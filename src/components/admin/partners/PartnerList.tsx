import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import PayoutManager from './PayoutManager';
import { PartnerCard, PartnerProfile } from './PartnerCard';
import { PartnerBottomSheet } from './PartnerBottomSheet';
import { PartnerTabs, PartnerSubTab } from './PartnerTabs';
import { PartnerFilterBar } from './PartnerFilterBar';
import { PartnerSalesSheet } from './PartnerSalesSheet';
import { CreatorProfileInfo, InviteLinkRecord } from './partnerInviteHelpers';
import { InviteLinksSection } from './InviteLinksSection';
import { DeleteInviteModal } from './DeleteInviteModal';
import { PartnerErrorBoundary } from './PartnerErrorBoundary';

interface PartnerListProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  onOpenChat?: (partnerId: string, partnerEmail: string) => void;
}

export function PartnerList({
  searchQuery = '',
  isFilterOpen = true,
  onOpenChat,
}: PartnerListProps) {
  const navigate = useNavigate();

  const [activeSubTab, setActiveSubTab] = useState<PartnerSubTab>('PARTNERS');
  const [partners, setPartners] = useState<PartnerProfile[]>([]);
  const [inviteLinks, setInviteLinks] = useState<InviteLinkRecord[]>([]);
  const [pendingPayoutCount, setPendingPayoutCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [sharedToken, setSharedToken] = useState<string | null>(null);
  const [pendingDeleteInvite, setPendingDeleteInvite] = useState<InviteLinkRecord | null>(null);

  const [bottomSheetPartner, setBottomSheetPartner] = useState<PartnerProfile | null>(null);
  const [bottomSheetInitialView, setBottomSheetInitialView] = useState<'main' | 'products'>('main');
  const [selectedPartnerForSales, setSelectedPartnerForSales] = useState<PartnerProfile | null>(null);
  const [selectedPartnerForPayouts, setSelectedPartnerForPayouts] = useState<PartnerProfile | null>(null);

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
        created_at,
        created_by
      `
      )
      .not('token', 'is', null)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching invite links:', error.message);
      setErrorMessage(error.message || 'Failed to fetch invite links.');
      return;
    }

    const rows = (data || []) as InviteLinkRecord[];
    const creatorIds = Array.from(
      new Set(rows.map((r) => r.created_by).filter((id): id is string => Boolean(id)))
    );

    let creatorMap: Record<string, CreatorProfileInfo> = {};
    if (creatorIds.length > 0) {
      const { data: profilesData, error: profilesErr } = await supabase
        .from('profiles')
        .select('id, name, role, designation, avatar_url')
        .in('id', creatorIds);

      if (!profilesErr && profilesData) {
        creatorMap = (profilesData as CreatorProfileInfo[]).reduce(
          (acc, prof) => {
            acc[prof.id] = prof;
            return acc;
          },
          {} as Record<string, CreatorProfileInfo>
        );
      }
    }

    const enriched = rows.map((row) => ({
      ...row,
      creator: row.created_by ? creatorMap[row.created_by] || null : null,
    }));

    setInviteLinks(enriched);
  };

  const fetchPartnersAndStats = async (preserveSheetView = false) => {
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
            deletion_requested_at,
            access_revoked_at,
            created_at,
            affiliate_partner_products (
              id
            )
          )
        `)
        .or('role.ilike.partner,status.eq.PENDING_DELETION')
        .order('created_at', { ascending: false });

      if (error) throw error;

      let formattedData: PartnerProfile[] = [];

      if (data) {
        formattedData = data
          .map((item: any) => {
            const partnerRow = Array.isArray(item.affiliate_partners)
              ? item.affiliate_partners[0]
              : item.affiliate_partners;
            if (!partnerRow) return null;

            const productsList = partnerRow?.affiliate_partner_products || [];
            const partnerStatusLower = String(partnerRow?.status || '').toLowerCase();
            const isPendingReview =
              partnerStatusLower === 'pending_review' ||
              String(item.status || '').toUpperCase() === 'PENDING_DELETION';

            const computedStatus = isPendingReview
              ? 'PENDING_REVIEW'
              : partnerRow?.is_active
              ? 'ACTIVE'
              : 'INACTIVE';

            return {
              id: item.id,
              partner_id: partnerRow?.id || item.id,
              ambassador_id: partnerRow?.id || item.id,
              name: partnerRow?.display_name || item.name || 'Unnamed Partner',
              email: partnerRow?.email || item.email || 'No Email',
              status: computedStatus,
              is_active: isPendingReview ? false : partnerRow?.is_active ?? true,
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
          })
          .filter(Boolean) as PartnerProfile[];

        setPartners(formattedData);
      }

      setBottomSheetPartner((current) => {
        if (!current) return null;
        const matched = formattedData.find(
          (p) => p.id === current.id || p.partner_id === current.partner_id
        );
        return matched ? { ...current, ...matched } : current;
      });

      if (!preserveSheetView) {
        await fetchInviteLinks();
      } else {
        await fetchInviteLinks();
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

  const executePermanentDeleteInvite = async (invite: InviteLinkRecord) => {
    if (actionLoading) return;

    setActionLoading(invite.id);
    setErrorMessage(null);

    try {
      const {
        data: { user: actorUser },
      } = await supabase.auth.getUser();

      const { data: deletedRows, error } = await supabase
        .from('affiliate_partners')
        .delete()
        .eq('id', invite.id)
        .select('id');

      if (error) throw error;

      if (!deletedRows || deletedRows.length === 0) {
        throw new Error(
          'DELETE WAS NOT APPLIED IN DATABASE (CHECK RLS DELETE POLICY ON AFFILIATE_PARTNERS).'
        );
      }

      const { error: auditErr } = await supabase.from('audit_logs').insert({
        entity_type: 'INVITE_LINKS',
        action_type: 'DELETE_INVITE',
        performed_by: actorUser?.id ?? null,
        user_id: actorUser?.id ?? null,
        changes: {
          old: {
            id: invite.id,
            token: invite.token,
            path: `/invite/${invite.token}`,
            assigned_slug: invite.assigned_slug,
            commission_rate: invite.commission_rate,
            discount_percent: invite.discount_percent,
            locked_device_id: invite.locked_device_id,
            created_by: invite.created_by ?? null,
            created_at: invite.created_at,
          },
        },
        metadata: {
          invite_path: `/invite/${invite.token}`,
          created_by: invite.created_by ?? null,
          created_at: invite.created_at,
        },
      });

      if (auditErr) {
        console.warn('Audit log insert warning:', auditErr.message);
      }

      setInviteLinks((prev) => prev.filter((item) => item.id !== invite.id));
      setPendingDeleteInvite(null);
    } catch (err: any) {
      console.error('Error deleting invite link:', err.message);
      setErrorMessage(err.message || 'Failed to delete invite link.');
      setPendingDeleteInvite(null);
    } finally {
      setActionLoading(null);
    }
  };

  const handleShareInviteUrl = async (e: React.MouseEvent, invite: InviteLinkRecord) => {
    e.stopPropagation();
    const fullUrl = `${baseUrl}/invite/${invite.token}`;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'NOMAD Partner Invitation',
          text: 'Your private NOMAD partner invitation link:',
          url: fullUrl,
        });
        setSharedToken(invite.token);
        setTimeout(() => setSharedToken(null), 2000);
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(fullUrl);
    }
    setSharedToken(invite.token);
    setTimeout(() => setSharedToken(null), 2000);
  };

  const handleSendMessage = (partner: PartnerProfile) => {
    setBottomSheetPartner(null);
    setBottomSheetInitialView('main');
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
    fetchPartnersAndStats(true);
    if (bottomSheetPartner) {
      setBottomSheetPartner(updatedPartner);
    }
  };

  const handleOpenPartnerSheet = (partner: PartnerProfile) => {
    setBottomSheetInitialView('main');
    setBottomSheetPartner(partner);
  };

  const handleOpenPartnerProducts = (partner: PartnerProfile) => {
    setBottomSheetInitialView('products');
    setBottomSheetPartner(partner);
  };

  const handleOpenPayouts = (partner?: PartnerProfile) => {
    if (partner) {
      setSelectedPartnerForPayouts(partner);
    }
    setActiveSubTab('PAYOUTS');
  };

  const filteredPartners = partners
    .filter((partner) => {
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = partner.name?.toLowerCase().includes(query);
        const matchesEmail = partner.email?.toLowerCase().includes(query);
        const matchesSlug = partner.assigned_slug?.toLowerCase().includes(query);
        const matchesStatus = partner.status?.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesSlug && !matchesStatus) return false;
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
          invite.status?.toLowerCase().includes(query) ||
          invite.creator?.name?.toLowerCase().includes(query) ||
          invite.creator?.designation?.toLowerCase().includes(query) ||
          invite.creator?.role?.toLowerCase().includes(query)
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
    <PartnerErrorBoundary
      fallbackTitle="PARTNER LIST ERROR"
      onReset={fetchPartnersAndStats}
    >
      <div style={{ width: '100%', color: '#e4e4e7', fontFamily: 'monospace, sans-serif' }}>
        <PartnerTabs
          activeSubTab={activeSubTab}
          setActiveSubTab={setActiveSubTab}
          partnerCount={partners.length}
          inviteCount={inviteLinks.length}
          pendingPayoutCount={pendingPayoutCount}
        />

        {activeSubTab === 'PAYOUTS' && (
          <PartnerErrorBoundary
            fallbackTitle="PAYOUT MANAGER ERROR"
            onReset={fetchPartnersAndStats}
          >
            <PayoutManager
              isFilterOpen={isFilterOpen}
              partner={selectedPartnerForPayouts}
              partnerId={selectedPartnerForPayouts?.partner_id || selectedPartnerForPayouts?.id}
            />
          </PartnerErrorBoundary>
        )}

        {activeSubTab === 'INVITES' && (
          <>
            {isFilterOpen && (
              <PartnerFilterBar sortOrder={sortOrder} setSortOrder={setSortOrder} />
            )}

            <InviteLinksSection
              invites={filteredInviteLinks}
              loading={loading}
              errorMessage={errorMessage}
              actionLoading={actionLoading}
              sharedToken={sharedToken}
              onShareInvite={handleShareInviteUrl}
              onToggleBlock={handleToggleInviteBlock}
              onRequestDelete={setPendingDeleteInvite}
            />
          </>
        )}

        {activeSubTab === 'PARTNERS' && (
          <>
            {isFilterOpen && (
              <PartnerFilterBar sortOrder={sortOrder} setSortOrder={setSortOrder} />
            )}

            {loading ? null : errorMessage ? (
              <div
                style={{
                  backgroundColor: '#110505',
                  border: '1px solid #441111',
                  color: '#ff6b6b',
                  padding: '12px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              >
                ERROR: {errorMessage}
              </div>
            ) : filteredPartners.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px',
                  color: '#d4d4d8',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  backgroundColor: '#09090b',
                  border: '1px solid #27272a',
                  borderRadius: '8px',
                }}
              >
                NO PARTNERS FOUND MATCHING CRITERIA.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {filteredPartners.map((partner) => (
                  <div key={partner.id} style={{ position: 'relative' }}>
                    {partner.status === 'PENDING_REVIEW' && (
                      <div
                        style={{
                          marginBottom: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '3px 8px',
                          borderRadius: '9999px',
                          fontSize: '9px',
                          fontWeight: 700,
                          letterSpacing: '0.8px',
                          color: '#fbbf24',
                          backgroundColor: 'rgba(251, 191, 36, 0.12)',
                          border: '1px solid rgba(251, 191, 36, 0.35)',
                        }}
                      >
                        ACCESS REVOKED · PENDING DELETION REVIEW
                      </div>
                    )}
                    <PartnerCard
                      partner={partner}
                      baseUrl={baseUrl}
                      actionLoading={actionLoading}
                      copiedSlug={copiedSlug}
                      onSelect={handleOpenPartnerSheet}
                      onOpenProducts={handleOpenPartnerProducts}
                      onOpenSalesBreakdown={(selected) => setSelectedPartnerForSales(selected)}
                      onOpenPayouts={handleOpenPayouts}
                      onCopyLink={handleCopyLink}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {pendingDeleteInvite && (
          <DeleteInviteModal
            invite={pendingDeleteInvite}
            actionLoading={actionLoading}
            onClose={() => setPendingDeleteInvite(null)}
            onConfirmDelete={executePermanentDeleteInvite}
          />
        )}

        {bottomSheetPartner && (
          <PartnerErrorBoundary
            fallbackTitle="PARTNER SHEET ERROR"
            onReset={() => {
              setBottomSheetPartner(null);
              setBottomSheetInitialView('main');
            }}
          >
            <PartnerBottomSheet
              partner={bottomSheetPartner}
              initialView={bottomSheetInitialView}
              onClose={() => {
                setBottomSheetPartner(null);
                setBottomSheetInitialView('main');
              }}
              onSendMessage={handleSendMessage}
              onOpenEmail={handleOpenEmail}
              onOpenProducts={handleOpenPartnerProducts}
              onOpenPayouts={() => {
                const target = bottomSheetPartner;
                setBottomSheetPartner(null);
                setBottomSheetInitialView('main');
                handleOpenPayouts(target);
              }}
              onToggleStatus={handleStatusUpdated}
              onUpdateSuccess={() => fetchPartnersAndStats(true)}
            />
          </PartnerErrorBoundary>
        )}

        {selectedPartnerForSales && (
          <PartnerErrorBoundary
            fallbackTitle="SALES BREAKDOWN ERROR"
            onReset={() => setSelectedPartnerForSales(null)}
          >
            <PartnerSalesSheet
              partner={selectedPartnerForSales}
              onClose={() => setSelectedPartnerForSales(null)}
            />
          </PartnerErrorBoundary>
        )}
      </div>
    </PartnerErrorBoundary>
  );
}
