import React, { useRef } from 'react';
import { QrCodeIcon } from '@/components/icons';

interface BrandQrCodeProps {
  value: string;
  size?: number;
  quietZone?: number;
  color?: string;
  backgroundColor?: string;
  label?: string;
  fileName?: string;
  showDownload?: boolean;
}

export const BrandQrCode: React.FC<BrandQrCodeProps> = ({
  value,
  size = 112,
  quietZone = 4,
  color = '#000000',
  backgroundColor = '#ffffff',
  label = 'QR Code',
  fileName = 'authenticity-qr.svg',
  showDownload = false,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
      <QrCodeIcon
        svgRef={svgRef}
        value={value}
        size={size}
        quietZone={quietZone}
        color={color}
        backgroundColor={backgroundColor}
        ariaLabel={label}
        style={{
          borderRadius: '4px',
          border: '1px solid #e5e5e5',
          backgroundColor,
        }}
      />

      {showDownload && (
        <button
          type="button"
          onClick={handleDownloadSvg}
          style={{
            background: 'transparent',
            border: '1px solid #262626',
            borderRadius: '4px',
            color: '#b8b8b8',
            fontSize: '9px',
            fontFamily: 'monospace',
            padding: '2px 6px',
            cursor: 'pointer',
            letterSpacing: '0.4px',
          }}
        >
          SVG
        </button>
      )}
    </div>
  );
};
