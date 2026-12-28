import React, { useEffect, useState } from 'react';
import { Product } from '@/components/products/productTypes';
import { parseProductSpecs } from '@/components/products/productSpecHelpers';
import ProductGallery from '@/components/products/ProductGallery';
import ProductDetailsSection from '@/components/products/ProductDetailsSection';
import { fetchCatalogProducts } from '@/components/products/productHelpers';
import type { CartItem } from './types';

interface CartExpandedProductViewProps {
  item: CartItem;
}

const buildFallbackProduct = (item: CartItem): Product =>
  ({
    id: item.id,
    name: item.name,
    price: item.price,
    description: '',
    details: null,
    product_media:
      item.product_media && item.product_media.length > 0
        ? [...item.product_media]
        : item.image_url
          ? [{ media_type: 'image', media_url: item.image_url }]
          : [],
  }) as unknown as Product;

const CartExpandedProductView: React.FC<CartExpandedProductViewProps> = ({
  item,
}) => {
  const [product, setProduct] = useState<Product>(() => buildFallbackProduct(item));
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setProduct(buildFallbackProduct(item));
    setIsDetailsExpanded(false);

    const loadFullProduct = async () => {
      try {
        const result = await fetchCatalogProducts();
        if (!isMounted) return;
        const matched = result.products.find(
          (entry) => String(entry.id) === String(item.id)
        );
        if (matched) {
          setProduct(matched);
        }
      } catch (err) {
        console.error('Error loading product details for cart view:', err);
      }
    };

    loadFullProduct();

    return () => {
      isMounted = false;
    };
  }, [item]);

  const { rows, extraDetails, hasAnyDetailContent } = parseProductSpecs(
    product.details
  );

  const variantLine = [item.color, item.size].filter(Boolean).join(' • ');

  return (
    <div
      className="cart-items-scroll-area"
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingBottom: '20px',
        boxSizing: 'border-box',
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

        {(variantLine || item.sku) && (
          <div
            style={{
              fontSize: '10px',
              color: '#b5b5b5',
              fontFamily: 'monospace',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              marginBottom: '8px',
            }}
          >
            {variantLine}
            {variantLine && item.sku ? ' • ' : ''}
            {item.sku ? `SKU: ${item.sku}` : ''}
          </div>
        )}

        {product.description && (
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
        )}

        {hasAnyDetailContent && (
          <ProductDetailsSection
            isExpanded={isDetailsExpanded}
            rows={rows}
            extraDetails={extraDetails}
            onToggleExpand={setIsDetailsExpanded}
          />
        )}
      </div>
    </div>
  );
};

export default CartExpandedProductView;
