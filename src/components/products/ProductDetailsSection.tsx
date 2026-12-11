import { ProductSpecRow } from '@/components/products/productSpecHelpers';

interface ProductDetailsSectionProps {
  isExpanded: boolean;
  rows: ProductSpecRow[];
  extraDetails: string | null;
  onToggleExpand: (expanded: boolean) => void;
}

export default function ProductDetailsSection({
  isExpanded,
  rows,
  extraDetails,
  onToggleExpand,
}: ProductDetailsSectionProps) {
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

          <span
            onClick={() => onToggleExpand(false)}
            style={{
              fontSize: '11px',
              color: '#aaa',
              fontWeight: '500',
              cursor: 'pointer',
              marginTop: '4px',
              display: 'inline-block',
              letterSpacing: '0.5px',
              lineHeight: '1.4',
            }}
          >
            see less
          </span>
        </div>
      </div>
    </div>
  );
}
