import { useEffect, useRef, useState } from 'react';
import { ProductSpecRow } from '@/components/products/productSpecHelpers';
import { Product, SizeChartData } from '@/components/products/productTypes';
import {
  shareProductLink,
  ShareProductResult,
} from '@/components/products/productActionHelpers';

interface ProductDetailsSectionProps {
  product: Product;
  isExpanded: boolean;
  rows: ProductSpecRow[];
  extraDetails: string | null;
  sizeChart?: SizeChartData | Record<string, unknown> | null;
  hideKeys?: string[];
  onToggleExpand: (expanded: boolean) => void;
}

export default function ProductDetailsSection({
  product,
  isExpanded,
  rows,
  extraDetails,
  sizeChart,
  hideKeys = ['MATERIAL', 'GSM'],
  onToggleExpand,
}: ProductDetailsSectionProps) {
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState<ShareProductResult | null>(
    null
  );
  const shareTimeoutRef = useRef<number | null>(null);

  const chart = (sizeChart || null) as SizeChartData | null;
  const chartRows = Array.isArray(chart?.rows) ? chart.rows : [];
  const chartColumns = Array.isArray(chart?.columns) ? chart.columns : [];
  const hasSizeGuide = chartRows.length > 0 && chartColumns.length > 0;

  const hiddenSet = new Set(hideKeys.map((k) => k.trim().toUpperCase()));
  const detailItems = rows.filter(
    (row) => !hiddenSet.has(row.key.trim().toUpperCase())
  );

  useEffect(() => {
    return () => {
      if (shareTimeoutRef.current !== null) {
        window.clearTimeout(shareTimeoutRef.current);
      }
    };
  }, []);

  const handleShare = async () => {
    const result = await shareProductLink(product);
    if (result === 'failed') return;

    setShareStatus(result);
    if (shareTimeoutRef.current !== null) {
      window.clearTimeout(shareTimeoutRef.current);
    }

    shareTimeoutRef.current = window.setTimeout(() => {
      setShareStatus(null);
    }, 1800);
  };

  const shareLabel =
    shareStatus === 'copied'
      ? 'Link copied'
      : shareStatus === 'shared'
        ? 'Shared'
        : 'Share';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateRows: isExpanded ? '1fr' : '0fr',
        opacity: isExpanded ? 1 : 0,
        transition:
          'grid-template-rows 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease',
      }}
    >
      <div style={{ overflow: 'hidden' }}>
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            marginTop: '22px',
            paddingTop: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            fontFamily:
              'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
        >
          {(detailItems.length > 0 || extraDetails) && (
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {detailItems.map((row) => (
                <li
                  key={row.key}
                  style={{
                    color: '#d4d4d8',
                    fontSize: '12.5px',
                    lineHeight: 1.65,
                    letterSpacing: '0.02em',
                    paddingLeft: '14px',
                    position: 'relative',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: '0.72em',
                      width: '5px',
                      height: '1px',
                      backgroundColor: 'rgba(255, 255, 255, 0.42)',
                    }}
                  />
                  {row.value}
                </li>
              ))}

              {extraDetails && (
                <li
                  style={{
                    color: '#a1a1aa',
                    fontSize: '12px',
                    lineHeight: 1.68,
                    letterSpacing: '0.015em',
                    paddingLeft: '14px',
                    position: 'relative',
                    overflowWrap: 'break-word',
                    wordBreak: 'break-word',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: '0.72em',
                      width: '5px',
                      height: '1px',
                      backgroundColor: 'rgba(255, 255, 255, 0.28)',
                    }}
                  />
                  {extraDetails}
                </li>
              )}
            </ul>
          )}

          {hasSizeGuide && (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <button
                type="button"
                aria-expanded={isSizeGuideOpen}
                onClick={() => setIsSizeGuideOpen((prev) => !prev)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '2px 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  color: '#e4e4e7',
                  fontSize: '10.5px',
                  fontWeight: 500,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
              >
                <span>
                  Size Guide{chart?.unit ? ` · ${chart.unit}` : ''}
                </span>
                <span style={{ color: '#a1a1aa', fontSize: '13px' }}>
                  {isSizeGuideOpen ? '−' : '+'}
                </span>
              </button>

              <div
                style={{
                  display: 'grid',
                  gridTemplateRows: isSizeGuideOpen ? '1fr' : '0fr',
                  opacity: isSizeGuideOpen ? 1 : 0,
                  transition:
                    'grid-template-rows 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease',
                }}
              >
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ paddingTop: '14px' }}>
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '11.5px',
                        color: '#d4d4d8',
                      }}
                    >
                      <thead>
                        <tr>
                          <th
                            style={{
                              textAlign: 'left',
                              padding: '0 8px 10px 0',
                              borderBottom: '1px solid rgba(255,255,255,0.12)',
                              color: '#a1a1aa',
                              fontWeight: 500,
                              fontSize: '10px',
                              letterSpacing: '0.14em',
                              textTransform: 'uppercase',
                            }}
                          >
                            Size
                          </th>
                          {chartColumns.map((col) => (
                            <th
                              key={col}
                              style={{
                                textAlign: 'left',
                                padding: '0 8px 10px 8px',
                                borderBottom: '1px solid rgba(255,255,255,0.12)',
                                color: '#a1a1aa',
                                fontWeight: 500,
                                fontSize: '10px',
                                letterSpacing: '0.14em',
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
                            <td
                              style={{
                                padding: '9px 8px 9px 0',
                                borderBottom: '1px solid rgba(255,255,255,0.06)',
                                color: '#f4f4f5',
                              }}
                            >
                              {r.size}
                            </td>
                            {chartColumns.map((col) => (
                              <td
                                key={col}
                                style={{
                                  padding: '9px 8px',
                                  borderBottom: '1px solid rgba(255,255,255,0.06)',
                                  color: '#d4d4d8',
                                }}
                              >
                                {r.measurements?.[col] ?? '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {chart?.model_info && (
                      <div
                        style={{
                          color: '#a1a1aa',
                          fontSize: '11.5px',
                          marginTop: '12px',
                          lineHeight: 1.6,
                        }}
                      >
                        {chart.model_info}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              gap: '14px',
            }}
          >
            <button
              type="button"
              onClick={handleShare}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: '1px solid rgba(255, 255, 255, 0.25)',
                padding: '0 0 2px 0',
                fontSize: '11px',
                color: shareStatus ? '#e4e4e7' : '#a1a1aa',
                fontWeight: 400,
                cursor: 'pointer',
                letterSpacing: '0.12em',
                transition: 'color 0.22s ease',
              }}
            >
              {shareLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSizeGuideOpen(false);
                onToggleExpand(false);
              }}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: '1px solid rgba(255, 255, 255, 0.25)',
                padding: '0 0 2px 0',
                fontSize: '11px',
                color: '#a1a1aa',
                fontWeight: 400,
                cursor: 'pointer',
                letterSpacing: '0.12em',
                textTransform: 'lowercase',
              }}
            >
              see less
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
