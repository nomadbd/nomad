import React, { useEffect, useRef } from 'react';
import { CloseIcon } from '@/components/icons';
import { BrandQrCode } from '@/components/ui/BrandQrCode';

interface QrPreviewModalProps {
  open: boolean;
  value: string;
  title: string;
  sku: string;
  fileName?: string;
  onClose: () => void;
}

const HEADER_OFFSET = 70;
const PRINT_AREA_ID = 'qr-authenticity-print-area';
const PRINT_STYLE_ID = 'qr-authenticity-print-style';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const QrPreviewModal: React.FC<QrPreviewModalProps> = ({
  open,
  value,
  title,
  sku,
  fileName = 'authenticity-qr.svg',
  onClose,
}) => {
  const modalBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const styleEl = document.createElement('style');
    styleEl.id = PRINT_STYLE_ID;
    styleEl.textContent = `
      @media print {
        @page {
          margin: 0;
          size: auto;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: #ffffff !important;
          color: #111827 !important;
          overflow: visible !important;
          height: auto !important;
        }
        body > *:not(#${PRINT_AREA_ID}):not(#${PRINT_STYLE_ID}) {
          display: none !important;
        }
        #${PRINT_AREA_ID} {
          display: block !important;
          position: static !important;
          width: 100% !important;
          padding: 20mm !important;
          box-sizing: border-box !important;
          background: #ffffff !important;
          color: #111827 !important;
        }
      }
      @media screen {
        #${PRINT_AREA_ID} {
          display: none !important;
        }
      }
    `;
    document.head.appendChild(styleEl);

    return () => {
      styleEl.remove();
      document.getElementById(PRINT_AREA_ID)?.remove();
    };
  }, [open]);

  if (!open || !value) return null;

  const getSvgMarkup = (): string | null => {
    const svgEl = modalBoxRef.current?.querySelector('svg');
    if (!svgEl) return null;
    const serializer = new XMLSerializer();
    return serializer.serializeToString(svgEl);
  };

  const handleDownloadSvg = () => {
    const source = getSvgMarkup();
    if (!source) return;
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    const svgMarkup = getSvgMarkup();
    if (!svgMarkup) return;

    const previousTitle = document.title;
    document.getElementById(PRINT_AREA_ID)?.remove();

    const printArea = document.createElement('div');
    printArea.id = PRINT_AREA_ID;
    printArea.innerHTML = `
      <div style="font-family:'Inter','Noto Sans Bengali',sans-serif;color:#111827;background:#ffffff;max-width:640px;margin:0 auto;text-align:center;">
        <div style="font-size:18px;font-weight:800;letter-spacing:0.4px;">AUTHENTICITY QR</div>
        <div style="font-size:13px;font-weight:600;margin-top:6px;">${escapeHtml(title)}</div>
        <div style="font-size:12px;font-family:monospace;color:#374151;margin-top:4px;">${escapeHtml(sku)}</div>
        <div style="margin:24px auto;display:inline-flex;padding:12px;border:1px solid #e5e7eb;background:#ffffff;">
          ${svgMarkup}
        </div>
        <div style="font-size:11px;color:#4b5563;word-break:break-all;">${escapeHtml(value)}</div>
      </div>
    `;
    document.body.appendChild(printArea);
    document.title = sku || 'QR Code';

    const cleanup = () => {
      document.title = previousTitle;
      printArea.remove();
      window.removeEventListener('afterprint', cleanup);
    };

    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
        setTimeout(cleanup, 1500);
      }, 100);
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 10050,
        backgroundColor: '#ffffff',
        color: '#111827',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        ref={modalBoxRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: `${HEADER_OFFSET + 16}px 20px 100px`,
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '420px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '14px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.6px', color: '#374151' }}>
            AUTHENTICITY QR
          </div>
          <div style={{ fontSize: '16px', fontWeight: 800, color: '#111827' }}>{title}</div>
          <div style={{ fontSize: '12px', fontFamily: 'monospace', color: '#4b5563' }}>{sku}</div>

          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              border: '1px solid #e5e7eb',
              backgroundColor: '#ffffff',
            }}
          >
            <BrandQrCode
              value={value}
              size={240}
              quietZone={4}
              color="#000000"
              backgroundColor="#ffffff"
              label={`QR for ${sku}`}
              fileName={fileName}
              showDownload={false}
            />
          </div>

          <div
            style={{
              fontSize: '11px',
              fontFamily: 'monospace',
              color: '#6b7280',
              wordBreak: 'break-all',
              maxWidth: '100%',
            }}
          >
            {value}
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'sticky',
          bottom: 0,
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#ffffff',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <button
          type="button"
          onClick={handleDownloadSvg}
          style={{
            height: '34px',
            padding: '0 12px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            background: '#ffffff',
            color: '#111827',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          SVG
        </button>
        <button
          type="button"
          onClick={handlePrint}
          style={{
            height: '34px',
            padding: '0 14px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            background: '#f9fafb',
            color: '#111827',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          Print
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            height: '34px',
            padding: '0 12px',
            borderRadius: '8px',
            border: '1px solid #111827',
            background: '#111827',
            color: '#ffffff',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            flexShrink: 0,
          }}
        >
          <CloseIcon style={{ width: 13, height: 13 }} />
          <span>Close</span>
        </button>
      </div>
    </div>
  );
};
