import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/supabaseClient';
import ProductManager from './ProductManager';
import PayoutManager from './PayoutManager';
import { PartnerCard, PartnerProfile } from './PartnerCard';
import { PartnerBottomSheet } from './PartnerBottomSheet';
import { PartnerTabs, PartnerSubTab } from './PartnerTabs';
import { PartnerFilterBar } from './PartnerFilterBar';
import { PartnerSalesSheet } from './PartnerSalesSheet';

interface PartnerListProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  onOpenChat?: (partnerId: string, partnerEmail: string) => void;
}

interface CreatorProfileInfo {
  id: string;
  name: string | null;
  role: string | null;
  designation: string | null;
  avatar_url?: string | null;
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
  created_by?: string | null;
  creator?: CreatorProfileInfo | null;
}

function formatCreatedDateTime(iso?: string | null): string {
  if (!iso) return 'UNKNOWN TIME';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'UNKNOWN TIME';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatCreatorNameAndDesignation(creator?: CreatorProfileInfo | null): {
  name: string;
  designation: string;
  avatarUrl: string | null;
} {
  if (!creator) {
    return { name: 'UNKNOWN', designation: 'NO DESIGNATION', avatarUrl: null };
  }
  const name = (creator.name || 'UNNAMED').trim();
  const designation = (creator.designation || creator.role || 'STAFF').trim();
  const avatarUrl = creator.avatar_url?.trim() || null;
  return { name, designation, avatarUrl };
}

function CreatorAvatar({
  name,
  avatarUrl,
  size = 16,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?';

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '9999px',
          objectFit: 'cover',
          border: '1px solid rgba(255,255,255,0.22)',
          flexShrink: 0,
          display: 'inline-block',
          backgroundColor: '#18181b',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '9999px',
        backgroundColor: 'rgba(255,255,255,0.1)',
        border: '1px solid rgba(255,255,255,0.18)',
        color: '#f4f4f5',
        fontSize: `${Math.max(8, Math.floor(size * 0.55))}px`,
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        lineHeight: 1,
      }}
    >
      {initial}
    </span>
  );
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

  if (invite.status === 'pending_review') {
    return {
      label: 'PENDING REVIEW',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.35)',
      bg: 'rgba(251, 191, 36, 0.1)',
    };
  }

  if (invite.is_active === false || invite.status === 'blocked') {
    return {
      label: 'BLOCKED',
      color: '#f87171',
      border: 'rgba(248, 113, 113, 0.35)',
      bg: 'rgba(248, 113, 113, 0.1)',
    };
  }

  if (invite.is_registered || invite.status === 'completed') {
    return {
      label: 'USED / COMPLETED',
      color: '#34d399',
      border: 'rgba(52, 211, 153, 0.35)',
      bg: 'rgba(52, 211, 153, 0.1)',
    };
  }

  if (isExpired) {
    return {
      label: 'EXPIRED',
      color: '#fbbf24',
      border: 'rgba(251, 191, 36, 0.35)',
      bg: 'rgba(251, 191, 36, 0.1)',
    };
  }

  if (invite.locked_device_id) {
    return {
      label: 'LOCKED',
      color: '#60a5fa',
      border: 'rgba(96, 165, 250, 0.35)',
      bg: 'rgba(96, 165, 250, 0.1)',
    };
  }

  return {
    label: 'UNUSED',
    color: '#e4e4e7',
    border: 'rgba(255, 255, 255, 0.2)',
    bg: 'rgba(255, 255, 255, 0.06)',
  };
}

function ShareIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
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

      if (data) {
        const formattedData: PartnerProfile[] = data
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
    <div style={{ width: '100%', color: '#e4e4e7', fontFamily: 'monospace, sans-serif' }}>
      <PartnerTabs
        activeSubTab={activeSubTab}
        setActiveSubTab={setActiveSubTab}
        partnerCount={partners.length}
        inviteCount={inviteLinks.length}
        pendingPayoutCount={pendingPayoutCount}
      />

      {activeSubTab === 'PAYOUTS' && <PayoutManager isFilterOpen={isFilterOpen} />}

      {activeSubTab === 'INVITES' && (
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
          ) : (
            <div
              style={{
                backgroundColor: '#09090b',
                border: '1px solid #27272a',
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
                  gap: '8px',
                  fontSize: '10px',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                  color: '#d4d4d8',
                  fontWeight: 700,
                }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>
                  INVITES ({filteredInviteLinks.length})
                </span>
                <span style={{ color: '#d4d4d8', whiteSpace: 'nowrap' }}>
                  LOCKED & 1X
                </span>
              </div>

              {filteredInviteLinks.length === 0 ? (
                <div
                  style={{
                    fontSize: '11px',
                    color: '#d4d4d8',
                    padding: '12px 0',
                    textAlign: 'center',
                  }}
                >
                  NO INVITE LINKS FOUND.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {filteredInviteLinks.map((invite) => {
                    const badge = getInviteUsageLabel(invite);
                    const creatorInfo = formatCreatorNameAndDesignation(invite.creator);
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
                          flexDirection: 'column',
                          gap: '7px',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#050507',
                          border: '1px solid rgba(255,255,255,0.12)',
                          fontSize: '11px',
                          color: '#d4d4d8',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ color: '#f4f4f5', fontWeight: 700 }}>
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
                                fontWeight: 700,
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
                                  fontWeight: 700,
                                }}
                              >
                                BLOCKED TRIES: {invite.blocked_attempts}
                              </span>
                            )}
                          </div>
                        </div>

                        <div style={{ fontSize: '10px', color: '#d4d4d8' }}>
                          COMM: {invite.commission_rate ?? 0}% · DISC:{' '}
                          {invite.discount_percent ?? 0}% · DEVICE:{' '}
                          {invite.locked_device_id
                            ? `${invite.locked_device_id.slice(0, 8)}...`
                            : 'NONE'}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap',
                            paddingTop: '2px',
                          }}
                        >
                          <button
                            type="button"
                            onClick={(e) => handleShareInviteUrl(e, invite)}
                            style={{
                              background: 'rgba(255,255,255,0.08)',
                              color: '#f4f4f5',
                              border: '1px solid rgba(255,255,255,0.22)',
                              borderRadius: '6px',
                              padding: '5px 10px',
                              fontSize: '9px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                              letterSpacing: '0.9px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                            }}
                          >
                            <ShareIcon />
                            <span>{sharedToken === invite.token ? 'SHARED' : 'SHARE'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading === invite.id}
                            onClick={() => handleToggleInviteBlock(invite)}
                            style={{
                              background: isBlocked
                                ? 'rgba(52, 211, 153, 0.14)'
                                : 'rgba(248, 113, 113, 0.14)',
                              color: isBlocked ? '#6ee7b7' : '#fca5a5',
                              border: isBlocked
                                ? '1px solid rgba(52, 211, 153, 0.4)'
                                : '1px solid rgba(248, 113, 113, 0.4)',
                              borderRadius: '6px',
                              padding: '5px 10px',
                              fontSize: '9px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                              letterSpacing: '0.9px',
                            }}
                          >
                            {actionLoading === invite.id
                              ? '...'
                              : isBlocked
                              ? 'UNBLOCK'
                              : 'BLOCK'}
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading === invite.id}
                            onClick={() => setPendingDeleteInvite(invite)}
                            style={{
                              background: 'rgba(220, 38, 38, 0.14)',
                              color: '#fca5a5',
                              border: '1px solid rgba(220, 38, 38, 0.45)',
                              borderRadius: '6px',
                              padding: '5px 10px',
                              fontSize: '9px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                              letterSpacing: '0.9px',
                            }}
                          >
                            {actionLoading === invite.id ? '...' : 'DELETE'}
                          </button>
                        </div>

                        <div
                          style={{
                            borderTop: '1px solid rgba(255,255,255,0.08)',
                            paddingTop: '6px',
                            marginTop: '1px',
                            fontSize: '10px',
                            color: '#d4d4d8',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                          }}
                        >
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span>BY:</span>
                            <CreatorAvatar
                              name={creatorInfo.name}
                              avatarUrl={creatorInfo.avatarUrl}
                              size={16}
                            />
                            <span style={{ color: '#f4f4f5', fontWeight: 700 }}>
                              {creatorInfo.name}
                            </span>
                            <span>·</span>
                            <span style={{ color: '#d4d4d8', fontWeight: 600 }}>
                              {creatorInfo.designation}
                            </span>
                          </div>
                          <div style={{ color: '#d4d4d8' }}>
                            TIME: {formatCreatedDateTime(invite.created_at)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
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
                    onSelect={setBottomSheetPartner}
                    onOpenProducts={setSelectedPartnerForProducts}
                    onOpenSalesBreakdown={(selected) => setSelectedPartnerForSales(selected)}
                    onOpenPayouts={() => setActiveSubTab('PAYOUTS')}
                    onCopyLink={handleCopyLink}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {pendingDeleteInvite && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-invite-modal-title"
          onClick={() => {
            if (!actionLoading) setPendingDeleteInvite(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999,
            backgroundColor: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '360px',
              backgroundColor: '#09090b',
              border: '1px solid rgba(248, 113, 113, 0.35)',
              borderRadius: '12px',
              padding: '16px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.75)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              color: '#e4e4e7',
              fontFamily: 'monospace, sans-serif',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <span
                id="delete-invite-modal-title"
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                  color: '#f87171',
                }}
              >
                PERMANENT DELETE
              </span>
              <span
                style={{
                  fontSize: '9px',
                  padding: '2px 7px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(248, 113, 113, 0.12)',
                  color: '#fca5a5',
                  border: '1px solid rgba(248, 113, 113, 0.28)',
                  letterSpacing: '0.8px',
                }}
              >
                IRREVERSIBLE
              </span>
            </div>

            <div style={{ fontSize: '11px', lineHeight: 1.5, color: '#d4d4d8' }}>
              Are you sure you want to permanently delete{' '}
              <span style={{ color: '#ffffff', fontWeight: 700 }}>
                /invite/{pendingDeleteInvite.token.slice(0, 8)}...
              </span>
              ? This action cannot be undone.
            </div>

            <div
              style={{
                backgroundColor: '#050507',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                padding: '9px 11px',
                fontSize: '10px',
                color: '#d4d4d8',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  flexWrap: 'wrap',
                }}
              >
                <span>CREATED BY:</span>
                <CreatorAvatar
                  name={formatCreatorNameAndDesignation(pendingDeleteInvite.creator).name}
                  avatarUrl={
                    formatCreatorNameAndDesignation(pendingDeleteInvite.creator).avatarUrl
                  }
                  size={15}
                />
                <span style={{ color: '#f4f4f5', fontWeight: 700 }}>
                  {formatCreatorNameAndDesignation(pendingDeleteInvite.creator).name}
                </span>
                <span>
                  · {formatCreatorNameAndDesignation(pendingDeleteInvite.creator).designation}
                </span>
              </div>
              <div>CREATED: {formatCreatedDateTime(pendingDeleteInvite.created_at)}</div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: '8px',
                paddingTop: '4px',
              }}
            >
              <button
                type="button"
                disabled={Boolean(actionLoading)}
                onClick={() => setPendingDeleteInvite(null)}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  color: '#e4e4e7',
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  letterSpacing: '0.8px',
                }}
              >
                CANCEL
              </button>

              <button
                type="button"
                disabled={Boolean(actionLoading)}
                onClick={() => executePermanentDeleteInvite(pendingDeleteInvite)}
                style={{
                  backgroundColor: 'rgba(220, 38, 38, 0.22)',
                  color: '#fecaca',
                  border: '1px solid rgba(248, 113, 113, 0.55)',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  letterSpacing: '0.8px',
                }}
              >
                {actionLoading === pendingDeleteInvite.id ? 'DELETING...' : 'DELETE'}
              </button>
            </div>
          </div>
        </div>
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
