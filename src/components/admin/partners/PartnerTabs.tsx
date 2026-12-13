import React from 'react';

interface PartnerTabsProps {
  activeSubTab: 'PARTNERS' | 'PAYOUTS';
  setActiveSubTab: (tab: 'PARTNERS' | 'PAYOUTS') => void;
  partnerCount?: number;
  ambassadorCount?: number;
  pendingPayoutCount: number;
}

export const PartnerTabs: React.FC<PartnerTabsProps> = ({
  activeSubTab,
  setActiveSubTab,
  partnerCount,
  ambassadorCount,
  pendingPayoutCount,
}) => {
  const totalCount = partnerCount ?? ambassadorCount ?? 0;

  return (
    <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid #1a1a1a', marginBottom: '16px', paddingBottom: '2px' }}>
      <button
        type="button"
        onClick={() => setActiveSubTab('PARTNERS')}
        style={{
          backgroundColor: 'transparent',
          color: activeSubTab === 'PARTNERS' ? '#ffffff' : '#666',
          border: 'none',
          borderBottom: activeSubTab === 'PARTNERS' ? '2px solid #2997ff' : '2px solid transparent',
          padding: '6px 0',
          fontSize: '11px',
          fontFamily: 'monospace',
          fontWeight: 'bold',
          letterSpacing: '1px',
          cursor: 'pointer',
        }}
      >
        PARTNERS ({totalCount})
      </button>

      <button
        type="button"
        onClick={() => setActiveSubTab('PAYOUTS')}
        style={{
          backgroundColor: 'transparent',
          color: activeSubTab === 'PAYOUTS' ? '#ffffff' : '#666',
          border: 'none',
          borderBottom: activeSubTab === 'PAYOUTS' ? '2px solid #2997ff' : '2px solid transparent',
          padding: '6px 0',
          fontSize: '11px',
          fontFamily: 'monospace',
          fontWeight: 'bold',
          letterSpacing: '1px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        PAYOUT REQUESTS
        {pendingPayoutCount > 0 && (
          <span style={{ backgroundColor: '#e3a008', color: '#000', fontSize: '9px', fontWeight: 'bold', padding: '1px 5px', borderRadius: '10px' }}>
            {pendingPayoutCount}
          </span>
        )}
      </button>
    </div>
  );
};
