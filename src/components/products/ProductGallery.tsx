import { useState, useRef, type PointerEvent } from 'react';
import { ProductMediaItem } from '@/components/products/productTypes';
import {
  getWrappedSlideIndex,
  isVideoMediaItem,
} from '@/components/products/productGalleryHelpers';
import ProductFrameZoom from '@/components/products/ProductFrameZoom';

interface ProductGalleryProps {
  media?: ProductMediaItem[];
  productName: string;
}

export default function ProductGallery({
  media = [],
  productName,
}: ProductGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDraggingSlide, setIsDraggingSlide] = useState(false);

  const swipeStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const isSwipingRef = useRef(false);

  if (!media || media.length === 0) {
    return (
      <div
        style={{
          width: '100%',
          minHeight: '200px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#000',
          color: '#555',
          fontSize: '11px',
          letterSpacing: '1px',
        }}
      >
        NO MEDIA
      </div>
    );
  }

  const safeIndex = Math.max(0, Math.min(currentIndex, media.length - 1));

  const goToSlide = (direction: 'prev' | 'next') => {
    if (media.length <= 1) return;
    setCurrentIndex((prev) => getWrappedSlideIndex(prev, media.length, direction));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isZoomed || media.length <= 1) return;
    swipeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
    };
    isSwipingRef.current = false;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (isZoomed || media.length <= 1 || !swipeStartRef.current) return;
    if (swipeStartRef.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;

    if (!isSwipingRef.current) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        isSwipingRef.current = true;
        setIsDraggingSlide(true);
      } else {
        return;
      }
    }

    setDragOffsetX(dx);
  };

  const finishSwipe = (e: PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || swipeStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    const dx = e.clientX - swipeStartRef.current.x;
    const shouldSlide = isSwipingRef.current && Math.abs(dx) > 42;

    swipeStartRef.current = null;
    isSwipingRef.current = false;
    setIsDraggingSlide(false);
    setDragOffsetX(0);

    if (shouldSlide && !isZoomed) {
      if (dx < 0) {
        goToSlide('next');
      } else {
        goToSlide('prev');
      }
    }
  };

  const currentItem = media[safeIndex];

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishSwipe}
      onPointerCancel={finishSwipe}
      style={{
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000',
        touchAction: isZoomed ? 'none' : 'pan-y',
      }}
    >
      <div
        style={{
          display: 'flex',
          width: '100%',
          transform: `translate3d(calc(${-safeIndex * 100}% + ${dragOffsetX}px), 0, 0)`,
          transition: isDraggingSlide
            ? 'none'
            : 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {media.map((item, idx) => {
          const isVideo = isVideoMediaItem(item);
          return (
            <div
              key={`${idx}-${item?.media_url}`}
              style={{
                minWidth: '100%',
                width: '100%',
                flexShrink: 0,
              }}
            >
              <ProductFrameZoom
                resetKey={`${safeIndex}-${currentItem?.media_url}`}
                onZoomChange={idx === safeIndex ? setIsZoomed : undefined}
              >
                {isVideo ? (
                  <video
                    src={item?.media_url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                ) : (
                  <img
                    src={item?.media_url}
                    alt={`${productName} ${idx + 1}`}
                    style={{ width: '100%', height: 'auto', display: 'block' }}
                  />
                )}
              </ProductFrameZoom>
            </div>
          );
        })}
      </div>

      {media.length > 1 && !isZoomed && (
        <div
          style={{
            position: 'absolute',
            bottom: '15px',
            left: 0,
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            gap: '6px',
            zIndex: 2,
          }}
        >
          {media.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                setCurrentIndex(idx);
              }}
              style={{
                width: '6px',
                height: '6px',
                padding: 0,
                border: 'none',
                borderRadius: '50%',
                cursor: 'pointer',
                background:
                  safeIndex === idx ? '#fff' : 'rgba(255,255,255,0.4)',
                transition: 'background 0.25s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
