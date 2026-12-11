import { useState, useEffect } from 'react';
import { ProductMediaItem } from '@/components/products/productTypes';
import {
  getWrappedSlideIndex,
  isVideoMediaItem,
} from '@/components/products/productGalleryHelpers';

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

  useEffect(() => {
    setIsLoaded(false);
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

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => getWrappedSlideIndex(prev, media.length, 'prev'));
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prev) => getWrappedSlideIndex(prev, media.length, 'next'));
  };

  const currentItem = media[currentIndex];
  const isVideo = isVideoMediaItem(currentItem);

  return (
    <div
      style={{
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#000',
      }}
    >
      <div
        key={`${currentIndex}-${currentItem?.media_url}`}
        style={{
          width: '100%',
          opacity: isLoaded ? 1 : 0,
          transform: isLoaded ? 'translateY(0)' : 'translateY(6px)',
          transition:
            'opacity 0.4s cubic-bezier(0.22, 1, 0.36, 1), transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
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

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '50%',
          height: '100%',
          cursor: 'pointer',
          zIndex: 1,
        }}
        onClick={handlePrev}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '50%',
          height: '100%',
          cursor: 'pointer',
          zIndex: 1,
        }}
        onClick={handleNext}
      />

      {media.length > 1 && (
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
            <div
              key={idx}
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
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
