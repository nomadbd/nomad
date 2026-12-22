import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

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
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const current = mediaList[activeIndex];

  const resetZoom = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    setActiveIndex(initialIndex);
    resetZoom();
  }, [initialIndex, mediaList]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        resetZoom();
        setActiveIndex((i) => (i + 1) % mediaList.length);
      }
      if (e.key === 'ArrowLeft') {
        resetZoom();
        setActiveIndex((i) => (i - 1 + mediaList.length) % mediaList.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mediaList.length, onClose]);

  if (!current) return null;

  const isVideo = current.media_type === 'video';

  const handleWheel = (e: React.WheelEvent) => {
    if (isVideo) return;
    e.preventDefault();
    setScale((prev) => {
      const next = e.deltaY < 0 ? prev + 0.35 : prev - 0.35;
      const clamped = Math.min(4, Math.max(1, Number(next.toFixed(2))));
      if (clamped === 1) setOffset({ x: 0, y: 0 });
      return clamped;
    });
  };

  const handleDoubleClick = () => {
    if (isVideo) return;
    if (scale > 1) {
      resetZoom();
    } else {
      setScale(2.2);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (scale <= 1 || isVideo) return;
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Product media zoom'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10050,
        backgroundColor: '#000',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        width: '100vw',
        height: '100vh',
        margin: 0,
        padding: 0,
        overflow: 'hidden',
        touchAction: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          borderBottom: '1px solid #1a1a1a',
          zIndex: 2,
        }}
      >
        <div style={{ color: '#e4e4e7', fontSize: '12px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {title || 'Preview'} {mediaList.length > 1 ? `(${activeIndex + 1}/${mediaList.length})` : ''}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          {!isVideo && (
            <>
              <button
                type="button"
                onClick={() => setScale((s) => Math.max(1, Number((s - 0.5).toFixed(2))))}
                style={{ background: '#141418', color: '#fff', border: '1px solid #27272f', padding: '4px 9px', fontSize: '12px', cursor: 'pointer' }}
              >
                -
              </button>
              <span style={{ color: '#a1a1aa', fontSize: '11px', fontFamily: 'monospace', minWidth: '40px', textAlign: 'center' }}>
                {Math.round(scale * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setScale((s) => Math.min(4, Number((s + 0.5).toFixed(2))))}
                style={{ background: '#141418', color: '#fff', border: '1px solid #27272f', padding: '4px 9px', fontSize: '12px', cursor: 'pointer' }}
              >
                +
              </button>
              <button
                type="button"
                onClick={resetZoom}
                style={{ background: '#141418', color: '#d4d4d8', border: '1px solid #27272f', padding: '4px 8px', fontSize: '11px', cursor: 'pointer' }}
              >
                Reset
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close zoom viewer"
            style={{ background: '#fafafa', color: '#09090b', border: 'none', padding: '4px 10px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      </div>

      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          flex: 1,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          cursor: isVideo ? 'default' : scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in',
        }}
      >
        {isVideo ? (
          <video
            src={current.media_url}
            controls
            autoPlay
            playsInline
            style={{ width: '100%', maxHeight: '100%', objectFit: 'contain', display: 'block' }}
          />
        ) : (
          <img
            src={current.media_url}
            alt={title || 'Product'}
            onDoubleClick={handleDoubleClick}
            draggable={false}
            style={{
              width: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              display: 'block',
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
              transition: dragging ? 'none' : 'transform 0.18s ease-out',
            }}
          />
        )}
      </div>

      {mediaList.length > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 14px',
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            borderTop: '1px solid #1a1a1a',
          }}
        >
          <button
            type="button"
            onClick={() => {
              resetZoom();
              setActiveIndex((i) => (i - 1 + mediaList.length) % mediaList.length);
            }}
            style={{ background: '#141418', color: '#fff', border: '1px solid #27272f', padding: '6px 14px', fontSize: '11.5px', cursor: 'pointer' }}
          >
            Prev
          </button>
          <button
            type="button"
            onClick={() => {
              resetZoom();
              setActiveIndex((i) => (i + 1) % mediaList.length);
            }}
            style={{ background: '#141418', color: '#fff', border: '1px solid #27272f', padding: '6px 14px', fontSize: '11.5px', cursor: 'pointer' }}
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
