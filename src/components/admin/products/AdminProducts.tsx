import React, { useEffect, useMemo, useState } from 'react';
import { AdminProductsProps, Product } from './products.types';
import { useAdminProducts } from './useAdminProducts';
import { ProductShowroomCard } from './ProductShowroomCard';
import { BulkTagStudioModal } from './BulkTagStudioModal';
import {
  SheetPaperSize,
  TagsPerPage,
  downloadSvgZip,
  flattenProductTagItems,
  printTagSheets,
} from './tagExportUtils';

type QuickStockFilter = 'all' | 'low_stock' | 'sold_out' | 'hidden' | 'archives';

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

const getLowStockThreshold = (product: Product): number => {
  const rec = product as Record<string, unknown>;
  const raw =
    rec.low_stock_threshold ??
    rec.lowStockThreshold ??
    rec.reorder_level ??
    rec.reorderLevel ??
    DEFAULT_LOW_STOCK_THRESHOLD;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? num : DEFAULT_LOW_STOCK_THRESHOLD;
};

const isProductArchived = (product: Product): boolean => {
  const rec = product as Record<string, unknown>;
  const status = String(rec.status ?? '').toLowerCase();
  return Boolean(
    rec.deleted_at ??
      rec.deletedAt ??
      rec.archived_at ??
      rec.archivedAt ??
      rec.is_deleted ??
      rec.isDeleted ??
      rec.is_archived ??
      rec.isArchived ??
      status === 'archived' ??
      status === 'deleted'
  );
};

const isProductHidden = (product: Product): boolean => {
  const rec = product as Record<string, unknown>;
  return Boolean(product.is_hidden ?? rec.isHidden ?? rec.hidden ?? false);
};

const getProductTotalStock = (product: Product): number => {
  if (product.variants && product.variants.length > 0) {
    const activeVariants = product.variants.filter((v) => v.is_active !== false);
    const pool = activeVariants.length > 0 ? activeVariants : product.variants;
    return pool.reduce((sum, v) => sum + Math.max(0, Number(v.stock_quantity ?? 0)), 0);
  }
  return Math.max(0, Number(product.stock_quantity ?? 0));
};

const isProductLowStock = (product: Product): boolean => {
  const threshold = getLowStockThreshold(product);

  if (product.variants && product.variants.length > 0) {
    const activeVariants = product.variants.filter((v) => v.is_active !== false);
    const pool = activeVariants.length > 0 ? activeVariants : product.variants;
    const hasLowVariant = pool.some((v) => {
      const qty = Number(v.stock_quantity ?? 0);
      return qty > 0 && qty <= threshold;
    });
    if (hasLowVariant) return true;
  }

  const totalStock = getProductTotalStock(product);
  return totalStock > 0 && totalStock <= threshold;
};

const AdminProducts: React.FC<AdminProductsProps> = ({
  showAddModal,
  setShowAddModal,
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
}) => {
  const {
    filteredProducts,
    loading,
    showAddPage,
    setShowAddPage,
    editingProduct,
    setEditingProduct,
    handleStockUpdate,
    handleUnhideProduct,
    handleOpenEdit,
    stockFilter,
    setStockFilter,
    notification,
    deleteConfirmConfig,
    setDeleteConfirmConfig,
    isConfirmedChecked,
    setIsConfirmedChecked,
    handleConfirmDeleteAction,
  } = useAdminProducts(searchQuery, onCloseAdd, showAddModal, setShowAddModal);

  const [quickFilter, setQuickFilter] = useState<QuickStockFilter>('all');
  const [selectedProductIds, setSelectedProductIds] = useState<Array<string | number>>([]);
  const [studioOpen, setStudioOpen] = useState(false);
  const [sheetPaper, setSheetPaper] = useState<SheetPaperSize>('A4');
  const [tagsPerPage, setTagsPerPage] = useState<TagsPerPage>(2);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  useEffect(() => {
    if (showAddModal || isAddOpen) {
      setShowAddPage(true);
    }
  }, [showAddModal, isAddOpen, setShowAddPage]);

  useEffect(() => {
    if (stockFilter === 'all' || stockFilter === 'sold_out' || stockFilter === 'hidden') {
      setQuickFilter(stockFilter);
    }
  }, [stockFilter]);

  const counts = useMemo(() => {
    let all = 0;
    let lowStock = 0;
    let soldOut = 0;
    let hidden = 0;
    let archives = 0;

    for (const product of filteredProducts) {
      if (isProductArchived(product)) {
        archives += 1;
        continue;
      }

      all += 1;
      const hiddenFlag = isProductHidden(product);
      const stock = getProductTotalStock(product);

      if (hiddenFlag) {
        hidden += 1;
        continue;
      }
      if (stock <= 0) {
        soldOut += 1;
      } else if (isProductLowStock(product)) {
        lowStock += 1;
      }
    }

    return { all, lowStock, soldOut, hidden, archives };
  }, [filteredProducts]);

  const visibleProducts = useMemo(() => {
    return filteredProducts.filter((product) => {
      const archived = isProductArchived(product);
      if (quickFilter === 'archives') return archived;
      if (archived) return false;

      const hiddenFlag = isProductHidden(product);
      const stock = getProductTotalStock(product);

      switch (quickFilter) {
        case 'hidden':
          return hiddenFlag;
        case 'sold_out':
          return !hiddenFlag && stock <= 0;
        case 'low_stock':
          return !hiddenFlag && stock > 0 && isProductLowStock(product);
        case 'all':
        default:
          return true;
      }
    });
  }, [filteredProducts, quickFilter]);

  const selectedSet = useMemo(
    () => new Set(selectedProductIds.map(String)),
    [selectedProductIds]
  );

  const selectedProducts = useMemo(
    () => visibleProducts.filter((p) => selectedSet.has(String(p.id))),
    [visibleProducts, selectedSet]
  );

  const tagItems = useMemo(
    () => flattenProductTagItems(selectedProducts),
    [selectedProducts]
  );

  const toggleProductSelection = (id: string | number) => {
    const target = String(id);
    setSelectedProductIds((prev) =>
      prev.some((item) => String(item) === target)
        ? prev.filter((item) => String(item) !== target)
        : [...prev, id]
    );
  };

  const activeToast = toastMessage || (notification ? { text: notification.message, type: notification.type } : null);

  const pillSelectStyle: React.CSSProperties = {
    background: '#111',
    color: '#e5e7eb',
    border: '1px solid #2d2d2d',
    borderRadius: '9999px',
    padding: '5px 11px',
    fontSize: '10px',
    fontFamily: 'monospace',
    flexShrink: 0,
    cursor: 'pointer',
  };

  const filterPills: Array<{
    key: QuickStockFilter;
    label: string;
    count: number;
    alert?: 'low' | 'sold';
  }> = [
    { key: 'all', label: 'ALL', count: counts.all },
    { key: 'low_stock', label: 'LOW STOCK', count: counts.lowStock, alert: 'low' },
    { key: 'sold_out', label: 'SOLD OUT', count: counts.soldOut, alert: 'sold' },
    { key: 'hidden', label: 'HIDDEN', count: counts.hidden },
    { key: 'archives', label: 'ARCHIVES', count: counts.archives },
  ];

  const getPillStyle = (pill: (typeof filterPills)[number]): React.CSSProperties => {
    const isActive = quickFilter === pill.key;
    const hasAlert = pill.count > 0 && pill.alert;

    if (pill.alert === 'sold' && hasAlert) {
      return {
        background: isActive ? '#dc2626' : '#2a0d10',
        color: isActive ? '#fff' : '#fca5a5',
        border: '1px solid #ef4444',
        borderRadius: '9999px',
        padding: '5px 12px',
        fontSize: '10px',
        fontWeight: 700,
        fontFamily: 'monospace',
        flexShrink: 0,
        cursor: 'pointer',
      };
    }

    if (pill.alert === 'low' && hasAlert) {
      return {
        background: isActive ? '#d97706' : '#291c08',
        color: isActive ? '#000' : '#fcd34d',
        border: '1px solid #f59e0b',
        borderRadius: '9999px',
        padding: '5px 12px',
        fontSize: '10px',
        fontWeight: 700,
        fontFamily: 'monospace',
        flexShrink: 0,
        cursor: 'pointer',
      };
    }

    return {
      background: isActive ? '#fff' : '#111',
      color: isActive ? '#000' : '#e5e7eb',
      border: isActive ? '1px solid #fff' : '1px solid #2d2d2d',
      borderRadius: '9999px',
      padding: '5px 12px',
      fontSize: '10px',
      fontWeight: isActive ? 700 : 500,
      fontFamily: 'monospace',
      flexShrink: 0,
      cursor: 'pointer',
    };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}>
      {activeToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 100001,
            backgroundColor: activeToast.type === 'error' ? '#7f1d1d' : '#111',
            border: `1px solid ${activeToast.type === 'error' ? '#ef4444' : '#fff'}`,
            color: '#fff',
            padding: '10px 14px',
            borderRadius: '4px',
            fontSize: '11px',
            fontFamily: 'monospace',
          }}
        >
          {activeToast.text}
        </div>
      )}

      {isFilterOpen && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: '6px',
            padding: '4px 2px',
            scrollbarWidth: 'none',
          }}
        >
          {filterPills.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => {
                setQuickFilter(pill.key);
                if (pill.key === 'all' || pill.key === 'sold_out' || pill.key === 'hidden') {
                  setStockFilter(pill.key);
                } else {
                  setStockFilter('all');
                }
              }}
              style={getPillStyle(pill)}
            >
              {pill.label} ({pill.count})
            </button>
          ))}
        </div>
      )}

      {selectedProductIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: '6px',
            alignItems: 'center',
            backgroundColor: '#111',
            border: '1px solid #262626',
            borderRadius: '9999px',
            padding: '5px 8px',
            fontFamily: 'monospace',
          }}
        >
          <button
            type="button"
            onClick={() => setStudioOpen(true)}
            style={{
              background: '#fff',
              color: '#000',
              border: 'none',
              borderRadius: '9999px',
              padding: '5px 11px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            STUDIO ({tagItems.length})
          </button>

          <select
            value={sheetPaper}
            onChange={(e) => setSheetPaper(e.target.value as SheetPaperSize)}
            style={pillSelectStyle}
          >
            <option value="A4">A4</option>
            <option value="Letter">Letter</option>
          </select>

          <select
            value={tagsPerPage}
            onChange={(e) => setTagsPerPage(Number(e.target.value) as TagsPerPage)}
            style={pillSelectStyle}
          >
            <option value={1}>1/PG</option>
            <option value={2}>2/PG</option>
            <option value={4}>4/PG</option>
            <option value={6}>6/PG</option>
          </select>

          <button
            type="button"
            onClick={() => {
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              downloadSvgZip(tagItems, `nomad-tags-${tagItems.length}.zip`, {
                mode: 'two-sided',
                showCutGuides: true,
              });
              showToast(`Downloaded ZIP (${tagItems.length}).`);
            }}
            style={pillSelectStyle}
          >
            SVG ZIP
          </button>

          <button
            type="button"
            onClick={() => {
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              printTagSheets(tagItems, {
                mode: 'two-sided',
                sheetPaper,
                tagsPerPage,
                showCutGuides: true,
              });
            }}
            style={{
              background: '#1f2937',
              color: '#fff',
              border: '1px solid #4b5563',
              borderRadius: '9999px',
              padding: '5px 12px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            PRINT
          </button>

          <button
            type="button"
            onClick={() => setSelectedProductIds([])}
            style={{
              background: 'transparent',
              color: '#a1a1aa',
              border: '1px solid #333',
              borderRadius: '9999px',
              padding: '5px 10px',
              fontSize: '10px',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            CLEAR ({selectedProductIds.length})
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          LOADING PRODUCTS...
        </div>
      ) : visibleProducts.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          NO PRODUCTS FOUND.
        </div>
      ) : (
        visibleProducts.map((product) => (
          <ProductShowroomCard
            key={product.id}
            product={product}
            isSelected={selectedSet.has(String(product.id))}
            onSelectToggle={toggleProductSelection}
            onUpdateStock={handleStockUpdate}
            onEdit={handleOpenEdit}
            onUnhide={handleUnhideProduct}
          />
        ))
      )}

      <BulkTagStudioModal
        isOpen={studioOpen}
        products={selectedProducts}
        onClose={() => setStudioOpen(false)}
        onNotify={showToast}
      />

      {showAddPage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#0b0b0b',
              border: '1px solid #2a2a2a',
              borderRadius: '6px',
              padding: '16px',
              color: '#fff',
              fontFamily: 'monospace',
              fontSize: '12px',
              maxWidth: '420px',
              width: '100%',
            }}
          >
            <div style={{ marginBottom: '10px', fontWeight: 700 }}>ADD PRODUCT</div>
            <div style={{ color: '#a1a1aa', marginBottom: '12px' }}>
              Close or connect your existing product create/edit form modal here.
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAddPage(false);
                setShowAddModal?.(false);
                onCloseAdd?.();
              }}
              style={{ background: '#fff', color: '#000', border: 'none', padding: '6px 12px', cursor: 'pointer', fontWeight: 700 }}
            >
              CLOSE
            </button>
          </div>
        </div>
      )}

      {editingProduct && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.8)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#0b0b0b',
              border: '1px solid #2a2a2a',
              borderRadius: '6px',
              padding: '16px',
              color: '#fff',
              fontFamily: 'monospace',
              fontSize: '12px',
              maxWidth: '420px',
              width: '100%',
            }}
          >
            <div style={{ marginBottom: '10px', fontWeight: 700 }}>EDIT: {editingProduct.name}</div>
            <button
              type="button"
              onClick={() => setEditingProduct(null)}
              style={{ background: '#fff', color: '#000', border: 'none', padding: '6px 12px', cursor: 'pointer', fontWeight: 700 }}
            >
              CLOSE
            </button>
          </div>
        </div>
      )}

      {deleteConfirmConfig && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.85)',
            zIndex: 100002,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#0d0d0d',
              border: '1px solid #ef4444',
              borderRadius: '6px',
              padding: '16px',
              color: '#fff',
              fontFamily: 'monospace',
              fontSize: '12px',
              maxWidth: '400px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ fontWeight: 700 }}>CONFIRM {deleteConfirmConfig.type.toUpperCase()} DELETE</div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isConfirmedChecked}
                onChange={(e) => setIsConfirmedChecked(e.target.checked)}
              />
              <span>I understand this action cannot be undone.</span>
            </label>
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmConfig(null);
                  setIsConfirmedChecked(false);
                }}
                style={{ background: '#1a1a1a', color: '#fff', border: '1px solid #333', padding: '6px 10px', cursor: 'pointer' }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={!isConfirmedChecked}
                onClick={() => {
                  void handleConfirmDeleteAction();
                }}
                style={{
                  background: isConfirmedChecked ? '#ef4444' : '#3f1d1d',
                  color: '#fff',
                  border: 'none',
                  padding: '6px 10px',
                  cursor: isConfirmedChecked ? 'pointer' : 'not-allowed',
                  fontWeight: 700,
                }}
              >
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
