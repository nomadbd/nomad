import React from 'react';

export type PartnerSubTab = 'PARTNERS' | 'PAYOUTS' | 'INVITES';

interface PartnerTabsProps {
  activeSubTab: PartnerSubTab;
  setActiveSubTab: (tab: PartnerSubTab) => void;
  partnerCount?: number;
  ambassadorCount?: number;
  inviteCount?: number;
  pendingPayoutCount: number;
}

export const PartnerTabs: React.FC<PartnerTabsProps> = ({
  activeSubTab,
  setActiveSubTab,
  partnerCount,
  ambassadorCount,
  inviteCount = 0,
  pendingPayoutCount,
}) => {
  const totalCount = partnerCount ?? ambassadorCount ?? 0;

  const baseTabStyle = (isActive: boolean): React.CSSProperties => ({
    backgroundColor: isActive ? 'rgba(41, 151, 255, 0.08)' : 'transparent',
    color: isActive ? '#ffffff' : '#71717a',
    border: 'none',
    borderBottom: isActive ? '2px solid #2997ff' : '2px solid transparent',
    borderRadius: '6px 6px 0 0',
    padding: '8px 10px',
    fontSize: '10px',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    letterSpacing: '0.9px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    whiteSpace: 'nowrap',
    transition: 'all 0.2s ease',
  });

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '10px',
        borderBottom: '1px solid #1f1f23',
        marginBottom: '16px',
        paddingBottom: '4px',
      }}
    >
      <button
        type="button"
        onClick={() => setActiveSubTab('PARTNERS')}
        style={baseTabStyle(activeSubTab === 'PARTNERS')}
      >
        <span>PARTNERS ({totalCount})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveSubTab('PAYOUTS')}
        style={baseTabStyle(activeSubTab === 'PAYOUTS')}
      >
        <span>PAYOUT REQUESTS</span>
        {pendingPayoutCount > 0 && (
          <span
            style={{
              backgroundColor: '#e3a008',
              color: '#000',
              fontSize: '9px',
              fontWeight: 'bold',
              padding: '1px 6px',
              borderRadius: '9999px',
            }}
          >
            {pendingPayoutCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => setActiveSubTab('INVITES')}
        style={baseTabStyle(activeSubTab === 'INVITES')}
      >
        <span>INVITES ({inviteCount})</span>
      </button>
    </div>
  );
};
