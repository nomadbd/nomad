import { SizeChartData } from '@/components/products/productTypes';
import { formatLuxurySku, normalizeSkuForLookup } from '@/utils/skuFormat';

export { formatLuxurySku, normalizeSkuForLookup };

export const DEFAULT_SIZE_CHART: SizeChartData = {
  unit: 'in',
  columns: ['chest', 'length', 'shoulder'],
  rows: [],
  model_info: '',
};

export const normalizeSearchKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '');

export const parseCommaList = (raw: string, upper = false): string[] =>
  Array.from(
    new Set(
      (raw || '')
        .split(',')
        .map((item) => (upper ? item.trim().toUpperCase() : item.trim()))
        .filter(Boolean)
    )
  );

export const extractDetailValue = (
  details: Record<string, unknown> | null | undefined,
  keys: string[]
): string => {
  if (!details || typeof details !== 'object') return '';
  const targets = keys.map((k) => k.trim().toLowerCase());
  const matchedKey = Object.keys(details).find((k) =>
    targets.includes(k.trim().toLowerCase())
  );
  if (!matchedKey) return '';
  const val = details[matchedKey];
  if (val == null) return '';
  return Array.isArray(val) ? val.map(String).join(', ') : String(val).trim();
};

export const buildDetailsPayload = (fields: {
  material?: string;
  gsm?: string;
  care?: string;
  madeIn?: string;
  fit?: string;
}): Record<string, string> => {
  const detailsJson: Record<string, string> = {};
  const material = fields.material?.trim();
  const gsm = fields.gsm?.trim();
  const care = fields.care?.trim();
  const madeIn = fields.madeIn?.trim();
  const fit = fields.fit?.trim();

  if (material) detailsJson['MATERIAL'] = material;
  if (gsm) detailsJson['GSM'] = gsm;
  if (care) detailsJson['CARE'] = care;
  if (madeIn) detailsJson['MADE IN'] = madeIn;
  if (fit) detailsJson['FIT'] = fit;
  return detailsJson;
};

export const normalizeSizeChartForSave = (chart: SizeChartData): SizeChartData | null => {
  const validRows = (chart.rows || []).filter((r) => r.size.trim() !== '');
  if (validRows.length === 0 && !chart.model_info?.trim()) return null;
  return {
    unit: chart.unit || 'in',
    columns: chart.columns || ['chest', 'length', 'shoulder'],
    rows: validRows,
    model_info: chart.model_info?.trim() || '',
  };
};
