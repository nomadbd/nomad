import React from 'react';
import { Product } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';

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
  editFit: string;
  setEditFit: (val: string) => void;
  editGsm: string;
  setEditGsm: (val: string) => void;
  editSizes: string;
  setEditSizes: (val: string) => void;
  editColors: string;
  setEditColors: (val: string) => void;
  editMaterial: string;
  setEditMaterial: (val: string) => void;
  editCare: string;
  setEditCare: (val: string) => void;
  editMadeIn: string;
  setEditMadeIn: (val: string) => void;
  editDetails: string;
  setEditDetails: (val: string) => void;
  editSizeChart: SizeChartData;
  setEditSizeChart: (val: SizeChartData) => void;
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
  editFit,
  setEditFit,
  editGsm,
  setEditGsm,
  editSizes,
  setEditSizes,
  editColors,
  setEditColors,
  editMaterial,
  setEditMaterial,
  editCare,
  setEditCare,
  editMadeIn,
  setEditMadeIn,
  editDetails,
  setEditDetails,
  editSizeChart,
  setEditSizeChart,
  editVariantSkuOverrides = {},
  setEditVariantSkuOverrides,
  editExistingMedia,
  editMediaPreviews,
  handleEditMediaChange,
  removeExistingMedia,
  removeSelectedEditMedia
}) => {
  const columns = editSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = editSizeChart.rows || [];

  const parsedSizes = (editSizes || '').split(',').map(s => s.trim()).filter(Boolean);
  const parsedColors = (editColors || '').split(',').map(c => c.trim().toUpperCase()).filter(Boolean);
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
      rows: [...rows, { size: '', measurements: {} }]
    });
  };

  const removeSizeRow = (rowIdx: number) => {
    setEditSizeChart({
      ...editSizeChart,
      columns,
      rows: rows.filter((_, i) => i !== rowIdx)
    });
  };

  return (
    <div className="admin-products-container animate-fade-in" style={{ width: '100%', maxWidth: '100%', minHeight: '100vh', backgroundColor: '#000', padding: '16px', boxSizing: 'border-box' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid #1a1a1a', paddingBottom: '12px' }}>
          <div>
            <h2 style={{ color: '#fff', fontSize: '15px', letterSpacing: '2px', margin: 0, fontWeight: '600' }}>EDIT PRODUCT</h2>
            {editingProduct.sku && (
              <div style={{ color: '#b8b8b8', fontSize: '10px', fontFamily: 'monospace', marginTop: '4px' }}>
                SKU: {editingProduct.sku}
              </div>
            )}
          </div>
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

        <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '62px', height: '62px', border: '1px dashed #3a3a3a', borderRadius: '6px', cursor: 'pointer', backgroundColor: '#070707', flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#b8b8b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              <span style={{ fontSize: '9px', color: '#b8b8b8', marginTop: '3px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Upload</span>
              <input type="file" multiple accept="image/*,video/*" onChange={handleEditMediaChange} style={{ display: 'none' }} />
            </label>
            <div style={{ flex: '1 1 200px' }}>
              <input
                type="text"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                placeholder="Category (e.g. APPAREL)"
                className="minimal-input"
              />
            </div>
          </div>

          {(editExistingMedia.length > 0 || editMediaPreviews.length > 0) && (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {editExistingMedia.map((media, idx) => (
                <div key={`existing-${idx}`} style={{ position: 'relative', width: '56px', height: '56px', border: '1px solid #333', borderRadius: '6px', backgroundColor: '#000', overflow: 'visible' }}>
                  {media.media_type === 'video' ? (
                    <video src={media.media_url} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  ) : (
                    <img src={media.media_url} alt="existing" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  )}
                  <button
                    type="button"
                    onClick={() => removeExistingMedia(idx)}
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

              {editMediaPreviews.map((media, idx) => (
                <div key={`new-${idx}`} style={{ position: 'relative', width: '56px', height: '56px', border: '1px solid #333', borderRadius: '6px', backgroundColor: '#000', overflow: 'visible' }}>
                  {media.type === 'video' ? (
                    <video src={media.url} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  ) : (
                    <img src={media.url} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '5px' }} />
                  )}
                  <button
                    type="button"
                    onClick={() => removeSelectedEditMedia(idx)}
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
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              placeholder="Product Name *"
              className="minimal-input"
            />
            <input
              type="number"
              value={editPrice}
              onChange={(e) => setEditPrice(e.target.value)}
              placeholder="Price (৳) *"
              className="minimal-input"
            />
            <input
              type="number"
              value={editStock}
              onChange={(e) => setEditStock(e.target.value)}
              placeholder="Stock Quantity"
              className="minimal-input"
            />
          </div>

          <div>
            <textarea
              value={editDescription}
              onChange={handleEditDescriptionChange}
              placeholder="Description (Bio)"
              rows={2}
              className="minimal-input"
              style={{ resize: 'none' }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px 16px' }}>
            <input type="text" value={editFit} onChange={(e) => setEditFit(e.target.value)} placeholder="Fit (e.g. Relaxed Fit)" className="minimal-input" />
            <input type="text" value={editGsm} onChange={(e) => setEditGsm(e.target.value)} placeholder="GSM (e.g. 220)" className="minimal-input" />
            <input type="text" value={editSizes} onChange={(e) => setEditSizes(e.target.value)} placeholder="Sizes (e.g. S, M, L, XL)" className="minimal-input" />
            <input type="text" value={editColors} onChange={(e) => setEditColors(e.target.value)} placeholder="Colors (e.g. BLACK, WHITE)" className="minimal-input" />
            <input type="text" value={editMaterial} onChange={(e) => setEditMaterial(e.target.value)} placeholder="Material (e.g. 100% Combed Cotton)" className="minimal-input" />
            <input type="text" value={editCare} onChange={(e) => setEditCare(e.target.value)} placeholder="Care (e.g. Machine Wash Cold)" className="minimal-input" />
            <input type="text" value={editMadeIn} onChange={(e) => setEditMadeIn(e.target.value)} placeholder="Made In (e.g. Bangladesh)" className="minimal-input" />
          </div>

          {setEditVariantSkuOverrides && previewPairs.length > 0 && (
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
                      value={editVariantSkuOverrides[pair.key] ?? ''}
                      onChange={(e) =>
                        setEditVariantSkuOverrides({
                          ...editVariantSkuOverrides,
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
                  value={editSizeChart.unit || 'in'}
                  onChange={(e) => setEditSizeChart({ ...editSizeChart, unit: e.target.value })}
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
              value={editSizeChart.model_info || ''}
              onChange={(e) => setEditSizeChart({ ...editSizeChart, model_info: e.target.value })}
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
              value={editDetails}
              onChange={(e) => setEditDetails(e.target.value)}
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
              {uploadingMedia ? 'UPLOADING MEDIA...' : submitting ? 'SAVING...' : 'UPDATE PRODUCT'}
            </button>
          </div>

          <div style={{ borderTop: '1px solid #1a1a1a', paddingTop: '14px', marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span style={{ fontSize: '10px', color: '#b8b8b8', fontFamily: 'monospace', letterSpacing: '1px' }}>PRODUCT ACTIONS</span>
            <div style={{ display: 'flex', gap: '10px' }}>
              {editingProduct.status !== 'archived' && editingProduct.status !== 'hidden' && (
                <button
                  type="button"
                  onClick={() => onOpenDeleteConfirm('soft', editingProduct.id)}
                  className="smooth-transition"
                  style={{
                    flex: 1,
                    background: 'rgba(234, 179, 8, 0.1)',
                    border: '1px solid rgba(234, 179, 8, 0.25)',
                    borderRadius: '6px',
                    color: '#eab308',
                    padding: '10px',
                    fontSize: '11px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    letterSpacing: '0.5px'
                  }}
                >
                  HIDE FROM CATALOG
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenDeleteConfirm('hard', editingProduct.id)}
                className="smooth-transition"
                style={{
                  flex: 1,
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: '6px',
                  color: '#ef4444',
                  padding: '10px',
                  fontSize: '11px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  letterSpacing: '0.5px'
                }}
              >
                DELETE PERMANENTLY
              </button>
            </div>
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
