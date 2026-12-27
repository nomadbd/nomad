import React from 'react';
import { CloseIcon } from '@/components/icons';

interface ReportSheetHeaderProps {
  title: string;
  sku: string;
  disabled: boolean;
  onClose: () => void;
}

export const ReportSheetHeader: React.FC<ReportSheetHeaderProps> = ({
  title,
  sku,
  disabled,
  onClose,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid #27272a',
        paddingBottom: '14px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
        <span
          style={{
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            color: '#ffffff',
          }}
        >
          {title}
        </span>
        <span
          style={{
            fontSize: '11px',
            fontFamily: 'monospace',
            color: '#71717a',
            whiteSpace: 'nowrap',
          }}
        >
          {sku}
        </span>
      </div>

      <button
        type="button"
        onClick={onClose}
        disabled={disabled}
        aria-label="Close report view"
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: '1px solid #3f3f46',
          backgroundColor: '#18181b',
          color: '#f4f4f5',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: disabled ? 'default' : 'pointer',
          padding: 0,
        }}
      >
        <CloseIcon width={16} height={16} stroke="#f4f4f5" color="#f4f4f5" />
      </button>
    </div>
  );
};
