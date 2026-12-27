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

const normalizeText = (value?: string | null): string =>
  (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff@._-]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * মাল্টি-টোকেন স্কোরড সার্চ:
 * প্রতিটি শব্দের (token) অন্তত একটি ফিল্ডে ম্যাচ থাকতে হবে; বেশি নির্দিষ্ট ফিল্ডে বেশি স্কোর।
 */
export const scoreReportSearch = (report: AuthenticityReport, rawQuery: string): number => {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return 1;

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  const issueLabel = resolveIssueLabel(report);
  const formattedDate = formatAbsoluteDateTime(report.created_at);

  const fields: Array<{ text: string; weight: number }> = [
    { text: normalizeText(report.reference_code), weight: 100 },
    { text: normalizeText(report.sku), weight: 90 },
    { text: normalizeText(report.reporter_email), weight: 80 },
    { text: normalizeText(report.reporter_name), weight: 75 },
    { text: normalizeText(report.status), weight: 60 },
    { text: normalizeText(issueLabel), weight: 55 },
    { text: normalizeText(report.issue_category), weight: 50 },
    { text: normalizeText(report.admin_notes), weight: 45 },
    { text: normalizeText(report.details), weight: 35 },
    { text: normalizeText(formattedDate), weight: 25 },
    { text: report.is_seen ? 'seen read' : 'unseen unread new', weight: 20 },
  ];

  let totalScore = 0;

  for (const token of tokens) {
    let tokenMatched = false;
    let bestTokenScore = 0;

    for (const field of fields) {
      if (!field.text) continue;
      if (field.text === token) {
        tokenMatched = true;
        bestTokenScore = Math.max(bestTokenScore, field.weight + 40);
      } else if (field.text.startsWith(token)) {
        tokenMatched = true;
        bestTokenScore = Math.max(bestTokenScore, field.weight + 25);
      } else if (field.text.includes(token)) {
        tokenMatched = true;
        bestTokenScore = Math.max(bestTokenScore, field.weight);
      }
    }

    if (!tokenMatched) return -1;
    totalScore += bestTokenScore;
  }

  return totalScore;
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
