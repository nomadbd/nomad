import React, { useState, useEffect } from 'react';
import { CloseIcon, EmailIcon } from '@/components/icons';
import type { AuthenticityReport, ReportStatus } from './types';
import {
  REPORT_STATUS_META,
  ISSUE_CATEGORY_LABELS,
  formatAbsoluteDateTime,
  formatRelativeTime,
  buildReporterMailto,
} from './reportHelpers';

interface ReportDetailDrawerProps {
  report: AuthenticityReport | null;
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
          maxWidth: '480px',
          height: '100dvh',
          backgroundColor: '#09090b',
          borderLeft: '1px solid #27272a',
          padding: '20px 16px',
          overflowY: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span
              style={{
                fontFamily: 'monospace',
                fontWeight: 700,
                fontSize: '14px',
                color: '#ffffff',
              }}
            >
              {report.reference_code}
            </span>
            <span style={{ fontFamily: 'monospace', fontSize: '11px', color: '#a1a1aa' }}>
              {report.sku}
            </span>
            <span style={{ fontSize: '11px', color: '#71717a' }}>
              {formatRelativeTime(report.created_at)} · {formatAbsoluteDateTime(report.created_at)}
            </span>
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
              aria-label="Close drawer"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '999px',
                border: '1px solid #27272a',
                backgroundColor: '#111114',
                color: '#f4f4f5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <CloseIcon width={14} height={14} stroke="currentColor" color="currentColor" />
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
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: '#ffffff' }}>
              {report.reporter_name}
            </span>
            <span style={{ fontSize: '12px', color: '#a1a1aa' }}>{issueLabel}</span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={handleCopyEmail}
              style={{
                padding: '7px 10px',
                borderRadius: '8px',
                border: '1px solid #27272a',
                backgroundColor: '#18181b',
                color: '#e4e4e7',
                fontSize: '11px',
                cursor: 'pointer',
              }}
            >
              {copiedEmail ? 'Copied' : 'Copy'}
            </button>
            <a
              href={mailtoHref}
              onClick={() => onTrackEmailContact(report)}
              aria-label="Email reporter"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '999px',
                backgroundColor: '#f4f4f5',
                color: '#09090b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              <EmailIcon width={15} height={15} stroke="currentColor" color="currentColor" />
            </a>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#111114',
            border: '1px solid #27272a',
            borderRadius: '12px',
            padding: '14px',
            fontSize: '13px',
            color: '#f4f4f5',
            lineHeight: 1.65,
            whiteSpace: 'pre-wrap',
          }}
        >
          {report.details}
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
              INTERNAL NOTE (COMMENT)
            </span>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write internal review note..."
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #27272a',
                backgroundColor: '#09090b',
                color: '#ffffff',
                fontSize: '13px',
                lineHeight: 1.55,
                resize: 'vertical',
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
      </div>
    </div>
  );
};
