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
    <title></title>
    <style>
      @page { size: A4 portrait; margin: 0; }
      html, body { margin: 0; padding: 0; background: #ffffff; font-family: 'Helvetica Neue', 'Inter', Arial, sans-serif; }
      .tag-sheet { page-break-inside: avoid; break-inside: avoid; padding: 8mm 12mm; display: flex; justify-content: center; box-sizing: border-box; }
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
