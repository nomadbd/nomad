import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../icons';

interface MediaItem {
  media_url: string;
  media_type?: string;
}

interface ProductZoomModalProps {
  mediaList: MediaItem[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

export const ProductZoomModal: React.FC<ProductZoomModalProps> = ({
  mediaList,
  initialIndex = 0,
  title,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const pinchStartRef = useRef<{ distance: number; scale: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const current = mediaList[activeIndex];

  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    dragStartRef.current = null;
    pinchStartRef.current = null;
    setDragging(false);
  };

  useEffect(() => {
    setActiveIndex(initialIndex);
    setAspectRatio(null);
    resetZoom();
  }, [initialIndex, mediaList]);

  useEffect(() => {
    setAspectRatio(null);
    resetZoom();
  }, [activeIndex]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (mediaList.length > 1 && e.key === 'ArrowRight') {
        setActiveIndex((i) => (i + 1) % mediaList.length);
      }
      if (mediaList.length > 1 && e.key === 'ArrowLeft') {
        setActiveIndex((i) => (i - 1 + mediaList.length) % mediaList.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mediaList.length, onClose]);

  if (!current) return null;

  const isVideo =
    current.media_type === 'video' ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(current.media_url);

  const toggleZoom = () => {
    if (isVideo) return;
    if (scale > 1.05) {
      resetZoom();
    } else {
      setOffset({ x: 0, y: 0 });
      setScale(2.2);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (isVideo) return;
    e.preventDefault();
    setScale((prev) => {
      const next = clamp(Number((prev + (e.deltaY < 0 ? 0.35 : -0.35)).toFixed(2)), 1, 4);
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isVideo || e.pointerType === 'touch') return;
    if (scale <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    setOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isVideo) return;

    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { distance: Math.hypot(dx, dy), scale };
      dragStartRef.current = null;
      setDragging(false);
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        e.preventDefault();
        toggleZoom();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        const touch = e.touches[0];
        dragStartRef.current = { x: touch.clientX - offset.x, y: touch.clientY - offset.y };
        setDragging(true);
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isVideo) return;

    if (e.touches.length === 2 && pinchStartRef.current) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / Math.max(pinchStartRef.current.distance, 1);
      const nextScale = clamp(Number((pinchStartRef.current.scale * ratio).toFixed(2)), 1, 4);
      setScale(nextScale);
      if (nextScale === 1) setOffset({ x: 0, y: 0 });
      return;
    }

    if (e.touches.length === 1 && dragging && dragStartRef.current && scale > 1) {
      e.preventDefault();
      const touch = e.touches[0];
      setOffset({
        x: touch.clientX - dragStartRef.current.x,
        y: touch.clientY - dragStartRef.current.y,
      });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null;
    }
    if (e.touches.length === 0) {
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Product media zoom'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: 'rgba(0, 0, 0, 0.94)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100vw',
        height: '100dvh',
        margin: 0,
        padding: 0,
        overflow: 'hidden',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          padding: '12px 14px',
          backgroundColor: '#050505',
          borderBottom: '1px solid #18181b',
          zIndex: 2,
        }}
      >
        <div
          style={{
            color: '#f4f4f5',
            fontSize: '13px',
            fontWeight: 600,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {title || 'Preview'}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close zoom viewer"
          style={{
            background: 'transparent',
            color: '#e4e4e7',
            border: 'none',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            flexShrink: 0,
          }}
        >
          <CloseIcon size={18} color="currentColor" />
        </button>
      </div>

      <div
        onWheel={handleWheel}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '12px',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: '100%',
            maxHeight: '100%',
            aspectRatio: aspectRatio ? `${aspectRatio}` : 'auto',
            overflow: 'hidden',
            backgroundColor: '#000',
            touchAction: 'none',
            cursor: isVideo ? 'default' : scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isVideo ? (
            <video
              src={current.media_url}
              controls
              autoPlay
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          ) : (
            <img
              src={current.media_url}
              alt={title || 'Product'}
              draggable={false}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth && img.naturalHeight) {
                  setAspectRatio(img.naturalWidth / img.naturalHeight);
                }
              }}
              onDoubleClick={(e) => {
                e.preventDefault();
                toggleZoom();
              }}
              onDragStart={(e) => e.preventDefault()}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                display: 'block',
                pointerEvents: 'none',
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
                transformOrigin: 'center center',
                transition: dragging || pinchStartRef.current ? 'none' : 'transform 0.18s ease-out',
              }}
            />
          )}
        </div>
      </div>

      {mediaList.length > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 14px',
            backgroundColor: '#050505',
            borderTop: '1px solid #18181b',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveIndex((i) => (i - 1 + mediaList.length) % mediaList.length)}
            style={{
              background: '#141418',
              color: '#fff',
              border: '1px solid #27272f',
              padding: '6px 14px',
              fontSize: '11.5px',
              cursor: 'pointer',
            }}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => (i + 1) % mediaList.length)}
            style={{
              background: '#141418',
              color: '#fff',
              border: '1px solid #27272f',
              padding: '6px 14px',
              fontSize: '11.5px',
              cursor: 'pointer',
            }}
          >
            Next
          </button>
        </div>
      )}
    </div>,
    document.body
  );
};

export default ProductZoomModal;
