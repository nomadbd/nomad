import type { IssueCategory, ReportStatus } from './types';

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

export const formatAbsoluteDateTime = (iso?: string | null): string => {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatRelativeTime = (iso?: string | null): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatAbsoluteDateTime(iso);
};

export const buildReporterMailto = (params: {
  email: string;
  reporterName: string;
  referenceCode: string;
  sku: string;
}): string => {
  const subject = encodeURIComponent(
    `NOMAD Authenticity Review · ${params.referenceCode} (${params.sku})`
  );
  const body = encodeURIComponent(
    `Hello ${params.reporterName},\n\nThank you for contacting NOMAD regarding authenticity report ${params.referenceCode} (SKU: ${params.sku}).\n\nOur verification team is reviewing your submission and will be glad to assist further.\n\nRegards,\nNOMAD Client Services`
  );
  return `mailto:${encodeURIComponent(params.email)}?subject=${subject}&body=${body}`;
};
