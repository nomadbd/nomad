import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import {
  BANNERS_TABLE,
  DEFAULT_SLOT_BANNER_STYLES,
} from '@/components/banners/bannerConstants';
import { BannerItem } from '@/components/banners/bannerTypes';
import {
  arrangeBanners,
  filterActiveScheduledBanners,
  optimizeCloudinaryImage,
  optimizeCloudinaryVideo,
} from '@/components/banners/bannerHelpers';
import { BannerErrorBoundary } from '@/components/banners/BannerErrorBoundary';

interface BannerSlotProps {
  slotKey: string;
  productId?: string;
  className?: string;
  onReady?: (hasActiveBanner: boolean) => void;
}

const BannerSlotContent: React.FC<BannerSlotProps> = ({
  slotKey,
  productId,
  className = '',
  onReady,
}) => {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [revealed, setRevealed] = useState<boolean>(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const readyNotifiedRef = useRef<boolean>(false);

  const finishBannerReady = useCallback(
    (hasActive: boolean) => {
      if (!readyNotifiedRef.current) {
        readyNotifiedRef.current = true;
        onReady?.(hasActive);
      }
      if (hasActive) {
        requestAnimationFrame(() => {
          setRevealed(true);
        });
      }
    },
    [onReady]
  );

  useEffect(() => {
    let isMounted = true;
    readyNotifiedRef.current = false;
    setRevealed(false);

    const loadBanners = async () => {
      try {
        let query = supabase
          .from(BANNERS_TABLE)
          .select('*')
          .eq('slot_key', slotKey)
          .eq('is_active', true);

        if (productId) {
          query = query.eq('target_product_id', productId);
        }

        const { data, error } = await query;

        if (!isMounted) return;

        if (error || !data || data.length === 0) {
          setBanners([]);
          finishBannerReady(false);
          return;
        }

        const validItems = filterActiveScheduledBanners(data as BannerItem[]);

        if (validItems.length === 0) {
          setBanners([]);
          finishBannerReady(false);
          return;
        }

        const arranged = arrangeBanners(validItems);
        setBanners(arranged);
        setActiveIndex(0);

        const firstItem = arranged[0];
        const hasFirstImg = Boolean(firstItem?.image_url);
        const hasFirstVid = Boolean(firstItem?.video_url);

        if (!hasFirstImg && !hasFirstVid) {
          finishBannerReady(true);
        }
      } catch {
        if (isMounted) {
          setBanners([]);
          finishBannerReady(false);
        }
      }
    };

    loadBanners();

    return () => {
      isMounted = false;
    };
  }, [slotKey, productId, finishBannerReady]);

  if (banners.length === 0) return null;

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== activeIndex && index >= 0 && index < banners.length) {
      setActiveIndex(index);
    }
  };

  const scrollToSlide = (index: number) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({
      left: index * el.clientWidth,
      behavior: 'smooth',
    });
    setActiveIndex(index);
  };

  return (
    <section
      data-slot-key={slotKey}
      className={className}
      style={{
        width: '100vw',
        maxWidth: '100%',
        margin: 0,
        padding: 0,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000000',
        opacity: revealed ? 1 : 0,
        transform: revealed ? 'translateY(0)' : 'translateY(6px)',
        transition:
          'opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <style>{`
        .banner-slot-track::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="banner-slot-track"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          width: '100%',
          overflowX: 'auto',
          scrollSnapType: 'x mandatory',
          scrollBehavior: 'smooth',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {banners.map((item, index) => {
          const s = { ...DEFAULT_SLOT_BANNER_STYLES, ...(item.styles || {}) };
          const imgSrc = item.image_url ? optimizeCloudinaryImage(item.image_url) : '';
          const vidSrc = item.video_url ? optimizeCloudinaryVideo(item.video_url) : '';
          const bodyText = item.article_body || item.subtitle || '';
          const showSeparateTitle =
            Boolean(item.title) &&
            (!bodyText || (bodyText !== item.title && !bodyText.startsWith(item.title)));

          const isFirstSlide = index === 0;

          return (
            <div
              key={item.id}
              style={{
                flex: '0 0 100%',
                width: '100%',
                minHeight: '100%',
                scrollSnapAlign: 'start',
                boxSizing: 'border-box',
                position: 'relative',
                backgroundColor: s.backgroundColor,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
              }}
            >
              {vidSrc && (
                <video
                  src={vidSrc}
                  controls
                  playsInline
                  preload="metadata"
                  onLoadedMetadata={isFirstSlide ? () => finishBannerReady(true) : undefined}
                  onError={isFirstSlide ? () => finishBannerReady(true) : undefined}
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                />
              )}

              {imgSrc && (
                <img
                  src={imgSrc}
                  alt={item.title || 'Banner'}
                  onLoad={isFirstSlide ? () => finishBannerReady(true) : undefined}
                  onError={isFirstSlide ? () => finishBannerReady(true) : undefined}
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                  }}
                />
              )}

              {(showSeparateTitle || bodyText || (item.link_url && item.cta_text)) && (
                <div
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: s.padding,
                  }}
                >
                  {showSeparateTitle && (
                    <h2
                      style={{
                        color: s.titleColor,
                        fontSize: s.titleFontSize,
                        margin: 0,
                      }}
                    >
                      {item.title}
                    </h2>
                  )}

                  {bodyText && (
                    <p
                      style={{
                        color: s.textColor,
                        fontSize: s.textFontSize,
                        margin: showSeparateTitle ? '8px 0 0' : 0,
                        lineHeight: 1.55,
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {bodyText}
                    </p>
                  )}

                  {item.link_url && item.cta_text && (
                    <a
                      href={item.link_url}
                      style={{
                        display: 'inline-block',
                        marginTop: '14px',
                        padding: '9px 16px',
                        borderRadius: '6px',
                        textDecoration: 'none',
                        fontWeight: 600,
                        fontSize: '13px',
                        backgroundColor: s.buttonBg,
                        color: s.buttonColor,
                      }}
                    >
                      {item.cta_text}
                    </a>
                  )}
                </div>
              )}

              <div
                aria-hidden="true"
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '28px',
                  marginTop: '-28px',
                  background: 'linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0.85))',
                  pointerEvents: 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        aria-hidden="true"
        style={{
          width: '100%',
          height: '12px',
          backgroundColor: '#000000',
        }}
      />

      {banners.length > 1 && (
        <div
          style={{
            position: 'absolute',
            bottom: '22px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '6px',
            padding: '4px 8px',
            borderRadius: '999px',
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {banners.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={() => scrollToSlide(idx)}
              style={{
                width: activeIndex === idx ? '16px' : '6px',
                height: '6px',
                borderRadius: '999px',
                border: 'none',
                padding: 0,
                backgroundColor: activeIndex === idx ? '#ffffff' : 'rgba(255,255,255,0.45)',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export const BannerSlot: React.FC<BannerSlotProps> = (props) => {
  return (
    <BannerErrorBoundary>
      <BannerSlotContent {...props} />
    </BannerErrorBoundary>
  );
};

export default BannerSlot;
