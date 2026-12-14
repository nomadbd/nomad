import React from 'react';
import { ShareIcon } from '@/components/icons';

export interface PartnerProfile {
  id: string;
  partner_id?: string;
  ambassador_id?: string;
  name: string;
  email: string;
  status: string;
  is_active?: boolean;
  assigned_slug?: string | null;
  token?: string | null;
  avatar_url?: string | null;
  created_at?: string;
  total_sales?: number;
  total_earned?: number;
  commission_rate?: number;
  discount_percent?: number;
  unpaid_balance?: number;
  pending_balance?: number;
  assigned_products_count?: number;
}

interface PartnerCardProps {
  partner: PartnerProfile;
  baseUrl: string;
  actionLoading: string | null;
  copiedSlug: string | null;
  onSelect: (partner: PartnerProfile) => void;
  onToggleStatus?: (partner: PartnerProfile) => void;
  onOpenProducts: (partner: PartnerProfile) => void;
  onOpenSalesBreakdown?: (partner: PartnerProfile) => void;
  onOpenPayouts?: () => void;
  onCopyLink: (e: React.MouseEvent, fullUrl: string, key: string) => void;
}

export const PartnerCard: React.FC<PartnerCardProps> = ({
  partner,
  baseUrl,
  actionLoading,
  onSelect,
  onToggleStatus,
  onOpenProducts,
  onOpenSalesBreakdown,
  onOpenPayouts,
  onCopyLink,
}) => {
  const normalizedStatus = (partner.status || '').toUpperCase().trim();

  const isBlocked =
    typeof partner.is_active === 'boolean'
      ? !partner.is_active
      : normalizedStatus === 'BLOCKED' ||
        normalizedStatus === 'DEACTIVATED' ||
        normalizedStatus === 'INACTIVE';

  const statusLabel =
    actionLoading === partner.id
      ? 'UPDATING...'
      : isBlocked
      ? 'DEACTIVATED'
      : 'ACTIVE';

  const linkPath = partner.assigned_slug
    ? `/${partner.assigned_slug}`
    : partner.token
    ? `/invite/${partner.token}`
    : '';

  const fullLink = linkPath ? `${baseUrl}${linkPath}` : '';
  const shortDisplayLink = linkPath
    ? `${baseUrl.replace(/^https?:\/\//, '')}${linkPath}`
    : 'N/A';

  const getInitials = (name: string) => {
    if (!name) return 'NP';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!fullLink) return;

    const copyKey = partner.assigned_slug || partner.token || partner.id;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${partner.name} · NOMAD Partner Circle`,
          text: `${partner.name} — NOMAD Partner Circle`,
          url: fullLink,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      onCopyLink(e, fullLink, copyKey);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#09090b',
        border: '1px solid #1f1f23',
        padding: '16px',
        borderRadius: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div
          onClick={() => onSelect(partner)}
          style={{
            cursor: 'pointer',
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          {partner.avatar_url ? (
            <img
              src={partner.avatar_url}
              alt={partner.name}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid #27272a',
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: '#18181b',
                border: '1px solid #27272a',
                color: '#a1a1aa',
                fontSize: '12px',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                letterSpacing: '0.5px',
              }}
            >
              {getInitials(partner.name)}
            </div>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: '15px',
                fontWeight: '700',
                color: '#ffffff',
                letterSpacing: '-0.2px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {partner.name}
            </div>
            <div
              style={{
                fontSize: '11px',
                color: '#71717a',
                marginTop: '1px',
                fontFamily: 'monospace',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {partner.email}
            </div>
          </div>
        </div>

        <div
          onClick={() => onToggleStatus?.(partner)}
          style={{
            backgroundColor: isBlocked
              ? 'rgba(239, 68, 68, 0.1)'
              : 'rgba(34, 197, 94, 0.1)',
            border: `1px solid ${
              isBlocked
                ? 'rgba(239, 68, 68, 0.25)'
                : 'rgba(34, 197, 94, 0.25)'
            }`,
            color: isBlocked ? '#ef4444' : '#22c55e',
            fontSize: '10px',
            fontWeight: '600',
            fontFamily: 'monospace',
            padding: '4px 10px',
            borderRadius: '20px',
            cursor: onToggleStatus ? 'pointer' : 'default',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            userSelect: 'none',
            flexShrink: 0,
          }}
        >
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: isBlocked ? '#ef4444' : '#22c55e',
            }}
          />
          {statusLabel}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '8px',
        }}
      >
        <div
          onClick={() => onOpenSalesBreakdown?.(partner)}
          style={{
            backgroundColor: '#121215',
            border: '1px solid #1f1f23',
            padding: '10px 12px',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              fontSize: '8px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            TOTAL SALES
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#ffffff',
              marginTop: '4px',
              fontFamily: 'monospace',
            }}
          >
            ৳{(partner.total_sales || 0).toLocaleString()}
          </div>
        </div>

        <div
          onClick={() => onOpenSalesBreakdown?.(partner)}
          style={{
            backgroundColor: '#121215',
            border: '1px solid #1f1f23',
            padding: '10px 12px',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              fontSize: '8px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            EARNINGS
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#22c55e',
              marginTop: '4px',
              fontFamily: 'monospace',
            }}
          >
            ৳{(partner.total_earned || 0).toLocaleString()}
            {partner.commission_rate ? (
              <span
                style={{
                  fontSize: '9px',
                  color: '#71717a',
                  fontWeight: 'normal',
                  marginLeft: '4px',
                }}
              >
                ({partner.commission_rate}%)
              </span>
            ) : null}
          </div>
        </div>

        <div
          onClick={() => onOpenPayouts?.()}
          style={{
            backgroundColor: '#121215',
            border: '1px solid #1f1f23',
            padding: '10px 12px',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              fontSize: '8px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            UNPAID BAL
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#eab308',
              marginTop: '4px',
              fontFamily: 'monospace',
            }}
          >
            ৳{(partner.unpaid_balance || 0).toLocaleString()}
          </div>
        </div>

        <div
          onClick={() => onOpenProducts(partner)}
          style={{
            backgroundColor: '#121215',
            border: '1px solid #1f1f23',
            padding: '10px 12px',
            borderRadius: '8px',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              fontSize: '8px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            PRODUCTS
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 'bold',
              color: '#ffffff',
              marginTop: '4px',
              fontFamily: 'monospace',
            }}
          >
            {partner.assigned_products_count || 0}{' '}
            <span
              style={{
                fontSize: '9px',
                color: '#71717a',
                fontWeight: 'normal',
              }}
            >
              items
            </span>
          </div>
        </div>
      </div>

      {fullLink && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#000000',
            border: '1px solid #1a1a1e',
            padding: '6px 10px',
            borderRadius: '6px',
            fontSize: '10px',
            fontFamily: 'monospace',
            gap: '8px',
          }}
        >
          <a
            href={fullLink}
            target="_blank"
            rel="noopener noreferrer"
            title={fullLink}
            onClick={(e) => e.stopPropagation()}
            style={{
              color: '#71717a',
              textDecoration: 'none',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
              minWidth: 0,
              cursor: 'pointer',
            }}
          >
            {shortDisplayLink}
          </a>
          <button
            type="button"
            onClick={handleShare}
            style={{
              backgroundColor: 'transparent',
              color: '#ffffff',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
            title="Share Link"
          >
            <ShareIcon
              style={{ width: '14px', height: '14px', color: '#ffffff' }}
            />
          </button>
        </div>
      )}
    </div>
  );
};
