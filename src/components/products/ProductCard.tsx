import { useState } from 'react';
import { Product } from '@/components/products/productTypes';
import { parseProductSpecs } from '@/components/products/productSpecHelpers';
import ProductGallery from '@/components/products/ProductGallery';
import ProductActionRow from '@/components/products/ProductActionRow';
import ProductDetailsSection from '@/components/products/ProductDetailsSection';

interface ProductCardProps {
  product: Product;
  partnerDiscountPercent?: number;
  partnerSlug?: string | null;
}

const ProductCard = ({
  product,
  partnerDiscountPercent = 0,
  partnerSlug = null,
}: ProductCardProps) => {
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  const { rows, extraDetails, hasAnyDetailContent } = parseProductSpecs(
    product.details
  );

  return (
    <div
      id={`product-${product.id}`}
      className="showroom-card-item"
      style={{
        scrollSnapAlign: 'start',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        marginBottom: '48px',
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
          flex: 1,
          minWidth: 0,
        }}
      >
        <h3
          style={{
            fontSize: '14px',
            color: '#fff',
            margin: '0 0 6px 0',
            fontWeight: '600',
            overflowWrap: 'anywhere',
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
            overflowWrap: 'anywhere',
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
                whiteSpace: 'nowrap',
              }}
            >
              see more
            </span>
          )}
        </p>

        {hasAnyDetailContent && (
          <ProductDetailsSection
            isExpanded={isDetailsExpanded}
            rows={rows}
            extraDetails={extraDetails}
            onToggleExpand={setIsDetailsExpanded}
          />
        )}

        <div style={{ marginTop: 'auto', width: '100%' }}>
          <ProductActionRow
            product={product}
            partnerDiscountPercent={partnerDiscountPercent}
            partnerSlug={partnerSlug}
          />
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
