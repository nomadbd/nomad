import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type TouchEvent,
} from 'react';

export interface ProductFrameZoomProps {
  children: ReactNode;
  resetKey?: string | number;
  maxScale?: number;
  zoomScale?: number;
  onZoomChange?: (isZoomed: boolean) => void;
}

interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const getTouchDistance = (touches: TouchList): number => {
  if (touches.length < 2) return 0;
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
};

const getTouchMidpoint = (touches: TouchList): Point => {
  if (touches.length < 2) {
    return { x: touches[0].clientX, y: touches[0].clientY };
  }
  return {
    x: (touches[0].clientX + touches[1].clientX) / 2,
    y: (touches[0].clientY + touches[1].clientY) / 2,
  };
};

export default function ProductFrameZoom({
  children,
  resetKey,
  maxScale = 2.25,
  zoomScale = 1.85,
  onZoomChange,
}: ProductFrameZoomProps) {
  const safeMaxScale = Math.max(1.25, maxScale);
  const safeZoomScale = clamp(zoomScale, 1.25, safeMaxScale);

  const [scale, setScale] = useState<number>(1);
  const [translate, setTranslate] = useState<Point>({ x: 0, y: 0 });
  const [origin, setOrigin] = useState<Point>({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef<number>(1);
  const translateRef = useRef<Point>({ x: 0, y: 0 });
  const dragStartRef = useRef<Point>({ x: 0, y: 0 });
  const translateStartRef = useRef<Point>({ x: 0, y: 0 });
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const pinchStartMidpointRef = useRef<Point>({ x: 0, y: 0 });
  const lastTapTimeRef = useRef<number>(0);

  const isZoomed = scale > 1.01;

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    translateRef.current = translate;
  }, [translate]);

  useEffect(() => {
    onZoomChange?.(isZoomed);
  }, [isZoomed, onZoomChange]);

  const clampTranslate = useCallback(
    (nextTranslate: Point, targetScale: number): Point => {
      if (targetScale <= 1 || !containerRef.current) {
        return { x: 0, y: 0 };
      }

      const rect = containerRef.current.getBoundingClientRect();
      const maxOffsetX = Math.max(0, ((targetScale - 1) * rect.width) / 2);
      const maxOffsetY = Math.max(0, ((targetScale - 1) * rect.height) / 2);

      return {
        x: clamp(nextTranslate.x, -maxOffsetX, maxOffsetX),
        y: clamp(nextTranslate.y, -maxOffsetY, maxOffsetY),
      };
    },
    []
  );

  const resetZoom = useCallback(() => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
    setOrigin({ x: 50, y: 50 });
    setIsDragging(false);
    pinchStartDistanceRef.current = null;
  }, []);

  useEffect(() => {
    resetZoom();
  }, [resetKey, resetZoom]);

  const setOriginFromClientPoint = (clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const percentX = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    const percentY = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100);
    setOrigin({ x: percentX, y: percentY });
  };

  const toggleZoomAtPoint = (clientX: number, clientY: number) => {
    if (scaleRef.current > 1.01) {
      resetZoom();
      return;
    }

    setOriginFromClientPoint(clientX, clientY);
    setScale(safeZoomScale);
    setTranslate({ x: 0, y: 0 });
  };

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    toggleZoomAtPoint(event.clientX, event.clientY);
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (scaleRef.current <= 1.01) return;
    event.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = { x: event.clientX, y: event.clientY };
    translateStartRef.current = { ...translateRef.current };
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!isDragging || scaleRef.current <= 1.01) return;
    event.stopPropagation();
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;
    const next = clampTranslate(
      {
        x: translateStartRef.current.x + dx,
        y: translateStartRef.current.y + dy,
      },
      scaleRef.current
    );
    setTranslate(next);
  };

  const handleMouseUpOrLeave = () => {
    if (isDragging) {
      setIsDragging(false);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2) {
      event.stopPropagation();
      setIsDragging(false);
      pinchStartDistanceRef.current = getTouchDistance(event.touches);
      pinchStartScaleRef.current = scaleRef.current;
      const midpoint = getTouchMidpoint(event.touches);
      pinchStartMidpointRef.current = midpoint;
      if (scaleRef.current <= 1.01) {
        setOriginFromClientPoint(midpoint.x, midpoint.y);
      }
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      const now = Date.now();
      const deltaTap = now - lastTapTimeRef.current;
      lastTapTimeRef.current = now;

      if (deltaTap > 0 && deltaTap < 300) {
        event.stopPropagation();
        toggleZoomAtPoint(touch.clientX, touch.clientY);
        return;
      }

      if (scaleRef.current > 1.01) {
        event.stopPropagation();
        setIsDragging(true);
        dragStartRef.current = { x: touch.clientX, y: touch.clientY };
        translateStartRef.current = { ...translateRef.current };
      }
    }
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length === 2 && pinchStartDistanceRef.current) {
      event.stopPropagation();
      const currentDistance = getTouchDistance(event.touches);
      if (currentDistance > 0) {
        const ratio = currentDistance / pinchStartDistanceRef.current;
        const nextScale = clamp(
          Number((pinchStartScaleRef.current * ratio).toFixed(2)),
          1,
          safeMaxScale
        );
        const midpoint = getTouchMidpoint(event.touches);
        const midDx = midpoint.x - pinchStartMidpointRef.current.x;
        const midDy = midpoint.y - pinchStartMidpointRef.current.y;

        setScale(nextScale);
        if (nextScale <= 1.01) {
          setTranslate({ x: 0, y: 0 });
        } else {
          const nextTranslate = clampTranslate(
            {
              x: translateRef.current.x + midDx,
              y: translateRef.current.y + midDy,
            },
            nextScale
          );
          setTranslate(nextTranslate);
          pinchStartMidpointRef.current = midpoint;
        }
      }
      return;
    }

    if (event.touches.length === 1 && isDragging && scaleRef.current > 1.01) {
      event.stopPropagation();
      const touch = event.touches[0];
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;
      const next = clampTranslate(
        {
          x: translateStartRef.current.x + dx,
          y: translateStartRef.current.y + dy,
        },
        scaleRef.current
      );
      setTranslate(next);
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) {
      pinchStartDistanceRef.current = null;
    }
    if (event.touches.length === 0 && isDragging) {
      event.stopPropagation();
      setIsDragging(false);
    }
  };

  const cursorValue = isZoomed
    ? isDragging
      ? 'grabbing'
      : 'grab'
    : 'zoom-in';

  return (
    <div
      ref={containerRef}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        cursor: cursorValue,
        touchAction: isZoomed ? 'none' : 'pan-y',
      }}
    >
      <div
        style={{
          width: '100%',
          transform: `translate3d(${translate.x}px, ${translate.y}px, 0) scale(${scale})`,
          transformOrigin: `${origin.x}% ${origin.y}%`,
          transition: isDragging ? 'none' : 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
