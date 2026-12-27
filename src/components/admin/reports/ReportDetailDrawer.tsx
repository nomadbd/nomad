import React, { useState, useEffect } from 'react';
import type { AuthenticityReport, ReportAuditEntry, ReportStatus } from './types';
import {
  REPORT_STATUS_META,
  ISSUE_CATEGORY_LABELS,
  formatAbsoluteDateTime,
  formatRelativeTime,
  buildReporterMailto,
} from './reportHelpers';

interface ReportDetailDrawerProps {
  report: AuthenticityReport | null;
  history: ReportAuditEntry[];
  loadingHistory: boolean;
  saving: boolean;
  onClose: () => void;
  onUpdateReport: (
    reportId: string,
    payload: { status: ReportStatus; admin_notes: string }
  ) => Promise<void>;
  onTrackEmailContact: (report: AuthenticityReport) => Promise<void>;
}

export const ReportDetailDrawer: React.FC<ReportDetailDrawerProps> = ({
  report,
  history,
  loadingHistory,
  saving,
  onClose,
  onUpdateReport,
  onTrackEmailContact,
}) => {
  const [status, setStatus] = useState<ReportStatus>('OPEN');
  const [notes, setNotes] = useState<string>('');
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);

  useEffect(() => {
    if (report) {
      setStatus(report.status);
      setNotes(report.admin_notes || '');
      setCopiedEmail(false);
    }
  }, [report]);

  useEffect(() => {
    if (!report) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [report]);

  if (!report) return null;

  const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
  const issueLabel =
    report.custom_issue_type?.trim() ||
    ISSUE_CATEGORY_LABELS[report.issue_category] ||
    report.issue_category;

  const mailtoHref = buildReporterMailto({
    email: report.reporter_email,
    reporterName: report.reporter_name,
    referenceCode: report.reference_code,
    sku: report.sku,
  });

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(report.reporter_email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Report ${report.reference_code}`}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(9, 9, 11, 0.82)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        justifyContent: 'flex-end',
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '500px',
          height: '100dvh',
          backgroundColor: '#09090b',
          borderLeft: '1px solid #27272a',
          padding: '22px 20px',
          overflowY: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            borderBottom: '1px solid #27272a',
            paddingBottom: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                letterSpacing: '1.8px',
                textTransform: 'uppercase',
                color: '#71717a',
              }}
            >
              ARCHIVE CASE FILE
            </span>
            <div
              style={{
                fontSize: '15px',
                fontWeight: 700,
                fontFamily: 'monospace',
                color: '#ffffff',
                letterSpacing: '0.5px',
              }}
            >
              {report.reference_code}
            </div>
            <div style={{ fontSize: '11px', color: '#a1a1aa' }}>
              <span style={{ fontFamily: 'monospace', color: '#e4e4e7' }}>{report.sku}</span>
              {' · '}
              <span style={{ color: report.custom_issue_type ? '#6ee7b7' : '#a1a1aa' }}>
                {issueLabel}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                padding: '4px 10px',
                borderRadius: '999px',
                fontSize: '10px',
                fontWeight: 700,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                backgroundColor: meta.bg,
                border: `1px solid ${meta.border}`,
                color: meta.color,
                whiteSpace: 'nowrap',
              }}
            >
              {meta.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '999px',
                border: '1px solid #27272a',
                backgroundColor: '#111114',
                color: '#f4f4f5',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#111114',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              fontFamily: 'monospace',
              letterSpacing: '1.4px',
              textTransform: 'uppercase',
              color: '#71717a',
            }}
          >
            REPORTER & DISPATCH
          </span>
          <div style={{ fontSize: '14px', color: '#ffffff', fontWeight: 600 }}>
            {report.reporter_name}
          </div>
          <div style={{ fontSize: '12px', color: '#a1a1aa', fontFamily: 'monospace' }}>
            {report.reporter_email}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
            <a
              href={mailtoHref}
              onClick={() => onTrackEmailContact(report)}
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                backgroundColor: '#f4f4f5',
                color: '#09090b',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                textDecoration: 'none',
              }}
            >
              Email Reporter
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                backgroundColor: '#18181b',
                border: '1px solid #27272a',
                color: '#e4e4e7',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {copiedEmail ? 'Copied' : 'Copy Email'}
            </button>
            {report.verify_url && (
              <a
                href={report.verify_url}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: '8px 13px',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  border: '1px solid #27272a',
                  color: '#a1a1aa',
                  fontSize: '11px',
                  textDecoration: 'none',
                }}
              >
                Passport
              </a>
            )}
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#111114',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '8px',
              fontSize: '10px',
              fontFamily: 'monospace',
              color: '#71717a',
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
            }}
          >
            <span>SUBMISSION</span>
            <span>{formatRelativeTime(report.created_at)}</span>
          </div>
          <div style={{ fontSize: '13px', color: '#f4f4f5', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
            {report.details}
          </div>
          <div style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a', paddingTop: '2px' }}>
            {formatAbsoluteDateTime(report.created_at)}
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#111114',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                color: '#a1a1aa',
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
              }}
            >
              STATUS
            </span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus)}
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #27272a',
                backgroundColor: '#09090b',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                outline: 'none',
              }}
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_REVIEW">IN REVIEW</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="DISMISSED">DISMISSED</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                color: '#a1a1aa',
                letterSpacing: '1.4px',
                textTransform: 'uppercase',
              }}
            >
              INTERNAL NOTES
            </span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Verification findings, batch check, or follow-up log..."
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #27272a',
                backgroundColor: '#09090b',
                color: '#ffffff',
                fontSize: '13px',
                lineHeight: 1.55,
                resize: 'vertical',
                outline: 'none',
              }}
            />
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={() => onUpdateReport(report.id, { status, admin_notes: notes.trim() })}
            style={{
              padding: '11px 14px',
              borderRadius: '9px',
              border: 'none',
              backgroundColor: '#f4f4f5',
              color: '#09090b',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '1.4px',
              textTransform: 'uppercase',
              cursor: saving ? 'default' : 'pointer',
            }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div
          style={{
            backgroundColor: '#111114',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              fontFamily: 'monospace',
              letterSpacing: '1.4px',
              textTransform: 'uppercase',
              color: '#71717a',
            }}
          >
            AUDIT TRAIL
          </span>

          {loadingHistory ? (
            <div style={{ fontSize: '12px', color: '#71717a', fontFamily: 'monospace' }}>
              LOADING TRAIL...
            </div>
          ) : history.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#71717a' }}>
              Logged {formatAbsoluteDateTime(report.created_at)} · No further events.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                style={{
                  borderLeft: '1px solid #52525b',
                  paddingLeft: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      fontWeight: 700,
                      color: '#f4f4f5',
                    }}
                  >
                    {item.action.replace(/_/g, ' ')}
                    {item.from_status && item.to_status
                      ? ` · ${item.from_status} → ${item.to_status}`
                      : ''}
                  </span>
                  <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
                    {formatRelativeTime(item.created_at)}
                  </span>
                </div>
                {item.actor_name && (
                  <div style={{ fontSize: '11px', color: '#71717a' }}>{item.actor_name}</div>
                )}
                {item.note && (
                  <div style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.5 }}>
                    {item.note}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
