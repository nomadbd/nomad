import React from 'react';

interface PartnerDeletionReviewBoxProps {
  isSaving: boolean;
  onSelectAction: (action: 'restore' | 'approve_delete') => void;
}

export const PartnerDeletionReviewBox: React.FC<PartnerDeletionReviewBoxProps> = ({
  isSaving,
  onSelectAction,
}) => {
  return (
    <div
      style={{
        backgroundColor: 'rgba(251, 191, 36, 0.08)',
        border: '1px solid rgba(251, 191, 36, 0.35)',
        borderRadius: '12px',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div
        style={{
          fontSize: '11px',
          fontWeight: 700,
          color: '#fbbf24',
          fontFamily: 'monospace',
          letterSpacing: '0.8px',
        }}
      >
        PENDING DELETION REVIEW
      </div>
      <div
        style={{
          fontSize: '12px',
          color: '#d4d4d8',
          lineHeight: 1.4,
        }}
      >
        Access is currently revoked. Restore access to cancel the request, or approve deletion to anonymize personal data while keeping financial records.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => onSelectAction('restore')}
          style={{
            backgroundColor: 'rgba(34, 197, 94, 0.14)',
            border: '1px solid rgba(34, 197, 94, 0.4)',
            borderRadius: '10px',
            padding: '10px 12px',
            color: '#4ade80',
            fontSize: '12px',
            fontWeight: 700,
            cursor: isSaving ? 'not-allowed' : 'pointer',
          }}
        >
          Restore Access
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => onSelectAction('approve_delete')}
          style={{
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            borderRadius: '10px',
            padding: '10px 12px',
            color: '#f87171',
            fontSize: '12px',
            fontWeight: 700,
            cursor: isSaving ? 'not-allowed' : 'pointer',
          }}
        >
          Approve Deletion
        </button>
      </div>
    </div>
  );
};
