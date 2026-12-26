import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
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
const BAR_HEIGHT = 60;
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
  const qrAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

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
          color: #0f172a !important;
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
          color: #0f172a !important;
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
      document.documentElement.style.overflow = prevOverflow;
      document.body.style.overflow = prevBodyOverflow;
      styleEl.remove();
      document.getElementById(PRINT_AREA_ID)?.remove();
    };
  }, [open]);

  if (!open || !value || typeof document === 'undefined') return null;

  const printDate = getCurrentDateString();

  const handlePrint = () => {
    const svgEl = qrAreaRef.current?.querySelector('svg');
    if (!svgEl) return;

    const svgMarkup = new XMLSerializer().serializeToString(svgEl);
    const previousTitle = document.title;
    document.getElementById(PRINT_AREA_ID)?.remove();

    const metaLines = [
      sku ? `<div style="font-size:12px;font-family:monospace;font-weight:700;letter-spacing:1.6px;color:#0f172a;">${escapeHtml(sku)}</div>` : '',
      title ? `<div style="font-size:13px;font-weight:600;color:#334155;">${escapeHtml(title)}</div>` : '',
      category ? `<div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:0.8px;">${escapeHtml(category)}</div>` : '',
      price !== undefined && price !== null && price !== ''
        ? `<div style="font-size:12px;font-weight:700;color:#0f172a;">৳${escapeHtml(String(price))}</div>`
        : '',
    ]
      .filter(Boolean)
      .join('');

    const printArea = document.createElement('div');
    printArea.id = PRINT_AREA_ID;
    printArea.innerHTML = `
      <div style="font-family:'Inter','Noto Sans Bengali',sans-serif;color:#0f172a;background:#ffffff;max-width:680px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-bottom:1.5px solid #0f172a;padding-bottom:12px;">
          <div style="font-size:22px;font-weight:900;letter-spacing:2.8px;text-transform:uppercase;color:#0f172a;">${escapeHtml(brandName)}</div>
          <div style="font-size:11px;font-family:monospace;color:#475569;white-space:nowrap;flex-shrink:0;">${escapeHtml(printDate)}</div>
        </div>
        <div style="margin-top:14px;display:flex;flex-direction:column;gap:4px;">
          ${metaLines}
        </div>
        <div style="margin-top:28px;display:flex;justify-content:center;">
          ${svgMarkup}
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

  return createPortal(
    <>
      <div
        style={{
          position: 'fixed',
          top: `${HEADER_OFFSET}px`,
          left: 0,
          right: 0,
          bottom: `${BAR_HEIGHT}px`,
          zIndex: 10050,
          backgroundColor: '#ffffff',
          color: '#0f172a',
          overflowY: 'auto',
          overflowX: 'hidden',
          WebkitOverflowScrolling: 'touch',
          padding: '22px 20px 28px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '460px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '26px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              width: '100%',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                gap: '12px',
                borderBottom: '1.5px solid #0f172a',
                paddingBottom: '10px',
              }}
            >
              <span
                style={{
                  fontSize: '22px',
                  fontWeight: 900,
                  letterSpacing: '2.8px',
                  textTransform: 'uppercase',
                  color: '#0f172a',
                  lineHeight: 1.05,
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {brandName}
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  color: '#475569',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {printDate}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
              <span
                style={{
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  letterSpacing: '1.6px',
                  color: '#0f172a',
                  overflowWrap: 'anywhere',
                }}
              >
                {sku}
              </span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#334155',
                  overflowWrap: 'anywhere',
                }}
              >
                {title}
              </span>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '11px',
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  marginTop: '2px',
                }}
              >
                {category && <span>{category}</span>}
                {price !== undefined && price !== null && price !== '' && (
                  <span style={{ color: '#0f172a', fontWeight: 700 }}>৳{price}</span>
                )}
              </div>
            </div>
          </div>

          <div
            ref={qrAreaRef}
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              width: '100%',
              paddingTop: '4px',
            }}
          >
            <BrandQrCode
              value={value}
              size={256}
              quietZone={4}
              color="#000000"
              backgroundColor="#ffffff"
              label={`QR for ${sku}`}
              fileName={fileName}
              showDownload={false}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: `${BAR_HEIGHT}px`,
          zIndex: 10060,
          borderTop: '1px solid #e2e8f0',
          backgroundColor: '#ffffff',
          padding: '0 20px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '8px',
          boxSizing: 'border-box',
        }}
      >
        <button
          type="button"
          onClick={handlePrint}
          style={{
            height: '36px',
            padding: '0 16px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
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
            height: '36px',
            padding: '0 14px',
            borderRadius: '8px',
            border: '1px solid #0f172a',
            background: '#0f172a',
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
    </>,
    document.body
  );
};
