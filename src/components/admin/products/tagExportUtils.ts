import { Product, ProductVariant } from './products.types';
import { generateQrMatrix } from '@/utils/qrMatrix';
import { formatLuxurySku, normalizeSkuForLookup } from '@/utils/skuFormat';

export type TagExportMode = 'two-sided' | 'front-only' | 'back-only';

export interface TagPricingOptions {
  vatRatePercent?: number;
  vatMode?: 'inclusive' | 'exclusive';
  currencySymbol?: string;
}

export interface TagPrintOptions {
  mode?: TagExportMode;
  pricing?: TagPricingOptions;
  showCutGuides?: boolean;
  sheetPaper?: 'A4' | 'Letter';
}

export interface TagCardItem {
  key: string;
  productId: string | number;
  productName: string;
  category: string;
  price: number;
  size: string;
  color: string;
  sku: string;
  displaySku: string;
  stockQuantity: number;
  verifyUrl: string;
  brandName: string;
}

const MAX_QR_M_BYTES = 213;
const CARD_W = 280;
const CARD_H = 420;

export const buildVerifyUrl = (
  sku?: string | null,
  variantId?: string | number | null,
  productId?: string | number | null
): string => {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '';
  const cleanSku = normalizeSkuForLookup(sku);
  const cleanVariantId = variantId != null ? String(variantId).trim() : '';
  const params = new URLSearchParams();

  if (cleanSku) params.set('sku', cleanSku);
  if (cleanVariantId) params.set('variant', cleanVariantId);
  if (!cleanSku && !cleanVariantId && productId != null) {
    params.set('product', String(productId).trim());
  }

  const query = params.toString();
  if (!query) return '';
  return origin ? `${origin}/verify?${query}` : `/verify?${query}`;
};

export const flattenProductTagItems = (
  products: Product[],
  selectedVariantKeys?: Set<string>,
  brandName = 'NOMAD'
): TagCardItem[] => {
  const items: TagCardItem[] = [];

  for (const product of products) {
    const productRecord = product as Record<string, unknown>;
    const categoryValue =
      typeof product.category === 'string'
        ? product.category
        : typeof productRecord.category_name === 'string'
        ? productRecord.category_name
        : 'GENERAL';

    const resolvedBrand =
      typeof productRecord.brand_name === 'string' && productRecord.brand_name.trim()
        ? productRecord.brand_name.trim()
        : typeof productRecord.brand === 'string' && productRecord.brand.trim()
        ? productRecord.brand.trim()
        : brandName;

    const variants: ProductVariant[] =
      product.variants && product.variants.length > 0
        ? product.variants.filter((v) => v.is_active !== false)
        : [
            {
              product_id: product.id,
              size: product.sizes?.[0] || 'STD',
              color: product.colors?.[0] || 'STD',
              sku: product.sku || '',
              stock_quantity: product.stock_quantity ?? 0,
              price: product.price,
              is_active: true,
            },
          ];

    variants.forEach((v, idx) => {
      const normalizedSku = normalizeSkuForLookup(v.sku || product.sku);
      const key = v.id ? String(v.id) : `${normalizedSku || 'var'}-${idx}`;

      if (selectedVariantKeys && selectedVariantKeys.size > 0 && !selectedVariantKeys.has(key)) {
        return;
      }

      const verifyUrl = buildVerifyUrl(normalizedSku, v.id, product.id);
      const displaySku = formatLuxurySku(normalizedSku) || 'NO-SKU';

      items.push({
        key,
        productId: product.id,
        productName: product.name,
        category: categoryValue,
        price: Number(v.price ?? product.price ?? 0),
        size: v.size || 'STD',
        color: v.color || 'STD',
        sku: normalizedSku,
        displaySku,
        stockQuantity: Number(v.stock_quantity ?? product.stock_quantity ?? 0),
        verifyUrl,
        brandName: resolvedBrand,
      });
    });
  }

  return items;
};

const escapeXml = (str: string): string =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const getUtf8ByteLength = (value: string): number =>
  typeof TextEncoder !== 'undefined'
    ? new TextEncoder().encode(value).length
    : value.length;

const formatPriceAndVat = (basePrice: number, options?: TagPricingOptions): string => {
  const rate = Math.max(0, Number(options?.vatRatePercent ?? 0));
  const mode = options?.vatMode ?? 'inclusive';
  const symbol = options?.currencySymbol ?? '৳';
  const price = Math.max(0, Number(basePrice || 0));

  const fmt = (n: number) =>
    Number.isInteger(n) ? `${symbol}${n.toLocaleString('en-US')}` : `${symbol}${n.toFixed(2)}`;

  if (rate <= 0) return fmt(price);
  const total = mode === 'exclusive' ? price + (price * rate) / 100 : price;
  return `${fmt(total)} · ${rate}% VAT`;
};

export const buildRealQrSvgMarkup = (
  payload: string,
  options?: {
    size?: number;
    quietZone?: number;
    color?: string;
    backgroundColor?: string;
  }
): string | null => {
  const safeValue = (payload || '').trim();
  if (!safeValue) return null;
  if (getUtf8ByteLength(safeValue) > MAX_QR_M_BYTES) return null;

  const size = options?.size ?? 162;
  const quietZone = options?.quietZone ?? 4;
  const color = options?.color ?? '#1f2937';
  const backgroundColor = options?.backgroundColor ?? '#f6f4ef';

  const qr = generateQrMatrix(safeValue);
  const total = qr.size + quietZone * 2;
  const rects: string[] = [];

  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (!qr.modules[r][c]) continue;
      rects.push(
        `<rect x="${c + quietZone}" y="${r + quietZone}" width="1" height="1" fill="${escapeXml(color)}"/>`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${escapeXml(backgroundColor)}"/>${rects.join('')}</svg>`;
};

const extractSvgInnerAndViewBox = (
  svgMarkup: string
): { inner: string; viewBox: string } | null => {
  const cleaned = svgMarkup.replace(/<\?xml[^>]*\?>/gi, '').trim();
  const openMatch = cleaned.match(/<svg\b([^>]*)>/i);
  if (!openMatch) return null;

  const attrs = openMatch[1] || '';
  const vbMatch = attrs.match(/viewBox=["']([^"']+)["']/i);
  const viewBox = vbMatch ? vbMatch[1] : '0 0 100 100';
  const inner = cleaned
    .replace(/^<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '');

  return { inner, viewBox };
};

const renderEyelet = (cx: number, cy: number): string => `
  <circle cx="${cx}" cy="${cy}" r="13.5" fill="#c9b489" opacity="0.45"/>
  <circle cx="${cx}" cy="${cy}" r="11" fill="#b69b66" stroke="#8f7545" stroke-width="1.2"/>
  <circle cx="${cx}" cy="${cy}" r="6.2" fill="#e7e4dc" stroke="#7d6438" stroke-width="1"/>
`;

const renderFrontCardLayer = (item: TagCardItem, x = 0, y = 0): string => {
  const brandUpper = (item.brandName || 'NOMAD').trim().toUpperCase();
  const spacedBrand = brandUpper === 'NOMAD' ? 'N O M A D' : brandUpper.split('').join(' ');
  const tagline = 'The one. Everywhere.';

  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="18" fill="#f6f4ef" stroke="#dedbd3" stroke-width="1.2"/>
      ${renderEyelet(CARD_W / 2, 38)}
      <text x="${CARD_W / 2}" y="196" text-anchor="middle" font-family="'Helvetica Neue', 'Inter', Arial, sans-serif" font-size="19" font-weight="400" letter-spacing="8" fill="#1f2937">${escapeXml(spacedBrand)}</text>
      <line x1="86" y1="224" x2="${CARD_W - 86}" y2="224" stroke="#d6d3cb" stroke-width="1"/>
      <text x="${CARD_W / 2}" y="252" text-anchor="middle" font-family="'Helvetica Neue', 'Inter', Arial, sans-serif" font-size="11.5" font-weight="300" letter-spacing="0.8" fill="#4b5563">${escapeXml(tagline)}</text>
    </g>
  `;
};

const renderBackCardLayer = (
  item: TagCardItem,
  options?: {
    qrSvgMarkup?: string;
    pricing?: TagPricingOptions;
  },
  x = 0,
  y = 0
): string => {
  const brandUpper = (item.brandName || 'NOMAD').trim().toUpperCase();
  const displaySku = item.displaySku || formatLuxurySku(item.sku) || 'NO-SKU';
  const priceVatLine = formatPriceAndVat(item.price, options?.pricing);

  const safeValue = (item.verifyUrl || '').trim();
  const isTooLong = safeValue ? getUtf8ByteLength(safeValue) > MAX_QR_M_BYTES : false;
  const resolvedQrSvg =
    options?.qrSvgMarkup ||
    buildRealQrSvgMarkup(safeValue, {
      size: 162,
      quietZone: 4,
      color: '#1f2937',
      backgroundColor: '#f6f4ef',
    });

  let qrBlock = `
    <rect x="59" y="132" width="162" height="162" rx="4" fill="#f6f4ef" stroke="#d6d3cb" stroke-dasharray="4 4"/>
    <text x="140" y="217" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" letter-spacing="1.4" fill="#6b7280">${isTooLong ? 'URL TOO LONG' : 'NO QR'}</text>
  `;

  if (resolvedQrSvg) {
    const parsed = extractSvgInnerAndViewBox(resolvedQrSvg);
    if (parsed) {
      const parts = parsed.viewBox.trim().split(/\s+/).map(Number);
      const vbW = parts.length === 4 && Number.isFinite(parts[2]) && parts[2] > 0 ? parts[2] : 100;
      const vbH = parts.length === 4 && Number.isFinite(parts[3]) && parts[3] > 0 ? parts[3] : 100;
      const targetSize = 162;
      const scaleX = targetSize / vbW;
      const scaleY = targetSize / vbH;

      qrBlock = `<g transform="translate(59, 132) scale(${scaleX.toFixed(4)} ${scaleY.toFixed(4)})">
        ${parsed.inner}
      </g>`;
    }
  }

  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="${CARD_W}" height="${CARD_H}" rx="18" fill="#f6f4ef" stroke="#dedbd3" stroke-width="1.2"/>
      ${renderEyelet(CARD_W / 2, 38)}
      <text x="${CARD_W / 2}" y="82" text-anchor="middle" font-family="'Helvetica Neue', 'Inter', Arial, sans-serif" font-size="10.5" font-weight="500" letter-spacing="3.2" fill="#4b5563">${escapeXml(brandUpper)}</text>
      <text x="${CARD_W / 2}" y="106" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, monospace" font-size="13.5" font-weight="600" letter-spacing="2.4" fill="#111827">${escapeXml(displaySku)}</text>
      <line x1="34" y1="120" x2="${CARD_W - 34}" y2="120" stroke="#d6d3cb" stroke-width="1"/>
      ${qrBlock}
      <line x1="34" y1="312" x2="${CARD_W - 34}" y2="312" stroke="#d6d3cb" stroke-width="1"/>
      <text x="${CARD_W / 2}" y="339" text-anchor="middle" font-family="'Helvetica Neue', 'Inter', Arial, sans-serif" font-size="10" font-weight="500" letter-spacing="2.6" fill="#4b5563">SCAN TO VERIFY</text>
      <line x1="18" y1="365" x2="${CARD_W - 18}" y2="365" stroke="#c9c5bc" stroke-width="1" stroke-dasharray="4 4"/>
      <text x="${CARD_W / 2}" y="394" text-anchor="middle" font-family="'Helvetica Neue', 'Inter', Arial, sans-serif" font-size="13" font-weight="400" letter-spacing="0.8" fill="#374151">${escapeXml(priceVatLine)}</text>
    </g>
  `;
};

const renderCropMarks = (x: number, y: number, w: number, h: number): string => {
  const len = 10;
  return `
    <path d="M ${x} ${y - 4} V ${y - 4 - len} M ${x - 4} ${y} H ${x - 4 - len}
             M ${x + w} ${y - 4} V ${y - 4 - len} M ${x + w + 4} ${y} H ${x + w + 4 + len}
             M ${x} ${y + h + 4} V ${y + h + 4 + len} M ${x - 4} ${y + h} H ${x - 4 - len}
             M ${x + w} ${y + h + 4} V ${y + h + 4 + len} M ${x + w + 4} ${y + h} H ${x + w + 4 + len}"
          stroke="#9ca3af" stroke-width="0.9" fill="none"/>
  `;
};

export const buildTagCardSvg = (
  item: TagCardItem,
  options?: {
    mode?: TagExportMode;
    qrSvgMarkup?: string;
    pricing?: TagPricingOptions;
    showCutGuides?: boolean;
  }
): string => {
  const mode: TagExportMode = options?.mode ?? 'two-sided';
  const showCutGuides = options?.showCutGuides ?? false;
  const pad = showCutGuides ? 18 : 0;

  if (mode === 'front-only') {
    const w = CARD_W + pad * 2;
    const h = CARD_H + pad * 2;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${showCutGuides ? renderCropMarks(pad, pad, CARD_W, CARD_H) : ''}
  ${renderFrontCardLayer(item, pad, pad)}
</svg>`;
  }

  if (mode === 'back-only') {
    const w = CARD_W + pad * 2;
    const h = CARD_H + pad * 2;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${showCutGuides ? renderCropMarks(pad, pad, CARD_W, CARD_H) : ''}
  ${renderBackCardLayer(item, options, pad, pad)}
</svg>`;
  }

  const gap = 48;
  const innerW = CARD_W * 2 + gap;
  const totalW = innerW + pad * 2;
  const totalH = CARD_H + pad * 2;
  const foldX = pad + CARD_W + gap / 2;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  ${showCutGuides ? renderCropMarks(pad, pad, CARD_W, CARD_H) : ''}
  ${showCutGuides ? renderCropMarks(pad + CARD_W + gap, pad, CARD_W, CARD_H) : ''}
  ${renderFrontCardLayer(item, pad, pad)}
  <line x1="${foldX}" y1="${pad + 8}" x2="${foldX}" y2="${pad + CARD_H - 8}" stroke="#c9c5bc" stroke-width="1.2" stroke-dasharray="5 5"/>
  ${renderBackCardLayer(item, options, pad + CARD_W + gap, pad)}
</svg>`;
};

export const downloadSvgFile = (svgContent: string, fileName: string): void => {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.svg') ? fileName : `${fileName}.svg`;
  link.click();
  URL.revokeObjectURL(url);
};

export const printTagSheets = (
  items: TagCardItem[],
  options?: TagPrintOptions
): void => {
  if (items.length === 0) return;
  const mode: TagExportMode = options?.mode ?? 'two-sided';
  const showCutGuides = options?.showCutGuides ?? true;
  const paper = options?.sheetPaper ?? 'A4';

  const win = window.open('', '_blank', 'width=960,height=740');
  if (!win) return;

  const cardsHtml = items
    .map((item) => {
      const svgMarkup = buildTagCardSvg(item, {
        mode,
        pricing: options?.pricing,
        showCutGuides,
      });
      return `<section class="tag-sheet">${svgMarkup}</section>`;
    })
    .join('');

  const maxSvgWidth = mode === 'two-sided' ? '640px' : '316px';

  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title></title>
    <style>
      @page { size: ${paper} portrait; margin: 0; }
      html, body { margin: 0; padding: 0; background: #ffffff; font-family: 'Helvetica Neue', 'Inter', Arial, sans-serif; }
      .tag-sheet { page-break-inside: avoid; break-inside: avoid; padding: 10mm 12mm; display: flex; justify-content: center; box-sizing: border-box; }
      svg { width: 100%; max-width: ${maxSvgWidth}; height: auto; display: block; }
    </style>
  </head>
  <body>${cardsHtml}</body>
</html>`);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
};
