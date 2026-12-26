import React, { useEffect, useState } from 'react';
import { CloseIcon } from '@/components/icons';
import { OfficialNotice } from './types';

interface Props {
  notice: OfficialNotice | null;
  onClose: () => void;
  onAcknowledge?: (noticeId: string) => Promise<void>;
  canAcknowledge?: boolean;
  initialAcknowledged?: boolean;
}

const PRINT_AREA_ID = 'official-notice-print-area';
const PRINT_STYLE_ID = 'official-notice-print-style';
const HEADER_OFFSET = 70;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const OfficialNoticeModal: React.FC<Props> = ({
  notice,
  onClose,
  onAcknowledge,
  canAcknowledge = false,
  initialAcknowledged = false,
}) => {
  const [acknowledging, setAcknowledging] = useState(false);
  const [acknowledged, setAcknowledged] = useState(initialAcknowledged);
  const [hideAckButton, setHideAckButton] = useState(initialAcknowledged);
  const [ackError, setAckError] = useState<string | null>(null);

  useEffect(() => {
    setAcknowledging(false);
    setAcknowledged(initialAcknowledged);
    setHideAckButton(initialAcknowledged);
    setAckError(null);
  }, [notice?.id, initialAcknowledged]);

  useEffect(() => {
    if (!acknowledged || hideAckButton) return;
    const timer = window.setTimeout(() => {
      setHideAckButton(true);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [acknowledged, hideAckButton]);

  useEffect(() => {
    if (!notice) return;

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
      @keyframes noticeAckDots {
        0%, 20% { opacity: 0.25; }
        50% { opacity: 1; }
        100% { opacity: 0.25; }
      }
      .notice-ack-dot {
        display: inline-block;
        animation: noticeAckDots 1.1s infinite ease-in-out;
      }
      .notice-ack-dot:nth-child(2) {
        animation-delay: 0.2s;
      }
      .notice-ack-dot:nth-child(3) {
        animation-delay: 0.4s;
      }
    `;
    document.head.appendChild(styleEl);

    return () => {
      styleEl.remove();
      document.getElementById(PRINT_AREA_ID)?.remove();
    };
  }, [notice]);

  if (!notice) return null;

  const lh = notice.letterhead;
  const formattedDate = new Date(notice.effective_from).toLocaleDateString(
    'en-CA'
  );

  const buildNoticeMarkup = () => {
    const orgName = escapeHtml(lh?.org_name || 'OFFICIAL NOTICE');
    const dept = lh?.department_name
      ? `<div style="font-size:12px;font-weight:600;color:#374151;">${escapeHtml(lh.department_name)}</div>`
      : '';
    const addr = lh?.address_line
      ? `<div style="font-size:11px;color:#6b7280;margin-top:2px;">${escapeHtml(lh.address_line)}</div>`
      : '';
    const designation = notice.issuer_designation
      ? `<div style="font-size:11.5px;color:#4b5563;">${escapeHtml(notice.issuer_designation)}</div>`
      : '';

    return `
      <div style="font-family:'Inter','Noto Sans Bengali',sans-serif;color:#111827;background:#ffffff;max-width:820px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #111827;padding-bottom:14px;gap:16px;">
          <div>
            <div style="font-size:18px;font-weight:800;letter-spacing:0.4px;">${orgName}</div>
            ${dept}
            ${addr}
          </div>
          <div style="text-align:right;font-size:11px;color:#374151;line-height:1.5;">
            <div><strong>Memo:</strong> ${escapeHtml(notice.memo_no)}</div>
            <div><strong>Date:</strong> ${escapeHtml(formattedDate)}</div>
            <div><strong>Status:</strong> ${escapeHtml(notice.status)}</div>
          </div>
        </div>
        <div style="margin-top:20px;">
          <div style="font-size:15px;font-weight:700;margin-bottom:8px;overflow-wrap:anywhere;">Subject: ${escapeHtml(notice.subject)}</div>
          <div style="white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font-size:13.5px;line-height:1.7;color:#1f2937;margin-top:10px;">${escapeHtml(notice.body_markdown)}</div>
        </div>
        <div style="margin-top:36px;padding-top:14px;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:flex-end;gap:12px;">
          <div>
            <div style="font-size:13px;font-weight:700;">${escapeHtml(notice.issuer_name)}</div>
            ${designation}
          </div>
        </div>
      </div>
    `;
  };

  const handlePrintClean = () => {
    const previousTitle = document.title;
    document.getElementById(PRINT_AREA_ID)?.remove();

    const printArea = document.createElement('div');
    printArea.id = PRINT_AREA_ID;
    printArea.innerHTML = buildNoticeMarkup();
    document.body.appendChild(printArea);

    document.title = notice.memo_no || 'Notice';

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

  const handleAcknowledgeClick = async () => {
    if (!onAcknowledge || acknowledging || acknowledged) return;
    setAckError(null);
    setAcknowledging(true);
    try {
      await onAcknowledge(notice.id);
      setAcknowledged(true);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to acknowledge notice';
      setAckError(message);
    } finally {
      setAcknowledging(false);
    }
  };

  const showAckSlot =
    canAcknowledge && Boolean(onAcknowledge) && notice.status === 'PUBLISHED';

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
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: `${HEADER_OFFSET + 16}px 20px 100px`,
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '820px',
            margin: '0 auto',
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              borderBottom: '2px solid #111827',
              paddingBottom: '14px',
              gap: '12px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '0.4px' }}>
                {lh?.org_name || 'OFFICIAL NOTICE'}
              </div>
              {lh?.department_name && (
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#374151' }}>
                  {lh.department_name}
                </div>
              )}
              {lh?.address_line && (
                <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>
                  {lh.address_line}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'right', fontSize: '11px', color: '#374151', flexShrink: 0 }}>
              <div><strong>Memo:</strong> {notice.memo_no}</div>
              <div><strong>Date:</strong> {formattedDate}</div>
              <div><strong>Status:</strong> {notice.status}</div>
            </div>
          </div>

          <div style={{ marginTop: '20px', minWidth: 0 }}>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 700,
                marginBottom: '6px',
                overflowWrap: 'anywhere',
              }}
            >
              Subject: {notice.subject}
            </div>
            <div
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                wordBreak: 'break-word',
                fontSize: '13.5px',
                lineHeight: 1.7,
                color: '#1f2937',
                marginTop: '10px',
              }}
            >
              {notice.body_markdown}
            </div>
          </div>

          <div
            style={{
              marginTop: '36px',
              paddingTop: '14px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: '13px', fontWeight: 700 }}>{notice.issuer_name}</div>
              {notice.issuer_designation && (
                <div style={{ fontSize: '11.5px', color: '#4b5563' }}>
                  {notice.issuer_designation}
                </div>
              )}
            </div>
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
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: '8px',
        }}
      >
        {ackError && (
          <div
            style={{
              width: '100%',
              maxWidth: '820px',
              margin: '0 auto',
              fontSize: '12px',
              fontWeight: 600,
              color: '#EF4444',
              textAlign: 'right',
            }}
          >
            {ackError}
          </div>
        )}

        <div
          style={{
            width: '100%',
            maxWidth: '820px',
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          {showAckSlot && !hideAckButton && (
            <button
              type="button"
              disabled={acknowledging || acknowledged}
              onClick={handleAcknowledgeClick}
              aria-label="Acknowledge"
              style={{
                width: '104px',
                height: '34px',
                borderRadius: '8px',
                border: 'none',
                background: '#111827',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                cursor: acknowledging || acknowledged ? 'default' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: acknowledged ? 0 : acknowledging ? 0.85 : 1,
                transform: acknowledged ? 'scale(0.96)' : 'scale(1)',
                transition: 'opacity 0.3s ease, transform 0.3s ease',
                pointerEvents: acknowledging || acknowledged ? 'none' : 'auto',
                flexShrink: 0,
              }}
            >
              {acknowledging ? (
                <span aria-hidden="true" style={{ letterSpacing: '2px' }}>
                  <span className="notice-ack-dot">.</span>
                  <span className="notice-ack-dot">.</span>
                  <span className="notice-ack-dot">.</span>
                </span>
              ) : (
                'Acknowledge'
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handlePrintClean}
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
    </div>
  );
};
