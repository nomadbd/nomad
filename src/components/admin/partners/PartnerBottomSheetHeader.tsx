import React from 'react';
import { CloseIcon } from '@/components/icons';
import { PartnerProfile } from './PartnerCard';

interface PartnerBottomSheetHeaderProps {
  partner: PartnerProfile;
  onClose: () => void;
}

function getInitials(name: string) {
  if (!name) return 'PA';
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export const PartnerBottomSheetHeader: React.FC<PartnerBottomSheetHeaderProps> = ({
  partner,
  onClose,
}) => {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
        {partner.avatar_url ? (
          <img
            src={partner.avatar_url}
            alt={partner.name}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1px solid #3f3f46',
              flexShrink: 0,
            }}
          />
        ) : (
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              backgroundColor: '#18181b',
              border: '1px solid #3f3f46',
              color: '#f4f4f5',
              fontSize: '14px',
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
              fontSize: '16px',
              fontWeight: '700',
              color: '#ffffff',
              lineHeight: '1.3',
              wordBreak: 'break-word',
            }}
          >
            {partner.name}
          </div>
          <div
            style={{
              fontSize: '12px',
              color: '#a1a1aa',
              fontFamily: 'monospace',
              marginTop: '3px',
              wordBreak: 'break-all',
            }}
          >
            {partner.email}
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        style={{
          backgroundColor: '#18181b',
          border: '1px solid #27272a',
          color: '#d4d4d8',
          borderRadius: '50%',
          width: '32px',
          height: '32px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <CloseIcon style={{ width: '14px', height: '14px' }} />
      </button>
    </div>
  );
};
