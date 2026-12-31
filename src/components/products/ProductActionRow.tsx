import React, { useEffect, useState, useRef } from 'react';
import { useCart } from '@/components/cart/CartContext';
import { Product } from '@/components/products/productTypes';
import {
  isProductSoldOut,
  shareProductLink,
} from '@/components/products/productActionHelpers';
import { computeDiscountedPrice } from '@/pages/partner-storefront/storefront.types';
import { formatPrice } from '@/utils/formatPrice';

interface ProductActionRowProps {
  product: Product;
  partnerDiscountPercent?: number;
  partnerSlug?: string | null;
}

const labelStyle: React.CSSProperties = {
  fontSize: '10px',
  fontWeight: 500,
  letterSpacing: '0.18em',
  color: '#a1a1aa',
  textTransform: 'uppercase',
  flexShrink: 0,
  marginRight: '14px',
  display: 'inline-block',
  lineHeight: 1.2,
  userSelect: 'none',
};

const stageStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  width: '100%',
  height: '100%',
  overflow: 'hidden',
  animation: 'actionStageSmoothIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) both',
  willChange: 'opacity, transform',
};

const optionButtonStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#f4f4f5',
  cursor: 'pointer',
  fontSize: '11.5px',
  fontWeight: 500,
  letterSpacing: '0.12em',
  flexShrink: 0,
  padding: '6px 4px',
  borderRadius: '2px',
  textTransform: 'uppercase',
  lineHeight: 1.2,
  transition:
    'color 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease',
};

const backButtonStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  borderBottom: '1px solid rgba(255, 255, 255, 0.24)',
  padding: '0 0 1px 0',
  marginLeft: '10px',
  color: '#a1a1aa',
  fontSize: '10px',
  fontWeight: 400,
  letterSpacing: '0.14em',
  textTransform: 'lowercase',
  cursor: 'pointer',
  flexShrink: 0,
};

const ProductActionRow = ({
  product,
  partnerDiscountPercent = 0,
  partnerSlug = null,
}: ProductActionRowProps) => {
  const { addToCart } = useCart();

  const [step, setStep] = useState<'idle' | 'size' | 'color'>('idle');
  const [selectedSize, setSelectedSize] = useState('');
  const [isAdded, setIsAdded] = useState(false);

  const rowRef = useRef<HTMLDivElement | null>(null);
  const sizeScrollRef = useRef<HTMLDivElement | null>(null);
  const colorScrollRef = useRef<HTMLDivElement | null>(null);
  const feedbackTimeoutRef = useRef<number | null>(null);

  const availableSizes = product.sizes || [];
  const availableColors = product.colors || [];
  const isSoldOut = isProductSoldOut(product);

  const regularPrice = Number(product.price) || 0;
  const hasPartnerDiscount = Number(partnerDiscountPercent) > 0;
  const finalPrice = hasPartnerDiscount
    ? computeDiscountedPrice(regularPrice, partnerDiscountPercent)
    : regularPrice;
  const showStrikePrice = hasPartnerDiscount && finalPrice < regularPrice;

  const normalizedPartnerSlug =
    typeof partnerSlug === 'string' && partnerSlug.trim()
      ? partnerSlug.trim().toLowerCase()
      : null;

  const cartProduct = {
    ...(hasPartnerDiscount ? { ...product, price: finalPrice } : product),
    ...(normalizedPartnerSlug ? { partner_slug: normalizedPartnerSlug } : {}),
  };

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (step === 'size' && sizeScrollRef.current) {
      sizeScrollRef.current.scrollLeft = 0;
    } else if (step === 'color' && colorScrollRef.current) {
      colorScrollRef.current.scrollLeft = 0;
    }

    if (step !== 'idle' && rowRef.current) {
      const rect = rowRef.current.getBoundingClientRect();
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight;

      if (rect.bottom > viewportHeight - 16 || rect.top < 72) {
        rowRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  }, [step]);

  const triggerAddedFeedback = () => {
    setIsAdded(true);

    if (feedbackTimeoutRef.current !== null) {
      window.clearTimeout(feedbackTimeoutRef.current);
    }

    feedbackTimeoutRef.current = window.setTimeout(() => {
      setIsAdded(false);
    }, 1500);
  };

  const handleActionClick = () => {
    if (availableSizes.length === 0 && availableColors.length === 0) {
      addToCart({ ...cartProduct, size: 'FREE', color: 'DEFAULT' });
      triggerAddedFeedback();
      return;
    }

    if (availableSizes.length > 0) {
      setStep('size');
    } else {
      setStep('color');
    }
  };

  const handleShare = async () => {
    await shareProductLink(product);
  };

  return (
    <div
      ref={rowRef}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: '42px',
        marginTop: '12px',
        paddingTop: '16px',
        borderTop: '1px solid rgba(255, 255, 255, 0.12)',
        boxSizing: 'border-box',
        width: '100%',
        position: 'relative',
      }}
    >
      <style>{`
        @keyframes actionStageSmoothIn {
          0% {
            opacity: 0;
            transform: translateY(6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

      {step === 'idle' && (
        <div
          key="stage-idle"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            gap: '14px',
            animation: 'actionStageSmoothIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
            willChange: 'opacity, transform',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '8px',
            }}
          >
            <span
              style={{
                fontSize: '14.5px',
                color: isSoldOut ? '#71717a' : '#f4f4f5',
                fontWeight: 500,
                letterSpacing: '0.04em',
                lineHeight: 1.2,
                transition: 'color 0.25s ease',
              }}
            >
              ৳{formatPrice(finalPrice)}
            </span>

            {showStrikePrice && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#71717a',
                  fontWeight: 400,
                  textDecoration: 'line-through',
                  lineHeight: 1.2,
                }}
              >
                ৳{formatPrice(regularPrice)}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <button
              type="button"
              onClick={handleShare}
              aria-label="Share product"
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '2px',
                opacity: 0.82,
                transition: 'opacity 0.22s ease',
              }}
              title="Share"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#e4e4e7"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
            </button>

            {isSoldOut ? (
              <button
                type="button"
                disabled
                style={{
                  height: '34px',
                  minWidth: '92px',
                  padding: '0 16px',
                  borderRadius: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: 1,
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#71717a',
                  fontSize: '10.5px',
                  letterSpacing: '0.18em',
                  cursor: 'not-allowed',
                  textTransform: 'uppercase',
                  fontWeight: 500,
                }}
              >
                Sold Out
              </button>
            ) : (
              <button
                type="button"
                onClick={handleActionClick}
                style={{
                  height: '34px',
                  minWidth: '92px',
                  padding: '0 18px',
                  borderRadius: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: 1,
                  background: isAdded
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'transparent',
                  border: isAdded
                    ? '1px solid rgba(255, 255, 255, 0.7)'
                    : '1px solid rgba(255, 255, 255, 0.34)',
                  color: '#f4f4f5',
                  fontSize: '10.5px',
                  letterSpacing: '0.2em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  fontWeight: 500,
                  transition:
                    'background-color 0.25s ease, border-color 0.25s ease, color 0.25s ease',
                }}
              >
                {isAdded ? 'Added' : 'Bag'}
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'size' && (
        <div key="stage-size" style={stageStyle}>
          <span style={labelStyle}>Size</span>
          <div
            ref={sizeScrollRef}
            className="variant-scroll-container"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              overflowX: 'auto',
              flex: 1,
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch',
              paddingRight: '8px',
            }}
          >
            {availableSizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  setSelectedSize(size);
                  if (availableColors.length > 0) {
                    setStep('color');
                  } else {
                    addToCart({
                      ...cartProduct,
                      size,
                      color: 'DEFAULT',
                    });
                    triggerAddedFeedback();
                    setStep('idle');
                  }
                }}
                style={optionButtonStyle}
              >
                {size}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setStep('idle')}
            style={backButtonStyle}
          >
            cancel
          </button>
        </div>
      )}

      {step === 'color' && (
        <div key="stage-color" style={stageStyle}>
          <span style={labelStyle}>Color</span>
          <div
            ref={colorScrollRef}
            className="variant-scroll-container"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              overflowX: 'auto',
              flex: 1,
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch',
              paddingRight: '8px',
            }}
          >
            {availableColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  addToCart({
                    ...cartProduct,
                    size: selectedSize || 'FREE',
                    color,
                  });
                  triggerAddedFeedback();
                  setStep('idle');
                }}
                style={optionButtonStyle}
              >
                {color}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              if (availableSizes.length > 0) {
                setStep('size');
              } else {
                setStep('idle');
              }
            }}
            style={backButtonStyle}
          >
            back
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductActionRow;
