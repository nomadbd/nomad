export type NoticeStatus = 'DRAFT' | 'PUBLISHED' | 'RECALLED';
export type NoticePriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface NoticeLetterhead {
  id: string;
  org_name: string;
  department_name?: string | null;
  address_line?: string | null;
  memo_prefix: string;
  is_active: boolean;
}

export interface OfficialNotice {
  id: string;
  memo_no: string;
  letterhead_id?: string | null;
  title: string;
  subject: string;
  body_markdown: string;
  status: NoticeStatus;
  audience_roles: string[];
  effective_from: string;
  issued_by: string;
  issuer_name: string;
  issuer_designation?: string | null;
  published_at?: string | null;
  created_at: string;
  letterhead?: NoticeLetterhead | null;
}

export interface CreateNoticeInput {
  letterhead_id?: string | null;
  title: string;
  subject: string;
  body_markdown: string;
  priority: NoticePriority;
  audience_roles: string[];
  effective_from: string;
}
