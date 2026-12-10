import React, { useEffect, useRef, useState } from 'react';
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
  const sectionRef = useRef<HTMLElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, []);

  const imageMedia =
    product.product_media?.find((m) => m.media_type === 'image') ||
    product.product_media?.[0];

  const rawDescription = product.description?.trim() || '';
  const hasValidDescription =
    Boolean(rawDescription) &&
    rawDescription.toLowerCase() !== 'no description';

  const handleExplore = () => {
    navigate(`/${slug}?p=${encodeURIComponent(String(product.id))}`);
  };

  return (
    <section
      ref={sectionRef}
      className={`luxury-showcase-section ${
        isVisible ? 'is-revealed' : 'is-hidden'
      }`}
      onClick={handleExplore}
      style={{
        position: 'relative',
        width: '100%',
        backgroundColor: '#000',
        cursor: 'pointer',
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
                transition: 'transform 1.2s cubic-bezier(0.22, 1, 0.36, 1)',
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
              'linear-gradient(to bottom, rgba(0, 0, 0, 0) 0%, rgba(0, 0, 0, 0.72) 58%, #000000 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div
        className="luxury-showcase-footer"
        style={{
          position: 'relative',
          zIndex: 2,
          marginTop: '-26px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '19px',
              fontWeight: 700,
              letterSpacing: '3px',
              color: '#ffffff',
              textTransform: 'uppercase',
              lineHeight: 1,
            }}
          >
            {category}
          </h2>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleExplore();
            }}
            className="luxury-explore-pill"
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.42)',
              borderRadius: '9999px',
              color: '#ffffff',
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '2.2px',
              lineHeight: 1,
              padding: '5px 15px',
              textTransform: 'uppercase',
              cursor: 'pointer',
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.3s ease',
            }}
          >
            Explore
          </button>
        </div>

        {hasValidDescription && (
          <p
            className="luxury-editorial-caption"
            style={{
              margin: '12px 0 0 0',
              fontSize: '13px',
              lineHeight: '1.55',
              letterSpacing: '0.3px',
              color: '#a3a3a3',
              fontWeight: 400,
              textAlign: 'left',
            }}
          >
            {rawDescription}
          </p>
        )}
      </div>
    </section>
  );
};

export default HomeCategoryShowcase;
