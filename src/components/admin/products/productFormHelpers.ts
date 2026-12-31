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

export const buildDetailsPayload = (fields: {
  material?: string;
  care?: string;
}): Record<string, string> => {
  const detailsJson: Record<string, string> = {};
  const material = fields.material?.trim();
  const care = fields.care?.trim();
  if (material) detailsJson['MATERIAL'] = material;
  if (care) detailsJson['CARE'] = care;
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
