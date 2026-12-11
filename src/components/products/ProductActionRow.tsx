import React, { useEffect, useState, useRef } from 'react';
import { useCart } from '@/components/shop/cart/CartContext';
import { Product } from '@/components/products/productTypes';
import {
  isProductSoldOut,
  shareProductLink,
} from '@/components/products/productActionHelpers';

interface ProductActionRowProps {
  product: Product;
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
};

const ProductActionRow = ({ product }: ProductActionRowProps) => {
  const { addToCart } = useCart();

  const [step, setStep] = useState<'idle' | 'size' | 'color'>('idle');
  const [selectedSize, setSelectedSize] = useState('');
  const [isAdded, setIsAdded] = useState(false);
  const feedbackTimeoutRef = useRef<number | null>(null);

  const availableSizes = product.sizes || [];
  const availableColors = product.colors || [];
  const isSoldOut = isProductSoldOut(product);

  useEffect(() => {
    return () => {
      if (feedbackTimeoutRef.current !== null) {
        window.clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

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
      addToCart({ ...product, size: 'FREE', color: 'DEFAULT' });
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
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        minHeight: '44px',
        marginTop: '14px',
        paddingTop: '12px',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        boxSizing: 'border-box',
        width: '100%',
      }}
    >
      {step === 'idle' && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            gap: '12px',
            animation: 'swapFadeIn 0.25s ease-in-out',
          }}
        >
          <span
            style={{
              fontSize: '16px',
              color: isSoldOut ? '#666' : '#ffffff',
              fontWeight: 700,
              letterSpacing: '0.01em',
              lineHeight: '1.2',
            }}
          >
            ৳{product.price}
          </span>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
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
                outline: 'none',
                borderRadius: '6px',
              }}
              title="Share"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#e5e5e5"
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
                  height: '38px',
                  minWidth: '136px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: '1',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#666666',
                  fontSize: '12px',
                  letterSpacing: '0.06em',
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
                  height: '38px',
                  minWidth: '136px',
                  padding: '0 16px',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxSizing: 'border-box',
                  lineHeight: '1',
                  background: isAdded ? '#ffffff' : 'rgba(255, 255, 255, 0.08)',
                  border: `1px solid ${isAdded ? '#ffffff' : 'rgba(255, 255, 255, 0.24)'}`,
                  color: isAdded ? '#000000' : '#ffffff',
                  fontSize: '12px',
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                  transition: 'all 0.2s ease',
                }}
              >
                {isAdded ? 'ADDED' : 'ADD TO CART'}
              </button>
            )}
          </div>
        </div>
      )}

      {step === 'size' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            height: '100%',
            animation: 'swapFadeIn 0.25s ease-in-out',
            overflow: 'hidden',
          }}
        >
          <span style={labelStyle}>SIZE:</span>
          <div
            className="variant-scroll-container"
            style={{
              display: 'flex',
              gap: '16px',
              overflowX: 'auto',
              flex: 1,
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch',
              paddingRight: '5px',
            }}
          >
            {availableSizes.map((size) => (
              <span
                key={size}
                onClick={() => {
                  setSelectedSize(size);
                  if (availableColors.length > 0) {
                    setStep('color');
                  } else {
                    addToCart({
                      ...product,
                      size,
                      color: 'DEFAULT',
                    });
                    triggerAddedFeedback();
                    setStep('idle');
                  }
                }}
                style={{
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600',
                  letterSpacing: '0.06em',
                  flexShrink: 0,
                  padding: '6px 4px',
                  lineHeight: '1.2',
                }}
              >
                {size}
              </span>
            ))}
          </div>
        </div>
      )}

      {step === 'color' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            width: '100%',
            height: '100%',
            animation: 'swapFadeIn 0.25s ease-in-out',
            overflow: 'hidden',
          }}
        >
          <span style={labelStyle}>COLOR:</span>
          <div
            className="variant-scroll-container"
            style={{
              display: 'flex',
              gap: '14px',
              overflowX: 'auto',
              flex: 1,
              scrollBehavior: 'smooth',
              WebkitOverflowScrolling: 'touch',
              paddingRight: '5px',
            }}
          >
            {availableColors.map((color) => (
              <span
                key={color}
                onClick={() => {
                  addToCart({
                    ...product,
                    size: selectedSize || 'FREE',
                    color,
                  });
                  triggerAddedFeedback();
                  setStep('idle');
                }}
                style={{
                  color: '#ffffff',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '600',
                  letterSpacing: '0.06em',
                  flexShrink: 0,
                  padding: '6px 4px',
                  textTransform: 'uppercase',
                  lineHeight: '1.2',
                }}
              >
                {color}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductActionRow;
