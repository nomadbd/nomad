import React from 'react';

interface PartnerRatesCardProps {
  displayCommission: number;
  displayDiscount: number;
  commissionRate: string;
  discountPercent: string;
  isSaving: boolean;
  hasChanges: boolean;
  rateFeedback: { text: string; type: 'success' | 'error' } | null;
  onCommissionChange: (value: string) => void;
  onDiscountChange: (value: string) => void;
  onSaveRates: () => void;
}

export const PartnerRatesCard: React.FC<PartnerRatesCardProps> = ({
  displayCommission,
  displayDiscount,
  commissionRate,
  discountPercent,
  isSaving,
  hasChanges,
  rateFeedback,
  onCommissionChange,
  onDiscountChange,
  onSaveRates,
}) => {
  return (
    <div
      style={{
        backgroundColor: '#121215',
        border: '1px solid #27272a',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '26px' }}>
        <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#d4d4d8', fontFamily: 'monospace', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
          CONFIGURE RATES
        </div>

        <button
          type="button"
          onClick={onSaveRates}
          disabled={isSaving || !hasChanges}
          style={{
            backgroundColor: '#ffffff',
            color: '#000000',
            border: 'none',
            borderRadius: '20px',
            padding: '4px 14px',
            fontSize: '11px',
            fontWeight: '700',
            fontFamily: 'monospace',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            letterSpacing: '0.5px',
            boxShadow: '0 2px 8px rgba(255, 255, 255, 0.2)',
            opacity: hasChanges ? 1 : 0,
            visibility: hasChanges ? 'visible' : 'hidden',
            transition: 'opacity 0.2s ease, visibility 0.2s ease',
            pointerEvents: hasChanges ? 'auto' : 'none',
          }}
        >
          {isSaving ? 'SAVING...' : 'SAVE'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '10px', color: '#a1a1aa', fontFamily: 'monospace', marginBottom: '6px', textTransform: 'uppercase' }}>
            COMMISSION (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={commissionRate}
            onChange={(e) => onCommissionChange(e.target.value)}
            placeholder={String(displayCommission)}
            style={{
              width: '100%',
              backgroundColor: '#09090b',
              border: '1px solid #3f3f46',
              borderRadius: '8px',
              padding: '10px 12px',
              color: '#22c55e',
              fontSize: '14px',
              fontWeight: 'bold',
              fontFamily: 'monospace',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '10px', color: '#a1a1aa', fontFamily: 'monospace', marginBottom: '6px', textTransform: 'uppercase' }}>
            CUST. DISCOUNT (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            value={discountPercent}
            onChange={(e) => onDiscountChange(e.target.value)}
            placeholder={String(displayDiscount)}
            style={{
              width: '100%',
              backgroundColor: '#09090b',
              border: '1px solid #3f3f46',
              borderRadius: '8px',
              padding: '10px 12px',
              color: '#3b82f6',
              fontSize: '14px',
              fontWeight: 'bold',
              fontFamily: 'monospace',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {rateFeedback && (
        <div
          style={{
            fontSize: '11px',
            fontFamily: 'monospace',
            padding: '8px 10px',
            borderRadius: '8px',
            backgroundColor:
              rateFeedback.type === 'error'
                ? 'rgba(239, 68, 68, 0.12)'
                : 'rgba(34, 197, 94, 0.12)',
            border: `1px solid ${
              rateFeedback.type === 'error'
                ? 'rgba(239, 68, 68, 0.35)'
                : 'rgba(34, 197, 94, 0.35)'
            }`,
            color: rateFeedback.type === 'error' ? '#f87171' : '#4ade80',
          }}
        >
          {rateFeedback.text}
        </div>
      )}
    </div>
  );
};
