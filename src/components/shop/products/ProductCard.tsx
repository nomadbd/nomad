import { useState } from 'react';
import ProductGallery from './ProductGallery';
import ProductActionRow from './ProductActionRow';
import { Product } from './productTypes';

const ProductCard = ({ product }: { product: Product }) => {
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  const specKeys = [
    'FIT',
    'GSM',
    'MATERIAL',
    'COLOR',
    'SLEEVE',
    'PATTERN',
    'OCCASION',
    'CARE',
    'MADE IN',
  ];

  const detailsObj = product.details || {};
  const detailKeys = Object.keys(detailsObj);

  const getVal = (targetKey: string) => {
    const foundKey = detailKeys.find(
      (key) =>
        key.trim().toUpperCase() === targetKey ||
        key.trim().toUpperCase().replace(/\s+/g, '') ===
          targetKey.replace(/\s+/g, '')
    );

    return foundKey ? detailsObj[foundKey] : null;
  };

  const detailsVal = getVal('DETAILS');
  const hasAnyDetailContent =
    specKeys.some((key) => Boolean(getVal(key))) || Boolean(detailsVal);

  return (
    <div
      id={`product-${product.id}`}
      className="showroom-card-item"
      style={{
        scrollSnapAlign: 'start',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        opacity: 1,
        transform: 'translateY(0)',
        transition:
          'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <ProductGallery
        media={product.product_media || []}
        productName={product.name}
      />

      <div
        style={{
          marginTop: '15px',
          padding: '0 5px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <h3
          style={{
            fontSize: '14px',
            color: '#fff',
            margin: '0 0 6px 0',
            fontWeight: '600',
          }}
        >
          {product.name}
        </h3>

        <p
          style={{
            fontSize: '13px',
            color: '#fff',
            margin: 0,
            lineHeight: '1.4',
          }}
        >
          {product.description}
          {hasAnyDetailContent && !isDetailsExpanded && (
            <span
              onClick={() => setIsDetailsExpanded(true)}
              style={{
                fontSize: '12px',
                color: '#aaa',
                cursor: 'pointer',
                marginLeft: '6px',
                fontWeight: '500',
                display: 'inline',
              }}
            >
              see more
            </span>
          )}
        </p>

        {hasAnyDetailContent && (
          <div
            style={{
              display: 'grid',
              gridTemplateRows: isDetailsExpanded ? '1fr' : '0fr',
              opacity: isDetailsExpanded ? 1 : 0,
              transition:
                'grid-template-rows 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease',
            }}
          >
            <div style={{ overflow: 'hidden' }}>
              <div
                style={{
                  borderTop: '1px solid #1a1a1a',
                  marginTop: '12px',
                  paddingTop: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontFamily:
                    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
                  fontSize: '12px',
                }}
              >
                {specKeys.map((key) => {
                  const val = getVal(key);
                  if (!val) return null;

                  return (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-start',
                        alignItems: 'flex-start',
                      }}
                    >
                      <span
                        style={{
                          color: '#fff',
                          width: '95px',
                          flexShrink: 0,
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                        }}
                      >
                        {key}
                      </span>
                      <span
                        style={{
                          color: '#555',
                          marginRight: '10px',
                          flexShrink: 0,
                        }}
                      >
                        :
                      </span>
                      <span
                        style={{
                          color: '#fff',
                          fontWeight: '400',
                          flex: 1,
                          overflowWrap: 'break-word',
                          wordBreak: 'break-word',
                          lineHeight: '1.4',
                        }}
                      >
                        {String(val)}
                      </span>
                    </div>
                  );
                })}

                {detailsVal && (
                  <div
                    style={{
                      marginTop: '4px',
                      color: '#fff',
                      fontWeight: '400',
                      overflowWrap: 'break-word',
                      wordBreak: 'break-word',
                      lineHeight: '1.4',
                    }}
                  >
                    {String(detailsVal)}
                  </div>
                )}

                <span
                  onClick={() => setIsDetailsExpanded(false)}
                  style={{
                    fontSize: '11px',
                    color: '#aaa',
                    cursor: 'pointer',
                    marginTop: '4px',
                    display: 'inline-block',
                    letterSpacing: '0.5px',
                  }}
                >
                  see less
                </span>
              </div>
            </div>
          </div>
        )}

        <ProductActionRow product={product} />
      </div>
    </div>
  );
};

export default ProductCard;
