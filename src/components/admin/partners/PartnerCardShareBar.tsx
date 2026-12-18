import React from 'react';
import { ShareIcon } from '@/components/icons';

interface PartnerCardShareBarProps {
  partnerName: string;
  fullLink: string;
  shortDisplayLink: string;
  copyKey: string;
  onCopyLink: (e: React.MouseEvent, fullUrl: string, key: string) => void;
}

export const PartnerCardShareBar: React.FC<PartnerCardShareBarProps> = ({
  partnerName,
  fullLink,
  shortDisplayLink,
  copyKey,
  onCopyLink,
}) => {
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!fullLink) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${partnerName} · NOMAD Partner Circle`,
          text: `${partnerName} — NOMAD Partner Circle`,
          url: fullLink,
        });
      } catch {
      }
    } else {
      onCopyLink(e, fullLink, copyKey);
    }
  };

  return (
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
  );
};
