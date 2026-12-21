import React from 'react';
import { PartnerCardHeader } from './PartnerCardHeader';
import { PartnerCardMetrics } from './PartnerCardMetrics';
import { PartnerCardShareBar } from './PartnerCardShareBar';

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
  onOpenPayouts?: (partner: PartnerProfile) => void;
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
  const copyKey = partner.assigned_slug || partner.token || partner.id;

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
      <PartnerCardHeader
        partner={partner}
        isBlocked={isBlocked}
        statusLabel={statusLabel}
        onSelect={onSelect}
        onToggleStatus={onToggleStatus}
      />

      <PartnerCardMetrics
        partner={partner}
        onOpenProducts={onOpenProducts}
        onOpenSalesBreakdown={onOpenSalesBreakdown}
        onOpenPayouts={onOpenPayouts}
      />

      {fullLink && (
        <PartnerCardShareBar
          partnerName={partner.name}
          fullLink={fullLink}
          shortDisplayLink={shortDisplayLink}
          copyKey={copyKey}
          onCopyLink={onCopyLink}
        />
      )}
    </div>
  );
};
