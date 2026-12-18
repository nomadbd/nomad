import React from 'react';

interface ProductManagerHeaderProps {
  activeDisplayName: string;
  saving: boolean;
  hasUnsavedChanges: boolean;
  onDismiss: () => void;
  onSaveChanges: () => void;
}

export const ProductManagerHeader: React.FC<ProductManagerHeaderProps> = ({
  activeDisplayName,
  saving,
  hasUnsavedChanges,
  onDismiss,
  onSaveChanges,
}) => {
  return (
    <div
      style={{
        padding: '16px 20px',
        borderBottom: '1px solid #1f1f1f',
        backgroundColor: '#050505',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button
          type="button"
          onClick={onDismiss}
          style={{
            backgroundColor: '#111',
            border: '1px solid #333',
            color: '#aaa',
            padding: '6px 12px',
            fontSize: '11px',
            cursor: 'pointer',
            borderRadius: '2px',
          }}
        >
          ← BACK
        </button>

        <div>
          <h1 style={{ fontSize: '15px', margin: 0, textTransform: 'uppercase', letterSpacing: '1px' }}>
            Assign Products
          </h1>
          <span style={{ fontSize: '11px', color: '#888', display: 'block', marginTop: '2px' }}>
            Partner: <strong style={{ color: '#64ffda' }}>{activeDisplayName}</strong>
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onSaveChanges}
        disabled={saving || !hasUnsavedChanges}
        style={{
          backgroundColor: hasUnsavedChanges ? '#2997ff' : '#222222',
          color: hasUnsavedChanges ? '#ffffff' : '#555555',
          border: 'none',
          padding: '8px 20px',
          fontSize: '11px',
          fontWeight: 'bold',
          cursor: hasUnsavedChanges && !saving ? 'pointer' : 'not-allowed',
          borderRadius: '2px',
          letterSpacing: '1px',
          transition: 'all 0.2s ease',
        }}
      >
        {saving ? 'SAVING...' : hasUnsavedChanges ? 'SAVE CHANGES *' : 'SAVED'}
      </button>
    </div>
  );
};
