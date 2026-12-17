import React, { useEffect, useState, useRef } from 'react';
import { useCart } from '@/components/cart/CartContext';
import { Product } from '@/components/products/productTypes';
import {
  isProductSoldOut,
  shareProductLink,
} from '@/components/products/productActionHelpers';
import { computeDiscountedPrice } from '@/pages/partner-storefront/storefront.types';

interface ProductActionRowProps {
  product: Product;
  partnerDiscountPercent?: number;
  partnerSlug?: string | null;
}

const labelStyle: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: '600',
  letterSpacing: '0.08em',
  color: '#9a9a9a',
  textTransform: 'uppercase',
  flexShrink: 0,
  marginRight: '14px',
  display: 'inline-block',
  lineHeight: '1.2',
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
  outline: 'none',
  color: '#ffffff',
  cursor: 'pointer',
  fontSize: '12px',
  fontWeight: '600',
  letterSpacing: '0.06em',
  flexShrink: 0,
  padding: '6px 6px',
  borderRadius: '4px',
  textTransform: 'uppercase',
  lineHeight: '1.2',
  transition:
    'color 0.22s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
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
        minHeight: '38px',
        marginTop: '14px',
        paddingTop: '12px',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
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
            gap: '12px',
            animation: 'actionStageSmoothIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
            willChange: 'opacity, transform',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: '7px',
            }}
          >
            <span
              style={{
                fontSize: '15px',
                color: isSoldOut ? '#666666' : '#ffffff',
                fontWeight: 700,
                letterSpacing: '0.01em',
                lineHeight: '1.2',
                transition: 'color 0.25s ease',
              }}
            >
              ৳{finalPrice}
            </span>

            {showStrikePrice && (
              <span
                style={{
                  fontSize: '12px',
                  color: '#7a7a7a',
                  fontWeight: 500,
                  textDecoration: 'line-through',
                  lineHeight: '1.2',
                }}
              >
                ৳{regularPrice}
              </span>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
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
                padding: '5px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                outline: 'none',
                borderRadius: '6px',
                transition: 'opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
              title="Share"
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#dcdcdc"
                strokeWidth="1.75"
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
                  height: '32px',
                  minWidth: '84px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: '1',
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  color: '#666666',
                  fontSize: '11px',
                  letterSpacing: '0.08em',
                  cursor: 'not-allowed',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                }}
              >
                SOLD OUT
              </button>
            ) : (
              <button
                type="button"
                onClick={handleActionClick}
                style={{
                  height: '32px',
                  minWidth: '84px',
                  padding: '0 12px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: '1',
                  background: isAdded
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'transparent',
                  border: isAdded
                    ? '1px solid rgba(255, 255, 255, 0.85)'
                    : '1px solid rgba(255, 255, 255, 0.28)',
                  boxShadow: isAdded
                    ? '0 0 12px 2px rgba(255, 255, 255, 0.28), 0 0 24px 6px rgba(255, 255, 255, 0.1)'
                    : 'none',
                  color: '#ffffff',
                  fontSize: '11px',
                  letterSpacing: '0.08em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                  transform: isAdded ? 'scale(1.02)' : 'scale(1)',
                  transition:
                    'background-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1), color 0.28s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {isAdded ? 'ADDED' : 'BAG'}
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'size' && (
        <div key="stage-size" style={stageStyle}>
          <span style={labelStyle}>SIZE:</span>
          <div
            ref={sizeScrollRef}
            className="variant-scroll-container"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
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
        </div>
      )}

      {step === 'color' && (
        <div key="stage-color" style={stageStyle}>
          <span style={labelStyle}>COLOR:</span>
          <div
            ref={colorScrollRef}
            className="variant-scroll-container"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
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
        </div>
      )}
    </div>
  );
};

export default ProductActionRow;
