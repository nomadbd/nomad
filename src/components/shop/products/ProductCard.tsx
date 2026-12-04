import { useState } from 'react';
import ProductGallery from './ProductGallery';
import ProductActionRow from './ProductActionRow';
import { Product } from './productTypes';

const ProductCard = ({ product }: { product: Product }) => {
  const [isDescExpanded, setIsDescExpanded] = useState(false);

  const characterLimit = 75;
  const isLongText = (product.description || '').length > characterLimit;
  const displayedText = isLongText
    ? product.description.slice(0, characterLimit) + '...'
    : product.description || '';

  const smoothEase = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const readableSansFont =
    "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  const cleanMonoFont =
    "'JetBrains Mono', 'SFMono-Regular', Menlo, Monaco, Consolas, monospace";

  return (
    <div
      id={`product-${product.id}`}
      className="showroom-card-item"
      style={{
        scrollSnapAlign: 'start',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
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
          fontFamily: readableSansFont,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        }}
      >
        <h3
          style={{
            fontFamily: readableSansFont,
            fontSize: '14.5px',
            color: '#ffffff',
            margin: '0 0 7px 0',
            fontWeight: '600',
            letterSpacing: '-0.01em',
            lineHeight: '1.35',
          }}
        >
          {product.name}
        </h3>

        <div style={{ margin: '0' }}>
          {!isDescExpanded ? (
            <p
              style={{
                fontFamily: readableSansFont,
                fontSize: '13.5px',
                color: '#e5e5e5',
                margin: 0,
                lineHeight: '1.55',
                letterSpacing: '-0.005em',
                transition: `opacity 0.25s ${smoothEase}`,
              }}
            >
              {displayedText}
              {isLongText && (
                <span
                  onClick={() => setIsDescExpanded(true)}
                  style={{
                    fontFamily: readableSansFont,
                    fontSize: '12px',
                    color: '#a1a1aa',
                    cursor: 'pointer',
                    marginLeft: '6px',
                    fontWeight: '500',
                    letterSpacing: '0.01em',
                    display: 'inline',
                    transition: `color 0.2s ${smoothEase}`,
                  }}
                >
                  see more
                </span>
              )}
            </p>
          ) : (
            <div
              style={{
                opacity: 1,
                transform: 'translateY(0)',
                animation: `swapFadeIn 0.3s ${smoothEase}`,
              }}
            >
              <p
                style={{
                  fontFamily: readableSansFont,
                  fontSize: '13.5px',
                  color: '#e5e5e5',
                  margin: 0,
                  lineHeight: '1.55',
                  letterSpacing: '-0.005em',
                }}
              >
                {product.description}
              </p>

              {product.details &&
                Object.keys(product.details).length > 0 && (
                  <div
                    style={{
                      borderTop: '1px solid #1c1c1e',
                      marginTop: '12px',
                      paddingTop: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontFamily: cleanMonoFont,
                      fontSize: '12px',
                      lineHeight: '1.45',
                    }}
                  >
                    {(() => {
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
                            key
                              .trim()
                              .toUpperCase()
                              .replace(/\s+/g, '') ===
                              targetKey.replace(/\s+/g, '')
                        );

                        return foundKey ? detailsObj[foundKey] : null;
                      };

                      const detailsVal = getVal('DETAILS');

                      return (
                        <>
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
                                    fontFamily: cleanMonoFont,
                                    color: '#a1a1aa',
                                    width: '96px',
                                    flexShrink: 0,
                                    fontSize: '11px',
                                    fontWeight: '500',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.06em',
                                  }}
                                >
                                  {key}
                                </span>
                                <span
                                  style={{
                                    color: '#52525b',
                                    marginRight: '10px',
                                    flexShrink: 0,
                                  }}
                                >
                                  :
                                </span>
                                <span
                                  style={{
                                    fontFamily: readableSansFont,
                                    color: '#f4f4f5',
                                    fontSize: '12.5px',
                                    fontWeight: '400',
                                    flex: 1,
                                    overflowWrap: 'break-word',
                                    wordBreak: 'break-word',
                                    lineHeight: '1.45',
                                    letterSpacing: '-0.005em',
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
                                fontFamily: readableSansFont,
                                marginTop: '4px',
                                color: '#e5e5e5',
                                fontSize: '12.5px',
                                fontWeight: '400',
                                overflowWrap: 'break-word',
                                wordBreak: 'break-word',
                                lineHeight: '1.5',
                              }}
                            >
                              {String(detailsVal)}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}

              <span
                onClick={() => setIsDescExpanded(false)}
                style={{
                  fontFamily: readableSansFont,
                  fontSize: '11.5px',
                  color: '#a1a1aa',
                  cursor: 'pointer',
                  marginTop: '12px',
                  display: 'inline-block',
                  fontWeight: '500',
                  letterSpacing: '0.03em',
                  transition: `color 0.2s ${smoothEase}`,
                }}
              >
                see less
              </span>
            </div>
          )}
        </div>

        <ProductActionRow product={product} />
      </div>
    </div>
  );
};

export default ProductCard;
