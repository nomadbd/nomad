export type PartnerApplicationStatus =
  | 'PENDING'
  | 'REVIEWING'
  | 'INVITED'
  | 'APPROVED'
  | 'REJECTED';

export type PartnerChannelType =
  | 'INSTAGRAM'
  | 'YOUTUBE'
  | 'TIKTOK'
  | 'FACEBOOK'
  | 'WEBSITE_BLOG'
  | 'OTHER';

export interface PartnerApplicationRecord {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  preferred_slug: string;
  platform_name: string;
  platform_url: string;
  channel_type: PartnerChannelType | string;
  audience_size: string | null;
  location: string | null;
  notes: string | null;
  terms_accepted: boolean;
  status: PartnerApplicationStatus;
  admin_notes: string | null;
  invited_partner_id: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
