import type {
  AuthenticityReport,
  IssueCategory,
  MailLaunchPayload,
  ReportStatus,
} from './types';

export const REPORT_STATUS_META: Record<
  ReportStatus,
  { label: string; bg: string; border: string; color: string }
> = {
  OPEN: {
    label: 'OPEN',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
    color: '#fcd34d',
  },
  IN_REVIEW: {
    label: 'IN REVIEW',
    bg: 'rgba(56, 189, 248, 0.14)',
    border: 'rgba(56, 189, 248, 0.35)',
    color: '#7dd3fc',
  },
  RESOLVED: {
    label: 'RESOLVED',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.35)',
    color: '#86efac',
  },
  DISMISSED: {
    label: 'DISMISSED',
    bg: 'rgba(161, 161, 170, 0.14)',
    border: 'rgba(161, 161, 170, 0.35)',
    color: '#d4d4d8',
  },
};

export const ISSUE_CATEGORY_LABELS: Record<IssueCategory | string, string> = {
  COUNTERFEIT: 'Counterfeit Concern',
  WRONG_SKU: 'SKU Mismatch',
  DAMAGED: 'Damaged Packaging',
  MISSING_INFO: 'Missing Details',
  GENERAL: 'General Inquiry',
};

export const PROFESSIONAL_MAIL_SUBJECT = 'NOMAD Client Services · Authenticity Update';

export const resolveIssueLabel = (report: AuthenticityReport): string =>
  report.custom_issue_type?.trim() ||
  ISSUE_CATEGORY_LABELS[report.issue_category] ||
  report.issue_category;

export const formatAbsoluteDateTime = (iso?: string | null): string => {
  if (!iso) return 'N/A';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRelativeTime = (iso?: string | null): string => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatAbsoluteDateTime(iso);
};

export const buildReporterMailPayload = (
  report: AuthenticityReport,
  issueLabel: string
): MailLaunchPayload => {
  const recipient = (report.reporter_email || '').trim();
  const reportDate = formatAbsoluteDateTime(report.created_at);
  const statusLabel = (REPORT_STATUS_META[report.status] || REPORT_STATUS_META.OPEN).label;

  const subject = PROFESSIONAL_MAIL_SUBJECT;
  const body = [
    `Hello ${report.reporter_name},`,
    '',
    'We are contacting you regarding your authenticity report:',
    `Report No: ${report.reference_code}`,
    `SKU: ${report.sku}`,
    `Report Date: ${reportDate}`,
    `Issue Selected: ${issueLabel}`,
    `Status: ${statusLabel}`,
    '',
    '---',
    '',
  ].join('\n');

  const href = `mailto:${encodeURIComponent(recipient)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const clipboardText = `To: ${recipient}\nSubject: ${subject}\n\n${body}`;

  return { recipient, subject, body, href, clipboardText };
};

export const buildReporterMailto = (params: {
  email: string;
  reporterName: string;
  referenceCode: string;
  sku: string;
}): string => {
  const subject = encodeURIComponent(PROFESSIONAL_MAIL_SUBJECT);
  const body = encodeURIComponent(
    `Hello ${params.reporterName},\n\nThank you for contacting NOMAD regarding authenticity report ${params.referenceCode} (SKU: ${params.sku}).\n\nOur verification team is reviewing your submission and will assist further.\n\nRegards,\nNOMAD Client Services`
  );
  return `mailto:${encodeURIComponent(params.email.trim())}?subject=${subject}&body=${body}`;
};
