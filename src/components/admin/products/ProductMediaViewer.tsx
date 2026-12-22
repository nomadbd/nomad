import React, { useState, useEffect } from 'react';

interface ProductMediaViewerProps {
  media: { media_url: string; media_type?: string }[];
  productName: string;
  onOpenZoom?: (index: number) => void;
}

export const ProductMediaViewer: React.FC<ProductMediaViewerProps> = ({
  media,
  productName,
  onOpenZoom,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setCurrentIndex(0);
  }, [media]);

  const currentMedia = media[currentIndex];
  const isVideo =
    currentMedia?.media_type === 'video' ||
    (currentMedia?.media_url && /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(currentMedia.media_url));

  const handleOpen = () => {
    if (media.length > 0 && onOpenZoom) {
      onOpenZoom(currentIndex);
    }
  };

  return (
    <div
      onClick={handleOpen}
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#0a0a0a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: media.length > 0 && onOpenZoom ? 'zoom-in' : 'default',
      }}
    >
      {media.length > 0 ? (
        isVideo ? (
          <video
            src={currentMedia.media_url}
            autoPlay
            muted
            loop
            playsInline
            style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
          />
        ) : (
          <img
            src={currentMedia.media_url}
            alt={productName}
            style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
          />
        )
      ) : (
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#555',
            fontSize: '9px',
          }}
        >
          No Media
        </div>
      )}
    </div>
  );
};
