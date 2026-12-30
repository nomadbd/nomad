import { Product, ProductVariant } from './products.types';
import { generateQrMatrix } from '@/utils/qrMatrix';
import { formatLuxurySku, normalizeSkuForLookup } from '@/utils/skuFormat';

export type TagExportMode = 'two-sided' | 'front-only' | 'back-only';

export interface TagPricingOptions {
  vatRatePercent?: number;
  vatMode?: 'inclusive' | 'exclusive';
  currencySymbol?: string;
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

const escapePdfText = (str: string): string =>
  String(str || '')
    .replace(/[^\x20-\x7E]/g, '-')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const getUtf8ByteLength = (value: string): number =>
  typeof TextEncoder !== 'undefined'
    ? new TextEncoder().encode(value).length
    : value.length;

const formatPriceAndVat = (
  basePrice: number,
  options?: TagPricingOptions
): { displayLine: string; pdfLine: string } => {
  const rate = Math.max(0, Number(options?.vatRatePercent ?? 0));
  const mode = options?.vatMode ?? 'inclusive';
  const symbol = options?.currencySymbol ?? '৳';
  const price = Math.max(0, Number(basePrice || 0));

  const fmt = (n: number) =>
    Number.isInteger(n) ? `${symbol}${n.toLocaleString('en-US')}` : `${symbol}${n.toFixed(2)}`;

  if (rate <= 0) {
    return {
      displayLine: `${fmt(price)}`,
      pdfLine: `Price: ${fmt(price)}`,
    };
  }

  if (mode === 'exclusive') {
    const total = price + (price * rate) / 100;
    return {
      displayLine: `${fmt(total)} · ${rate}% VAT`,
      pdfLine: `Total: ${fmt(total)} (${rate}% VAT)`,
    };
  }

  return {
    displayLine: `${fmt(price)} · ${rate}% VAT`,
    pdfLine: `Price: ${fmt(price)} (${rate}% VAT)`,
  };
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

export const collectQrSvgMapFromContainer = (
  container: HTMLElement | null,
  keys: string[]
): Record<string, string> => {
  const map: Record<string, string> = {};
  if (!container) return map;

  const serializer = new XMLSerializer();
  for (const key of keys) {
    const el = container.querySelector(`[data-tag-key="${CSS.escape(key)}"] svg`);
    if (el instanceof SVGElement) {
      map[key] = serializer.serializeToString(el);
    }
  }
  return map;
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
  const { displayLine: priceVatLine } = formatPriceAndVat(item.price, options?.pricing);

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

export const buildTagCardSvg = (
  item: TagCardItem,
  options?: {
    mode?: TagExportMode;
    qrSvgMarkup?: string;
    pricing?: TagPricingOptions;
  }
): string => {
  const mode: TagExportMode = options?.mode ?? 'two-sided';

  if (mode === 'front-only') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
  ${renderFrontCardLayer(item, 0, 0)}
</svg>`;
  }

  if (mode === 'back-only') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_W}" height="${CARD_H}" viewBox="0 0 ${CARD_W} ${CARD_H}">
  ${renderBackCardLayer(item, options, 0, 0)}
</svg>`;
  }

  const gap = 48;
  const totalW = CARD_W * 2 + gap;
  const foldX = CARD_W + gap / 2;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${CARD_H}" viewBox="0 0 ${totalW} ${CARD_H}">
  ${renderFrontCardLayer(item, 0, 0)}
  <line x1="${foldX}" y1="8" x2="${foldX}" y2="${CARD_H - 8}" stroke="#c9c5bc" stroke-width="1.2" stroke-dasharray="5 5"/>
  ${renderBackCardLayer(item, options, CARD_W + gap, 0)}
</svg>`;
};

export const buildTwoSidedTagSvg = (item: TagCardItem, qrSvgMarkup?: string): string =>
  buildTagCardSvg(item, { mode: 'two-sided', qrSvgMarkup });

export const downloadSvgFile = (svgContent: string, fileName: string): void => {
  const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName.endsWith('.svg') ? fileName : `${fileName}.svg`;
  link.click();
  URL.revokeObjectURL(url);
};

export const buildTagsPdfBlob = (
  items: TagCardItem[],
  options?: {
    mode?: TagExportMode;
    pricing?: TagPricingOptions;
  }
): Blob => {
  const mode: TagExportMode = options?.mode ?? 'two-sided';
  const pageWidth = 595;
  const pageHeight = 842;
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objects.push('__PAGES_PLACEHOLDER__');
  objects.push('3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');
  objects.push('4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >> endobj');

  let nextObjId = 5;

  for (const item of items) {
    const contentId = nextObjId++;
    const pageId = nextObjId++;
    pageObjectIds.push(pageId);

    const safeValue = (item.verifyUrl || '').trim();
    const isTooLong = safeValue ? getUtf8ByteLength(safeValue) > MAX_QR_M_BYTES : false;
    const qrRects: string[] = [];

    if (mode !== 'front-only' && safeValue && !isTooLong) {
      const qr = generateQrMatrix(safeValue);
      const originX = 195;
      const originY = 355;
      const cell = 8.5;
      for (let r = 0; r < qr.size; r++) {
        for (let c = 0; c < qr.size; c++) {
          if (!qr.modules[r][c]) continue;
          const x = (originX + c * cell).toFixed(1);
          const y = (originY + (qr.size - 1 - r) * cell).toFixed(1);
          qrRects.push(`${x} ${y} ${cell} ${cell} re f`);
        }
      }
    }

    const brandUpper = (item.brandName || 'NOMAD').trim().toUpperCase();
    const spacedBrand = brandUpper === 'NOMAD' ? 'N O M A D' : brandUpper.split('').join(' ');
    const displaySku = item.displaySku || formatLuxurySku(item.sku) || 'NO-SKU';
    const { pdfLine: priceVatPdf } = formatPriceAndVat(item.price, options?.pricing);

    const frontLines =
      mode === 'back-only'
        ? []
        : [
            '/F3 18 Tf 218 710 Td (' + escapePdfText(spacedBrand) + ') Tj',
            '/F3 11 Tf 16 -26 Td (The one. Everywhere.) Tj',
          ];

    const backLines =
      mode === 'front-only'
        ? []
        : [
            '/F3 10 Tf 255 620 Td (' + escapePdfText(brandUpper) + ') Tj',
            '/F4 13 Tf -28 -22 Td (' + escapePdfText(displaySku) + ') Tj',
            '/F3 9 Tf 10 -295 Td (' + escapePdfText(safeValue ? (isTooLong ? 'URL TOO LONG' : 'SCAN TO VERIFY') : 'NO QR') + ') Tj',
            '/F3 11 Tf -14 -28 Td (' + escapePdfText(priceVatPdf) + ') Tj',
          ];

    const streamLines = ['BT', ...frontLines, ...backLines, 'ET', '0.12 0.16 0.22 rg', ...qrRects].join('\n');
    const streamBytes = new TextEncoder().encode(streamLines);
    objects.push(
      `${contentId} 0 obj << /Length ${streamBytes.length} >>\nstream\n${streamLines}\nendstream\nendobj`
    );
    objects.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F3 3 0 R /F4 4 0 R >> >> /Contents ${contentId} 0 R >> endobj`
    );
  }

  const kidsStr = pageObjectIds.map((id) => `${id} 0 R`).join(' ');
  objects[1] = `2 0 obj << /Type /Pages /Kids [${kidsStr}] /Count ${pageObjectIds.length} >> endobj`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(new TextEncoder().encode(pdf).length);
    pdf += `${obj}\n`;
  }

  const xrefStart = new TextEncoder().encode(pdf).length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
};

export const downloadTagsPdf = (
  items: TagCardItem[],
  fileName = 'nomad-tags.pdf',
  options?: {
    mode?: TagExportMode;
    pricing?: TagPricingOptions;
  }
): void => {
  if (items.length === 0) return;
  const blob = buildTagsPdfBlob(items, options);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export const printTwoSidedTags = (
  items: TagCardItem[],
  qrSvgMap?: Record<string, string>,
  options?: {
    mode?: TagExportMode;
    pricing?: TagPricingOptions;
  }
): void => {
  if (items.length === 0) return;
  const mode: TagExportMode = options?.mode ?? 'two-sided';
  const win = window.open('', '_blank', 'width=960,height=740');
  if (!win) return;

  const cardsHtml = items
    .map((item) => {
      const svgMarkup = buildTagCardSvg(item, {
        mode,
        qrSvgMarkup: qrSvgMap?.[item.key],
        pricing: options?.pricing,
      });
      return `<section class="tag-sheet">${svgMarkup}</section>`;
    })
    .join('');

  const maxSvgWidth = mode === 'two-sided' ? '608px' : '280px';

  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${
      mode === 'front-only'
        ? 'Front-Only Brand Tags'
        : mode === 'back-only'
        ? 'Back-Only QR Tags'
        : 'Bulk 2-Sided Tags'
    }</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      body { margin: 0; background: #e9e7e2; font-family: 'Helvetica Neue', 'Inter', Arial, sans-serif; }
      .tag-sheet { page-break-inside: avoid; break-inside: avoid; margin-bottom: 14px; display: flex; justify-content: center; }
      svg { width: 100%; max-width: ${maxSvgWidth}; height: auto; }
      @media print {
        body { background: #ffffff; }
        .tag-sheet { margin-bottom: 10px; }
      }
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

export const shareTagItems = async (
  items: TagCardItem[],
  onFallbackCopy?: (msg: string) => void
): Promise<void> => {
  if (items.length === 0) return;
  const summary = items
    .slice(0, 20)
    .map((i) => `${i.displaySku || i.sku} -> ${i.verifyUrl}`)
    .join('\n');

  if (navigator.share) {
    try {
      await navigator.share({
        title: `Tag Verification Links (${items.length})`,
        text: summary,
      });
      return;
    } catch {
      // fallback below
    }
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(summary);
    onFallbackCopy?.('Tag links copied to clipboard.');
  }
};
