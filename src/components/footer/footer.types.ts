export interface FooterSettings {
  id: string;
  brand_name: string;
  tagline: string;
  copyright_text: string;
  contact_email: string;
  contact_phone: string;
}

export interface FooterLink {
  id: string;
  column_title: string;
  label: string;
  link_type: string;
  target_url: string;
  visibility: string;
  open_in_new_tab: boolean;
  sort_order: number;
  is_active: boolean;
}

export interface PolicySummary {
  id: string;
  slug: string;
  title: string;
  sort_order: number;
}

export interface ContactLinks {
  callHref: string;
  whatsappHref: string;
  emailHref: string;
  hasContactActions: boolean;
}
