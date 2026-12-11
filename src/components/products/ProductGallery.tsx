import { useState, useEffect, useRef, type PointerEvent } from 'react';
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
  const [isLoaded, setIsLoaded] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  const swipeStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const isSwipingRef = useRef(false);

  useEffect(() => {
    setIsLoaded(false);
    setDragOffsetX(0);
    const frame = requestAnimationFrame(() => {
      setIsLoaded(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [currentIndex, media]);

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
          opacity: 1,
          transition: 'opacity 0.35s ease',
        }}
      >
        NO MEDIA
      </div>
    );
  }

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
      } else {
        return;
      }
    }

    setDragOffsetX(dx * 0.45);
  };

  const finishSwipe = (e: PointerEvent<HTMLDivElement>) => {
    if (!swipeStartRef.current || swipeStartRef.current.pointerId !== e.pointerId) {
      return;
    }

    const dx = e.clientX - swipeStartRef.current.x;
    const shouldSlide = isSwipingRef.current && Math.abs(dx) > 42;

    swipeStartRef.current = null;
    isSwipingRef.current = false;
    setDragOffsetX(0);

    if (shouldSlide && !isZoomed) {
      if (dx < 0) {
        goToSlide('next');
      } else {
        goToSlide('prev');
      }
    }
  };

  const currentItem = media[currentIndex];
  const isVideo = isVideoMediaItem(currentItem);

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
      <ProductFrameZoom
        resetKey={`${currentIndex}-${currentItem?.media_url}`}
        onZoomChange={setIsZoomed}
      >
        <div
          key={`${currentIndex}-${currentItem?.media_url}`}
          style={{
            width: '100%',
            opacity: isLoaded ? 1 : 0,
            transform: `translate3d(${dragOffsetX}px, ${isLoaded ? 0 : 6}px, 0)`,
            transition: isSwipingRef.current
              ? 'none'
              : 'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {isVideo ? (
            <video
              src={currentItem?.media_url}
              autoPlay
              loop
              muted
              playsInline
              onLoadedData={() => setIsLoaded(true)}
              onError={() => setIsLoaded(true)}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          ) : (
            <img
              src={currentItem?.media_url}
              alt={productName}
              onLoad={() => setIsLoaded(true)}
              onError={() => setIsLoaded(true)}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          )}
        </div>
      </ProductFrameZoom>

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
                  currentIndex === idx ? '#fff' : 'rgba(255,255,255,0.4)',
                transition: 'background 0.25s ease',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
