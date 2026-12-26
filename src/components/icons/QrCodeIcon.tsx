import React, { useMemo } from 'react';
import { generateQrMatrix } from '@/utils/qrMatrix';

export interface QrCodeIconProps {
  value: string;
  size?: number;
  quietZone?: number;
  color?: string;
  backgroundColor?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}

export const QrCodeIcon: React.FC<QrCodeIconProps> = ({
  value,
  size = 84,
  quietZone = 2,
  color = '#ffffff',
  backgroundColor = '#080808',
  className,
  style,
  ariaLabel = 'QR Code',
  svgRef,
}) => {
  const qr = useMemo(() => generateQrMatrix(value), [value]);
  const total = qr.size + quietZone * 2;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={ariaLabel}
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className={className}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        display: 'block',
        ...style,
      }}
    >
      <rect width={total} height={total} fill={backgroundColor} />
      {qr.modules.map((row, r) =>
        row.map((cell, c) =>
          cell ? (
            <rect
              key={`${r}-${c}`}
              x={c + quietZone}
              y={r + quietZone}
              width={1}
              height={1}
              fill={color}
            />
          ) : null
        )
      )}
    </svg>
  );
};
