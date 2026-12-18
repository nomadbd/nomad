import React from 'react';
import { PartnerProfile } from './PartnerCard';

interface PartnerCardHeaderProps {
  partner: PartnerProfile;
  isBlocked: boolean;
  statusLabel: string;
  onSelect: (partner: PartnerProfile) => void;
  onToggleStatus?: (partner: PartnerProfile) => void;
}

function getInitials(name: string) {
  if (!name) return 'NP';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export const PartnerCardHeader: React.FC<PartnerCardHeaderProps> = ({
  partner,
  isBlocked,
  statusLabel,
  onSelect,
  onToggleStatus,
}) => {
  return (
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
  );
};
