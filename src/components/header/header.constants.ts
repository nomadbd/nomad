export const HEADER_CONSTANTS = {
  Z_INDEX: 1000,
  MIN_HEIGHT_PX: 70,
  HIDDEN_TOP_PX: -160,
  SCROLL_HIDE_THRESHOLD_PX: 80,
  TOP_TRANSITION: 'top 0.3s ease',
  POLICY_PADDING: '16px 28px',
  DEFAULT_PADDING: '16px 20px',
  DROPDOWN_BG: '#0a0a0a',
  DROPDOWN_TRANSITION:
    'height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease',
  EXCLUDED_POLICY_SLUG: 'ambassador-terms',
  POLICY_MENU_ID: 'nomad-header-policy-menu',
  CATEGORY_MENU_ID: 'nomad-header-category-menu',
  MATCH_ANIMATION: 'matchFadeIn 0.14s ease-out',
  MATCH_STYLE_ID: 'nomad-header-match-fade-in-style',
} as const;
