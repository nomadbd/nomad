import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Product } from './products.types';
import {
  SheetPaperSize,
  TagCardItem,
  TagExportMode,
  TagPricingOptions,
  TagsPerPage,
  buildTagCardSvg,
  downloadSvgZip,
  downloadTagsCsv,
  downloadTagsJson,
  flattenProductTagItems,
  printTagSheets,
} from './tagExportUtils';

interface BulkTagStudioModalProps {
  isOpen: boolean;
  products: Product[];
  onClose: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export const BulkTagStudioModal: React.FC<BulkTagStudioModalProps> = ({
  isOpen,
  products,
  onClose,
  onNotify,
}) => {
  const allItems = useMemo(() => flattenProductTagItems(products), [products]);
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => allItems.map(i => i.key));
  const [activeSide, setActiveSide] = useState<'front' | 'back' | 'both'>('both');
  const [search, setSearch] = useState('');
  const [vatRate, setVatRate] = useState<number>(0);
  const [vatMode, setVatMode] = useState<'inclusive' | 'exclusive'>('inclusive');
  const [currencySymbol, setCurrencySymbol] = useState<string>('৳');
  const [showCutGuides, setShowCutGuides] = useState<boolean>(true);
  const [sheetPaper, setSheetPaper] = useState<SheetPaperSize>('A4');
  const [tagsPerPage, setTagsPerPage] = useState<TagsPerPage>(2);

  React.useEffect(() => {
    setSelectedKeys(allItems.map(i => i.key));
  }, [allItems]);

  if (!isOpen) return null;

  const query = search.trim().toLowerCase();
  const visibleItems = query
    ? allItems.filter(
        i =>
          i.sku.toLowerCase().includes(query) ||
          i.productName.toLowerCase().includes(query) ||
          i.size.toLowerCase().includes(query) ||
          i.color.toLowerCase().includes(query)
      )
    : allItems;

  const selectedSet = new Set(selectedKeys);
  const activeItems: TagCardItem[] = allItems.filter(i => selectedSet.has(i.key));
  const exportMode: TagExportMode =
    activeSide === 'front' ? 'front-only' : activeSide === 'back' ? 'back-only' : 'two-sided';

  const pricing: TagPricingOptions = {
    vatRatePercent: vatRate,
    vatMode,
    currencySymbol,
  };

  const toggleKey = (key: string) => {
    setSelectedKeys(prev => (prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]));
  };

  const toggleVisible = () => {
    const visibleKeys = visibleItems.map(i => i.key);
    const allVisibleSelected = visibleKeys.length > 0 && visibleKeys.every(k => selectedSet.has(k));
    if (allVisibleSelected) {
      setSelectedKeys(prev => prev.filter(k => !visibleKeys.includes(k)));
    } else {
      setSelectedKeys(prev => Array.from(new Set([...prev, ...visibleKeys])));
    }
  };

  const handleDownloadZip = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    const suffix = exportMode === 'front-only' ? 'front' : exportMode === 'back-only' ? 'back' : '2sided';
    downloadSvgZip(activeItems, `nomad-tags-${suffix}-${activeItems.length}.zip`, {
      mode: exportMode,
      pricing,
      showCutGuides,
    });
    onNotify(`Downloaded ZIP with ${activeItems.length} SVG tag(s) + CSV/JSON.`);
  };

  const handleDownloadCsv = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    downloadTagsCsv(activeItems, `nomad-tags-back-${activeItems.length}.csv`, pricing);
    onNotify(`Downloaded CSV (${activeItems.length}).`);
  };

  const handleDownloadJson = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    downloadTagsJson(activeItems, `nomad-tags-manifest-${activeItems.length}.json`, pricing);
    onNotify(`Downloaded JSON (${activeItems.length}).`);
  };

  const handlePrintOrPdf = () => {
    if (activeItems.length === 0) {
      onNotify('Select at least one variant tag.', 'error');
      return;
    }
    printTagSheets(activeItems, {
      mode: exportMode,
      pricing,
      showCutGuides,
      sheetPaper,
      tagsPerPage,
    });
  };

  const allVisibleSelected =
    visibleItems.length > 0 && visibleItems.every(i => selectedSet.has(i.key));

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
          maxWidth: '920px',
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
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1f1f1f', paddingBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '1px' }}>
              TAG STUDIO ({activeItems.length}/{allItems.length})
            </div>
            <div style={{ fontSize: '10px', color: '#888', marginTop: '2px' }}>
              SVG ZIP · CSV · JSON · PRINT / PDF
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
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search SKU / size / color..."
              style={{
                background: '#111',
                border: '1px solid #333',
                color: '#fff',
                padding: '6px 9px',
                fontSize: '10px',
                width: '175px',
              }}
            />
            <button type="button" onClick={toggleVisible} style={{ background: '#111', border: '1px solid #444', color: '#fff', padding: '6px 10px', fontSize: '10px', cursor: 'pointer' }}>
              {allVisibleSelected ? 'UNSELECT' : 'SELECT'}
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
            <button type="button" onClick={handleDownloadZip} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              SVG ZIP ({activeItems.length})
            </button>
            <button type="button" onClick={handleDownloadCsv} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              CSV
            </button>
            <button type="button" onClick={handleDownloadJson} style={{ background: '#111', border: '1px solid #555', color: '#fff', padding: '6px 10px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              JSON
            </button>
            <button type="button" onClick={handlePrintOrPdf} style={{ background: '#fff', border: '1px solid #fff', color: '#000', padding: '6px 12px', fontSize: '10px', fontWeight: 700, cursor: 'pointer' }}>
              PRINT / PDF
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', fontSize: '10px', color: '#bbb', background: '#0c0c0c', padding: '8px 10px', border: '1px solid #1e1e1e', borderRadius: '4px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            PAPER
            <select
              value={sheetPaper}
              onChange={e => setSheetPaper(e.target.value as SheetPaperSize)}
              style={{ background: '#141414', border: '1px solid #333', color: '#fff', padding: '3px 6px' }}
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            PER PAGE
            <select
              value={tagsPerPage}
              onChange={e => setTagsPerPage(Number(e.target.value) as TagsPerPage)}
              style={{ background: '#141414', border: '1px solid #333', color: '#fff', padding: '3px 6px' }}
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={4}>4</option>
              <option value={6}>6</option>
            </select>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            CUR
            <input
              type="text"
              value={currencySymbol}
              onChange={e => setCurrencySymbol(e.target.value || '৳')}
              style={{ width: '36px', background: '#141414', border: '1px solid #333', color: '#fff', padding: '3px 5px' }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            VAT %
            <input
              type="number"
              min={0}
              step={0.5}
              value={vatRate}
              onChange={e => setVatRate(Math.max(0, Number(e.target.value) || 0))}
              style={{ width: '54px', background: '#141414', border: '1px solid #333', color: '#fff', padding: '3px 5px' }}
            />
          </label>
          <select
            value={vatMode}
            onChange={e => setVatMode(e.target.value as 'inclusive' | 'exclusive')}
            style={{ background: '#141414', border: '1px solid #333', color: '#fff', padding: '3px 6px' }}
          >
            <option value="inclusive">VAT Incl.</option>
            <option value="exclusive">VAT Excl.</option>
          </select>
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={showCutGuides}
              onChange={e => setShowCutGuides(e.target.checked)}
            />
            CUT MARKS
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '12px' }}>
          {visibleItems.map(item => {
            const checked = selectedSet.has(item.key);
            const cardSvg = buildTagCardSvg(item, {
              mode: exportMode,
              pricing,
              showCutGuides,
            });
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
      </div>
    </div>,
    document.body
  );
};
