import React from 'react';
import { SubmittedReportReceipt } from './types';

interface ReportReceiptViewProps {
  receipt: SubmittedReportReceipt;
}

export const ReportReceiptView: React.FC<ReportReceiptViewProps> = ({ receipt }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div
        style={{
          fontSize: '11px',
          letterSpacing: '2px',
          textTransform: 'uppercase',
          color: '#6ee7b7',
          fontWeight: 600,
        }}
      >
        VERIFICATION SUBMISSION CONFIRMED
      </div>
      <div style={{ fontSize: '15px', lineHeight: 1.65, color: '#e4e4e7' }}>
        Thank you, <strong style={{ color: '#ffffff' }}>{receipt.reporter_name}</strong>.
        Your report for <span style={{ fontFamily: 'monospace' }}>{receipt.sku}</span> is
        now with our archive team. We will reach out to{' '}
        <span style={{ color: '#ffffff' }}>{receipt.reporter_email}</span> if follow-up is
        needed.
      </div>
      <div
        style={{
          borderTop: '1px solid #27272a',
          borderBottom: '1px solid #27272a',
          padding: '14px 0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontSize: '11px', color: '#71717a', letterSpacing: '1px' }}>
          REFERENCE
        </span>
        <span
          style={{
            fontSize: '13px',
            fontFamily: 'monospace',
            fontWeight: 700,
            color: '#ffffff',
          }}
        >
          {receipt.reference_code}
        </span>
      </div>
    </div>
  );
};
