import React from 'react';
import { CartItemRowProps } from './types';
import { formatPrice } from '@/utils/formatPrice';

const CartItemRow: React.FC<CartItemRowProps> = ({
  item,
  itemKey,
  isSelected,
  onToggleSelect,
  onIncrement,
  onDecrement,
  onInspectProduct,
}) => {
  const itemImage =
    item.image_url ||
    item.product_media?.find((m) => m.media_type === 'image')?.media_url ||
    item.product_media?.[0]?.media_url;

  const handleOpenProduct = () => {
    onInspectProduct?.(item);
  };

  const variantMeta = [item.color, item.size].filter(Boolean).join(' • ');
  const partnerSlug = item.partner_slug?.trim();
  const skuLabel = item.sku?.trim();

  return (
    <div
      style={{
        display: 'flex',
        gap: '18px',
        alignItems: 'center',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        paddingBottom: '20px',
      }}
    >
      <img
        src={itemImage}
        alt={item.name}
        onClick={handleOpenProduct}
        style={{
          width: '70px',
          height: '90px',
          objectFit: 'cover',
          border: '1px solid rgba(255,255,255,0.06)',
          backgroundColor: '#111',
          flexShrink: 0,
          cursor: onInspectProduct ? 'pointer' : 'default',
        }}
      />

      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              minWidth: 0,
            }}
          >
            <h4
              onClick={handleOpenProduct}
              style={{
                margin: 0,
                fontSize: '13px',
                fontWeight: '500',
                color: '#f5f5f5',
                letterSpacing: '0.3px',
                paddingRight: '15px',
                lineHeight: '1.4',
                wordBreak: 'break-word',
                cursor: onInspectProduct ? 'pointer' : 'default',
              }}
            >
              {item.name}
            </h4>
            {variantMeta && (
              <div
                style={{
                  fontSize: '10px',
                  color: '#b5b5b5',
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontWeight: '500',
                }}
              >
                {variantMeta}
              </div>
            )}
            {skuLabel && (
              <div
                style={{
                  fontSize: '9px',
                  color: '#8e8e8e',
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontWeight: '500',
                }}
              >
                SKU: {skuLabel}
              </div>
            )}
            {partnerSlug && (
              <div
                style={{
                  fontSize: '10px',
                  color: '#34d399',
                  fontFamily: 'monospace',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontWeight: '500',
                }}
              >
                {partnerSlug}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleSelect(itemKey)}
            aria-label={isSelected ? 'Deselect item' : 'Select item'}
            aria-pressed={isSelected}
            style={{
              width: '16px',
              height: '16px',
              borderRadius: '50%',
              border: isSelected ? '1px solid #fff' : '1px solid #666',
              backgroundColor: isSelected ? '#fff' : 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              userSelect: 'none',
              flexShrink: 0,
              padding: 0,
            }}
          >
            {isSelected && (
              <span
                style={{ color: '#000', fontSize: '9px', fontWeight: 'bold' }}
              >
                ✓
              </span>
            )}
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              backgroundColor: '#0a0a0a',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '2px',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => onDecrement(itemKey)}
              aria-label="Decrease quantity"
              style={{
                background: 'none',
                border: 'none',
                color: '#b5b5b5',
                cursor: 'pointer',
                fontSize: '12px',
                width: '30px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                outline: 'none',
              }}
            >
              —
            </button>
            <span
              style={{
                color: 'white',
                fontSize: '12px',
                fontFamily: 'monospace',
                minWidth: '22px',
                textAlign: 'center',
                userSelect: 'none',
                fontWeight: '500',
              }}
            >
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onIncrement(itemKey)}
              aria-label="Increase quantity"
              style={{
                background: 'none',
                border: 'none',
                color: '#b5b5b5',
                cursor: 'pointer',
                fontSize: '12px',
                width: '30px',
                height: '26px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                outline: 'none',
              }}
            >
              +
            </button>
          </div>
          <div
            style={{
              color: 'white',
              fontSize: '13px',
              fontFamily: 'monospace',
              fontWeight: '500',
              minWidth: 0,
              textAlign: 'right',
              overflowWrap: 'anywhere',
            }}
          >
            ৳{formatPrice(item.price * item.quantity)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartItemRow;
