import React, { useEffect, useRef } from 'react';
import { CloseIcon } from '@/components/icons';
import { BrandQrCode } from '@/components/ui/BrandQrCode';

interface QrPreviewModalProps {
  open: boolean;
  value: string;
  title: string;
  sku: string;
  brandName?: string;
  price?: string | number;
  category?: string;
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

function getCurrentDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const QrPreviewModal: React.FC<QrPreviewModalProps> = ({
  open,
  value,
  title,
  sku,
  brandName = 'NOMAD',
  price,
  category,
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
          padding: 18mm 16mm !important;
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

  const printDate = getCurrentDateString();

  const handlePrint = () => {
    const svgEl = modalBoxRef.current?.querySelector('svg');
    if (!svgEl) return;

    const svgMarkup = new XMLSerializer().serializeToString(svgEl);
    const previousTitle = document.title;
    document.getElementById(PRINT_AREA_ID)?.remove();

    const metaLines = [
      title ? `<div style="font-size:13px;font-weight:600;color:#111827;">${escapeHtml(title)}</div>` : '',
      category ? `<div style="font-size:11px;color:#4b5563;text-transform:uppercase;letter-spacing:0.6px;">${escapeHtml(category)}</div>` : '',
      price !== undefined && price !== null && price !== ''
        ? `<div style="font-size:12px;font-weight:600;color:#111827;">৳${escapeHtml(String(price))}</div>`
        : '',
    ]
      .filter(Boolean)
      .join('');

    const printArea = document.createElement('div');
    printArea.id = PRINT_AREA_ID;
    printArea.innerHTML = `
      <div style="font-family:'Inter','Noto Sans Bengali',sans-serif;color:#111827;background:#ffffff;max-width:680px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:1.5px solid #111827;padding-bottom:10px;">
          <div style="font-size:16px;font-weight:800;letter-spacing:2px;text-transform:uppercase;">${escapeHtml(brandName)}</div>
          <div style="font-size:11px;font-family:monospace;color:#374151;">${escapeHtml(printDate)}</div>
        </div>
        <div style="margin-top:14px;display:flex;flex-direction:column;gap:4px;">
          <div style="font-size:11px;font-family:monospace;letter-spacing:1.4px;color:#111827;font-weight:700;">${escapeHtml(sku)}</div>
          ${metaLines}
        </div>
        <div style="margin-top:28px;display:flex;justify-content:center;">
          <div style="padding:12px;border:1px solid #e5e7eb;background:#ffffff;">
            ${svgMarkup}
          </div>
        </div>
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
        top: `${HEADER_OFFSET}px`,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: `calc(100dvh - ${HEADER_OFFSET}px)`,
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
          minHeight: 0,
          overflowY: 'auto',
          padding: '20px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '440px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '10px',
            }}
          >
            <span
              style={{
                fontSize: '15px',
                fontWeight: 800,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                color: '#111827',
              }}
            >
              {brandName}
            </span>
            <span
              style={{
                fontSize: '11px',
                fontFamily: 'monospace',
                color: '#4b5563',
              }}
            >
              {printDate}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span
              style={{
                fontSize: '12px',
                fontFamily: 'monospace',
                fontWeight: 700,
                letterSpacing: '1.4px',
                color: '#111827',
              }}
            >
              {sku}
            </span>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#1f2937' }}>
              {title}
            </span>
            <div
              style={{
                display: 'flex',
                gap: '12px',
                fontSize: '11px',
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
              }}
            >
              {category && <span>{category}</span>}
              {price !== undefined && price !== null && price !== '' && (
                <span>৳{price}</span>
              )}
            </div>
          </div>
        </div>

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
      </div>

      <div
        style={{
          flexShrink: 0,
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
