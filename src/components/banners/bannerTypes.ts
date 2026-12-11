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

export interface BannerItem {
  id: string;
  type: 'image' | 'article';
  media_type?: 'text' | 'image' | 'video' | null;
  title: string;
  subtitle?: string | null;
  article_body?: string | null;
  image_url?: string | null;
  video_url?: string | null;
  link_url?: string | null;
  cta_text?: string | null;
  slot_key: string;
  target_product_id?: string | null;
  sort_order?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  styles?: BannerStyles | null;
}
