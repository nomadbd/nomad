import { Product, ProductVariant } from '@/components/admin/products/products.types';

export interface TagCardItem {
  key: string;
  productId: string | number;
  productName: string;
  category: string;
  price: number;
  size: string;
  color: string;
  sku: string;
  stockQuantity: number;
  verifyUrl: string;
  brandName: string;
}

export const buildVerifyUrl = (sku: string, productId: string | number): string => {
  const origin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://nomadbd.vercel.app';
  const safeSku = encodeURIComponent(String(sku || productId).trim());
  return `${origin}/verify?sku=${safeSku}`;
};

export const flattenProductTagItems = (
  products: Product[],
  selectedVariantKeys?: Set<string>,
  brandName = 'NOMAD'
): TagCardItem[] => {
  const items: TagCardItem[] = [];

  for (const product of products) {
    const variants: ProductVariant[] =
      product.variants && product.variants.length > 0
        ? product.variants.filter(v => v.is_active !== false)
        : [
            {
              product_id: product.id,
              size: product.sizes?.[0] || 'STD',
              color: product.colors?.[0] || 'STD',
              sku: product.sku || `NMD-${String(product.id).slice(-6)}`,
              stock_quantity: product.stock_quantity ?? 0,
              price: product.price,
              is_active: true,
            },
          ];

    variants.forEach((v, idx) => {
      const sku = String(v.sku || product.sku || `${product.id}-${idx}`).toUpperCase();
      const key = `${String(product.id)}::${v.id || sku}::${idx}`;
      if (selectedVariantKeys && selectedVariantKeys.size > 0 && !selectedVariantKeys.has(key)) {
        return;
      }

      items.push({
        key,
        productId: product.id,
        productName: product.name,
        category: product.category || 'GENERAL',
        price: Number(v.price ?? product.price ?? 0),
        size: v.size || 'STD',
        color: v.color || 'STD',
        sku,
        stockQuantity: Number(v.stock_quantity ?? product.stock_quantity ?? 0),
        verifyUrl: buildVerifyUrl(sku, product.id),
        brandName,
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

export const buildTwoSidedTagSvg = (item: TagCardItem, qrSvgMarkup?: string): string => {
  const width = 680;
  const height = 340;
  const qrBlock = qrSvgMarkup
    ? `<g transform="translate(472, 64) scale(1.22)">${qrSvgMarkup.replace(/<\/?svg[^>]*>/gi, '')}</g>`
    : `<rect x="472" y="64" width="136" height="136" fill="#fff" stroke="#000" stroke-width="2"/>
       <text x="540" y="136" text-anchor="middle" font-family="monospace" font-size="12" fill="#000">QR</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect x="0" y="0" width="${width}" height="${height}" fill="#050505"/>
  <!-- FRONT: BRAND -->
  <rect x="16" y="16" width="316" height="308" rx="8" fill="#0b0b0b" stroke="#2e2e2e" stroke-width="2"/>
  <text x="174" y="148" text-anchor="middle" font-family="monospace" font-size="34" font-weight="700" letter-spacing="8" fill="#ffffff">${escapeXml(item.brandName)}</text>
  <line x1="84" y1="176" x2="264" y2="176" stroke="#333333" stroke-width="1.5"/>
  <text x="174" y="210" text-anchor="middle" font-family="monospace" font-size="12" letter-spacing="2" fill="#a1a1aa">${escapeXml(item.productName)}</text>
  <text x="174" y="236" text-anchor="middle" font-family="monospace" font-size="11" fill="#71717a">${escapeXml(item.size)} / ${escapeXml(item.color)} · ৳${item.price}</text>

  <!-- BACK: QR + SKU -->
  <rect x="348" y="16" width="316" height="308" rx="8" fill="#111111" stroke="#3f3f46" stroke-width="2"/>
  <text x="372" y="48" font-family="monospace" font-size="10" letter-spacing="2" fill="#a1a1aa">AUTHENTICITY TAG</text>
  <rect x="466" y="58" width="148" height="148" rx="6" fill="#ffffff"/>
  ${qrBlock}
  <text x="506" y="234" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#ffffff">${escapeXml(item.sku)}</text>
  <text x="506" y="256" text-anchor="middle" font-family="monospace" font-size="10" fill="#a1a1aa">SIZE ${escapeXml(item.size)} · ${escapeXml(item.color)}</text>
  <text x="506" y="278" text-anchor="middle" font-family="monospace" font-size="8.5" fill="#71717a">${escapeXml(item.verifyUrl.slice(0, 44))}</text>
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

export const buildTagsPdfBlob = (items: TagCardItem[]): Blob => {
  const pageWidth = 595;
  const pageHeight = 842;
  const objects: string[] = [];
  const pageObjectIds: number[] = [];

  // 1: Catalog, 2: Pages, 3: Helvetica, 4: Courier-Bold
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objects.push('__PAGES_PLACEHOLDER__');
  objects.push('3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');
  objects.push('4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >> endobj');

  let nextObjId = 5;

  for (const item of items) {
    const contentId = nextObjId++;
    const pageId = nextObjId++;
    pageObjectIds.push(pageId);

    const streamLines = [
      'BT',
      '/F4 24 Tf 60 720 Td (' + escapePdfText(item.brandName) + ') Tj',
      '/F3 12 Tf 0 -30 Td (Product: ' + escapePdfText(item.productName) + ') Tj',
      '/F3 11 Tf 0 -20 Td (Variant: ' + escapePdfText(item.size) + ' / ' + escapePdfText(item.color) + ' | Price: BDT ' + item.price + ') Tj',
      '0 -50 Td (----------------------------------------) Tj',
      '/F4 14 Tf 0 -28 Td (BACK - SKU: ' + escapePdfText(item.sku) + ') Tj',
      '/F3 10 Tf 0 -20 Td (Verify URL: ' + escapePdfText(item.verifyUrl) + ') Tj',
      'ET',
    ].join('\n');

    const streamBytes = new TextEncoder().encode(streamLines);
    objects.push(
      `${contentId} 0 obj << /Length ${streamBytes.length} >>\nstream\n${streamLines}\nendstream\nendobj`
    );
    objects.push(
      `${pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F3 3 0 R /F4 4 0 R >> >> /Contents ${contentId} 0 R >> endobj`
    );
  }

  const kidsStr = pageObjectIds.map(id => `${id} 0 R`).join(' ');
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

export const downloadTagsPdf = (items: TagCardItem[], fileName = 'nomad-tags.pdf'): void => {
  if (items.length === 0) return;
  const blob = buildTagsPdfBlob(items);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

export const printTwoSidedTags = (items: TagCardItem[], qrSvgMap?: Record<string, string>): void => {
  if (items.length === 0) return;
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;

  const cardsHtml = items
    .map(item => {
      const svgMarkup = buildTwoSidedTagSvg(item, qrSvgMap?.[item.key]);
      return `<div class="tag-sheet">${svgMarkup}</div>`;
    })
    .join('');

  win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Bulk 2-Sided Tags</title>
    <style>
      body { margin: 0; padding: 16px; background: #fff; font-family: monospace; }
      .tag-sheet { page-break-inside: avoid; margin-bottom: 16px; display: flex; justify-content: center; }
      svg { max-width: 100%; height: auto; }
      @media print { body { padding: 0; } }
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
    .map(i => `${i.sku} (${i.size}/${i.color}) -> ${i.verifyUrl}`)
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
