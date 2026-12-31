import { useState } from 'react';
import { Product } from '@/components/products/productTypes';
import {
  formatGsmValue,
  getProductDetailValue,
  isTextileCategory,
  parseProductSpecs,
} from '@/components/products/productSpecHelpers';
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
    product.details,
    product.category
  );

  const materialValue = getProductDetailValue(product.details, 'MATERIAL');
  const rawGsmValue = isTextileCategory(product.category)
    ? getProductDetailValue(product.details, 'GSM')
    : null;
  const formattedGsm = rawGsmValue ? formatGsmValue(rawGsmValue) : null;

  const subtitleParts = [materialValue, formattedGsm].filter(Boolean);
  const subtitleText = subtitleParts.join(' · ');

  const chart = product.size_chart as { rows?: unknown[] } | null | undefined;
  const hasSizeChart = Array.isArray(chart?.rows) && chart.rows.length > 0;
  const hasContent = hasAnyDetailContent || hasSizeChart;

  const descriptionText = (product.description || '').trim();
  const isLongDescription = descriptionText.length > 130;
  const showSeeMoreTrigger = hasContent || isLongDescription;

  return (
    <div
      id={`product-${product.id}`}
      className="showroom-card-item"
      style={{
        scrollSnapAlign: 'start',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        marginBottom: '64px',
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
          marginTop: '24px',
          padding: '0 18px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <h3
          style={{
            fontSize: '15px',
            color: '#f4f4f5',
            margin: 0,
            fontWeight: 500,
            letterSpacing: '0.08em',
            lineHeight: 1.35,
            overflowWrap: 'break-word',
            wordBreak: 'break-word',
          }}
        >
          {product.name}
        </h3>

        {subtitleText && (
          <div
            style={{
              marginTop: '6px',
              fontSize: '11.5px',
              color: '#a1a1aa',
              fontWeight: 400,
              letterSpacing: '0.09em',
              lineHeight: 1.5,
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
            }}
          >
            {subtitleText}
          </div>
        )}

        {descriptionText && (
          <div style={{ marginTop: '16px' }}>
            <p
              style={{
                fontSize: '13px',
                color: '#d4d4d8',
                margin: 0,
                lineHeight: 1.72,
                letterSpacing: '0.015em',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                ...(isDetailsExpanded || !isLongDescription
                  ? {}
                  : {
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }),
              }}
            >
              {descriptionText}
            </p>

            {showSeeMoreTrigger && !isDetailsExpanded && (
              <button
                type="button"
                onClick={() => setIsDetailsExpanded(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.25)',
                  padding: '0 0 1px 0',
                  marginTop: '10px',
                  fontSize: '11px',
                  color: '#a1a1aa',
                  fontWeight: 400,
                  letterSpacing: '0.12em',
                  textTransform: 'lowercase',
                  cursor: 'pointer',
                }}
              >
                see more
              </button>
            )}
          </div>
        )}

        {hasContent && (
          <ProductDetailsSection
            product={product}
            isExpanded={isDetailsExpanded}
            rows={rows}
            extraDetails={extraDetails}
            sizeChart={product.size_chart}
            hideKeys={['MATERIAL', 'GSM']}
            onToggleExpand={setIsDetailsExpanded}
          />
        )}

        <div style={{ marginTop: '12px' }}>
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
