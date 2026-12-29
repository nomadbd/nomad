import React from 'react';
import { createPortal } from 'react-dom';

interface ProductDeleteModalProps {
  config: { type: 'soft' | 'hard'; productId: string | number } | null;
  retentionYears?: 10 | 20 | 30;
  isChecked: boolean;
  onCheckChange: (checked: boolean) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export const ProductDeleteModal: React.FC<ProductDeleteModalProps> = ({
  config,
  retentionYears = 20,
  isChecked,
  onCheckChange,
  onCancel,
  onConfirm
}) => {
  if (!config) return null;

  return createPortal(
    <div
      className="animate-fade-in"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: 'rgba(0,0,0,0.85)',
        zIndex: 10002,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        boxSizing: 'border-box'
      }}
    >
      <div
        style={{
          backgroundColor: '#090a0c',
          border: '1px solid #22252b',
          borderRadius: '8px',
          padding: '18px',
          maxWidth: '380px',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <h4 style={{ color: '#e5e7eb', margin: 0, fontSize: '12px', letterSpacing: '1.2px', fontWeight: 600, textTransform: 'uppercase' }}>
            {config.type === 'soft' ? 'Hide Product' : 'Delete Permanently'}
          </h4>
          {config.type === 'hard' && (
            <span
              style={{
                fontSize: '9px',
                fontFamily: 'monospace',
                fontWeight: 600,
                color: '#fbbf24',
                backgroundColor: 'rgba(251, 191, 36, 0.1)',
                border: '1px solid rgba(251, 191, 36, 0.25)',
                borderRadius: '4px',
                padding: '2px 6px'
              }}
            >
              {retentionYears}Y VAULT
            </span>
          )}
        </div>
        <p style={{ color: '#9ca3af', fontSize: '11px', margin: 0, lineHeight: '1.45' }}>
          {config.type === 'soft'
            ? 'Hidden from catalog. Can be restored later.'
            : `Irreversible. Media is removed and variant SKUs archive for ${retentionYears}Y.`}
        </p>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
          <input
            type="checkbox"
            checked={isChecked}
            onChange={(e) => onCheckChange(e.target.checked)}
            style={{ accentColor: '#e5e7eb', cursor: 'pointer' }}
          />
          <span style={{ color: '#cbd5e1', fontSize: '10px', fontFamily: 'monospace', fontWeight: 500 }}>Confirm action</span>
        </label>
        <div style={{ display: 'flex', gap: '8px', marginTop: '2px' }}>
          <button
            type="button"
            onClick={onCancel}
            style={{ flex: 1, background: 'transparent', border: '1px solid #292d35', borderRadius: '6px', color: '#cbd5e1', padding: '8px', fontSize: '10px', fontWeight: 600, cursor: 'pointer' }}
          >
            CANCEL
          </button>
          <button
            type="button"
            disabled={!isChecked}
            onClick={onConfirm}
            style={{
              flex: 1,
              background: isChecked ? (config.type === 'soft' ? 'rgba(234, 179, 8, 0.16)' : 'rgba(239, 68, 68, 0.16)') : 'rgba(255,255,255,0.03)',
              border: `1px solid ${isChecked ? (config.type === 'soft' ? '#eab308' : '#ef4444') : '#22252b'}`,
              borderRadius: '6px',
              color: isChecked ? (config.type === 'soft' ? '#facc15' : '#f87171') : '#525866',
              padding: '8px',
              fontSize: '10px',
              cursor: isChecked ? 'pointer' : 'not-allowed',
              fontWeight: 600
            }}
          >
            CONFIRM
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
