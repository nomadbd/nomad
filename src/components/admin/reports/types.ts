export type ReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';

export type IssueCategory =
  | 'COUNTERFEIT'
  | 'WRONG_SKU'
  | 'DAMAGED'
  | 'MISSING_INFO'
  | 'GENERAL';

export interface AuthenticityReport {
  id: string;
  reference_code: string;
  product_id: string | null;
  sku: string;
  verify_url: string | null;
  issue_category: IssueCategory | string;
  custom_issue_type?: string | null;
  reporter_name: string;
  reporter_email: string;
  details: string;
  status: ReportStatus;
  is_seen: boolean;
  seen_at?: string | null;
  admin_notes: string | null;
  resolved_by?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ReportAuditEntry {
  id: string;
  report_id: string;
  action: 'CREATED' | 'SEEN' | 'STATUS_CHANGED' | 'NOTE_UPDATED' | 'CONTACT_INITIATED';
  from_status?: ReportStatus | null;
  to_status?: ReportStatus | null;
  note?: string | null;
  actor_email?: string | null;
  actor_name?: string | null;
  created_at: string;
}

export interface AuthenticityReportsProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  onReportsSeen?: () => void;
}
