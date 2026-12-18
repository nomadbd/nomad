export const RESERVED_SLUGS = new Set([
  'admin',
  'administrator',
  'auth',
  'login',
  'logout',
  'signup',
  'register',
  'account',
  'accounts',
  'user',
  'users',
  'profile',
  'dashboard',
  'settings',
  'forgot-password',
  'reset-password',
  'verify',
  'verification',
  'api',
  'root',
  'system',
  'sys',
  'mod',
  'moderator',
  'ambassador',
  'status',
  'health',
  'metrics',
  'logs',
  'config',
  'test',
  'dev',
  'staging',
  'null',
  'undefined',
  'shop',
  'store',
  'cart',
  'checkout',
  'product',
  'products',
  'orders',
  'pay',
  'payment',
  'billing',
  'invoice',
  'invoices',
  'pricing',
  'plans',
  'static',
  'assets',
  'public',
  'media',
  'images',
  'css',
  'js',
  'favicon',
  'robots',
  'sitemap',
  'well-known',
  '.well-known',
  'www',
  'mail',
  'webmail',
  'rss',
  'feed',
  'about',
  'contact',
  'terms',
  'privacy',
  'help',
  'support',
  'policy',
  'tos',
  'terms-of-service',
  'privacy-policy',
  'shipping',
  'returns',
  'shipping-returns',
  'cookie-policy',
  'cookies',
  'accessibility',
  'authenticity',
  'sustainability',
  'ethics'
]);

const RESERVED_PREFIXES = [
  'admin-',
  'api-',
  'auth-',
  'system-',
  'mod-',
  'support-',
  'billing-',
  'well-known'
];

export const normalizeSlug = (slug: string): string => {
  return slug
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9-]/g, '');
};

export const isReservedSlug = (
  slug: string,
  extraReserved?: Iterable<string>
): boolean => {
  if (!slug || typeof slug !== 'string') return true;

  const trimmed = slug.trim().toLowerCase();
  if (trimmed.startsWith('.') || trimmed.includes('..') || trimmed.includes('/')) {
    return true;
  }

  const cleaned = normalizeSlug(trimmed);
  if (!cleaned || cleaned.length < 2 || cleaned.length > 64) return true;
  if (/^-|-$|--/.test(cleaned)) return true;
  if (RESERVED_PREFIXES.some((prefix) => cleaned.startsWith(prefix))) return true;

  if (RESERVED_SLUGS.has(cleaned)) return true;

  if (extraReserved) {
    for (const item of extraReserved) {
      if (normalizeSlug(item) === cleaned) return true;
    }
  }

  return false;
};
