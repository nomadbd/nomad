import React from 'react';
import { Product } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';

type RetentionYearsOption = 10 | 20 | 30;

interface ProductEditViewProps {
  editingProduct: Product;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onOpenDeleteConfirm: (type: 'soft' | 'hard', id: string | number) => void;
  submitting: boolean;
  uploadingMedia: boolean;
  editCategory: string;
  setEditCategory: (val: string) => void;
  editName: string;
  setEditName: (val: string) => void;
  editDescription: string;
  handleEditDescriptionChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  editPrice: string;
  setEditPrice: (val: string) => void;
  editStock: string;
  setEditStock: (val: string) => void;
  editSizes: string;
  setEditSizes: (val: string) => void;
  editColors: string;
  setEditColors: (val: string) => void;
  editMaterial: string;
  setEditMaterial: (val: string) => void;
  editCare?: string;
  setEditCare?: (val: string) => void;
  editSizeChart: SizeChartData;
  setEditSizeChart: (val: SizeChartData) => void;
  editRetentionYears?: RetentionYearsOption;
  setEditRetentionYears?: (val: RetentionYearsOption) => void;
  editVariantSkuOverrides?: Record<string, string>;
  setEditVariantSkuOverrides?: (val: Record<string, string>) => void;
  editExistingMedia: { id?: string | number; media_url: string; media_type: string }[];
  editMediaPreviews: { url: string; type: 'image' | 'video' }[];
  handleEditMediaChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeExistingMedia: (index: number) => void;
  removeSelectedEditMedia: (index: number) => void;
}

export const ProductEditView: React.FC<ProductEditViewProps> = ({
  editingProduct,
  onClose,
  onSubmit,
  onOpenDeleteConfirm,
  submitting,
  uploadingMedia,
  editCategory,
  setEditCategory,
  editName,
  setEditName,
  editDescription,
  handleEditDescriptionChange,
  editPrice,
  setEditPrice,
  editStock,
  setEditStock,
  editSizes,
  setEditSizes,
  editColors,
  setEditColors,
  editMaterial,
  setEditMaterial,
  editCare = '',
  setEditCare,
  editSizeChart,
  setEditSizeChart,
  editRetentionYears = 20,
  setEditRetentionYears,
  editVariantSkuOverrides = {},
  setEditVariantSkuOverrides,
  editExistingMedia,
  editMediaPreviews,
  handleEditMediaChange,
  removeExistingMedia,
  removeSelectedEditMedia,
}) => {
  const columns = editSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = editSizeChart.rows || [];

  const parsedSizes = (editSizes || '').split(',').map((s) => s.trim()).filter(Boolean);
  const parsedColors = (editColors || '').split(',').map((c) => c.trim().toUpperCase()).filter(Boolean);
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
    setEditSizeChart({ ...editSizeChart, columns, rows: nextRows });
  };

  const updateRowSize = (rowIdx: number, size: string) => {
    const nextRows = rows.map((r, i) => (i === rowIdx ? { ...r, size } : r));
    setEditSizeChart({ ...editSizeChart, columns, rows: nextRows });
  };

  const addSizeRow = () => {
    setEditSizeChart({
      ...editSizeChart,
      columns,
      rows: [...rows, { size: '', measurements: {} }],
    });
  };

  const removeSizeRow = (rowIdx: number) => {
    setEditSizeChart({
      ...editSizeChart,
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
          <div>
            <h2 style={{ color: '#e5e7eb', fontSize: '12px', letterSpacing: '2px', margin: 0, fontWeight: 600 }}>
              EDIT PRODUCT
            </h2>
            {editingProduct.sku && (
              <div style={{ color: '#9ca3af', fontSize: '10px', fontFamily: 'monospace', marginTop: '2px' }}>
                {editingProduct.sku}
              </div>
            )}
          </div>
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

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
              <input type="file" multiple accept="image/*,video/*" onChange={handleEditMediaChange} style={{ display: 'none' }} />
            </label>

            <div style={{ flex: '1 1 180px' }}>
              <input
                type="text"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                placeholder="CATEGORY"
                className="minimal-input"
              />
            </div>

            {setEditRetentionYears && (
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
                  value={editRetentionYears}
                  onChange={(e) => setEditRetentionYears(Number(e.target.value) as RetentionYearsOption)}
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

          {(editExistingMedia.length > 0 || editMediaPreviews.length > 0) && (
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {editExistingMedia.map((media, idx) => (
                <div
                  key={`existing-${idx}`}
                  style={{
                    position: 'relative',
                    width: '48px',
                    height: '48px',
                    border: '1px solid #2b2e36',
                    borderRadius: '5px',
                    backgroundColor: '#000',
                  }}
                >
                  {media.media_type === 'video' ? (
                    <video
                      src={media.media_url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  ) : (
                    <img
                      src={media.media_url}
                      alt="existing"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '4px' }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => removeExistingMedia(idx)}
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

              {editMediaPreviews.map((media, idx) => (
                <div
                  key={`new-${idx}`}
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
                    onClick={() => removeSelectedEditMedia(idx)}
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
            <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="NAME *" className="minimal-input" />
            <input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="PRICE *" className="minimal-input" />
            <input type="number" value={editStock} onChange={(e) => setEditStock(e.target.value)} placeholder="STOCK" className="minimal-input" />
          </div>

          <textarea
            value={editDescription}
            onChange={handleEditDescriptionChange}
            placeholder="SHORT DESCRIPTION"
            rows={2}
            className="minimal-input"
            style={{ resize: 'none' }}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px 12px' }}>
            <input type="text" value={editMaterial} onChange={(e) => setEditMaterial(e.target.value)} placeholder="MATERIAL" className="minimal-input" />
            <input type="text" value={editSizes} onChange={(e) => setEditSizes(e.target.value)} placeholder="SIZES (S, M, L)" className="minimal-input" />
            <input type="text" value={editColors} onChange={(e) => setEditColors(e.target.value)} placeholder="COLORS (BLK, WHT)" className="minimal-input" />
          </div>

          {setEditVariantSkuOverrides && previewPairs.length > 0 && (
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
                      value={editVariantSkuOverrides[pair.key] ?? ''}
                      onChange={(e) =>
                        setEditVariantSkuOverrides({
                          ...editVariantSkuOverrides,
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
                  value={editSizeChart.unit || 'in'}
                  onChange={(e) => setEditSizeChart({ ...editSizeChart, unit: e.target.value })}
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
              value={editSizeChart.model_info || ''}
              onChange={(e) => setEditSizeChart({ ...editSizeChart, model_info: e.target.value })}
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

          {setEditCare && (
            <input
              type="text"
              value={editCare}
              onChange={(e) => setEditCare(e.target.value)}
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
              {uploadingMedia ? 'UPLOADING...' : submitting ? 'SAVING...' : 'SAVE'}
            </button>
          </div>

          <div style={{ borderTop: '1px solid #1b1d21', paddingTop: '10px', marginTop: '2px', display: 'flex', gap: '8px' }}>
            {editingProduct.status !== 'archived' && editingProduct.status !== 'hidden' && (
              <button
                type="button"
                onClick={() => onOpenDeleteConfirm('soft', editingProduct.id)}
                style={{
                  flex: 1,
                  background: 'rgba(234, 179, 8, 0.09)',
                  border: '1px solid rgba(234, 179, 8, 0.25)',
                  borderRadius: '6px',
                  color: '#facc15',
                  padding: '8px',
                  fontSize: '10px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  letterSpacing: '0.6px',
                }}
              >
                HIDE
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenDeleteConfirm('hard', editingProduct.id)}
              style={{
                flex: 1,
                background: 'rgba(239, 68, 68, 0.09)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: '6px',
                color: '#f87171',
                padding: '8px',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                letterSpacing: '0.6px',
              }}
            >
              DELETE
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
