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

  return (
    <div
      className="cart-items-scroll-area"
      style={{
        flex: 1,
        minHeight: 0,
        width: '100%',
        overflowY: 'auto',
        overflowX: 'hidden',
        paddingBottom: '32px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          margin: 0,
          padding: 0,
        }}
      >
        <ProductGallery
          media={product.product_media || []}
          productName={product.name}
        />
      </div>

      <div
        style={{
          marginTop: '18px',
          padding: '0 18px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <h3
          style={{
            fontSize: '15px',
            color: '#fff',
            margin: '0 0 8px 0',
            fontWeight: '600',
            letterSpacing: '0.2px',
          }}
        >
          {product.name}
        </h3>

        {product.description && (
          <p
            style={{
              fontSize: '13px',
              color: '#e5e5e5',
              margin: 0,
              lineHeight: '1.55',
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
