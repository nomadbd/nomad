import React from 'react';
import { Product } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';

type RetentionYearsOption = 10 | 20 | 30;

interface ProductEditViewProps {
  editingProduct: Product;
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
  editExistingMedia: { id?: string | number; media_url: string; media_type: string }[];
  editMediaPreviews: { url: string; type: 'image' | 'video' }[];
  handleEditMediaChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeExistingMedia: (index: number) => void;
  removeSelectedEditMedia: (index: number) => void;
}

export const ProductEditView: React.FC<ProductEditViewProps> = ({
  editingProduct,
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
  editExistingMedia,
  editMediaPreviews,
  handleEditMediaChange,
  removeExistingMedia,
  removeSelectedEditMedia,
}) => {
  const columns = editSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = editSizeChart.rows || [];
  const isBusy = submitting || uploadingMedia;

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

  const detailsObj = (editingProduct.details || {}) as Record<string, any>;
  const existingMaterial = String(detailsObj.MATERIAL || detailsObj.material || '');
  const existingCare = String(detailsObj.CARE || detailsObj.care || '');

  return (
    <div className="luxury-form-shell animate-fade-in">
      <form onSubmit={onSubmit} className="luxury-form">
        <div className="media-center-stage">
          <label className="media-pill">
            <span>MEDIA</span>
            <input type="file" multiple accept="image/*,video/*" onChange={handleEditMediaChange} style={{ display: 'none' }} />
          </label>
        </div>

        {(editExistingMedia.length > 0 || editMediaPreviews.length > 0) && (
          <div className="media-strip">
            {editExistingMedia.map((media, idx) => (
              <div key={`ex-${idx}`} className="media-thumb">
                {media.media_type === 'video' ? (
                  <video src={media.media_url} autoPlay muted loop playsInline />
                ) : (
                  <img src={media.media_url} alt="existing" />
                )}
                <button type="button" className="media-remove" onClick={() => removeExistingMedia(idx)} aria-label="Remove media">
                  ×
                </button>
              </div>
            ))}
            {editMediaPreviews.map((media, idx) => (
              <div key={`nw-${idx}`} className="media-thumb">
                {media.type === 'video' ? (
                  <video src={media.url} autoPlay muted loop playsInline />
                ) : (
                  <img src={media.url} alt="preview" />
                )}
                <button type="button" className="media-remove" onClick={() => removeSelectedEditMedia(idx)} aria-label="Remove media">
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="meta-row">
          <input
            type="text"
            value={editCategory}
            onChange={(e) => setEditCategory(e.target.value)}
            placeholder={editingProduct.category || 'CATEGORY'}
            className="quiet-field"
          />
          {setEditRetentionYears && (
            <select
              value={editRetentionYears}
              onChange={(e) => setEditRetentionYears(Number(e.target.value) as RetentionYearsOption)}
              className="quiet-select"
              aria-label="Retention"
            >
              <option value={10}>10Y</option>
              <option value={20}>20Y</option>
              <option value={30}>30Y</option>
            </select>
          )}
        </div>

        <input
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          placeholder={editingProduct.name || 'NAME'}
          className="quiet-field"
        />

        <div className="two-col">
          <input
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            placeholder={editingProduct.price !== undefined ? String(editingProduct.price) : 'PRICE'}
            className="quiet-field"
          />
          <input
            type="number"
            value={editStock}
            onChange={(e) => setEditStock(e.target.value)}
            placeholder={String(editingProduct.stock_quantity ?? 0)}
            className="quiet-field"
          />
        </div>

        <textarea
          value={editDescription}
          onChange={handleEditDescriptionChange}
          placeholder={editingProduct.description || 'DESCRIPTION'}
          rows={4}
          className="quiet-textarea"
        />

        <input
          type="text"
          value={editMaterial}
          onChange={(e) => setEditMaterial(e.target.value)}
          placeholder={existingMaterial || 'MATERIAL'}
          className="quiet-field"
        />

        <div className="two-col">
          <input
            type="text"
            value={editSizes}
            onChange={(e) => setEditSizes(e.target.value)}
            placeholder={(editingProduct.sizes || []).join(', ') || 'SIZES'}
            className="quiet-field"
          />
          <input
            type="text"
            value={editColors}
            onChange={(e) => setEditColors(e.target.value)}
            placeholder={(editingProduct.colors || []).join(', ') || 'COLORS'}
            className="quiet-field"
          />
        </div>

        {setEditCare && (
          <input
            type="text"
            value={editCare}
            onChange={(e) => setEditCare(e.target.value)}
            placeholder={existingCare || 'CARE'}
            className="quiet-field"
          />
        )}

        <div className="chart-panel">
          <div className="chart-head">
            <span>SIZE CHART</span>
            <div className="chart-actions">
              <select
                value={editSizeChart.unit || 'in'}
                onChange={(e) => setEditSizeChart({ ...editSizeChart, unit: e.target.value })}
                className="quiet-select"
              >
                <option value="in">IN</option>
                <option value="cm">CM</option>
              </select>
              <button type="button" onClick={addSizeRow} className="chart-add">
                + ROW
              </button>
            </div>
          </div>

          <input
            type="text"
            value={editSizeChart.model_info || ''}
            onChange={(e) => setEditSizeChart({ ...editSizeChart, model_info: e.target.value })}
            placeholder={editingProduct.size_chart?.model_info || 'MODEL INFO'}
            className="quiet-field"
          />

          {rows.map((r, rIdx) => (
            <div key={rIdx} className="chart-grid">
              <input
                type="text"
                value={r.size}
                onChange={(e) => updateRowSize(rIdx, e.target.value)}
                placeholder="SIZE"
                className="chart-cell"
              />
              {columns.map((col) => (
                <input
                  key={col}
                  type="text"
                  value={r.measurements?.[col] ?? ''}
                  onChange={(e) => updateRowMeasurement(rIdx, col, e.target.value)}
                  placeholder={col.toUpperCase()}
                  className="chart-cell"
                />
              ))}
              <button type="button" onClick={() => removeSizeRow(rIdx)} className="chart-del" aria-label="Remove row">
                ×
              </button>
            </div>
          ))}
        </div>

        <button type="submit" disabled={isBusy} className="pill-submit">
          {isBusy ? (
            <span className="dot-loader" aria-label="Saving">
              <span />
              <span />
              <span />
            </span>
          ) : (
            'SAVE'
          )}
        </button>

        <div className="danger-row">
          {editingProduct.status !== 'archived' && editingProduct.status !== 'hidden' && (
            <button type="button" onClick={() => onOpenDeleteConfirm('soft', editingProduct.id)} className="pill-hide">
              HIDE
            </button>
          )}
          <button type="button" onClick={() => onOpenDeleteConfirm('hard', editingProduct.id)} className="pill-delete">
            DELETE
          </button>
        </div>
      </form>

      <style>{`
        .luxury-form-shell {
          width: 100%;
          min-height: 100vh;
          background: #000;
          padding: 14px 12px 32px;
          box-sizing: border-box;
        }
        .luxury-form {
          max-width: 640px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .media-center-stage {
          display: flex;
          justify-content: center;
          padding: 6px 0 2px;
        }
        .media-pill {
          height: 36px;
          padding: 0 22px;
          border-radius: 9999px;
          border: 1px solid #262930;
          background: #090a0d;
          color: #e5e7eb;
          font-size: 10px;
          font-family: monospace;
          letter-spacing: 1.6px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        }
        .media-strip {
          display: flex;
          justify-content: center;
          gap: 8px;
          flex-wrap: wrap;
        }
        .media-thumb {
          position: relative;
          width: 54px;
          height: 54px;
          border-radius: 8px;
          background: #090a0d;
        }
        .media-thumb img,
        .media-thumb video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 8px;
          display: block;
        }
        .media-remove {
          position: absolute;
          top: -5px;
          right: -5px;
          width: 17px;
          height: 17px;
          border-radius: 9999px;
          border: none;
          background: #ef4444;
          color: #fff;
          font-size: 11px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }
        .meta-row,
        .two-col,
        .danger-row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          align-items: center;
        }
        .quiet-field,
        .quiet-textarea {
          width: 100%;
          box-sizing: border-box;
          background: #08090c;
          border: 1px solid #191c22;
          border-radius: 8px;
          color: #f3f4f6;
          font-size: 12px;
          padding: 10px 12px;
          outline: none;
          font-family: inherit;
        }
        .quiet-textarea {
          min-height: 96px;
          line-height: 1.5;
          resize: vertical;
        }
        .quiet-field:focus,
        .quiet-textarea:focus {
          border-color: #4b5563;
        }
        .quiet-field::placeholder,
        .quiet-textarea::placeholder {
          color: #7c8492;
          font-size: 10px;
          letter-spacing: 1.2px;
        }
        .quiet-select {
          height: 36px;
          background: #08090c;
          border: 1px solid #191c22;
          border-radius: 8px;
          color: #d1d5db;
          font-size: 10px;
          font-family: monospace;
          padding: 0 10px;
          outline: none;
        }
        .chart-panel {
          background: #07080b;
          border: 1px solid #171a20;
          border-radius: 10px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .chart-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 10px;
          letter-spacing: 1.2px;
          color: #9ca3af;
          font-family: monospace;
        }
        .chart-actions {
          display: flex;
          gap: 6px;
          align-items: center;
        }
        .chart-add {
          height: 30px;
          padding: 0 10px;
          border-radius: 9999px;
          border: 1px solid #262930;
          background: #101217;
          color: #e5e7eb;
          font-size: 10px;
          font-family: monospace;
          cursor: pointer;
        }
        .chart-grid {
          display: grid;
          grid-template-columns: 62px repeat(3, minmax(0, 1fr)) 26px;
          gap: 6px;
          align-items: center;
        }
        .chart-cell {
          width: 100%;
          box-sizing: border-box;
          background: #0b0d11;
          border: 1px solid #1d2027;
          border-radius: 6px;
          color: #f3f4f6;
          font-size: 11px;
          padding: 7px 8px;
          outline: none;
        }
        .chart-del {
          height: 26px;
          border-radius: 9999px;
          border: 1px solid #23262e;
          background: transparent;
          color: #9ca3af;
          font-size: 12px;
          line-height: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0;
        }
        .pill-submit {
          margin-top: 6px;
          width: 100%;
          height: 46px;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: #f5f5f5;
          color: #050505;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .pill-hide,
        .pill-delete {
          height: 38px;
          border-radius: 9999px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1.4px;
          cursor: pointer;
          background: transparent;
        }
        .pill-hide {
          border: 1px solid rgba(234, 179, 8, 0.35);
          color: #facc15;
        }
        .pill-delete {
          border: 1px solid rgba(239, 68, 68, 0.35);
          color: #f87171;
        }
        .dot-loader {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .dot-loader span {
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: #050505;
          animation: dotPulse 1s infinite ease-in-out;
        }
        .dot-loader span:nth-child(2) {
          animation-delay: 0.18s;
        }
        .dot-loader span:nth-child(3) {
          animation-delay: 0.36s;
        }
        @keyframes dotPulse {
          0%, 80%, 100% { transform: scale(0.55); opacity: 0.35; }
          40% { transform: scale(1.1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
