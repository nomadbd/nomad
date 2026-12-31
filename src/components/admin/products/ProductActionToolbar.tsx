import React, { useEffect, useState } from 'react';
import { Product } from './products.types';
import { StockIcon, EditIcon, ShareIcon } from '../../icons';

interface ProductActionToolbarProps {
  product: Product;
  onUpdateStock: (id: string | number, currentStock: number, change: number) => void | Promise<void>;
  onEdit: (product: Product) => void;
  onUnhide: (id: string | number) => void;
  onShareToCustomer?: (product: Product) => void;
  setIsStockEditing?: (editing: boolean) => void;
}

export const ProductActionToolbar: React.FC<ProductActionToolbarProps> = ({
  product,
  onUpdateStock,
  onEdit,
  onUnhide,
  onShareToCustomer,
  setIsStockEditing,
}) => {
  const [showStockInput, setShowStockInput] = useState(false);
  const [inputVal, setInputVal] = useState(String(product.stock_quantity ?? 0));
  const [isSavingStock, setIsSavingStock] = useState(false);

  const isHidden = product.status === 'archived' || product.status === 'hidden';

  useEffect(() => {
    if (!showStockInput && !isSavingStock) {
      setInputVal(String(product.stock_quantity ?? 0));
    }
  }, [product.stock_quantity, showStockInput, isSavingStock]);

  const toggleStockInput = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSavingStock) return;
    const nextState = !showStockInput;
    setShowStockInput(nextState);
    if (setIsStockEditing) {
      setIsStockEditing(nextState);
    }
    if (nextState) {
      setInputVal(String(product.stock_quantity ?? 0));
    }
  };

  const handleStockSubmit = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSavingStock) return;
    const trimmed = inputVal.trim();
    if (trimmed === '') return;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return;

    const currentStock = Number(product.stock_quantity ?? 0);
    const nextStock = Math.max(0, parsed);
    const diff = nextStock - currentStock;

    setIsSavingStock(true);
    try {
      if (diff !== 0) {
        await onUpdateStock(product.id, currentStock, diff);
      }
      setShowStockInput(false);
      if (setIsStockEditing) {
        setIsStockEditing(false);
      }
    } finally {
      setIsSavingStock(false);
    }
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isSavingStock) return;
    setInputVal(String(product.stock_quantity ?? 0));
    setShowStockInput(false);
    if (setIsStockEditing) {
      setIsStockEditing(false);
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
      {showStockInput ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="number"
            min={0}
            step={1}
            disabled={isSavingStock}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '55px',
              backgroundColor: '#000',
              border: '1px solid #333',
              color: '#fff',
              fontSize: '11px',
              fontFamily: 'monospace',
              padding: '2px 6px',
              borderRadius: '4px',
              outline: 'none',
              textAlign: 'center',
            }}
          />
          <button
            type="button"
            disabled={isSavingStock}
            onClick={handleStockSubmit}
            style={{
              background: 'none',
              border: 'none',
              color: '#22c55e',
              fontSize: '10px',
              fontWeight: 'bold',
              cursor: isSavingStock ? 'not-allowed' : 'pointer',
              padding: '0 4px',
              fontFamily: 'monospace',
              opacity: isSavingStock ? 0.5 : 1,
            }}
          >
            {isSavingStock ? '...' : 'DONE'}
          </button>
          <button
            type="button"
            disabled={isSavingStock}
            onClick={handleCancel}
            style={{
              background: 'none',
              border: 'none',
              color: '#ef4444',
              fontSize: '10px',
              fontWeight: 'bold',
              cursor: isSavingStock ? 'not-allowed' : 'pointer',
              padding: '0 4px',
              fontFamily: 'monospace',
              opacity: isSavingStock ? 0.5 : 1,
            }}
          >
            ✕
          </button>
        </div>
      ) : (
        <>
          {isHidden ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUnhide(product.id);
              }}
              title="Unhide Product"
              style={{
                background: 'none',
                border: '1px solid #22c55e',
                borderRadius: '4px',
                color: '#22c55e',
                cursor: 'pointer',
                padding: '4px 8px',
                fontSize: '11px',
                fontWeight: 'bold',
                fontFamily: 'monospace',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              UNHIDE
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleStockInput}
                title="Update Stock"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#aaa',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <StockIcon size={16} color="currentColor" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(product);
                }}
                title="Edit Product"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#aaa',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <EditIcon size={16} color="currentColor" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onShareToCustomer?.(product);
                }}
                title="Share to Customer"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#aaa',
                  cursor: 'pointer',
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <ShareIcon size={16} color="currentColor" />
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
};
