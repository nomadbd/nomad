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
  'ethics',
  'careers',
  'jobs',
  'press',
  'blog',
  'faq',
  'security',
  'graphql',
  'webhooks',
  'callback',
  'oauth',
  'app',
  'download'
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

export interface ReservedSlugOptions {
  dynamicRoutes?: Iterable<string>;
  extraReserved?: Iterable<string>;
}

export const buildReservedSlugSet = (options: ReservedSlugOptions = {}): Set<string> => {
  const combined = new Set<string>(RESERVED_SLUGS);

  if (options.dynamicRoutes) {
    for (const route of options.dynamicRoutes) {
      const segments = route
        .split('/')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      const firstSegment = segments[0];
      if (!firstSegment) continue;
      if (firstSegment.startsWith('[') || firstSegment.startsWith(':') || firstSegment.startsWith('*')) {
        continue;
      }

      const cleanSegment = firstSegment.replace(/[^a-z0-9-]/g, '');
      if (cleanSegment) {
        combined.add(cleanSegment);
      }
    }
  }

  if (options.extraReserved) {
    for (const item of options.extraReserved) {
      const cleaned = normalizeSlug(item);
      if (cleaned) {
        combined.add(cleaned);
      }
    }
  }

  return combined;
};

export const isReservedSlug = (
  slug: string,
  options: ReservedSlugOptions = {}
): boolean => {
  if (!slug || typeof slug !== 'string') return true;

  const rawLower = slug.trim().toLowerCase();
  if (rawLower.startsWith('.') || rawLower.includes('..') || rawLower.includes('/')) {
    return true;
  }

  const cleanSlug = normalizeSlug(rawLower);
  if (!cleanSlug || cleanSlug.length < 2) return true;

  if (/^-|-$|--/.test(cleanSlug)) return true;

  if (RESERVED_PREFIXES.some((prefix) => cleanSlug.startsWith(prefix))) {
    return true;
  }

  const reservedSet = buildReservedSlugSet(options);
  return reservedSet.has(cleanSlug);
};
