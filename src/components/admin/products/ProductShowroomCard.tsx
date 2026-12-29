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

  const productRecord = product as Record<string, any>;
  const categoryValue =
    typeof productRecord.category === 'string'
      ? productRecord.category
      : typeof productRecord.category_name === 'string'
      ? productRecord.category_name
      : typeof productRecord.categories?.name === 'string'
      ? productRecord.categories.name
      : undefined;

  const brandNameValue =
    typeof productRecord.brand_name === 'string' && productRecord.brand_name.trim()
      ? productRecord.brand_name
      : typeof productRecord.brand === 'string' && productRecord.brand.trim()
      ? productRecord.brand
      : 'NOMAD';

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const customerShareUrl = buildProductShareUrl(
    { id: product.id, category: categoryValue },
    origin
  );

  const qrItems = useMemo(() => {
    const buildVerifyUrl = (sku?: string | null, variantId?: string) => {
      const cleanSku = normalizeSkuForLookup(sku);
      const cleanVariantId = (variantId || '').trim();
      const params = new URLSearchParams();
      if (cleanSku) params.set('sku', cleanSku);
      if (cleanVariantId) params.set('variant', cleanVariantId);
      const query = params.toString();
      return query ? `${origin}/verify?${query}` : '';
    };

    if (product.variants && product.variants.length > 0) {
      return product.variants
        .filter((v) => v.is_active !== false)
        .map((v, idx) => {
          const sku = normalizeSkuForLookup(v.sku);
          const key = v.id ? String(v.id) : `${sku || 'var'}-${idx}`;
          return {
            key,
            label: `${v.size || 'STD'}/${v.color || 'STD'}`,
            sku,
            displaySku: formatLuxurySku(sku),
            stock: typeof v.stock_quantity === 'number' ? v.stock_quantity : undefined,
            url: buildVerifyUrl(sku, v.id),
          };
        });
    }

    const baseSku = normalizeSkuForLookup(product.sku);
    if (!baseSku) return [];
    return [
      {
        key: `base-${baseSku}`,
        label: 'BASE',
        sku: baseSku,
        displaySku: formatLuxurySku(baseSku),
        stock: typeof product.stock_quantity === 'number' ? product.stock_quantity : undefined,
        url: buildVerifyUrl(baseSku),
      },
    ];
  }, [product, origin]);

  const [selectedKey, setSelectedKey] = useState<string>(qrItems[0]?.key || '');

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

  const activeVerifySku = activeQrItem.sku;
  const activeDisplaySku = activeQrItem.displaySku || formatLuxurySku(activeVerifySku);
  const verifyUrl = activeQrItem.url;

  const mediaList =
    product.product_media && product.product_media.length > 0
      ? product.product_media.map((m) => ({ media_url: m.media_url, media_type: m.media_type }))
      : product.image_url
      ? [{ media_url: product.image_url, media_type: 'image' }]
      : [];

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const isHidden = product.status === 'archived' || product.status === 'hidden';

  const rawDetails = (product.details || {}) as Record<string, any>;
  const mergedSpecs: Record<string, any> = { ...rawDetails };

  const hasValidValue = (val: any) => {
    if (val === null || val === undefined) return false;
    if (typeof val === 'string' && val.trim() === '') return false;
    if (Array.isArray(val) && val.length === 0) return false;
    return true;
  };

  const sizesData =
    (product as any).sizes ||
    (product as any).available_sizes ||
    rawDetails.sizes ||
    rawDetails.SIZE ||
    rawDetails.SIZES;
  if (hasValidValue(sizesData) && !mergedSpecs.SIZE && !mergedSpecs.SIZES && !mergedSpecs.sizes) {
    mergedSpecs['SIZES'] = Array.isArray(sizesData) ? sizesData.join(', ') : sizesData;
  }

  const colorsData =
    (product as any).colors ||
    (product as any).available_colors ||
    rawDetails.colors ||
    rawDetails.COLOR ||
    rawDetails.COLORS;
  if (hasValidValue(colorsData) && !mergedSpecs.COLOR && !mergedSpecs.COLORS && !mergedSpecs.colors) {
    mergedSpecs['COLORS'] = Array.isArray(colorsData) ? colorsData.join(', ') : colorsData;
  }

  const { details: extraText1, DETAILS: extraText2, ...specsMap } = mergedSpecs;
  const bottomDetailsValue = hasValidValue(extraText1)
    ? extraText1
    : hasValidValue(extraText2)
    ? extraText2
    : null;

  const madeInEntry = Object.entries(specsMap).find(
    ([key, val]) => key.toLowerCase().replace(/_/g, ' ') === 'made in' && hasValidValue(val)
  );
  const madeInKey = madeInEntry ? madeInEntry[0] : null;
  const madeInValue = madeInEntry ? madeInEntry[1] : null;

  const standardSpecs = Object.fromEntries(
    Object.entries(specsMap).filter(([key, value]) => key !== madeInKey && hasValidValue(value))
  );

  const chart = (product.size_chart || null) as SizeChartData | null;
  const chartColumns = Array.isArray(chart?.columns) ? chart.columns : [];
  const chartRows = Array.isArray(chart?.rows) ? chart.rows : [];

  const handleShareVerifyLink = async () => {
    const shareProduct = {
      ...(product as unknown as Product),
      category: categoryValue ?? product.category,
    };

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
        backgroundColor: '#080808',
        border: isSelected ? '1px solid #fff' : '1px solid #1a1a1a',
        borderRadius: '6px',
        marginBottom: '6px',
        padding: '8px 10px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        opacity: isHidden ? 0.6 : 1,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                borderRadius: '3px',
                border: isSelected ? '1px solid #fff' : '1px solid #444',
                backgroundColor: isSelected ? '#fff' : '#000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {isSelected && <CheckIcon width="11" height="11" stroke="#000" strokeWidth="3.5" />}
            </div>
          )}
          <span style={{ fontSize: '10px', color: '#9ca3af', fontFamily: 'monospace' }}>
            {qrItems.length > 0 ? `VARIANTS (${qrItems.length})` : 'NO VARIANTS'}
          </span>
        </div>
        <span style={{ fontSize: '10px', color: '#9ca3af', fontFamily: 'sans-serif' }}>
          {formatDate(product.created_at)}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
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
              width: '40px',
              height: '40px',
              borderRadius: '5px',
              overflow: 'hidden',
              flexShrink: 0,
              backgroundColor: '#000',
              border: '1px solid #222',
              cursor: mediaList.length > 0 ? 'zoom-in' : 'default',
            }}
          >
            <ProductMediaViewer media={mediaList} productName={product.name} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, minWidth: 0 }}>
            <h4
              style={{
                fontSize: '13px',
                color: '#fff',
                margin: 0,
                fontWeight: 600,
                lineHeight: '1.3',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                flex: 1,
                minWidth: 0,
                fontFamily: 'sans-serif',
              }}
              title={product.name}
            >
              {product.name}
            </h4>
            {isHidden && (
              <span
                style={{
                  fontSize: '9px',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  color: '#ef4444',
                  padding: '2px 5px',
                  borderRadius: '4px',
                  flexShrink: 0,
                  fontFamily: 'sans-serif',
                }}
              >
                HIDDEN
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          title={isExpanded ? 'Hide Details' : 'Show Details'}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#b8b8b8',
            width: '26px',
            height: '26px',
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#fff', fontWeight: 700, fontFamily: 'sans-serif' }}>
            ৳{product.price}
          </span>
          {!isStockEditing && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 600,
                padding: '1px 6px',
                borderRadius: '4px',
                fontFamily: 'monospace',
                backgroundColor: product.stock_quantity > 0 ? 'rgba(255, 255, 255, 0.07)' : 'rgba(239, 68, 68, 0.15)',
                color: product.stock_quantity > 0 ? '#b8b8b8' : '#ef4444',
                border: `1px solid ${product.stock_quantity > 0 ? '#222' : 'rgba(239, 68, 68, 0.3)'}`,
              }}
            >
              {product.stock_quantity > 0 ? `STK ${product.stock_quantity}` : 'OUT'}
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
            borderTop: '1px solid #1c1c1c',
            paddingTop: '8px',
            fontSize: '12px',
            color: '#eee',
            fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {qrItems.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                backgroundColor: '#050505',
                border: '1px solid #1a1a1a',
                borderRadius: '5px',
                padding: '7px 8px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={{ fontSize: '10px', color: '#9ca3af', fontWeight: 600, letterSpacing: '0.4px' }}>
                  {activeQrItem.label} · {activeDisplaySku || 'NO-SKU'}
                </span>
                {verifyUrl ? (
                  <a
                    href={verifyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      background: '#111',
                      border: '1px solid #2e2e2e',
                      borderRadius: '4px',
                      color: '#e5e7eb',
                      fontSize: '10px',
                      fontFamily: 'monospace',
                      padding: '2px 7px',
                      textDecoration: 'none',
                    }}
                  >
                    OPEN VERIFY
                  </a>
                ) : (
                  <span style={{ fontSize: '10px', color: '#6b7280', fontFamily: 'monospace' }}>
                    NO LINK
                  </span>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  gap: '6px',
                  overflowX: 'auto',
                  paddingBottom: '2px',
                  WebkitOverflowScrolling: 'touch',
                }}
              >
                {qrItems.map((item) => {
                  const isSelectedVariant = item.key === activeQrItem.key;
                  return (
                    <div
                      key={item.key}
                      role="button"
                      tabIndex={0}
                      aria-label={`Select and preview QR for ${item.displaySku || item.label}`}
                      onClick={() => {
                        setSelectedKey(item.key);
                        if (item.url) setQrModalOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedKey(item.key);
                          if (item.url) setQrModalOpen(true);
                        }
                      }}
                      style={{
                        flexShrink: 0,
                        width: '106px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '5px',
                        borderRadius: '5px',
                        backgroundColor: isSelectedVariant ? '#141414' : '#090909',
                        border: `1px solid ${isSelectedVariant ? '#737373' : '#222'}`,
                        cursor: item.url ? 'pointer' : 'default',
                      }}
                    >
                      <BrandQrCode
                        value={item.url}
                        size={68}
                        quietZone={4}
                        color="#000000"
                        backgroundColor="#ffffff"
                        label={`QR for ${item.displaySku || item.label}`}
                        fileName={`${(item.sku || item.label).toLowerCase()}-qr.svg`}
                        showDownload={false}
                      />
                      <span style={{ fontSize: '9px', color: '#fff', fontFamily: 'monospace', fontWeight: 600 }}>
                        {item.label}
                        {typeof item.stock === 'number' ? ` · ${item.stock}` : ''}
                      </span>
                      <span
                        style={{
                          fontSize: '9px',
                          color: '#a1a1aa',
                          fontFamily: 'monospace',
                          width: '100%',
                          textAlign: 'center',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={item.displaySku}
                      >
                        {item.displaySku || 'NO-SKU'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {product.description && (
            <p style={{ margin: 0, lineHeight: '1.4', color: '#d4d4d8', fontSize: '12px' }}>
              {product.description}
            </p>
          )}

          {(Object.keys(standardSpecs).length > 0 || madeInValue || bottomDetailsValue) && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                backgroundColor: '#050505',
                padding: '8px',
                borderRadius: '5px',
                border: '1px solid #1a1a1a',
              }}
            >
              {Object.keys(standardSpecs).length > 0 && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '6px 10px',
                  }}
                >
                  {Object.entries(standardSpecs).map(([key, value]) => {
                    const valStr = Array.isArray(value) ? value.join(', ') : String(value ?? '');
                    const isLongText = valStr.length > 24;
                    return (
                      <div
                        key={key}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1px',
                          gridColumn: isLongText ? 'span 2' : 'auto',
                        }}
                      >
                        <span style={{ color: '#9ca3af', fontSize: '9px', textTransform: 'uppercase' }}>
                          {key.replace(/_/g, ' ')}
                        </span>
                        <span style={{ color: '#fff', fontSize: '11px', wordBreak: 'break-word' }}>
                          {valStr}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {madeInValue && (
                <div style={{ fontSize: '11px', color: '#e4e4e7', borderTop: '1px solid #1f1f1f', paddingTop: '5px' }}>
                  <span style={{ color: '#9ca3af', fontSize: '9px', textTransform: 'uppercase' }}>
                    {madeInKey ? madeInKey.replace(/_/g, ' ') : 'MADE IN'}:{' '}
                  </span>
                  {Array.isArray(madeInValue) ? madeInValue.join(', ') : String(madeInValue)}
                </div>
              )}

              {bottomDetailsValue && (
                <div style={{ fontSize: '11px', color: '#e4e4e7', borderTop: '1px solid #1f1f1f', paddingTop: '5px' }}>
                  <span style={{ color: '#9ca3af', fontSize: '9px', textTransform: 'uppercase' }}>DETAILS: </span>
                  {Array.isArray(bottomDetailsValue) ? bottomDetailsValue.join(', ') : String(bottomDetailsValue)}
                </div>
              )}
            </div>
          )}

          {chartRows.length > 0 && chartColumns.length > 0 && (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '10px',
                color: '#fff',
                backgroundColor: '#050505',
                border: '1px solid #1a1a1a',
              }}
            >
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '4px 6px', borderBottom: '1px solid #222' }}>Size</th>
                  {chartColumns.map((col) => (
                    <th key={col} style={{ textAlign: 'left', padding: '4px 6px', borderBottom: '1px solid #222', textTransform: 'uppercase' }}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {chartRows.map((r) => (
                  <tr key={r.size}>
                    <td style={{ padding: '4px 6px', borderBottom: '1px solid #151515' }}>{r.size}</td>
                    {chartColumns.map((col) => (
                      <td key={col} style={{ padding: '4px 6px', borderBottom: '1px solid #151515' }}>
                        {r.measurements?.[col] ?? '-'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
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
        value={verifyUrl}
        title={product.name}
        sku={activeVerifySku}
        brandName={brandNameValue}
        price={product.price}
        category={categoryValue}
        fileName={`${(activeVerifySku || 'product').toLowerCase()}-qr.svg`}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
};
