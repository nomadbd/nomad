import { BannerStyles } from '@/components/admin/banners/bannerTypes';

export const BANNERS_TABLE = 'banners';
export const AUDIT_LOGS_TABLE = 'audit_logs';
export const PROFILES_TABLE = 'profiles';

export const DELETE_BANNER_ACTION = 'DELETE_BANNER';
export const DEFAULT_BANNER_SLOT = 'top_below_header';
export const PINNED_SORT_ORDER = 1;
export const DEFAULT_BANNER_PRESET = 'banners_preset';
export const DEFAULT_TITLE_FALLBACK = 'Update';
export const MAX_AUTO_TITLE_LENGTH = 50;
export const PROFILES_FETCH_LIMIT = 100;

export const DEFAULT_ADMIN_BANNER_STYLES: BannerStyles = {
  backgroundColor: '#18181b',
  titleColor: '#fafafa',
  textColor: '#a1a1aa',
  titleFontSize: '1.5rem',
  textFontSize: '0.95rem',
  buttonBg: '#fafafa',
  buttonColor: '#09090b',
  padding: '24px',
};
