import React from 'react';

export interface StockCounts {
  all: number;
  inStock: number;
  soldOut: number;
  hidden: number;
}

interface ProductFilterPanelProps {
  stockFilter: string;
  setStockFilter: (val: any) => void;
  dateSort: string;
  setDateSort: (val: any) => void;
  priceSort: string;
  setPriceSort: (val: any) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  minPrice: string;
  setMinPrice: (val: string) => void;
  maxPrice: string;
  setMaxPrice: (val: string) => void;
  categories?: string[];
  categoryCounts?: Record<string, number>;
  stockCounts?: StockCounts;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
}

export const ProductFilterPanel: React.FC<ProductFilterPanelProps> = ({
  stockFilter,
  setStockFilter,
  dateSort,
  setDateSort,
  priceSort,
  setPriceSort,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  minPrice,
  setMinPrice,
  maxPrice,
  setMaxPrice,
  categories = [],
  categoryCounts = {},
  stockCounts,
  selectedCategory = 'ALL',
  onSelectCategory,
}) => {
  const normalizedCategories = Array.from(
    new Set(
      categories
        .map((c) => (typeof c === 'string' ? c.trim() : ''))
        .filter((c) => c && c.toUpperCase() !== 'ALL')
    )
  );

  const categoryOptions = ['ALL', ...normalizedCategories];

  const stockItems = [
    { label: 'ALL', value: 'all', count: stockCounts?.all },
    { label: 'IN STOCK', value: 'in_stock', count: stockCounts?.inStock },
    { label: 'SOLD OUT', value: 'sold_out', count: stockCounts?.soldOut },
    { label: 'HIDDEN', value: 'hidden', count: stockCounts?.hidden },
  ];

  const hasActiveFilters =
    selectedCategory !== 'ALL' ||
    stockFilter !== 'all' ||
    dateSort !== 'none' ||
    priceSort !== 'none' ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  const handleReset = () => {
    onSelectCategory?.('ALL');
    setStockFilter('all');
    setDateSort('none');
    setPriceSort('none');
    setStartDate('');
    setEndDate('');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        marginBottom: '14px',
        marginTop: '8px',
        backgroundColor: '#080808',
        padding: '12px 14px',
        border: '1px solid #1d1d1d',
        borderRadius: '8px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontSize: '9px',
            fontWeight: 700,
            color: '#8f8f8f',
            fontFamily: 'monospace',
            letterSpacing: '1px',
          }}
        >
          OVERVIEW & FILTERS
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleReset}
            style={{
              background: 'transparent',
              border: '1px solid #2a2a2a',
              borderRadius: '4px',
              padding: '2px 8px',
              color: '#d4d4d4',
              fontSize: '9px',
              fontFamily: 'monospace',
              cursor: 'pointer',
            }}
          >
            RESET
          </button>
        )}
      </div>

      {onSelectCategory && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              color: '#9e9e9e',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
            }}
          >
            CATEGORY
          </span>
          <div
            style={{
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              whiteSpace: 'nowrap',
              scrollbarWidth: 'none',
              paddingBottom: '2px',
            }}
          >
            {categoryOptions.map((cat) => {
              const active = selectedCategory === cat;
              const count =
                cat === 'ALL'
                  ? stockCounts?.all ?? 0
                  : categoryCounts[cat] ?? 0;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(cat)}
                  className="smooth-transition"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: active ? '#181818' : '#050505',
                    border: `1px solid ${active ? '#666' : '#202020'}`,
                    borderRadius: '999px',
                    padding: '4px 10px',
                    color: active ? '#ffffff' : '#b8b8b8',
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <span>{cat}</span>
                  <span
                    style={{
                      fontSize: '9px',
                      color: active ? '#ffffff' : '#858585',
                      backgroundColor: active ? 'rgba(255,255,255,0.12)' : '#111',
                      padding: '1px 5px',
                      borderRadius: '999px',
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <span
          style={{
            fontSize: '9px',
            fontWeight: 700,
            color: '#9e9e9e',
            fontFamily: 'monospace',
            letterSpacing: '0.8px',
          }}
        >
          STOCK STATUS
        </span>
        <div
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            scrollbarWidth: 'none',
            paddingBottom: '2px',
          }}
        >
          {stockItems.map((item) => {
            const active = stockFilter === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => setStockFilter(item.value)}
                className="smooth-transition"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: active ? '#181818' : '#050505',
                  border: `1px solid ${active ? '#666' : '#202020'}`,
                  borderRadius: '6px',
                  padding: '5px 9px',
                  color: active ? '#ffffff' : '#b8b8b8',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span style={{ fontSize: '9px', color: active ? '#e5e5e5' : '#7d7d7d' }}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '10px',
          borderTop: '1px solid #161616',
          paddingTop: '10px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              color: '#9e9e9e',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
            }}
          >
            SORT & DATE
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            {[
              { label: 'NEWEST', value: 'newest' },
              { label: 'OLDEST', value: 'oldest' },
            ].map((item) => {
              const active = dateSort === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setDateSort(active ? 'none' : item.value)}
                  style={{
                    backgroundColor: active ? '#181818' : '#050505',
                    border: `1px solid ${active ? '#666' : '#202020'}`,
                    borderRadius: '5px',
                    padding: '4px 8px',
                    color: active ? '#fff' : '#b8b8b8',
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{
                backgroundColor: '#040404',
                border: '1px solid #262626',
                color: '#d4d4d4',
                fontSize: '10px',
                fontFamily: 'monospace',
                padding: '3px 6px',
                borderRadius: '5px',
                outline: 'none',
                minWidth: 0,
              }}
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{
                backgroundColor: '#040404',
                border: '1px solid #262626',
                color: '#d4d4d4',
                fontSize: '10px',
                fontFamily: 'monospace',
                padding: '3px 6px',
                borderRadius: '5px',
                outline: 'none',
                minWidth: 0,
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span
            style={{
              fontSize: '9px',
              fontWeight: 700,
              color: '#9e9e9e',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
            }}
          >
            PRICE
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
            {[
              { label: 'HIGH → LOW', value: 'price_high' },
              { label: 'LOW → HIGH', value: 'price_low' },
            ].map((item) => {
              const active = priceSort === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setPriceSort(active ? 'none' : item.value)}
                  style={{
                    backgroundColor: active ? '#181818' : '#050505',
                    border: `1px solid ${active ? '#666' : '#202020'}`,
                    borderRadius: '5px',
                    padding: '4px 8px',
                    color: active ? '#fff' : '#b8b8b8',
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    fontWeight: active ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
            <input
              type="number"
              placeholder="MIN"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              style={{
                width: '62px',
                backgroundColor: '#040404',
                border: '1px solid #262626',
                color: '#fff',
                fontSize: '10px',
                fontFamily: 'monospace',
                padding: '4px 6px',
                borderRadius: '5px',
                outline: 'none',
              }}
            />
            <input
              type="number"
              placeholder="MAX"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              style={{
                width: '62px',
                backgroundColor: '#040404',
                border: '1px solid #262626',
                color: '#fff',
                fontSize: '10px',
                fontFamily: 'monospace',
                padding: '4px 6px',
                borderRadius: '5px',
                outline: 'none',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
