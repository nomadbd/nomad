export interface BannerStyles {
  backgroundColor?: string;
  titleColor?: string;
  textColor?: string;
  titleFontSize?: string;
  textFontSize?: string;
  buttonBg?: string;
  buttonColor?: string;
  padding?: string;
}

export interface BannerEditEntry {
  edited_at: string;
  edited_by?: string | null;
  editor_id?: string | null;
  user_id?: string | null;
  performed_by?: string | null;
  editor_email?: string | null;
  editor_name?: string | null;
  editor_designation?: string | null;
  editor_avatar?: string | null;
  title?: string | null;
  body?: string | null;
  subtitle?: string | null;
  article_body?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  link_url?: string | null;
  cta_text?: string | null;
}

export interface BannerRecord {
  id: string;
  type?: 'image' | 'article';
  media_type?: 'text' | 'image' | 'video' | null;
  title: string;
  subtitle?: string | null;
  article_body?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  public_id?: string | null;
  link_url?: string | null;
  cta_text?: string | null;
  slot_key?: string | null;
  sort_order?: number | null;
  is_active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  created_by?: string | null;
  updated_by?: string | null;
  styles?: Record<string, any> | null;
  edit_history?: BannerEditEntry[] | string | null;
}

export interface ProfileInfo {
  id: string;
  name?: string | null;
  designation?: string | null;
  avatar_url?: string | null;
  role?: string | null;
  email?: string | null;
}
