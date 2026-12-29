import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '@/components/icons';
import { BrandQrCode } from '@/components/ui/BrandQrCode';
import { formatLuxurySku } from '@/utils/skuFormat';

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

const BAR_HEIGHT = 60;
const MODAL_BACKDROP_Z = 10040;
const MODAL_BODY_Z = 10050;
const MODAL_BAR_Z = 10060;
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

function resolveHeaderOffset(): number {
  if (typeof document === 'undefined') return 60;
  const headerEl = document.querySelector('header');
  if (!headerEl) return 60;
  const rect = headerEl.getBoundingClientRect();
  if (rect.height > 0 && rect.bottom >= 0) {
    return Math.round(rect.bottom);
  }
  return 60;
}

export const QrPreviewModal: React.FC<QrPreviewModalProps> = ({
  open,
  value,
  sku,
  fileName = 'authenticity-qr.svg',
  onClose,
}) => {
  const qrAreaRef = useRef<HTMLDivElement | null>(null);
  const [headerOffset, setHeaderOffset] = React.useState<number>(() => resolveHeaderOffset());
  const safeValue = (value || '').trim();

  useEffect(() => {
    if (!open) return;

    const updateOffset = () => {
      setHeaderOffset(resolveHeaderOffset());
    };

    updateOffset();
    window.addEventListener('resize', updateOffset);
    window.addEventListener('orientationchange', updateOffset);

    const headerEl = document.querySelector('header');
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && headerEl
        ? new ResizeObserver(updateOffset)
        : null;
    if (resizeObserver && headerEl) {
      resizeObserver.observe(headerEl);
    }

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
      window.removeEventListener('resize', updateOffset);
      window.removeEventListener('orientationchange', updateOffset);
      resizeObserver?.disconnect();
      document.documentElement.style.overflow = prevOverflow;
      document.body.style.overflow = prevBodyOverflow;
      styleEl.remove();
      document.getElementById(PRINT_AREA_ID)?.remove();
    };
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const printDate = getCurrentDateString();
  const displaySku = formatLuxurySku(sku) || 'NO-SKU';

  const handlePrint = () => {
    const svgEl = qrAreaRef.current?.querySelector('svg');
    if (!svgEl || !safeValue) return;

    const svgMarkup = new XMLSerializer().serializeToString(svgEl);
    const previousTitle = document.title;
    document.getElementById(PRINT_AREA_ID)?.remove();

    const printArea = document.createElement('div');
    printArea.id = PRINT_AREA_ID;
    printArea.innerHTML = `
      <div style="font-family:'Inter','Noto Sans Bengali',sans-serif;color:#0f172a;background:#ffffff;max-width:680px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-bottom:1.5px solid #0f172a;padding-bottom:10px;">
          <div style="font-size:13px;font-family:monospace;font-weight:700;letter-spacing:1.4px;color:#0f172a;overflow-wrap:anywhere;">${escapeHtml(displaySku)}</div>
          <div style="font-size:12px;font-family:monospace;color:#0f172a;white-space:nowrap;flex-shrink:0;">${escapeHtml(printDate)}</div>
        </div>
        <div style="margin-top:32px;display:flex;justify-content:center;align-items:center;">
          ${svgMarkup}
        </div>
      </div>
    `;
    document.body.appendChild(printArea);
    document.title = displaySku;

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
        onClick={onClose}
        style={{
          position: 'fixed',
          top: `${headerOffset}px`,
          left: 0,
          right: 0,
          bottom: `${BAR_HEIGHT}px`,
          zIndex: MODAL_BACKDROP_Z,
          backgroundColor: 'rgba(3, 3, 3, 0.72)',
          backdropFilter: 'blur(4px)',
        }}
      />

      <div
        style={{
          position: 'fixed',
          top: `${headerOffset}px`,
          left: 0,
          right: 0,
          bottom: `${BAR_HEIGHT}px`,
          zIndex: MODAL_BODY_Z,
          backgroundColor: '#ffffff',
          color: '#0f172a',
          overflowY: 'auto',
          overflowX: 'hidden',
          WebkitOverflowScrolling: 'touch',
          padding: '8px 20px 28px',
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
            gap: '24px',
            boxSizing: 'border-box',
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
                fontSize: '13px',
                fontFamily: 'monospace',
                fontWeight: 700,
                letterSpacing: '1.4px',
                color: '#0f172a',
                minWidth: 0,
                overflowWrap: 'anywhere',
              }}
            >
              {displaySku}
            </span>
            <span
              style={{
                fontSize: '12px',
                fontFamily: 'monospace',
                color: '#0f172a',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {printDate}
            </span>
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
              value={safeValue}
              size={256}
              quietZone={4}
              color="#000000"
              backgroundColor="#ffffff"
              label={`QR for ${displaySku}`}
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
          zIndex: MODAL_BAR_Z,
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
          disabled={!safeValue}
          style={{
            height: '36px',
            padding: '0 16px',
            borderRadius: '8px',
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#0f172a',
            fontSize: '12px',
            fontWeight: 600,
            cursor: safeValue ? 'pointer' : 'not-allowed',
            opacity: safeValue ? 1 : 0.5,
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
