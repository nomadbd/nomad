import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Product } from './products.types';
import { BrandQrCode } from '@/components/ui/BrandQrCode';
import {
  TagCardItem,
  TagExportMode,
  TagPricingOptions,
  buildTagCardSvg,
  collectQrSvgMapFromContainer,
  downloadSvgFile,
  downloadTagsPdf,
  flattenProductTagItems,
  printTwoSidedTags,
  shareTagItems,
} from './tagExportUtils';

interface BulkTagStudioModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
  pricing?: TagPricingOptions;
}

export const BulkTagStudioModal: React.FC<BulkTagStudioModalProps> = ({
  isOpen,
  products,
  onClose,
  onNotify,
  pricing,
}) => {
  const allItems = useMemo(() => flattenProductTagItems(products), [products]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => allItems.map(i => i.key));
  const [activeSide, setActiveSide] = useState<'front' | 'back' | 'both'>('both');

  React.useEffect(() => {
    setSelectedKeys(allItems.map(i => i.key));
  }, [allItems]);

  if (!isOpen) return null;

  const selectedSet = new Set(selectedKeys);
  const activeItems: TagCardItem[] = allItems.filter(i => selectedSet.has(i.key));
  const exportMode: TagExportMode =
    activeSide === 'front' ? 'front-only' : activeSide === 'back' ? 'back-only' : 'two-sided';

  const toggleKey = (key: string) => {
    setSelectedKeys(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));
  };

  const toggleAll = () => {
    if (selectedKeys.length === allItems.length) {
      setSelectedKeys([]);
    } else {
      setSelectedKeys(allItems.map(i => i.key));
    }
  };

  const collectQrSvgMap = (): Record<string, string> => {
    const container = document.getElementById('bulk-tag-qr-render-pool');
    return collectQrSvgMapFromContainer(container, activeItems.map(i => i.key));
  };

  const handleDownloadSvgs = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    const qrMap = collectQrSvgMap();
    activeItems.forEach(item => {
      const svg = buildTagCardSvg(item, {
        mode: exportMode,
        qrSvgMarkup: qrMap[item.key],
        pricing,
      });
      const suffix = exportMode === 'front-only' ? 'front' : exportMode === 'back-only' ? 'back' : '2sided';
      downloadSvgFile(svg, `${item.sku}-${suffix}-tag.svg`);
    });
    onNotify(`Downloaded ${activeItems.length} SVG tag card(s).`);
  };

  const handleDownloadPdf = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    downloadTagsPdf(activeItems, `nomad-tags-${activeItems.length}.pdf`, {
      mode: exportMode,
      pricing,
    });
    onNotify(`Exported PDF for ${activeItems.length} tag(s).`);
  };

  const handlePrint = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    const qrMap = collectQrSvgMap();
    printTwoSidedTags(activeItems, qrMap, {
      mode: exportMode,
      pricing,
    });
  };

  const handleShare = async () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    await shareTagItems(activeItems, msg => onNotify(msg));
  };

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.82)',
        zIndex: 100000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '860px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: '#070707',
          border: '1px solid #2a2a2a',
          borderRadius: '6px',
          padding: '18px',
          color: '#fff',
          fontFamily: 'monospace',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1f1f1f', paddingBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '1px' }}>
              2-SIDED TAG STUDIO ({activeItems.length}/{allItems.length})
            </div>
            <div style={{ fontSize: '10px', color: '#888', marginTop: '2px' }}>
              VARIANT-LEVEL QR + SKU EXPORT
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'transparent', border: '1px solid #333', color: '#fff', padding: '4px 10px', cursor: 'pointer', fontSize: '12px' }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button type="button" onClick={toggleAll} style={{ background: '#111', border: '1px solid #444', color: '#fff', padding: '6px 10px', fontSize: '10px', cursor: 'pointer' }}>
              {selectedKeys.length === allItems.length ? 'UNSELECT ALL' : 'SELECT ALL VARIANTS'}
            </button>
            {(['both', 'front', 'back'] as const).map(side => (
              <button
                key={side}
                type="button"
                onClick={() => setActiveSide(side)}
                style={{
                  background: activeSide === side ? '#fff' : '#111',
                  color: activeSide === side ? '#000' : '#ccc',
                  border: '1px solid #444',
                  padding: '6px 10px',
                  fontSize: '10px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {side.toUpperCase()}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button type="button" onClick={handleDownloadPdf} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              PDF
            </button>
            <button type="button" onClick={handleDownloadSvgs} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              SVG ({activeItems.length})
            </button>
            <button type="button" onClick={handlePrint} style={{ background: '#fff', border: '1px solid #fff', color: '#000', padding: '6px 12px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              PRINT
            </button>
            <button type="button" onClick={handleShare} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              SHARE
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
          {allItems.map(item => {
            const checked = selectedSet.has(item.key);
            const cardSvg = buildTagCardSvg(item, { mode: exportMode, pricing });
            return (
              <div
                key={item.key}
                onClick={() => toggleKey(item.key)}
                style={{
                  border: checked ? '1px solid #fff' : '1px solid #222',
                  backgroundColor: '#0c0c0c',
                  borderRadius: '4px',
                  padding: '10px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px' }}>
                  <span style={{ fontWeight: 700, color: '#fff' }}>{item.sku}</span>
                  <span style={{ color: '#888' }}>{item.size} / {item.color}</span>
                </div>

                <div
                  style={{
                    background: '#e9e7e2',
                    borderRadius: '4px',
                    padding: '8px',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    overflow: 'hidden',
                  }}
                  dangerouslySetInnerHTML={{ __html: cardSvg }}
                />
              </div>
            );
          })}
        </div>

        <div id="bulk-tag-qr-render-pool" style={{ position: 'fixed', left: '-9999px', top: 0, pointerEvents: 'none' }}>
          {activeItems.map(item => (
            <div key={item.key} data-tag-key={item.key}>
              <BrandQrCode value={item.verifyUrl} size={112} quietZone={4} />
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
};
