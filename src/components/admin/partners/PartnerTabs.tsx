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

  const getTabStyle = (isActive: boolean): React.CSSProperties => ({
    backgroundColor: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
    color: isActive ? '#ffffff' : '#d4d4d8',
    border: isActive ? '1px solid #ffffff' : '1px solid transparent',
    borderRadius: '9999px',
    padding: '6px 12px',
    fontSize: '10px',
    fontFamily: 'monospace',
    fontWeight: isActive ? 'bold' : 'normal',
    letterSpacing: '0.8px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'nowrap',
        alignItems: 'center',
        gap: '8px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        borderBottom: '1px solid #1f1f23',
        marginBottom: '16px',
        paddingBottom: '10px',
      }}
    >
      <button
        type="button"
        onClick={() => setActiveSubTab('PARTNERS')}
        style={getTabStyle(activeSubTab === 'PARTNERS')}
      >
        <span>PARTNERS ({totalCount})</span>
      </button>

      <button
        type="button"
        onClick={() => setActiveSubTab('PAYOUTS')}
        style={getTabStyle(activeSubTab === 'PAYOUTS')}
      >
        <span>PAYOUTS</span>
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
        style={getTabStyle(activeSubTab === 'INVITES')}
      >
        <span>INVITES ({inviteCount})</span>
      </button>
    </div>
  );
};
