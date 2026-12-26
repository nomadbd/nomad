Import React from 'react';

interface PartnerFilterBarProps {
  sortOrder: 'NEWEST' | 'OLDEST';
  setSortOrder: (order: 'NEWEST' | 'OLDEST') => void;
}

export const PartnerFilterBar: React.FC<PartnerFilterBarProps> = ({
  sortOrder,
  setSortOrder,
}) => {
  const isNewest = sortOrder === 'NEWEST';

  return (
    <div style={{ marginBottom: '16px' }}>
      <div
        style={{
          backgroundColor: '#09090b',
          border: '1px solid #1f1f23',
          padding: '10px 14px',
          borderRadius: '8px',
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: '9px',
            color: '#71717a',
            fontFamily: 'monospace',
            letterSpacing: '1px',
          }}
        >
          ORDER
        </span>
        <button
          type="button"
          aria-pressed={isNewest}
          onClick={() => setSortOrder(isNewest ? 'OLDEST' : 'NEWEST')}
          style={{
            backgroundColor: isNewest ? 'rgba(41, 151, 255, 0.14)' : '#141418',
            color: isNewest ? '#2997ff' : '#a1a1aa',
            border: `1px solid ${isNewest ? 'rgba(41, 151, 255, 0.45)' : '#27272a'}`,
            borderRadius: '9999px',
            padding: '5px 12px',
            fontSize: '10px',
            fontFamily: 'monospace',
            cursor: 'pointer',
            fontWeight: 'bold',
            letterSpacing: '0.6px',
          }}
        >
          {isNewest ? 'NEWEST' : 'OLDEST'}
        </button>
      </div>
    </div>
  );
};
