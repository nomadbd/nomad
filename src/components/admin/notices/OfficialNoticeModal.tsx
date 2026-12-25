import React from 'react';
import { OfficialNotice } from './types';

interface Props {
  notice: OfficialNotice | null;
  onClose: () => void;
  onAcknowledge?: (noticeId: string) => Promise<void>;
  canAcknowledge?: boolean;
}

export const OfficialNoticeModal: React.FC<Props> = ({
  notice,
  onClose,
  onAcknowledge,
  canAcknowledge = false,
}) => {
  if (!notice) return null;
  const lh = notice.letterhead;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(0,0,0,0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '720px',
          backgroundColor: '#ffffff',
          color: '#111827',
          borderRadius: '12px',
          padding: '28px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.55)',
          maxHeight: '90dvh',
          overflowY: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            borderBottom: '2px solid #111827',
            paddingBottom: '14px',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.4px' }}>
              {lh?.org_name || 'OFFICIAL NOTICE'}
            </div>
            {lh?.department_name && (
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>
                {lh.department_name}
              </div>
            )}
            {lh?.address_line && (
              <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                {lh.address_line}
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right', fontSize: '11px', color: '#374151' }}>
            <div><strong>Memo:</strong> {notice.memo_no}</div>
            <div><strong>Date:</strong> {new Date(notice.effective_from).toLocaleDateString()}</div>
            <div><strong>Status:</strong> {notice.status}</div>
          </div>
        </div>

        <div style={{ marginTop: '18px' }}>
          <div style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px' }}>
            Subject: {notice.subject}
          </div>
          <div
            style={{
              whiteSpace: 'pre-wrap',
              fontSize: '13.5px',
              lineHeight: 1.65,
              color: '#1f2937',
              marginTop: '10px',
            }}
          >
            {notice.body_markdown}
          </div>
        </div>

        <div
          style={{
            marginTop: '28px',
            paddingTop: '14px',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700 }}>{notice.issuer_name}</div>
            {notice.issuer_designation && (
              <div style={{ fontSize: '11.5px', color: '#4b5563' }}>
                {notice.issuer_designation}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: '#f9fafb',
                color: '#111827',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Print / Save PDF
            </button>
            {canAcknowledge && onAcknowledge && notice.status === 'PUBLISHED' && (
              <button
                type="button"
                onClick={() => onAcknowledge(notice.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#111827',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Acknowledge
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #111827',
                background: '#ffffff',
                color: '#111827',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
