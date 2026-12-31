import React from 'react';
import { SizeChartData } from '@/components/products/productTypes';

type RetentionYearsOption = 10 | 20 | 30;

interface ProductCreateViewProps {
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
  mediaPreviews: { url: string; type: 'image' | 'video' }[];
  handleMediaChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeSelectedMedia: (index: number) => void;
}

export const ProductCreateView: React.FC<ProductCreateViewProps> = ({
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
  mediaPreviews,
  handleMediaChange,
  removeSelectedMedia,
}) => {
  const columns = newSizeChart.columns || ['chest', 'length', 'shoulder'];
  const rows = newSizeChart.rows || [];
  const isBusy = submitting || uploadingMedia;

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
    <div className="luxury-form-shell animate-fade-in">
      <form onSubmit={onSubmit} className="luxury-form">
        <div className="media-center-stage">
          <label className="media-pill">
            <span>MEDIA</span>
            <input type="file" multiple accept="image/*,video/*" onChange={handleMediaChange} style={{ display: 'none' }} />
          </label>
        </div>

        {mediaPreviews.length > 0 && (
          <div className="media-strip">
            {mediaPreviews.map((media, idx) => (
              <div key={idx} className="media-thumb">
                {media.type === 'video' ? (
                  <video src={media.url} autoPlay muted loop playsInline />
                ) : (
                  <img src={media.url} alt="preview" />
                )}
                <button type="button" className="media-remove" onClick={() => removeSelectedMedia(idx)} aria-label="Remove media">
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="meta-row">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="CATEGORY"
            className="quiet-field"
          />
          {setNewRetentionYears && (
            <select
              value={newRetentionYears}
              onChange={(e) => setNewRetentionYears(Number(e.target.value) as RetentionYearsOption)}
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
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="NAME"
          className="quiet-field"
        />

        <div className="two-col">
          <input
            type="number"
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
            placeholder="PRICE"
            className="quiet-field"
          />
          <input
            type="number"
            value={newStock}
            onChange={(e) => setNewStock(e.target.value)}
            placeholder="STOCK"
            className="quiet-field"
          />
        </div>

        <textarea
          value={newDescription}
          onChange={handleDescriptionChange}
          placeholder="DESCRIPTION"
          rows={4}
          className="quiet-textarea"
        />

        <input
          type="text"
          value={newMaterial}
          onChange={(e) => setNewMaterial(e.target.value)}
          placeholder="MATERIAL"
          className="quiet-field"
        />

        <div className="two-col">
          <input
            type="text"
            value={newSizes}
            onChange={(e) => setNewSizes(e.target.value)}
            placeholder="SIZES"
            className="quiet-field"
          />
          <input
            type="text"
            value={newColors}
            onChange={(e) => setNewColors(e.target.value)}
            placeholder="COLORS"
            className="quiet-field"
          />
        </div>

        {setNewCare && (
          <input
            type="text"
            value={newCare}
            onChange={(e) => setNewCare(e.target.value)}
            placeholder="CARE"
            className="quiet-field"
          />
        )}

        <div className="chart-panel">
          <div className="chart-head">
            <span>SIZE CHART</span>
            <div className="chart-actions">
              <select
                value={newSizeChart.unit || 'in'}
                onChange={(e) => setNewSizeChart({ ...newSizeChart, unit: e.target.value })}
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
            value={newSizeChart.model_info || ''}
            onChange={(e) => setNewSizeChart({ ...newSizeChart, model_info: e.target.value })}
            placeholder="MODEL INFO"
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
            'PUBLISH'
          )}
        </button>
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
          transition: border-color 0.2s ease, background 0.2s ease;
        }
        .media-pill:hover {
          border-color: #6b7280;
          background: #111318;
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
        .two-col {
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
          transition: border-color 0.18s ease;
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
          cursor: pointer;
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
          transition: opacity 0.2s ease, transform 0.15s ease;
        }
        .pill-submit:disabled {
          opacity: 0.85;
          cursor: not-allowed;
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
