import React, { useState } from 'react';
import { StorefrontProductItem } from './storefront.types';
import { useCart } from '@/components/cart/CartContext';

interface StorefrontProductCardProps {
  product: StorefrontProductItem;
  partnerSlug: string;
}

export default function StorefrontProductCard({
  product,
  partnerSlug,
}: StorefrontProductCardProps) {
  const { addToCart, setIsCartOpen } = useCart();
  const [addedFeedback, setAddedFeedback] = useState(false);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();

    const defaultColor = product.colors[0] || undefined;
    const defaultSize = product.sizes[0] || undefined;

    addToCart(
      {
        id: product.id,
        name: product.name,
        price: product.discountedPrice,
        image_url: product.imageUrl,
        product_media: product.imageUrl ? [{ media_url: product.imageUrl }] : [],
        partner_slug: partnerSlug,
      },
      defaultColor,
      defaultSize
    );

    setAddedFeedback(true);
    setIsCartOpen(true);
    window.setTimeout(() => setAddedFeedback(false), 1200);
  };

  return (
    <article
      style={{
        backgroundColor: '#070708',
        border: '1px solid #18181b',
        borderRadius: '0px',
        padding: '0px',
        margin: '0px',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '8px',
        boxSizing: 'border-box',
      }}
    >
      <div>
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '3 / 4',
            backgroundColor: '#111113',
            borderRadius: '0px',
            overflow: 'hidden',
            marginBottom: '8px',
          }}
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          ) : null}

          {product.hasDiscount && (
            <span
              style={{
                position: 'absolute',
                top: '8px',
                left: '8px',
                backgroundColor: 'rgba(0, 0, 0, 0.78)',
                border: '1px solid rgba(52, 211, 153, 0.45)',
                color: '#34d399',
                fontSize: '9px',
                fontWeight: 700,
                letterSpacing: '0.8px',
                padding: '3px 7px',
                borderRadius: '4px',
                textTransform: 'uppercase',
              }}
            >
              -{product.discountPercent}%
            </span>
          )}
        </div>

        <div style={{ padding: '0 8px' }}>
          {product.category && (
            <span
              style={{
                display: 'block',
                fontSize: '9px',
                color: '#71717a',
                textTransform: 'uppercase',
                letterSpacing: '1.2px',
                marginBottom: '4px',
              }}
            >
              {product.category}
            </span>
          )}

          <h3
            style={{
              margin: 0,
              fontSize: '12px',
              fontWeight: 500,
              color: '#ffffff',
              lineHeight: '1.35',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {product.name}
          </h3>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          padding: '4px 8px 8px 8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
          <span
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            ৳{product.discountedPrice.toLocaleString()}
          </span>

          {product.hasDiscount && (
            <span
              style={{
                fontSize: '11px',
                color: '#71717a',
                textDecoration: 'line-through',
              }}
            >
              ৳{product.regularPrice.toLocaleString()}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleQuickAdd}
          style={{
            backgroundColor: addedFeedback ? '#34d399' : '#141417',
            color: addedFeedback ? '#000000' : '#ffffff',
            border: addedFeedback ? '1px solid #34d399' : '1px solid #27272a',
            borderRadius: '6px',
            padding: '6px 10px',
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.6px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'all 0.2s ease',
          }}
        >
          {addedFeedback ? 'ADDED' : 'ADD'}
        </button>
      </div>
    </article>
  );
}
