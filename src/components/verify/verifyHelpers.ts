export const extractSpecValue = (
  details: Record<string, any> | null | undefined,
  keys: string[]
): string => {
  if (!details || typeof details !== 'object') return '';
  const entries = Object.entries(details);
  for (const target of keys) {
    const normalizedTarget = target.toLowerCase().replace(/[\s_-]+/g, '');
    const match = entries.find(
      ([k, v]) =>
        k.toLowerCase().replace(/[\s_-]+/g, '') === normalizedTarget &&
        v !== null &&
        v !== undefined &&
        String(v).trim() !== ''
    );
    if (match) {
      return Array.isArray(match[1]) ? match[1].join(', ') : String(match[1]).trim();
    }
  }
  return '';
};

export const formatUnitDate = (value?: string | null): string => {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};
