import { ProductSpecRow } from '@/components/products/productSpecHelpers';
import { SizeChartData } from '@/components/products/productTypes';
import { formatLuxurySku } from '@/utils/skuFormat';

interface ProductDetailsSectionProps {
  isExpanded: boolean;
  rows: ProductSpecRow[];
  extraDetails: string | null;
  sku?: string | null;
  sizeChart?: SizeChartData | Record<string, unknown> | null;
  onToggleExpand: (expanded: boolean) => void;
}

export default function ProductDetailsSection({
  isExpanded,
  rows,
  extraDetails,
  sku,
  sizeChart,
  onToggleExpand,
}: ProductDetailsSectionProps) {
  const chart = (sizeChart || null) as SizeChartData | null;
  const chartRows = Array.isArray(chart?.rows) ? chart.rows : [];
  const chartColumns = Array.isArray(chart?.columns) ? chart.columns : [];
  const formattedSku = formatLuxurySku(sku);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateRows: isExpanded ? '1fr' : '0fr',
        opacity: isExpanded ? 1 : 0,
        transition:
          'grid-template-rows 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease',
      }}
    >
      <div style={{ overflow: 'hidden' }}>
        <div
          style={{
            borderTop: '1px solid #1a1a1a',
            marginTop: '12px',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            fontFamily:
              'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            fontSize: '12px',
          }}
        >
          {rows.map((row) => (
            <div
              key={row.key}
              style={{
                display: 'flex',
                justifyContent: 'flex-start',
                alignItems: 'flex-start',
              }}
            >
              <span
                style={{
                  color: '#fff',
                  fontWeight: '600',
                  width: '95px',
                  flexShrink: 0,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  lineHeight: '1.45',
                }}
              >
                {row.key}
              </span>
              <span
                style={{
                  color: '#555',
                  marginRight: '10px',
                  flexShrink: 0,
                  lineHeight: '1.45',
                }}
              >
                :
              </span>
              <span
                style={{
                  color: '#fff',
                  fontWeight: '400',
                  flex: 1,
                  overflowWrap: 'break-word',
                  wordBreak: 'break-word',
                  lineHeight: '1.45',
                }}
              >
                {row.value}
              </span>
            </div>
          ))}

          {chartRows.length > 0 && chartColumns.length > 0 && (
            <div style={{ marginTop: '6px' }}>
              <div
                style={{
                  color: '#aaa',
                  fontSize: '11px',
                  letterSpacing: '0.5px',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                Size Guide{chart?.unit ? ` (${chart.unit})` : ''}
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '11px',
                  color: '#fff',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '4px 6px', borderBottom: '1px solid #222' }}>
                      Size
                    </th>
                    {chartColumns.map((col) => (
                      <th
                        key={col}
                        style={{
                          textAlign: 'left',
                          padding: '4px 6px',
                          borderBottom: '1px solid #222',
                          textTransform: 'uppercase',
                        }}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartRows.map((r) => (
                    <tr key={r.size}>
                      <td style={{ padding: '4px 6px', borderBottom: '1px solid #161616' }}>
                        {r.size}
                      </td>
                      {chartColumns.map((col) => (
                        <td
                          key={col}
                          style={{ padding: '4px 6px', borderBottom: '1px solid #161616' }}
                        >
                          {r.measurements?.[col] ?? '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {chart?.model_info && (
                <div style={{ color: '#aaa', fontSize: '11px', marginTop: '6px' }}>
                  {chart.model_info}
                </div>
              )}
            </div>
          )}

          {extraDetails && (
            <div
              style={{
                marginTop: '4px',
                color: '#fff',
                fontWeight: '400',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                lineHeight: '1.45',
              }}
            >
              {extraDetails}
            </div>
          )}

          {formattedSku && (
            <div
              style={{
                marginTop: '4px',
                color: '#888',
                fontSize: '11px',
                letterSpacing: '0.5px',
                fontFamily: 'monospace',
              }}
            >
              SKU: {formattedSku}
            </div>
          )}

          <button
            type="button"
            onClick={() => onToggleExpand(false)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              fontSize: '11px',
              color: '#aaa',
              fontWeight: '500',
              cursor: 'pointer',
              marginTop: '4px',
              textAlign: 'left',
              letterSpacing: '0.5px',
              lineHeight: '1.4',
            }}
          >
            see less
          </button>
        </div>
      </div>
    </div>
  );
}
