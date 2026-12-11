export const formatPrice = (value: number | string | null | undefined): string => {
  if (value === null || value === undefined || value === '') return '0';

  const normalized =
    typeof value === 'number'
      ? value
      : Number(String(value).replace(/[^0-9.-]+/g, ''));

  if (!Number.isFinite(normalized)) {
    return String(value);
  }

  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(normalized);
};
