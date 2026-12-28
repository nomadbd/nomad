export function normalizeSkuForLookup(sku?: string | null): string {
  return (sku || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatLuxurySku(sku?: string | null): string {
  const clean = normalizeSkuForLookup(sku);
  if (clean.length === 9) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}
