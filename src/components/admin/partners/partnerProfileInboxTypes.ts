export type ProfileReviewStatus =
  | 'PENDING'
  | 'REVIEWING'
  | 'INVITE_SENT'
  | 'APPROVED'
  | 'REJECTED';

export interface PartnerProfileItem {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_slug: string;
  platform_name: string | null;
  platform_url: string | null;
  channel_type: string | null;
  audience_size: string | null;
  location: string | null;
  notes: string | null;
  terms_accepted: boolean;
  status: ProfileReviewStatus;
  admin_notes: string | null;
  invited_partner_id: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface InvitePrefillPayload {
  profileRecordId: string;
  partnerId?: string | null;
  recipientName: string;
  email: string;
  phone: string;
  preferredSlug: string;
  commissionRate?: number | null;
  discountPercent?: number | null;
  isProfileSubmitted?: boolean;
}

export const STATUS_OPTIONS: Array<'ALL' | ProfileReviewStatus> = [
  'ALL',
  'PENDING',
  'REVIEWING',
  'INVITE_SENT',
  'APPROVED',
  'REJECTED',
];

export const ACTION_STATUSES: ProfileReviewStatus[] = [
  'PENDING',
  'REVIEWING',
  'APPROVED',
  'REJECTED',
];
