import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type TouchEvent,
  type WheelEvent,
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
  maxScale = 2.6,
  zoomScale = 1.9,
  onZoomChange,
}: ProductFrameZoomProps) {
  const safeMaxScale = Math.max(1.25, maxScale);
  const safeZoomScale = clamp(zoomScale, 1.25, safeMaxScale);

  const [scale, setScale] = useState<number>(1);
  const [translate, setTranslate] = useState<Point>({ x: 0, y: 0 });
  const [origin, setOrigin] = useState<Point>({ x: 50, y: 50 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isPinching, setIsPinching] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scaleRef = useRef<number>(1);
  const translateRef = useRef<Point>({ x: 0, y: 0 });
  const originRef = useRef<Point>({ x: 50, y: 50 });
  const isDraggingRef = useRef<boolean>(false);
  const isPinchingRef = useRef<boolean>(false);

  const dragStartRef = useRef<Point>({ x: 0, y: 0 });
  const translateStartRef = useRef<Point>({ x: 0, y: 0 });
  const velocityRef = useRef<Point>({ x: 0, y: 0 });
  const lastMoveTimeRef = useRef<number>(0);
  const inertiaRafRef = useRef<number | null>(null);

  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const pinchStartMidpointRef = useRef<Point>({ x: 0, y: 0 });
  const pinchStartTranslateRef = useRef<Point>({ x: 0, y: 0 });

  const lastTapTimeRef = useRef<number>(0);
  const lastTapPointRef = useRef<Point>({ x: 0, y: 0 });
  const lastToggleTimeRef = useRef<number>(0);
  const suppressNextClickRef = useRef<boolean>(false);
  const hadMultiTouchRef = useRef<boolean>(false);

  const isZoomed = scale > 1.01;

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    velocityRef.current = { x: 0, y: 0 };
  }, []);

  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);

  useEffect(() => {
    translateRef.current = translate;
  }, [translate]);

  useEffect(() => {
    originRef.current = origin;
  }, [origin]);

  useEffect(() => {
    isDraggingRef.current = isDragging;
  }, [isDragging]);

  useEffect(() => {
    isPinchingRef.current = isPinching;
  }, [isPinching]);

  useEffect(() => {
    onZoomChange?.(isZoomed);
  }, [isZoomed, onZoomChange]);

  useEffect(() => {
    return () => {
      stopInertia();
    };
  }, [stopInertia]);

  const clampTranslate = useCallback(
    (nextTranslate: Point, targetScale: number): Point => {
      if (targetScale <= 1.001 || !containerRef.current) {
        return { x: 0, y: 0 };
      }

      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return { x: 0, y: 0 };
      }

      const ox = originRef.current.x / 100;
      const oy = originRef.current.y / 100;

      const minX = -rect.width * (targetScale - 1) * (1 - ox);
      const maxX = rect.width * (targetScale - 1) * ox;
      const minY = -rect.height * (targetScale - 1) * (1 - oy);
      const maxY = rect.height * (targetScale - 1) * oy;

      return {
        x: clamp(nextTranslate.x, minX, maxX),
        y: clamp(nextTranslate.y, minY, maxY),
      };
    },
    []
  );

  const resetZoom = useCallback(() => {
    stopInertia();
    scaleRef.current = 1;
    translateRef.current = { x: 0, y: 0 };
    originRef.current = { x: 50, y: 50 };
    setScale(1);
    setTranslate({ x: 0, y: 0 });
    setOrigin({ x: 50, y: 50 });
    setIsDragging(false);
    setIsPinching(false);
    pinchStartDistanceRef.current = null;
    hadMultiTouchRef.current = false;
  }, [stopInertia]);

  useEffect(() => {
    resetZoom();
  }, [resetKey, resetZoom]);

  const getOriginPercent = (clientX: number, clientY: number): Point | null => {
    if (!containerRef.current) return null;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    return {
      x: clamp(((clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((clientY - rect.top) / rect.height) * 100, 0, 100),
    };
  };

  const applyScaleAroundPoint = useCallback(
    (targetScale: number, clientX: number, clientY: number) => {
      const clampedScale = clamp(Number(targetScale.toFixed(3)), 1, safeMaxScale);
      if (clampedScale <= 1.005) {
        stopInertia();
        scaleRef.current = 1;
        translateRef.current = { x: 0, y: 0 };
        originRef.current = { x: 50, y: 50 };
        setScale(1);
        setTranslate({ x: 0, y: 0 });
        setOrigin({ x: 50, y: 50 });
        return;
      }

      const nextOrigin = getOriginPercent(clientX, clientY);
      if (!nextOrigin || !containerRef.current) {
        scaleRef.current = clampedScale;
        setScale(clampedScale);
        return;
      }

      const rect = containerRef.current.getBoundingClientRect();
      const prevScale = scaleRef.current;
      const prevTranslate = translateRef.current;
      const prevOrigin = originRef.current;

      const px = clientX - rect.left;
      const py = clientY - rect.top;

      const o1x = (prevOrigin.x / 100) * rect.width;
      const o1y = (prevOrigin.y / 100) * rect.height;

      const o2x = (nextOrigin.x / 100) * rect.width;
      const o2y = (nextOrigin.y / 100) * rect.height;

      const ux = (px - o2x - prevTranslate.x + (o2x - o1x) * prevScale) / prevScale;
      const uy = (py - o2y - prevTranslate.y + (o2y - o1y) * prevScale) / prevScale;

      const rawTranslate = {
        x: px - o2x - ux * clampedScale,
        y: py - o2y - uy * clampedScale,
      };

      const nextTranslate = clampTranslate(rawTranslate, clampedScale);
      originRef.current = nextOrigin;
      scaleRef.current = clampedScale;
      translateRef.current = nextTranslate;

      setOrigin(nextOrigin);
      setScale(clampedScale);
      setTranslate(nextTranslate);
    },
    [clampTranslate, safeMaxScale, stopInertia]
  );

  const toggleZoomAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const now = Date.now();
      if (now - lastToggleTimeRef.current < 320) {
        return;
      }
      lastToggleTimeRef.current = now;

      stopInertia();
      setIsDragging(false);
      isDraggingRef.current = false;

      if (scaleRef.current > 1.04) {
        scaleRef.current = 1;
        translateRef.current = { x: 0, y: 0 };
        originRef.current = { x: 50, y: 50 };
        setScale(1);
        setTranslate({ x: 0, y: 0 });
        setOrigin({ x: 50, y: 50 });
        return;
      }

      const nextOrigin = getOriginPercent(clientX, clientY) ?? { x: 50, y: 50 };
      originRef.current = nextOrigin;
      scaleRef.current = safeZoomScale;
      translateRef.current = { x: 0, y: 0 };

      setOrigin(nextOrigin);
      setScale(safeZoomScale);
      setTranslate({ x: 0, y: 0 });
    },
    [safeZoomScale, stopInertia]
  );

  const startInertia = useCallback(() => {
    stopInertia();
    let vx = velocityRef.current.x;
    let vy = velocityRef.current.y;

    if (Math.hypot(vx, vy) < 0.15) return;

    const step = () => {
      vx *= 0.9;
      vy *= 0.9;

      if (Math.hypot(vx, vy) < 0.08) {
        inertiaRafRef.current = null;
        return;
      }

      const next = clampTranslate(
        {
          x: translateRef.current.x + vx * 16,
          y: translateRef.current.y + vy * 16,
        },
        scaleRef.current
      );

      translateRef.current = next;
      setTranslate(next);
      inertiaRafRef.current = requestAnimationFrame(step);
    };

    inertiaRafRef.current = requestAnimationFrame(step);
  }, [clampTranslate, stopInertia]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onNativeWheel = (e: globalThis.WheelEvent) => {
      const currentlyZoomed = scaleRef.current > 1.01;
      if (e.ctrlKey || e.metaKey || currentlyZoomed) {
        e.preventDefault();
        e.stopPropagation();
        stopInertia();

        const delta = -e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016);
        const nextScale = scaleRef.current * Math.exp(delta * 1.4);
        applyScaleAroundPoint(nextScale, e.clientX, e.clientY);
      }
    };

    const onNativeTouchMove = (e: globalThis.TouchEvent) => {
      if (e.touches.length >= 2 || scaleRef.current > 1.01) {
        e.preventDefault();
      }
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    el.addEventListener('touchmove', onNativeTouchMove, { passive: false });

    return () => {
      el.removeEventListener('wheel', onNativeWheel);
      el.removeEventListener('touchmove', onNativeTouchMove);
    };
  }, [applyScaleAroundPoint, stopInertia]);

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || scaleRef.current > 1.01) {
      event.stopPropagation();
    }
  };

  const handleDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    suppressNextClickRef.current = true;
    toggleZoomAtPoint(event.clientX, event.clientY);
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressNextClickRef.current = false;
    }
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0 || scaleRef.current <= 1.01) return;
    event.stopPropagation();
    stopInertia();
    setIsDragging(true);
    dragStartRef.current = { x: event.clientX, y: event.clientY };
    translateStartRef.current = { ...translateRef.current };
    lastMoveTimeRef.current = performance.now();
    velocityRef.current = { x: 0, y: 0 };
  };

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || scaleRef.current <= 1.01) return;
    event.stopPropagation();

    const now = performance.now();
    const dt = Math.max(now - lastMoveTimeRef.current, 1);
    const dx = event.clientX - dragStartRef.current.x;
    const dy = event.clientY - dragStartRef.current.y;

    const next = clampTranslate(
      {
        x: translateStartRef.current.x + dx,
        y: translateStartRef.current.y + dy,
      },
      scaleRef.current
    );

    velocityRef.current = {
      x: (next.x - translateRef.current.x) / dt,
      y: (next.y - translateRef.current.y) / dt,
    };
    lastMoveTimeRef.current = now;
    translateRef.current = next;
    setTranslate(next);
  };

  const handleMouseUpOrLeave = () => {
    if (isDraggingRef.current) {
      setIsDragging(false);
      startInertia();
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    stopInertia();

    if (event.touches.length >= 2) {
      event.stopPropagation();
      hadMultiTouchRef.current = true;
      setIsDragging(false);
      setIsPinching(true);

      const dist = getTouchDistance(event.touches);
      const mid = getTouchMidpoint(event.touches);

      pinchStartDistanceRef.current = dist > 0 ? dist : null;
      pinchStartScaleRef.current = scaleRef.current;
      pinchStartMidpointRef.current = mid;
      pinchStartTranslateRef.current = { ...translateRef.current };

      if (scaleRef.current <= 1.01) {
        const nextOrigin = getOriginPercent(mid.x, mid.y);
        if (nextOrigin) {
          originRef.current = nextOrigin;
          setOrigin(nextOrigin);
        }
      }
      return;
    }

    if (event.touches.length === 1) {
      if (hadMultiTouchRef.current) {
        return;
      }

      const touch = event.touches[0];
      const now = Date.now();
      const prevTapTime = lastTapTimeRef.current;
      const prevTapPoint = lastTapPointRef.current;
      const deltaTap = now - prevTapTime;
      const tapDistance = Math.hypot(
        touch.clientX - prevTapPoint.x,
        touch.clientY - prevTapPoint.y
      );

      if (deltaTap > 0 && deltaTap < 280 && tapDistance < 36) {
        event.stopPropagation();
        lastTapTimeRef.current = 0;
        suppressNextClickRef.current = true;
        toggleZoomAtPoint(touch.clientX, touch.clientY);
        return;
      }

      lastTapTimeRef.current = now;
      lastTapPointRef.current = { x: touch.clientX, y: touch.clientY };

      if (scaleRef.current > 1.01) {
        event.stopPropagation();
        setIsDragging(true);
        dragStartRef.current = { x: touch.clientX, y: touch.clientY };
        translateStartRef.current = { ...translateRef.current };
        lastMoveTimeRef.current = performance.now();
        velocityRef.current = { x: 0, y: 0 };
      }
    }
  };

  const handleTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length >= 2 && pinchStartDistanceRef.current) {
      event.stopPropagation();
      const currentDistance = getTouchDistance(event.touches);
      if (currentDistance > 0) {
        const ratio = currentDistance / pinchStartDistanceRef.current;
        const nextScale = clamp(
          Number((pinchStartScaleRef.current * ratio).toFixed(3)),
          1,
          safeMaxScale
        );
        const midpoint = getTouchMidpoint(event.touches);
        const midDx = midpoint.x - pinchStartMidpointRef.current.x;
        const midDy = midpoint.y - pinchStartMidpointRef.current.y;

        scaleRef.current = nextScale;
        setScale(nextScale);
        if (nextScale <= 1.005) {
          translateRef.current = { x: 0, y: 0 };
          setTranslate({ x: 0, y: 0 });
        } else {
          const nextTranslate = clampTranslate(
            {
              x: pinchStartTranslateRef.current.x + midDx,
              y: pinchStartTranslateRef.current.y + midDy,
            },
            nextScale
          );
          translateRef.current = nextTranslate;
          setTranslate(nextTranslate);
        }
      }
      return;
    }

    if (
      event.touches.length === 1 &&
      isDraggingRef.current &&
      !isPinchingRef.current &&
      scaleRef.current > 1.01
    ) {
      event.stopPropagation();
      const touch = event.touches[0];
      const now = performance.now();
      const dt = Math.max(now - lastMoveTimeRef.current, 1);
      const dx = touch.clientX - dragStartRef.current.x;
      const dy = touch.clientY - dragStartRef.current.y;

      const next = clampTranslate(
        {
          x: translateStartRef.current.x + dx,
          y: translateStartRef.current.y + dy,
        },
        scaleRef.current
      );

      velocityRef.current = {
        x: (next.x - translateRef.current.x) / dt,
        y: (next.y - translateRef.current.y) / dt,
      };
      lastMoveTimeRef.current = now;
      translateRef.current = next;
      setTranslate(next);
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length < 2) {
      pinchStartDistanceRef.current = null;
      if (isPinchingRef.current) {
        setIsPinching(false);
        if (scaleRef.current <= 1.03) {
          scaleRef.current = 1;
          translateRef.current = { x: 0, y: 0 };
          originRef.current = { x: 50, y: 50 };
          setScale(1);
          setTranslate({ x: 0, y: 0 });
          setOrigin({ x: 50, y: 50 });
        } else {
          translateStartRef.current = { ...translateRef.current };
        }
      }
    }

    if (event.touches.length === 0) {
      hadMultiTouchRef.current = false;
      if (isDraggingRef.current) {
        event.stopPropagation();
        setIsDragging(false);
        startInertia();
      }
    }
  };

  const cursorValue = isZoomed
    ? isDragging
      ? 'grabbing'
      : 'grab'
    : 'zoom-in';

  const shouldAnimate = !isDragging && !isPinching;

  return (
    <div
      ref={containerRef}
      onClickCapture={handleClickCapture}
      onDoubleClick={handleDoubleClick}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        cursor: cursorValue,
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        touchAction: isZoomed ? 'none' : 'pan-y pinch-zoom',
      }}
    >
      <div
        style={{
          width: '100%',
          transform: `translate3d(${translate.x}px, ${translate.y}px, 0) scale(${scale})`,
          transformOrigin: `${origin.x}% ${origin.y}%`,
          transition: shouldAnimate
            ? 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
}
