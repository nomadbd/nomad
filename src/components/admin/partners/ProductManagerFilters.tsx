import React from 'react';

interface ProductManagerFiltersProps {
  searchQuery: string;
  selectedCategory: string;
  categories: string[];
  activeTab: 'ALL' | 'ASSIGNED' | 'UNASSIGNED';
  filteredCount: number;
  totalCount: number;
  assignedCount: number;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onTabChange: (tab: 'ALL' | 'ASSIGNED' | 'UNASSIGNED') => void;
  onSelectAllFiltered: () => void;
}

export const ProductManagerFilters: React.FC<ProductManagerFiltersProps> = ({
  searchQuery,
  selectedCategory,
  categories,
  activeTab,
  filteredCount,
  totalCount,
  assignedCount,
  onSearchChange,
  onCategoryChange,
  onTabChange,
  onSelectAllFiltered,
}) => {
  return (
    <div
      style={{
        padding: '16px 20px',
        borderBottom: '1px solid #1a1a1a',
        backgroundColor: '#0a0a0a',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="SEARCH BY PRODUCT NAME OR CATEGORY..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{
            flex: 1,
            minWidth: '240px',
            backgroundColor: '#111111',
            border: '1px solid #262626',
            color: '#ffffff',
            padding: '10px 14px',
            fontSize: '11px',
            borderRadius: '2px',
            outline: 'none',
            fontFamily: 'monospace',
          }}
        />

        <select
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
          style={{
            backgroundColor: '#111111',
            border: '1px solid #262626',
            color: '#aaaaaa',
            padding: '10px 14px',
            fontSize: '11px',
            borderRadius: '2px',
            outline: 'none',
            fontFamily: 'monospace',
            cursor: 'pointer',
          }}
        >
          <option value="ALL">ALL CATEGORIES</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat.toUpperCase()}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={onSelectAllFiltered}
          style={{
            backgroundColor: '#161616',
            border: '1px solid #333333',
            color: '#aaaaaa',
            fontSize: '11px',
            padding: '0 16px',
            cursor: 'pointer',
            borderRadius: '2px',
          }}
        >
          SELECT ALL VISIBLE ({filteredCount})
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['ALL', 'ASSIGNED', 'UNASSIGNED'] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onTabChange(tab)}
                style={{
                  backgroundColor: isActive ? '#222222' : 'transparent',
                  color: isActive ? '#ffffff' : '#666666',
                  border: '1px solid',
                  borderColor: isActive ? '#444444' : 'transparent',
                  padding: '5px 12px',
                  fontSize: '10px',
                  cursor: 'pointer',
                  borderRadius: '2px',
                  letterSpacing: '1px',
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '10px', color: '#888888', display: 'flex', gap: '14px' }}>
          <span>TOTAL: <strong style={{ color: '#fff' }}>{totalCount}</strong></span>
          <span>ASSIGNED: <strong style={{ color: '#64ffda' }}>{assignedCount}</strong></span>
        </div>
      </div>
    </div>
  );
};
