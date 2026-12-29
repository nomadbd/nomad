import React, { useMemo, useState } from 'react';
import { CheckIcon } from '@/components/icons';
import { Product } from './products.types';
import { BulkTagStudioModal } from './BulkTagStudioModal';
import {
  buildTwoSidedTagSvg,
  downloadSvgFile,
  downloadTagsPdf,
  flattenProductTagItems,
  printTwoSidedTags,
  shareTagItems,
} from './tagExportUtils';

interface ProductBulkBarProps {
  filteredProducts: Product[];
  selectedProductIds: Array<string | number>;
  onToggleProduct: (id: string | number) => void;
  onToggleAllFiltered: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const ProductBulkBar: React.FC<ProductBulkBarProps> = ({
  filteredProducts,
  selectedProductIds,
  onToggleAllFiltered,
  onNotify,
}) => {
  const [studioOpen, setStudioOpen] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedProductIds.map(String)),
    [selectedProductIds]
  );

  const isAllFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every(p => selectedSet.has(String(p.id)));

  const selectedProducts = useMemo(
    () => filteredProducts.filter(p => selectedSet.has(String(p.id))),
    [filteredProducts, selectedSet]
  );

  const tagItems = useMemo(
    () => flattenProductTagItems(selectedProducts),
    [selectedProducts]
  );

  if (filteredProducts.length === 0 && selectedProductIds.length === 0) return null;

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          backgroundColor: selectedProductIds.length > 0 ? '#111' : '#0a0a0a',
          border: '1px solid #222',
          borderRadius: '4px',
          padding: '10px 14px',
          marginBottom: '10px',
          fontFamily: 'monospace',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            onClick={onToggleAllFiltered}
            style={{
              width: '18px',
              height: '18px',
              borderRadius: '3px',
              border: isAllFilteredSelected ? '1px solid #fff' : '1px solid #444',
              backgroundColor: isAllFilteredSelected ? '#fff' : '#000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            {isAllFilteredSelected && <CheckIcon width="11" height="11" stroke="#000" strokeWidth="3.5" />}
          </div>
          <span
            onClick={onToggleAllFiltered}
            style={{ fontSize: '11px', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
          >
            SELECT ALL FILTERED ({filteredProducts.length})
          </span>
        </div>

        {selectedProductIds.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              style={{ background: '#fff', color: '#000', border: '1px solid #fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', borderRadius: '2px' }}
            >
              2-SIDED TAGS ({tagItems.length})
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTagsPdf(tagItems, `nomad-tags-${tagItems.length}.pdf`);
                onNotify(`Exported PDF for ${tagItems.length} variant tag(s).`);
              }}
              style={{ background: '#000', color: '#fff', border: '1px solid #444', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', borderRadius: '2px' }}
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => {
                tagItems.forEach(item => downloadSvgFile(buildTwoSidedTagSvg(item), `${item.sku}-tag.svg`));
                onNotify(`Downloaded ${tagItems.length} SVG tag(s).`);
              }}
              style={{ background: '#000', color: '#fff', border: '1px solid #444', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', borderRadius: '2px' }}
            >
              SVG
            </button>
            <button
              type="button"
              onClick={() => printTwoSidedTags(tagItems)}
              style={{ background: '#000', color: '#fff', border: '1px solid #444', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', borderRadius: '2px' }}
            >
              PRINT
            </button>
            <button
              type="button"
              onClick={() => shareTagItems(tagItems, msg => onNotify(msg))}
              style={{ background: '#000', color: '#fff', border: '1px solid #444', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer', borderRadius: '2px' }}
            >
              SHARE
            </button>
          </div>
        )}
      </div>

      <BulkTagStudioModal
        isOpen={studioOpen}
        products={selectedProducts}
        onClose={() => setStudioOpen(false)}
        onNotify={onNotify}
      />
    </>
  );
};
