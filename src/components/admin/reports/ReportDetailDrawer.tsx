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

  if (!report) return null;

  const meta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN;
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
        backgroundColor: 'rgba(0, 0, 0, 0.72)',
        display: 'flex',
        justifyContent: 'flex-end',
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '520px',
          height: '100dvh',
          backgroundColor: '#111114',
          borderLeft: '1px solid #27272a',
          padding: '20px',
          overflowY: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            borderBottom: '1px solid #27272a',
            paddingBottom: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, fontFamily: 'monospace', color: '#fff' }}>
              {report.reference_code}
            </div>
            <div style={{ fontSize: '12px', color: '#a1a1aa', marginTop: '2px' }}>
              SKU: <span style={{ fontFamily: 'monospace', color: '#e4e4e7' }}>{report.sku}</span> ·{' '}
              {ISSUE_CATEGORY_LABELS[report.issue_category] || report.issue_category}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                padding: '4px 9px',
                borderRadius: '999px',
                fontSize: '10px',
                fontWeight: 700,
                backgroundColor: meta.bg,
                border: `1px solid ${meta.border}`,
                color: meta.color,
              }}
            >
              {meta.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: '#18181b',
                border: '1px solid #27272a',
                borderRadius: '6px',
                color: '#e4e4e7',
                padding: '5px 10px',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Close
            </button>
          </div>
        </div>

        {/* Reporter & Direct Email Contact */}
        <div
          style={{
            backgroundColor: '#16161a',
            border: '1px solid #27272a',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.8px', color: '#a1a1aa' }}>
            REPORTER & DIRECT CONTACT
          </div>
          <div style={{ fontSize: '13px', color: '#ffffff', fontWeight: 600 }}>
            {report.reporter_name}
          </div>
          <div style={{ fontSize: '12px', color: '#d4d4d8', fontFamily: 'monospace' }}>
            {report.reporter_email}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <a
              href={mailtoHref}
              onClick={() => onTrackEmailContact(report)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: '#f4f4f5',
                color: '#09090b',
                fontSize: '12px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Email Reporter
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: '#18181b',
                border: '1px solid #3f3f46',
                color: '#e4e4e7',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              {copiedEmail ? 'Email Copied' : 'Copy Email'}
            </button>
            {report.verify_url && (
              <a
                href={report.verify_url}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#18181b',
                  border: '1px solid #27272a',
                  color: '#a1a1aa',
                  fontSize: '12px',
                  textDecoration: 'none',
                }}
              >
                Open Passport
              </a>
            )}
          </div>
        </div>

        {/* Submission Details */}
        <div
          style={{
            backgroundColor: '#16161a',
            border: '1px solid #27272a',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#a1a1aa' }}>
            <span>SUBMISSION DETAILS</span>
            <span>
              {formatAbsoluteDateTime(report.created_at)} ({formatRelativeTime(report.created_at)})
            </span>
          </div>
          <div style={{ fontSize: '13px', color: '#f4f4f5', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {report.details}
          </div>
        </div>

        {/* Status & Internal Notes */}
        <div
          style={{
            backgroundColor: '#16161a',
            border: '1px solid #27272a',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <span style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 700 }}>STATUS</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ReportStatus)}
              style={{
                padding: '9px 10px',
                borderRadius: '8px',
                border: '1px solid #3f3f46',
                backgroundColor: '#111114',
                color: '#ffffff',
                fontSize: '13px',
              }}
            >
              <option value="OPEN">OPEN</option>
              <option value="IN_REVIEW">IN REVIEW</option>
              <option value="RESOLVED">RESOLVED</option>
              <option value="DISMISSED">DISMISSED</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <span style={{ fontSize: '11px', color: '#a1a1aa', fontWeight: 700 }}>
              ADMIN REVIEW NOTES
            </span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record verification findings, batch checks, or email follow-up summary..."
              style={{
                padding: '9px 10px',
                borderRadius: '8px',
                border: '1px solid #3f3f46',
                backgroundColor: '#111114',
                color: '#ffffff',
                fontSize: '13px',
                resize: 'vertical',
              }}
            />
          </label>

          <button
            type="button"
            disabled={saving}
            onClick={() => onUpdateReport(report.id, { status, admin_notes: notes.trim() })}
            style={{
              padding: '10px 14px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#38bdf8',
              color: '#09090b',
              fontSize: '12px',
              fontWeight: 800,
              cursor: saving ? 'default' : 'pointer',
            }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        {/* History Timeline */}
        <div
          style={{
            backgroundColor: '#16161a',
            border: '1px solid #27272a',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.8px', color: '#a1a1aa' }}>
            ACTIVITY & AUDIT HISTORY
          </div>

          {loadingHistory ? (
            <div style={{ fontSize: '12px', color: '#71717a' }}>Loading history...</div>
          ) : history.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#71717a' }}>
              Submitted {formatAbsoluteDateTime(report.created_at)} · No additional history logged yet.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                style={{
                  borderLeft: '2px solid #38bdf8',
                  paddingLeft: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#ffffff' }}>
                    {item.action.replace(/_/g, ' ')}
                    {item.from_status && item.to_status
                      ? ` (${item.from_status} → ${item.to_status})`
                      : ''}
                  </span>
                  <span style={{ fontSize: '10px', color: '#a1a1aa' }}>
                    {formatAbsoluteDateTime(item.created_at)}
                  </span>
                </div>
                {item.actor_name && (
                  <div style={{ fontSize: '11px', color: '#a1a1aa' }}>By {item.actor_name}</div>
                )}
                {item.note && (
                  <div style={{ fontSize: '12px', color: '#d4d4d8' }}>{item.note}</div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
