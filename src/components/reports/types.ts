export type IssueCategory =
  | 'COUNTERFEIT'
  | 'WRONG_SKU'
  | 'DAMAGED'
  | 'MISSING_INFO'
  | 'GENERAL'
  | 'CUSTOM';

export interface SubmittedReportReceipt {
  reference_code: string;
  status: string;
  reporter_name: string;
  reporter_email: string;
  sku: string;
}

export interface ReportSheetProps {
  isOpen: boolean;
  productId: string | null;
  sku: string;
  verifyUrl: string | null;
  onClose: () => void;
}
