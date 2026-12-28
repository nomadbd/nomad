import React from 'react';
import { SizeChartData } from '@/components/products/productTypes';

interface ProductCreateViewProps {
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  submitting: boolean;
  uploadingMedia: boolean;
  newCategory: string;
  setNewCategory: (val: string) => void;
  newName: string;
  setNewName: (val: string) => void;
  newDescription: string;
  handleDescriptionChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  newPrice: string;
  setNewPrice: (val: string) => void;
  newStock: string;
  setNewStock: (val: string) => void;
  newFit: string;
  setNewFit: (val: string) => void;
  newGsm: string;
  setNewGsm: (val: string) => void;
  newSizes: string;
  setNewSizes: (val: string) => void;
  newColors: string;
  setNewColors: (val: string) => void;
  newMaterial: string;
  setNewMaterial: (val: string) => void;
  newCare: string;
  setNewCare: (val: string) => void;
  newMadeIn: string;
  setNewMadeIn: (val: string) => void;
  newDetails: string;
  setNewDetails: (val: string) => void;
  newSizeChart: SizeChartData;
  setNewSizeChart: (val: SizeChartData) => void;
  newVariantSkuOverrides?: Record<string, string>;
  setNewVariantSkuOverrides?: (val: Record<string, string>) => void;
  mediaPreviews: { url: string; type: 'image' | 'video' }[];
  handleMediaChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeSelectedMedia: (index: number) => void;
}

export const ProductCreateView: React.FC<ProductCreateViewProps> = ({
  onClose,
  onSubmit,
  submitting,
  uploadingMedia,
  newCategory,
  setNewCategory,
  newName,
  setNewName,
  newDescription,
  handleDescriptionChange,
  newPrice,
  setNewPrice,
  newStock,
  setNewStock,
  newFit,
  setNewFit,
  newGsm,
  setNewGsm,
  newSizes,
  setNewSizes,
  newColors,
  setNewColors,
  newMaterial,
  setNewMaterial,
  newCare,
  setNewCare,
  newMadeIn,
  setNewMadeIn,
  newDetails,
  setNewDetails,
  newSizeChart,
  setNewSizeChart,
  newVariantSkuOverrides = {},
  setNewVariantSkuOverrides,
  mediaPreviews,
  handleMediaChange,
  removeSelectedMedia
}) => {
  const columns = newSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = newSizeChart.rows || [];

  const parsedSizes = (newSizes || '').split(',').map(s => s.trim()).filter(Boolean);
  const parsedColors = (newColors || '').split(',').map(c => c.trim().toUpperCase()).filter(Boolean);
  const previewPairs = (parsedSizes.length ? parsedSizes : ['STD']).flatMap(sz =>
    (parsedColors.length ? parsedColors : ['STD']).map(clr => ({
      key: `${sz.toUpperCase()}::${clr.toUpperCase()}`,
      label: `${sz} / ${clr}`,
    }))
  );

  const updateRowMeasurement = (rowIdx: number, col: string, value: string) => {
    const nextRows = rows.map((r, i) =>
      i === rowIdx
        ? { ...r, measurements: { ...(r.measurements || {}), [col]: value } }
        : r
    );
    setNewSizeChart({ ...newSizeChart, columns, rows: nextRows });
  };

  const updateRowSize = (rowIdx: number, size: string) => {
    const nextRows = rows.map((r, i) => (i === rowIdx ? { ...r, size } : r));
    setNewSizeChart({ ...newSizeChart, columns, rows: nextRows });
  };

  const addSizeRow = () => {
    setNewSizeChart({
      ...newSizeChart,
      columns,
      rows: [...rows, { size: '', measurements: {} }]
    });
  };

  const removeSizeRow = (rowIdx: number) => {
    setNewSizeChart({
      ...newSizeChart,
      columns,
      rows: rows.filter((_, i) => i !== rowIdx)
    });
  };

  return (
    <div className="admin-products-container animate-fade-in" style={{ width: '100%', maxWidth: '100%', minHeight: '100vh', backgroundColor: '#000', padding: '16px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #1a1a1a', paddingBottom: '12px' }}>
          <h2 style={{ color: '#fff', fontSize: '15px', letterSpacing: '2px', margin: 0, fontWeight: '600' }}>ADD NEW PRODUCT</h2>
          <button
            type="button"
            onClick={onClose}
            className="smooth-transition"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '50%',
              width: '30px',
              height: '30px',
              color: '#c4c4c4',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              lineHeight: 1,
              fontSize: '13px'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#ef4444';
              e.currentTarget.style.color = '#fff';
              e.currentTarget.style.borderColor = '#ef4444';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.color = '#c4c4c4';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>✕</span>
          </button>
        </div>

        <form onSubmit={onSubmit} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '62px', height: '62px', border: '1px dashed #3a3a3a', borderRadius: '6px', cursor: 'pointer', backgroundColor: '#070707', flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#b8b8b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span style={{ fontSize: '9px', color: '#b8b8b8', marginTop: '3px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Upload</span>
              <input type="file" multiple accept="image/*,video/*" onChange={handleMediaChange} style={{ display: 'none' }} />
            </label>
            <div style={{ flex: '1 1 200px' }}>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category (e.g. APPAREL)"
                className="minimal-input"
              />
            </div>
          </div>

          {mediaPreviews.length > 0 && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {mediaPreviews.map((media, idx) => (
                <div key={idx} style={{ position: 'relative', width: '56px', height: '56px', border: '1px solid #333', borderRadius: '6px', backgroundColor: '#000', overflow: 'visible' }}>
                  {media.type === 'video' ? (
                    <video src={media.url} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  ) : (
                    <img src={media.url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  )}
                  <button
                    type="button"
                    onClick={() => removeSelectedMedia(idx)}
                    className="smooth-transition"
                    style={{
                      position: 'absolute',
                      top: '-6px',
                      right: '-6px',
                      background: '#ef4444',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '50%',
                      width: '18px',
                      height: '18px',
                      fontSize: '10px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                      lineHeight: 1,
                      fontWeight: 'bold'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>✕</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Product Name *"
              className="minimal-input"
            />
            <input
              type="number"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price (৳) *"
              className="minimal-input"
            />
            <input
              type="number"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              placeholder="Stock Quantity"
              className="minimal-input"
            />
          </div>

          <div>
            <textarea
              value={newDescription}
              onChange={handleDescriptionChange}
              placeholder="Description (Bio)"
              rows={2}
              className="minimal-input"
              style={{ resize: 'none' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px 16px' }}>
            <input type="text" value={newFit} onChange={(e) => setNewFit(e.target.value)} placeholder="Fit (e.g. Relaxed Fit)" className="minimal-input" />
            <input type="text" value={newGsm} onChange={(e) => setNewGsm(e.target.value)} placeholder="GSM (e.g. 220)" className="minimal-input" />
            <input type="text" value={newSizes} onChange={(e) => setNewSizes(e.target.value)} placeholder="Sizes (e.g. S, M, L, XL)" className="minimal-input" />
            <input type="text" value={newColors} onChange={(e) => setNewColors(e.target.value)} placeholder="Colors (e.g. BLACK, WHITE)" className="minimal-input" />
            <input type="text" value={newMaterial} onChange={(e) => setNewMaterial(e.target.value)} placeholder="Material (e.g. 100% Combed Cotton)" className="minimal-input" />
            <input type="text" value={newCare} onChange={(e) => setNewCare(e.target.value)} placeholder="Care (e.g. Machine Wash Cold)" className="minimal-input" />
            <input type="text" value={newMadeIn} onChange={(e) => setNewMadeIn(e.target.value)} placeholder="Made In (e.g. Bangladesh)" className="minimal-input" />
          </div>

          {setNewVariantSkuOverrides && previewPairs.length > 0 && (
            <div style={{ border: '1px solid #1f1f1f', borderRadius: '6px', padding: '12px', backgroundColor: '#060606' }}>
              <div style={{ fontSize: '10px', color: '#c4c4c4', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: '8px' }}>
                Variant SKUs ({previewPairs.length})
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '8px' }}>
                {previewPairs.map((pair) => (
                  <div key={pair.key} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '9px', color: '#8f8f8f', fontFamily: 'monospace' }}>{pair.label}</span>
                    <input
                      type="text"
                      value={newVariantSkuOverrides[pair.key] ?? ''}
                      onChange={(e) =>
                        setNewVariantSkuOverrides({
                          ...newVariantSkuOverrides,
                          [pair.key]: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="Auto-generated SKU"
                      className="minimal-input"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ border: '1px solid #1f1f1f', borderRadius: '6px', padding: '12px', backgroundColor: '#060606' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '10px', color: '#c4c4c4', letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'monospace' }}>
                Size Chart
              </span>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <select
                  value={newSizeChart.unit || 'in'}
                  onChange={(e) => setNewSizeChart({ ...newSizeChart, unit: e.target.value })}
                  style={{ background: '#0e0e0e', color: '#e5e5e5', border: '1px solid #2b2b2b', borderRadius: '4px', padding: '4px 8px', fontSize: '11px' }}
                >
                  <option value="in">in</option>
                  <option value="cm">cm</option>
                </select>
                <button
                  type="button"
                  onClick={addSizeRow}
                  style={{ background: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid #2e2e2e', borderRadius: '4px', padding: '4px 10px', fontSize: '10px', cursor: 'pointer' }}
                >
                  + ROW
                </button>
              </div>
            </div>

            <input
              type="text"
              value={newSizeChart.model_info || ''}
              onChange={(e) => setNewSizeChart({ ...newSizeChart, model_info: e.target.value })}
              placeholder="Model info (e.g. Model is 183cm / 6'0&quot; and wears size L)"
              className="minimal-input"
              style={{ marginBottom: '10px' }}
            />

            {rows.map((r, rIdx) => (
              <div key={rIdx} style={{ display: 'grid', gridTemplateColumns: '70px repeat(3, 1fr) 28px', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  value={r.size}
                  onChange={(e) => updateRowSize(rIdx, e.target.value)}
                  placeholder="Size"
                  className="minimal-input"
                />
                {columns.map((col) => (
                  <input
                    key={col}
                    type="text"
                    value={r.measurements?.[col] ?? ''}
                    onChange={(e) => updateRowMeasurement(rIdx, col, e.target.value)}
                    placeholder={col}
                    className="minimal-input"
                  />
                ))}
                <button
                  type="button"
                  onClick={() => removeSizeRow(rIdx)}
                  style={{ background: 'transparent', color: '#c4c4c4', border: '1px solid #2a2a2a', borderRadius: '4px', height: '26px', cursor: 'pointer', fontSize: '10px' }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div>
            <textarea
              value={newDetails}
              onChange={(e) => setNewDetails(e.target.value)}
              placeholder="Details (Product Details)"
              rows={3}
              className="minimal-input"
              style={{ resize: 'none' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              type="button"
              onClick={onClose}
              className="smooth-transition"
              style={{
                flex: 1,
                background: 'transparent',
                border: '1px solid #333',
                borderRadius: '6px',
                color: '#c4c4c4',
                padding: '11px',
                fontSize: '11px',
                letterSpacing: '1px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingMedia}
              className="smooth-transition"
              style={{
                flex: 1,
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                borderRadius: '6px',
                color: '#fff',
                padding: '11px',
                fontSize: '11px',
                letterSpacing: '1px',
                fontWeight: '600',
                cursor: 'pointer'
              }}
            >
              {uploadingMedia ? 'UPLOADING MEDIA...' : submitting ? 'SAVING...' : 'CREATE PRODUCT'}
            </button>
          </div>
        </form>
      </div>
      <style>{`
        .minimal-input {
          background: transparent !important;
          border: none !important;
          border-bottom: 1px solid #2b2b2b !important;
          color: #fff !important;
          font-size: 11px !important;
          outline: none !important;
          padding: 7px 0 !important;
          width: 100%;
          box-sizing: border-box;
          transition: border-color 0.2s ease;
          font-family: inherit;
        }
        .minimal-input:focus {
          border-bottom-color: #777 !important;
        }
        .minimal-input::placeholder {
          color: #b8b8b8;
        }
      `}</style>
    </div>
  );
};
