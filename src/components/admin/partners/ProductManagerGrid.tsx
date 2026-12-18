import React from 'react';
import { ProductItem } from './productManagerTypes';

interface ProductManagerGridProps {
  loading: boolean;
  errorMessage: string | null;
  filteredProducts: ProductItem[];
  selectedProductIds: Set<string>;
  onToggleProduct: (productId: string) => void;
}

export const ProductManagerGrid: React.FC<ProductManagerGridProps> = ({
  loading,
  errorMessage,
  filteredProducts,
  selectedProductIds,
  onToggleProduct,
}) => {
  return (
    <div style={{ flex: 1, padding: '20px', overflowY: 'auto' }}>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#666666', fontSize: '11px' }}>
          LOADING PRODUCTS...
        </div>
      ) : errorMessage ? (
        <div style={{ backgroundColor: '#110505', border: '1px solid #441111', color: '#ff6b6b', padding: '14px', borderRadius: '2px', fontSize: '11px' }}>
          ERROR: {errorMessage}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#555555', fontSize: '11px', backgroundColor: '#050505', border: '1px solid #1f1f1f', borderRadius: '2px' }}>
          NO PRODUCTS FOUND MATCHING YOUR CRITERIA.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '12px',
          }}
        >
          {filteredProducts.map((prod) => {
            const isChecked = selectedProductIds.has(prod.id);

            return (
              <div
                key={prod.id}
                onClick={() => onToggleProduct(prod.id)}
                style={{
                  backgroundColor: isChecked ? '#081c10' : '#050505',
                  border: `1px solid ${isChecked ? '#165e31' : '#1a1a1a'}`,
                  padding: '12px',
                  borderRadius: '2px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  transition: 'all 0.15s ease',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => {}}
                  style={{ accentColor: '#4dff88', width: '16px', height: '16px', cursor: 'pointer' }}
                />

                {prod.image_url ? (
                  <img
                    src={prod.image_url}
                    alt={prod.name}
                    style={{
                      width: '44px',
                      height: '44px',
                      objectFit: 'cover',
                      borderRadius: '2px',
                      backgroundColor: '#111111',
                      border: '1px solid #222222',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      backgroundColor: '#111111',
                      border: '1px solid #222222',
                      borderRadius: '2px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#444444',
                      fontSize: '9px',
                      flexShrink: 0,
                    }}
                  >
                    NO IMG
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 'bold',
                      color: '#ffffff',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {prod.name}
                  </div>

                  <div style={{ fontSize: '10px', color: '#666666', marginTop: '2px' }}>
                    {prod.category}
                  </div>

                  <div style={{ fontSize: '11px', color: '#64ffda', marginTop: '4px', fontWeight: 'bold' }}>
                    ৳{prod.price}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
