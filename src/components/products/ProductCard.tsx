import { useState } from 'react';
import { Product } from '@/components/products/productTypes';
import { parseProductSpecs } from '@/components/products/productSpecHelpers';
import { normalizeSkuForLookup } from '@/utils/skuFormat';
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

  const variantSku =
    product.variants
      ?.map((variant) => normalizeSkuForLookup(variant.sku))
      .find(Boolean) || null;

  const chart = product.size_chart as { rows?: unknown[] } | null | undefined;
  const hasSizeChart = Array.isArray(chart?.rows) && chart.rows.length > 0;
  const hasContent = hasAnyDetailContent || hasSizeChart || Boolean(variantSku);

  return (
    <div
      id={`product-${product.id}`}
      className="showroom-card-item"
      style={{
        scrollSnapAlign: 'start',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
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
          {hasContent && !isDetailsExpanded && (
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

        {hasContent && (
          <ProductDetailsSection
            isExpanded={isDetailsExpanded}
            rows={rows}
            extraDetails={extraDetails}
            sku={variantSku}
            sizeChart={product.size_chart}
            onToggleExpand={setIsDetailsExpanded}
          />
        )}

        <ProductActionRow
          product={product}
          partnerDiscountPercent={partnerDiscountPercent}
          partnerSlug={partnerSlug}
        />
      </div>
    </div>
  );
};

export default ProductCard;
