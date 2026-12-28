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
        .map(item => (upper ? item.trim().toUpperCase() : item.trim()))
        .filter(Boolean)
    )
  );

export const buildDetailsPayload = (fields: {
  fit?: string;
  gsm?: string;
  material?: string;
  care?: string;
  madeIn?: string;
  details?: string;
}): Record<string, string> => {
  const detailsJson: Record<string, string> = {};
  if (fields.fit) detailsJson['FIT'] = fields.fit;
  if (fields.gsm) detailsJson['GSM'] = fields.gsm;
  if (fields.material) detailsJson['MATERIAL'] = fields.material;
  if (fields.care) detailsJson['CARE'] = fields.care;
  if (fields.madeIn) detailsJson['MADE IN'] = fields.madeIn;
  if (fields.details) detailsJson['DETAILS'] = fields.details;
  return detailsJson;
};

export const normalizeSizeChartForSave = (chart: SizeChartData): SizeChartData | null => {
  const validRows = (chart.rows || []).filter(r => r.size.trim() !== '');
  if (validRows.length === 0 && !chart.model_info?.trim()) return null;
  return {
    unit: chart.unit || 'in',
    columns: chart.columns || ['chest', 'length', 'shoulder'],
    rows: validRows,
    model_info: chart.model_info?.trim() || '',
  };
};
