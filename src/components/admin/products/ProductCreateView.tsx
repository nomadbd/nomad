import React from 'react';
import { SizeChartData } from '@/components/products/productTypes';

type RetentionYearsOption = 10 | 20 | 30;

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
  newSizes: string;
  setNewSizes: (val: string) => void;
  newColors: string;
  setNewColors: (val: string) => void;
  newMaterial: string;
  setNewMaterial: (val: string) => void;
  newCare?: string;
  setNewCare?: (val: string) => void;
  newSizeChart: SizeChartData;
  setNewSizeChart: (val: SizeChartData) => void;
  newRetentionYears?: RetentionYearsOption;
  setNewRetentionYears?: (val: RetentionYearsOption) => void;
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
  newSizes,
  setNewSizes,
  newColors,
  setNewColors,
  newMaterial,
  setNewMaterial,
  newCare = '',
  setNewCare,
  newSizeChart,
  setNewSizeChart,
  newRetentionYears = 20,
  setNewRetentionYears,
  newVariantSkuOverrides = {},
  setNewVariantSkuOverrides,
  mediaPreviews,
  handleMediaChange,
  removeSelectedMedia,
}) => {
  const columns = newSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = newSizeChart.rows || [];

  const parsedSizes = (newSizes || '').split(',').map((s) => s.trim()).filter(Boolean);
  const parsedColors = (newColors || '').split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
  const previewPairs = (parsedSizes.length ? parsedSizes : ['STD']).flatMap((sz) =>
    (parsedColors.length ? parsedColors : ['STD']).map((clr) => ({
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
      rows: [...rows, { size: '', measurements: {} }],
    });
  };

  const removeSizeRow = (rowIdx: number) => {
    setNewSizeChart({
      ...newSizeChart,
      columns,
      rows: rows.filter((_, i) => i !== rowIdx),
    });
  };

  return (
    <div
      className="admin-products-container animate-fade-in"
      style={{
        width: '100%',
        maxWidth: '100%',
        minHeight: '100vh',
        backgroundColor: '#000',
        padding: '12px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: '680px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            borderBottom: '1px solid #1b1d21',
            paddingBottom: '8px',
          }}
        >
          <h2 style={{ color: '#e5e7eb', fontSize: '12px', letterSpacing: '2px', margin: 0, fontWeight: 600 }}>
            NEW PRODUCT
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="smooth-transition"
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid #262930',
              borderRadius: '50%',
              width: '26px',
              height: '26px',
              color: '#cbd5e1',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 0,
              lineHeight: 1,
              fontSize: '12px',
            }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={onSubmit} className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '32px',
                padding: '0 11px',
                border: '1px dashed #32363f',
                borderRadius: '6px',
                cursor: 'pointer',
                backgroundColor: '#090a0c',
                flexShrink: 0,
              }}
            >
              <span style={{ fontSize: '10px', color: '#cbd5e1', fontWeight: 600, letterSpacing: '0.7px', fontFamily: 'monospace' }}>
                + MEDIA
              </span>
              <input type="file" multiple accept="image/*,video/*" onChange={handleMediaChange} style={{ display: 'none' }} />
            </label>

            <div style={{ flex: '1 1 180px' }}>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="CATEGORY"
                className="minimal-input"
              />
            </div>

            {setNewRetentionYears && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#090a0c',
                  border: '1px solid #22252b',
                  borderRadius: '6px',
                  padding: '0 8px',
                  height: '32px',
                }}
              >
                <span style={{ fontSize: '9px', color: '#9ca3af', fontFamily: 'monospace', fontWeight: 600 }}>RETENTION</span>
                <select
                  value={newRetentionYears}
                  onChange={(e) => setNewRetentionYears(Number(e.target.value) as RetentionYearsOption)}
                  style={{
                    background: 'transparent',
                    color: '#e5e7eb',
                    border: 'none',
                    fontSize: '10px',
                    fontFamily: 'monospace',
                    fontWeight: 600,
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value={10} style={{ background: '#0b0c0e' }}>10Y</option>
                  <option value={20} style={{ background: '#0b0c0e' }}>20Y</option>
                  <option value={30} style={{ background: '#0b0c0e' }}>30Y</option>
                </select>
              </div>
            )}
          </div>

          {mediaPreviews.length > 0 && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {mediaPreviews.map((media, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'relative',
                    width: '48px',
                    height: '48px',
                    border: '1px solid #2b2e36',
                    borderRadius: '5px',
                    backgroundColor: '#000',
                  }}
                >
                  {media.type === 'video' ? (
                    <video
                      src={media.url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  ) : (
                    <img
                      src={media.url}
                      alt="preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeSelectedMedia(idx)}
                    style={{
                      position: 'absolute',
                      top: '-5px',
                      right: '-5px',
                      background: '#ef4444',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '50%',
                      width: '16px',
                      height: '16px',
                      fontSize: '9px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                      fontWeight: 700,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="NAME *" className="minimal-input" />
            <input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="PRICE *" className="minimal-input" />
            <input type="number" value={newStock} onChange={(e) => setNewStock(e.target.value)} placeholder="STOCK" className="minimal-input" />
          </div>

          <textarea
            value={newDescription}
            onChange={handleDescriptionChange}
            placeholder="SHORT DESCRIPTION"
            rows={2}
            className="minimal-input"
            style={{ resize: 'none' }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 12px' }}>
            <input type="text" value={newMaterial} onChange={(e) => setNewMaterial(e.target.value)} placeholder="MATERIAL" className="minimal-input" />
            <input type="text" value={newSizes} onChange={(e) => setNewSizes(e.target.value)} placeholder="SIZES (S, M, L)" className="minimal-input" />
            <input type="text" value={newColors} onChange={(e) => setNewColors(e.target.value)} placeholder="COLORS (BLK, WHT)" className="minimal-input" />
          </div>

          {setNewVariantSkuOverrides && previewPairs.length > 0 && (
            <div style={{ border: '1px solid #1b1d21', borderRadius: '6px', padding: '9px 10px', backgroundColor: '#07080a' }}>
              <div
                style={{
                  fontSize: '9px',
                  color: '#9ca3af',
                  letterSpacing: '1px',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  marginBottom: '6px',
                }}
              >
                SKU MATRIX · {previewPairs.length}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '6px 10px' }}>
                {previewPairs.map((pair) => (
                  <div key={pair.key} style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                    <span style={{ fontSize: '9px', color: '#7c8492', fontFamily: 'monospace' }}>{pair.label}</span>
                    <input
                      type="text"
                      value={newVariantSkuOverrides[pair.key] ?? ''}
                      onChange={(e) =>
                        setNewVariantSkuOverrides({
                          ...newVariantSkuOverrides,
                          [pair.key]: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="AUTO"
                      className="minimal-input"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ border: '1px solid #1b1d21', borderRadius: '6px', padding: '9px 10px', backgroundColor: '#07080a' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '6px',
                gap: '8px',
              }}
            >
              <span style={{ fontSize: '9px', color: '#9ca3af', letterSpacing: '1px', fontFamily: 'monospace', fontWeight: 600 }}>
                SIZE CHART
              </span>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <select
                  value={newSizeChart.unit || 'in'}
                  onChange={(e) => setNewSizeChart({ ...newSizeChart, unit: e.target.value })}
                  style={{
                    background: '#0e1014',
                    color: '#d1d5db',
                    border: '1px solid #262930',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    fontSize: '10px',
                    fontFamily: 'monospace',
                  }}
                >
                  <option value="in">in</option>
                  <option value="cm">cm</option>
                </select>
                <button
                  type="button"
                  onClick={addSizeRow}
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    color: '#e5e7eb',
                    border: '1px solid #282c34',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    fontSize: '9px',
                    fontFamily: 'monospace',
                    cursor: 'pointer',
                  }}
                >
                  + ROW
                </button>
              </div>
            </div>

            <input
              type="text"
              value={newSizeChart.model_info || ''}
              onChange={(e) => setNewSizeChart({ ...newSizeChart, model_info: e.target.value })}
              placeholder="MODEL INFO"
              className="minimal-input"
              style={{ marginBottom: '6px' }}
            />

            {rows.map((r, rIdx) => (
              <div
                key={rIdx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '64px repeat(3, 1fr) 24px',
                  gap: '6px',
                  marginBottom: '5px',
                  alignItems: 'center',
                }}
              >
                <input
                  type="text"
                  value={r.size}
                  onChange={(e) => updateRowSize(rIdx, e.target.value)}
                  placeholder="SIZE"
                  className="minimal-input"
                />
                {columns.map((col) => (
                  <input
                    key={col}
                    type="text"
                    value={r.measurements?.[col] ?? ''}
                    onChange={(e) => updateRowMeasurement(rIdx, col, e.target.value)}
                    placeholder={col.toUpperCase()}
                    className="minimal-input"
                  />
                ))}
                <button
                  type="button"
                  onClick={() => removeSizeRow(rIdx)}
                  style={{
                    background: 'transparent',
                    color: '#9ca3af',
                    border: '1px solid #262930',
                    borderRadius: '4px',
                    height: '24px',
                    cursor: 'pointer',
                    fontSize: '9px',
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {setNewCare && (
            <input
              type="text"
              value={newCare}
              onChange={(e) => setNewCare(e.target.value)}
              placeholder="CARE (OPTIONAL)"
              className="minimal-input"
            />
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                background: 'transparent',
                border: '1px solid #292d35',
                borderRadius: '6px',
                color: '#cbd5e1',
                padding: '9px',
                fontSize: '10px',
                letterSpacing: '1px',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              CANCEL
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingMedia}
              style={{
                flex: 1,
                background: 'rgba(255, 255, 255, 0.09)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
                borderRadius: '6px',
                color: '#f8fafc',
                padding: '9px',
                fontSize: '10px',
                letterSpacing: '1px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {uploadingMedia ? 'UPLOADING...' : submitting ? 'SAVING...' : 'PUBLISH'}
            </button>
          </div>
        </form>
      </div>
      <style>{`
        .minimal-input {
          background: transparent !important;
          border: none !important;
          border-bottom: 1px solid #252830 !important;
          color: #e2e8f0 !important;
          font-size: 11px !important;
          font-weight: 500 !important;
          outline: none !important;
          padding: 5px 0 !important;
          width: 100%;
          box-sizing: border-box;
          transition: border-color 0.2s ease;
          font-family: inherit;
        }
        .minimal-input:focus {
          border-bottom-color: #6b7280 !important;
        }
        .minimal-input::placeholder {
          color: #8b92a0;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
};
