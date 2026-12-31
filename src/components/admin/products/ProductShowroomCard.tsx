import React, { useState, useEffect, useMemo } from 'react';
import { Product } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';
import { buildProductShareUrl, shareProductLink } from '@/components/products/productActionHelpers';
import { formatLuxurySku, normalizeSkuForLookup } from '@/utils/skuFormat';
import { ProductMediaViewer } from './ProductMediaViewer';
import { ProductActionToolbar } from './ProductActionToolbar';
import { ProductZoomModal } from './ProductZoomModal';
import { BrandQrCode } from '@/components/ui/BrandQrCode';
import { QrPreviewModal } from '@/components/ui/QrPreviewModal';
import { CheckIcon, ChevronDownIcon } from '@/components/icons';

interface ProductShowroomCardProps {
  product: Product;
  isSelected?: boolean;
  onSelectToggle?: (id: string | number) => void;
  onUpdateStock: (id: string | number, currentStock: number, change: number) => void;
  onEdit: (product: Product) => void;
  onUnhide: (id: string | number) => void;
}

const FONT_SANS = 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

export const ProductShowroomCard: React.FC<ProductShowroomCardProps> = ({
  product,
  isSelected = false,
  onSelectToggle,
  onUpdateStock,
  onEdit,
  onUnhide,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isStockEditing, setIsStockEditing] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [, setCopiedLink] = useState(false);

  const categoryValue = product.category || undefined;
  const brandNameValue = 'NOMAD';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const customerShareUrl = buildProductShareUrl(
    { id: product.id, category: categoryValue },
    origin
  );

  const qrItems = useMemo(() => {
    const activeVariants = (product.variants || []).filter((v) => v.is_active !== false);
    return activeVariants.map((v, idx) => {
      const sku = normalizeSkuForLookup(v.sku);
      const key = v.id ? String(v.id) : `${sku || 'var'}-${idx}`;
      const params = new URLSearchParams();
      if (sku) params.set('sku', sku);
      if (v.id) params.set('variant', String(v.id));
      const query = params.toString();

      return {
        key,
        label: `${v.size || 'STD'} / ${v.color || 'STD'}`,
        sku,
        displaySku: formatLuxurySku(sku),
        stock: typeof v.stock_quantity === 'number' ? v.stock_quantity : undefined,
        url: query ? `${origin}/verify?${query}` : '',
      };
    });
  }, [product.variants, origin]);

  const [selectedKey, setSelectedKey] = useState<string>('');

  useEffect(() => {
    setSelectedKey(qrItems[0]?.key || '');
  }, [product.id, qrItems]);

  const activeQrItem =
    qrItems.find((item) => item.key === selectedKey) ||
    qrItems[0] || {
      key: 'empty',
      label: 'NONE',
      sku: '',
      displaySku: '',
      stock: undefined,
      url: '',
    };

  const mediaList =
    product.product_media?.length
      ? product.product_media.map((m) => ({ media_url: m.media_url, media_type: m.media_type }))
      : product.image_url
      ? [{ media_url: product.image_url, media_type: 'image' }]
      : [];

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  };

  const isHidden = product.status === 'archived' || product.status === 'hidden';
  const rawDetails = (product.details || {}) as Record<string, any>;

  const getDetail = (key: 'MATERIAL' | 'GSM' | 'CARE') => {
    const found = Object.keys(rawDetails).find((dk) => dk.trim().toUpperCase() === key);
    const val = found ? rawDetails[found] : '';
    if (!val) return '';
    return Array.isArray(val) ? val.join(', ') : String(val);
  };

  const materialText = getDetail('MATERIAL');
  const rawGsmText = getDetail('GSM');
  const gsmText = rawGsmText
    ? /gsm/i.test(rawGsmText)
      ? rawGsmText
      : `${rawGsmText} gsm`
    : '';
  const careText = getDetail('CARE');
  const sizesText = product.sizes?.length ? product.sizes.join(', ') : '';
  const colorsText = product.colors?.length ? product.colors.join(', ') : '';

  const chart = (product.size_chart || null) as SizeChartData | null;
  const chartColumns = Array.isArray(chart?.columns) ? chart.columns : [];
  const chartRows = Array.isArray(chart?.rows) ? chart.rows : [];

  const handleShareVerifyLink = async () => {
    const shareProduct = { ...product, category: categoryValue ?? product.category };
    if (typeof navigator !== 'undefined' && navigator.share) {
      await shareProductLink(shareProduct);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(customerShareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } catch {
        setCopiedLink(false);
      }
    }
  };

  return (
    <div
      className="admin-product-row smooth-transition"
      style={{
        width: '100%',
        backgroundColor: '#0b0b0c',
        border: isSelected ? '1px solid #e7e2da' : '1px solid #1e1e22',
        borderRadius: '10px',
        marginBottom: '10px',
        padding: '12px 14px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        opacity: isHidden ? 0.65 : 1,
        fontFamily: FONT_SANS,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
          {onSelectToggle && (
            <div
              role="checkbox"
              aria-checked={isSelected}
              aria-label={`Select ${product.name}`}
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onSelectToggle(product.id);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onSelectToggle(product.id);
                }
              }}
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '5px',
                border: isSelected ? '1px solid #e7e2da' : '1px solid #3f3f46',
                backgroundColor: isSelected ? '#e7e2da' : '#111113',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isSelected && <CheckIcon width="11" height="11" stroke="#0b0b0c" strokeWidth="3.5" />}
            </div>
          )}
          <span style={{ fontSize: '11px', color: '#a1a1aa', letterSpacing: '0.3px' }}>
            {qrItems.length > 0 ? `${qrItems.length} variants` : 'No variants'}
          </span>
        </div>
        <span style={{ fontSize: '11px', color: '#8e8e93' }}>{formatDate(product.created_at)}</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
          <div
            role="button"
            tabIndex={0}
            aria-label={`Zoom ${product.name}`}
            onClick={() => mediaList.length > 0 && setZoomOpen(true)}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && mediaList.length > 0) {
                e.preventDefault();
                setZoomOpen(true);
              }
            }}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '8px',
              overflow: 'hidden',
              flexShrink: 0,
              backgroundColor: '#121214',
              border: '1px solid #26262b',
              cursor: mediaList.length > 0 ? 'zoom-in' : 'default',
            }}
          >
            <ProductMediaViewer media={mediaList} productName={product.name} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <h4
              style={{
                fontSize: '14px',
                color: '#f4f4f5',
                margin: 0,
                fontWeight: 600,
                lineHeight: '1.35',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: 1,
                minWidth: 0,
              }}
              title={product.name}
            >
              {product.name}
            </h4>
            {isHidden && (
              <span
                style={{
                  fontSize: '10px',
                  backgroundColor: 'rgba(239, 68, 68, 0.14)',
                  color: '#fca5a5',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  flexShrink: 0,
                }}
              >
                Hidden
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          title={isExpanded ? 'Hide Details' : 'Show Details'}
          style={{
            background: '#141417',
            border: '1px solid #26262b',
            borderRadius: '999px',
            color: '#d4d4d8',
            width: '30px',
            height: '30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            flexShrink: 0,
          }}
        >
          <ChevronDownIcon
            size={15}
            color="currentColor"
            style={{
              transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          />
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '14px', color: '#ffffff', fontWeight: 600 }}>৳{product.price}</span>
          {!isStockEditing && (
            <span
              style={{
                fontSize: '11px',
                fontWeight: 500,
                padding: '2px 8px',
                borderRadius: '999px',
                fontFamily: FONT_MONO,
                backgroundColor: product.stock_quantity > 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(239, 68, 68, 0.14)',
                color: product.stock_quantity > 0 ? '#d4d4d8' : '#fca5a5',
                border: `1px solid ${product.stock_quantity > 0 ? '#27272a' : 'rgba(239, 68, 68, 0.35)'}`,
              }}
            >
              {product.stock_quantity > 0 ? `Stock ${product.stock_quantity}` : 'Out of stock'}
            </span>
          )}
        </div>

        <ProductActionToolbar
          product={product}
          onUpdateStock={onUpdateStock}
          onEdit={onEdit}
          onUnhide={onUnhide}
          onShareToCustomer={() => {
            void handleShareVerifyLink();
          }}
          setIsStockEditing={setIsStockEditing}
        />
      </div>

      {isExpanded && (
        <div
          className="animate-fade-in"
          style={{
            borderTop: '1px solid #1f1f24',
            paddingTop: '12px',
            fontSize: '13px',
            color: '#e4e4e7',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {qrItems.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                backgroundColor: '#101012',
                border: '1px solid #222227',
                borderRadius: '10px',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '12px', color: '#d4d4d8', fontWeight: 500 }}>
                  {activeQrItem.label}
                </span>
                <span style={{ fontSize: '12px', color: '#a1a1aa', fontFamily: FONT_MONO }}>
                  {activeQrItem.displaySku || 'No SKU'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '2px' }}>
                {qrItems.map((item) => {
                  const isSelectedVariant = item.key === activeQrItem.key;
                  return (
                    <div
                      key={item.key}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select and preview QR for ${item.displaySku || item.label}`}
                      onClick={() => {
                        if (isSelectedVariant && item.url) {
                          setQrModalOpen(true);
                        } else {
                          setSelectedKey(item.key);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (isSelectedVariant && item.url) {
                            setQrModalOpen(true);
                          } else {
                            setSelectedKey(item.key);
                          }
                        }
                      }}
                      style={{
                        flexShrink: 0,
                        width: '116px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '8px',
                        borderRadius: '8px',
                        backgroundColor: isSelectedVariant ? '#18181c' : '#0c0c0e',
                        border: `1px solid ${isSelectedVariant ? '#e7e2da' : '#242429'}`,
                        cursor: item.url ? 'pointer' : 'default',
                      }}
                    >
                      <BrandQrCode
                        value={item.url}
                        size={72}
                        quietZone={4}
                        color="#000000"
                        backgroundColor="#ffffff"
                        label={`QR for ${item.displaySku || item.label}`}
                        fileName={`${(item.sku || item.label).toLowerCase()}-qr.svg`}
                        showDownload={false}
                      />
                      <span style={{ fontSize: '11px', color: '#f4f4f5', fontWeight: 500 }}>
                        {item.label}
                        {typeof item.stock === 'number' ? ` · ${item.stock}` : ''}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          color: '#a1a1aa',
                          fontFamily: FONT_MONO,
                          width: '100%',
                          textAlign: 'center',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={item.displaySku}
                      >
                        {item.displaySku || 'No SKU'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {product.description && (
            <p style={{ margin: 0, lineHeight: '1.6', color: '#d4d4d8', fontSize: '13px' }}>
              {product.description}
            </p>
          )}

          {(materialText || gsmText || careText || sizesText || colorsText) && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '10px 14px',
                backgroundColor: '#101012',
                padding: '12px',
                borderRadius: '10px',
                border: '1px solid #222227',
              }}
            >
              {materialText && (
                <div>
                  <div style={{ color: '#8e8e93', fontSize: '11px', marginBottom: '2px' }}>Material</div>
                  <div style={{ color: '#f4f4f5', fontSize: '13px' }}>{materialText}</div>
                </div>
              )}
              {gsmText && (
                <div>
                  <div style={{ color: '#8e8e93', fontSize: '11px', marginBottom: '2px' }}>GSM</div>
                  <div style={{ color: '#f4f4f5', fontSize: '13px', fontFamily: FONT_MONO }}>{gsmText}</div>
                </div>
              )}
              {careText && (
                <div>
                  <div style={{ color: '#8e8e93', fontSize: '11px', marginBottom: '2px' }}>Care</div>
                  <div style={{ color: '#f4f4f5', fontSize: '13px' }}>{careText}</div>
                </div>
              )}
              {sizesText && (
                <div>
                  <div style={{ color: '#8e8e93', fontSize: '11px', marginBottom: '2px' }}>Sizes</div>
                  <div style={{ color: '#f4f4f5', fontSize: '13px' }}>{sizesText}</div>
                </div>
              )}
              {colorsText && (
                <div>
                  <div style={{ color: '#8e8e93', fontSize: '11px', marginBottom: '2px' }}>Colors</div>
                  <div style={{ color: '#f4f4f5', fontSize: '13px' }}>{colorsText}</div>
                </div>
              )}
            </div>
          )}

          {chartRows.length > 0 && chartColumns.length > 0 && (
            <div style={{ overflowX: 'auto', borderRadius: '10px', border: '1px solid #222227' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '12px',
                  color: '#e4e4e7',
                  backgroundColor: '#101012',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #242429', color: '#a1a1aa', fontWeight: 500 }}>
                      Size
                    </th>
                    {chartColumns.map((col) => (
                      <th
                        key={col}
                        style={{ textAlign: 'left', padding: '8px 10px', borderBottom: '1px solid #242429', color: '#a1a1aa', fontWeight: 500, textTransform: 'capitalize' }}
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartRows.map((r, idx) => (
                    <tr key={`${r.size}-${idx}`}>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid #1a1a1f', fontWeight: 500 }}>{r.size}</td>
                      {chartColumns.map((col) => (
                        <td key={col} style={{ padding: '8px 10px', borderBottom: '1px solid #1a1a1f', color: '#d4d4d8' }}>
                          {r.measurements?.[col] ?? '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {zoomOpen && (
        <ProductZoomModal
          mediaList={mediaList}
          title={product.name}
          onClose={() => setZoomOpen(false)}
        />
      )}

      <QrPreviewModal
        open={qrModalOpen}
        value={activeQrItem.url}
        title={product.name}
        sku={activeQrItem.sku}
        brandName={brandNameValue}
        price={product.price}
        category={categoryValue}
        fileName={`${(activeQrItem.sku || 'product').toLowerCase()}-qr.svg`}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
};
