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
            height: '26%',
            background:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.65) 55%, #000000 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '-38px',
          padding: '0 24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        <h2
          style={{
            margin: '0 0 10px 0',
            fontSize: '22px',
            fontWeight: 400,
            letterSpacing: '5px',
            color: '#ffffff',
            textTransform: 'uppercase',
            fontFamily: 'Georgia, "Times New Roman", serif',
          }}
        >
          {category}
        </h2>

        {product.description && (
          <p
            className="luxury-editorial-caption"
            style={{
              margin: '0 0 22px 0',
              maxWidth: '480px',
              fontSize: '13px',
              lineHeight: '1.6',
              letterSpacing: '0.4px',
              color: '#a3a3a3',
              fontWeight: 300,
            }}
          >
            {product.description}
          </p>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExplore();
          }}
          className="luxury-explore-link"
          style={{
            background: 'none',
            border: 'none',
            borderBottom: '1px solid rgba(255, 255, 255, 0.45)',
            color: '#ffffff',
            fontSize: '11px',
            letterSpacing: '3.5px',
            padding: '0 0 6px 0',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'opacity 0.3s ease, border-color 0.3s ease',
          }}
        >
          Explore
        </button>
      </div>
    </section>
  );
};

export default HomeCategoryShowcase;
