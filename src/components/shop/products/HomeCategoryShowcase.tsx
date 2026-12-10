import React from 'react';
import { useNavigate } from 'react-router-dom';
import { toCategorySlug } from '@/App';
import { Product } from './productTypes';

interface HomeCategoryShowcaseProps {
  category: string;
  product: Product;
}

const HomeCategoryShowcase: React.FC<HomeCategoryShowcaseProps> = ({
  category,
  product,
}) => {
  const navigate = useNavigate();
  const slug = toCategorySlug(category);

  const imageMedia =
    product.product_media?.find((m) => m.media_type === 'image') ||
    product.product_media?.[0];

  const rawDescription = product.description?.trim() || '';
  const hasValidDescription =
    Boolean(rawDescription) &&
    rawDescription.toLowerCase() !== 'no description';

  const handleExplore = () => {
    navigate(`/${slug}`);
  };

  return (
    <section
      className="luxury-showcase-section"
      onClick={handleExplore}
      style={{
        position: 'relative',
        width: '100%',
        backgroundColor: '#000',
        cursor: 'pointer',
        marginBottom: '64px',
        overflow: 'hidden',
      }}
    >
      <div
        className="luxury-showcase-media"
        style={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          backgroundColor: '#050505',
        }}
      >
        {imageMedia ? (
          imageMedia.media_type === 'video' ? (
            <video
              src={imageMedia.media_url}
              autoPlay
              loop
              muted
              playsInline
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          ) : (
            <img
              src={imageMedia.media_url}
              alt={category}
              loading="lazy"
              className="luxury-showcase-img"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                transition: 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          )
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#0a0a0a',
            }}
          />
        )}

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '28%',
            background:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.7) 58%, #000000 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div
        className="luxury-showcase-footer"
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '-34px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            flex: 1,
            minWidth: 0,
          }}
        >
          <h2
            style={{
              margin: hasValidDescription ? '0 0 8px 0' : 0,
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '3px',
              color: '#ffffff',
              textTransform: 'uppercase',
              lineHeight: '1.2',
            }}
          >
            {category}
          </h2>

          {hasValidDescription && (
            <p
              className="luxury-editorial-caption"
              style={{
                margin: 0,
                fontSize: '13px',
                lineHeight: '1.5',
                letterSpacing: '0.3px',
                color: '#a3a3a3',
                fontWeight: 400,
              }}
            >
              {rawDescription}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExplore();
          }}
          className="luxury-explore-pill"
          style={{
            background: 'rgba(255, 255, 255, 0.04)',
            border: '1px solid rgba(255, 255, 255, 0.38)',
            borderRadius: '9999px',
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: 600,
            letterSpacing: '2.5px',
            padding: '10px 22px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            flexShrink: 0,
            transition: 'all 0.3s ease',
          }}
        >
          Explore
        </button>
      </div>
    </section>
  );
};

export default HomeCategoryShowcase;
