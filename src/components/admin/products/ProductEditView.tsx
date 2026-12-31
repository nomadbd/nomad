import React, { useState } from 'react';
import { Product } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';
import { RetentionYearsOption } from './productVariantService';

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
  editGsm?: string;
  setEditGsm?: (val: string) => void;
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
  editGsm = '',
  setEditGsm,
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
  const [newColName, setNewColName] = useState('');
  const columns = editSizeChart.columns?.length
    ? editSizeChart.columns
    : ['chest', 'length', 'shoulder'];
  const rows = editSizeChart.rows || [];
  const isBusy = submitting || uploadingMedia;

  const addMeasurementColumn = () => {
    const cleaned = newColName.trim().toLowerCase().replace(/[^a-z0-9 _-]/g, '');
    if (!cleaned || columns.includes(cleaned)) return;
    setEditSizeChart({
      ...editSizeChart,
      columns: [...columns, cleaned],
      rows,
    });
    setNewColName('');
  };

  const removeMeasurementColumn = (col: string) => {
    if (columns.length <= 1) return;
    const nextCols = columns.filter((c) => c !== col);
    const nextRows = rows.map((r) => {
      const nextMeas = { ...(r.measurements || {}) };
      delete nextMeas[col];
      return { ...r, measurements: nextMeas };
    });
    setEditSizeChart({ ...editSizeChart, columns: nextCols, rows: nextRows });
  };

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

  const detailsObj = (editingProduct.details || {}) as Record<string, string>;
  const existingMaterial = detailsObj.MATERIAL || detailsObj.material || '';
  const existingGsm = detailsObj.GSM || detailsObj.gsm || '';
  const existingCare = detailsObj.CARE || detailsObj.care || '';
  const existingChart = editingProduct.size_chart as SizeChartData | null | undefined;
  const existingRows = Array.isArray(existingChart?.rows) ? existingChart.rows : [];

  return (
    <div className="atelier-shell animate-fade-in">
      <form onSubmit={onSubmit} className="atelier-form">
        <div className="media-stage">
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

        <input
          type="text"
          value={editCategory}
          onChange={(e) => setEditCategory(e.target.value)}
          placeholder={editingProduct.category || 'CATEGORY'}
          className="atelier-input"
        />

        <input
          type="text"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          placeholder={editingProduct.name || 'NAME'}
          className="atelier-input"
        />

        <div className="pair-grid">
          <input
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
            placeholder={editingProduct.price !== undefined ? String(editingProduct.price) : 'PRICE'}
            className="atelier-input"
          />
          <input
            type="number"
            value={editStock}
            onChange={(e) => setEditStock(e.target.value)}
            placeholder={String(editingProduct.stock_quantity ?? 0)}
            className="atelier-input"
          />
        </div>

        <textarea
          value={editDescription}
          onChange={handleEditDescriptionChange}
          placeholder={editingProduct.description || 'DESCRIPTION'}
          rows={4}
          className="atelier-textarea"
        />

        <div className={setEditGsm ? 'pair-grid' : ''}>
          <input
            type="text"
            value={editMaterial}
            onChange={(e) => setEditMaterial(e.target.value)}
            placeholder={existingMaterial || 'MATERIAL'}
            className="atelier-input"
          />
          {setEditGsm && (
            <input
              type="text"
              value={editGsm}
              onChange={(e) => setEditGsm(e.target.value)}
              placeholder={existingGsm || 'GSM (E.G. 220)'}
              className="atelier-input"
            />
          )}
        </div>

        <div className="pair-grid">
          <input
            type="text"
            value={editSizes}
            onChange={(e) => setEditSizes(e.target.value)}
            placeholder={(editingProduct.sizes || []).join(', ') || 'SIZES'}
            className="atelier-input"
          />
          <input
            type="text"
            value={editColors}
            onChange={(e) => setEditColors(e.target.value)}
            placeholder={(editingProduct.colors || []).join(', ') || 'COLORS'}
            className="atelier-input"
          />
        </div>

        {setEditCare && (
          <input
            type="text"
            value={editCare}
            onChange={(e) => setEditCare(e.target.value)}
            placeholder={existingCare || 'CARE'}
            className="atelier-input"
          />
        )}

        <div className="chart-card">
          <div className="chart-topbar">
            <span className="chart-title">SIZE CHART</span>
            <div className="chart-controls">
              <select
                value={editSizeChart.unit || existingChart?.unit || 'in'}
                onChange={(e) => setEditSizeChart({ ...editSizeChart, unit: e.target.value })}
                className="chart-unit"
              >
                <option value="in">IN</option>
                <option value="cm">CM</option>
              </select>
              <button type="button" onClick={addSizeRow} className="chart-btn">
                + ROW
              </button>
            </div>
          </div>

          <input
            type="text"
            value={editSizeChart.model_info || ''}
            onChange={(e) => setEditSizeChart({ ...editSizeChart, model_info: e.target.value })}
            placeholder={existingChart?.model_info || 'MODEL INFO'}
            className="atelier-input"
          />

          <div className="col-adder">
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addMeasurementColumn();
                }
              }}
              placeholder="NEW MEASUREMENT (E.G. SLEEVE, WAIST)"
              className="atelier-input"
            />
            <button type="button" onClick={addMeasurementColumn} className="chart-btn">
              + ADD
            </button>
          </div>

          <div className="chart-scroll">
            <div className="chart-table" style={{ minWidth: `${110 + columns.length * 98 + 38}px` }}>
              <div className="chart-row head" style={{ gridTemplateColumns: `96px repeat(${columns.length}, minmax(92px, 1fr)) 32px` }}>
                <span>SIZE</span>
                {columns.map((col) => (
                  <div key={col} className="col-head">
                    <span>{col.toUpperCase()}</span>
                    {columns.length > 1 && (
                      <button type="button" onClick={() => removeMeasurementColumn(col)} aria-label={`Remove ${col}`}>
                        ×
                      </button>
                    )}
                  </div>
                ))}
                <span />
              </div>

              {rows.map((r, rIdx) => {
                const prevRow = existingRows[rIdx];
                return (
                  <div
                    key={rIdx}
                    className="chart-row"
                    style={{ gridTemplateColumns: `96px repeat(${columns.length}, minmax(92px, 1fr)) 32px` }}
                  >
                    <input
                      type="text"
                      value={r.size}
                      onChange={(e) => updateRowSize(rIdx, e.target.value)}
                      placeholder={prevRow?.size || 'SIZE'}
                      className="chart-cell"
                    />
                    {columns.map((col) => (
                      <input
                        key={col}
                        type="text"
                        value={r.measurements?.[col] ?? ''}
                        onChange={(e) => updateRowMeasurement(rIdx, col, e.target.value)}
                        placeholder={prevRow?.measurements?.[col] ?? '0.0'}
                        className="chart-cell"
                      />
                    ))}
                    <button type="button" onClick={() => removeSizeRow(rIdx)} className="row-del" aria-label="Remove row">
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {setEditRetentionYears && (
          <div className="retention-strip" role="group" aria-label="Retention years">
            <span className="retention-label">RETENTION</span>
            {([10, 20, 30] as RetentionYearsOption[]).map((yr) => {
              const active = editRetentionYears === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setEditRetentionYears(yr)}
                  className={`retention-pill ${active ? 'active' : ''}`}
                >
                  {yr}Y
                </button>
              );
            })}
          </div>
        )}

        <button type="submit" disabled={isBusy} className="publish-pill">
          {isBusy ? (
            <span className="dot-pulse" aria-label="Saving">
              <span />
              <span />
              <span />
            </span>
          ) : (
            'SAVE'
          )}
        </button>

        <div className="danger-pair">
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
        .atelier-shell {
          width: 100%;
          min-height: 100vh;
          background: #060607;
          padding: 18px 14px 40px;
          box-sizing: border-box;
        }
        .atelier-form {
          max-width: 620px;
          margin: 0 auto;
          display: flex;
          flex-direction: column;
          gap: 13px;
        }
        .media-stage {
          display: flex;
          justify-content: center;
          padding: 4px 0;
        }
        .media-pill {
          height: 36px;
          padding: 0 24px;
          border-radius: 9999px;
          border: 1px solid #2b2927;
          background: #11100f;
          color: #e7e2da;
          font-size: 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: 2px;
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
          width: 56px;
          height: 56px;
          border-radius: 10px;
          background: #11100f;
        }
        .media-thumb img,
        .media-thumb video {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 10px;
          display: block;
        }
        .media-remove {
          position: absolute;
          top: -5px;
          right: -5px;
          width: 18px;
          height: 18px;
          border-radius: 9999px;
          border: none;
          background: #b91c1c;
          color: #fff;
          font-size: 11px;
          line-height: 1;
          cursor: pointer;
          padding: 0;
        }
        .pair-grid,
        .danger-pair {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .atelier-input,
        .atelier-textarea {
          width: 100%;
          box-sizing: border-box;
          background: #0d0c0b;
          border: 1px solid #1e1c1a;
          border-radius: 10px;
          color: #efeae2;
          font-size: 12px;
          padding: 11px 13px;
          outline: none;
          font-family: inherit;
        }
        .atelier-textarea {
          min-height: 104px;
          line-height: 1.55;
          resize: vertical;
        }
        .atelier-input:focus,
        .atelier-textarea:focus {
          border-color: #544e47;
          background: #11100e;
        }
        .atelier-input::placeholder,
        .atelier-textarea::placeholder {
          color: #7c756c;
          font-size: 10px;
          letter-spacing: 1.3px;
        }
        .chart-card {
          background: #0b0a09;
          border: 1px solid #1c1a18;
          border-radius: 12px;
          padding: 12px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .chart-topbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 8px;
        }
        .chart-title {
          font-size: 10px;
          letter-spacing: 1.5px;
          color: #a8a095;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        }
        .chart-controls,
        .col-adder {
          display: flex;
          gap: 7px;
          align-items: center;
        }
        .chart-unit {
          height: 30px;
          background: #12110f;
          border: 1px solid #262320;
          border-radius: 9999px;
          color: #e7e2da;
          font-size: 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          padding: 0 10px;
          outline: none;
        }
        .chart-btn {
          height: 30px;
          padding: 0 12px;
          border-radius: 9999px;
          border: 1px solid #2c2926;
          background: #141311;
          color: #e7e2da;
          font-size: 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: 0.8px;
          cursor: pointer;
          flex-shrink: 0;
        }
        .chart-scroll {
          width: 100%;
          overflow-x: auto;
          padding-bottom: 4px;
          scrollbar-width: thin;
          scrollbar-color: #322f2b transparent;
        }
        .chart-table {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .chart-row {
          display: grid;
          gap: 6px;
          align-items: center;
        }
        .chart-row.head {
          font-size: 9px;
          color: #8c847a;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          letter-spacing: 0.8px;
        }
        .col-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 4px;
          padding: 0 4px;
        }
        .col-head button {
          background: transparent;
          border: none;
          color: #8c847a;
          cursor: pointer;
          font-size: 12px;
          padding: 0;
          line-height: 1;
        }
        .chart-cell {
          width: 100%;
          box-sizing: border-box;
          background: #100f0e;
          border: 1px solid #22201d;
          border-radius: 7px;
          color: #efeae2;
          font-size: 11px;
          padding: 8px;
          outline: none;
        }
        .row-del {
          height: 28px;
          border-radius: 9999px;
          border: 1px solid #262320;
          background: transparent;
          color: #9e968c;
          font-size: 12px;
          cursor: pointer;
          padding: 0;
        }
        .retention-strip {
          display: flex;
          align-items: center;
          gap: 8px;
          overflow-x: auto;
          padding: 2px 0;
          scrollbar-width: none;
        }
        .retention-label {
          font-size: 9px;
          letter-spacing: 1.5px;
          color: #7c756c;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          flex-shrink: 0;
        }
        .retention-pill {
          height: 28px;
          padding: 0 13px;
          border-radius: 9999px;
          border: 1px solid #25221f;
          background: #0d0c0b;
          color: #a8a095;
          font-size: 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          flex-shrink: 0;
          cursor: pointer;
        }
        .retention-pill.active {
          background: #e7e2da;
          color: #0b0a09;
          border-color: #e7e2da;
          font-weight: 700;
        }
        .publish-pill {
          width: 100%;
          height: 48px;
          border-radius: 9999px;
          border: 1px solid rgba(231, 226, 218, 0.28);
          background: #e7e2da;
          color: #090807;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2.2px;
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
          letter-spacing: 1.5px;
          cursor: pointer;
          background: transparent;
        }
        .pill-hide {
          border: 1px solid rgba(217, 119, 6, 0.35);
          color: #fbbf24;
        }
        .pill-delete {
          border: 1px solid rgba(185, 28, 28, 0.4);
          color: #f87171;
        }
        .dot-pulse {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .dot-pulse span {
          width: 5px;
          height: 5px;
          border-radius: 9999px;
          background: #090807;
          animation: atelierPulse 1s infinite ease-in-out;
        }
        .dot-pulse span:nth-child(2) { animation-delay: 0.18s; }
        .dot-pulse span:nth-child(3) { animation-delay: 0.36s; }
        @keyframes atelierPulse {
          0%, 80%, 100% { transform: scale(0.55); opacity: 0.35; }
          40% { transform: scale(1.15); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
