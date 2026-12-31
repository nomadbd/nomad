import React, { useEffect, useMemo, useState } from 'react';
import { AdminProductsProps, Product } from './products.types';
import { useAdminProducts } from './useAdminProducts';
import { ProductShowroomCard } from './ProductShowroomCard';
import { ProductCreateView } from './ProductCreateView';
import { ProductEditView } from './ProductEditView';
import {
  downloadSvgZip,
  downloadTagsCsv,
  downloadTagsJson,
  flattenProductTagItems,
  printTagSheets,
} from './tagExportUtils';

type QuickStockFilter = 'all' | 'low_stock' | 'sold_out' | 'hidden' | 'archive_vault';
type ExportActionKey = 'print' | 'zip' | 'csv' | 'json';

const LOW_STOCK_THRESHOLD = 5;

const isHiddenStatus = (p: Product): boolean =>
  p.status === 'archived' || p.status === 'hidden';

const AdminProducts: React.FC<AdminProductsProps> = ({
  showAddModal,
  setShowAddModal,
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
  onEditingStateChange,
  closeEditSignal = 0,
}) => {
  const {
    products,
    archivedVariants,
    filteredProducts,
    loading,
    showAddPage,
    setShowAddPage,
    submitting,
    uploadingMedia,
    editingProduct,
    setEditingProduct,
    handleAddProduct,
    handleUpdateProduct,
    handleStockUpdate,
    handleUnhideProduct,
    handleOpenEdit,
    handleMediaChange,
    removeSelectedMedia,
    handleDescriptionChange,
    handleEditMediaChange,
    removeExistingMedia,
    removeSelectedEditMedia,
    handleEditDescriptionChange,
    newCategory,
    setNewCategory,
    newName,
    setNewName,
    newDescription,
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
    newGsm,
    setNewGsm,
    newCare,
    setNewCare,
    newSizeChart,
    setNewSizeChart,
    newRetentionYears,
    setNewRetentionYears,
    mediaPreviews,
    editCategory,
    setEditCategory,
    editName,
    setEditName,
    editDescription,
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
    editGsm,
    setEditGsm,
    editCare,
    setEditCare,
    editSizeChart,
    setEditSizeChart,
    editRetentionYears,
    setEditRetentionYears,
    editExistingMedia,
    editMediaPreviews,
    stockFilter,
    setStockFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    notification,
    deleteConfirmConfig,
    setDeleteConfirmConfig,
    isConfirmedChecked,
    setIsConfirmedChecked,
    handleConfirmDeleteAction,
  } = useAdminProducts(searchQuery, onCloseAdd, showAddModal, setShowAddModal);

  const [selectedProductIds, setSelectedProductIds] = useState<Array<string | number>>([]);
  const [activeFilterPill, setActiveFilterPill] = useState<QuickStockFilter | null>(null);
  const [activeExportAction, setActiveExportAction] = useState<ExportActionKey | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const triggerExportFeedback = (key: ExportActionKey) => {
    setActiveExportAction(key);
    setTimeout(() => {
      setActiveExportAction((prev) => (prev === key ? null : prev));
    }, 550);
  };

  useEffect(() => {
    const shouldOpen = Boolean(showAddModal || isAddOpen);
    setShowAddPage(shouldOpen);
    if (shouldOpen) {
      setEditingProduct(null);
    }
  }, [showAddModal, isAddOpen, setShowAddPage, setEditingProduct]);

  useEffect(() => {
    onEditingStateChange?.(Boolean(editingProduct));
  }, [editingProduct, onEditingStateChange]);

  useEffect(() => {
    if (closeEditSignal > 0) {
      setEditingProduct(null);
    }
  }, [closeEditSignal, setEditingProduct]);

  const counts = useMemo(() => {
    let all = 0;
    let lowStock = 0;
    let soldOut = 0;
    let hidden = 0;

    for (const p of products) {
      const qty = Number(p.stock_quantity ?? 0);
      if (isHiddenStatus(p)) {
        hidden += 1;
        continue;
      }
      all += 1;
      if (qty <= 0) {
        soldOut += 1;
      } else if (qty <= LOW_STOCK_THRESHOLD) {
        lowStock += 1;
      }
    }

    return {
      all,
      lowStock,
      soldOut,
      hidden,
      archives: archivedVariants.length,
    };
  }, [products, archivedVariants]);

  const getProductsForFilter = (key: QuickStockFilter): Product[] => {
    if (key === 'archive_vault') return [];
    if (key === 'hidden') return products.filter((p) => isHiddenStatus(p));
    if (key === 'low_stock') {
      return products.filter((p) => {
        if (isHiddenStatus(p)) return false;
        const qty = Number(p.stock_quantity ?? 0);
        return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
      });
    }
    if (key === 'sold_out') {
      return products.filter((p) => !isHiddenStatus(p) && Number(p.stock_quantity ?? 0) <= 0);
    }
    return products.filter((p) => !isHiddenStatus(p));
  };

  const selectedSet = useMemo(
    () => new Set(selectedProductIds.map(String)),
    [selectedProductIds]
  );

  const selectedProducts = useMemo(
    () => filteredProducts.filter((p) => selectedSet.has(String(p.id))),
    [filteredProducts, selectedSet]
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

  const handleFilterPillClick = (key: QuickStockFilter) => {
    const targetList = getProductsForFilter(key);
    const targetIds = targetList.map((p) => p.id);
    const isSameActive = activeFilterPill === key;
    const allTargetSelected =
      targetIds.length > 0 && targetIds.every((id) => selectedSet.has(String(id)));

    if (key === 'archive_vault') {
      if (isSameActive && stockFilter === 'archive_vault') {
        setActiveFilterPill(null);
        setStockFilter('all');
      } else {
        setActiveFilterPill('archive_vault');
        setStockFilter('archive_vault');
      }
      return;
    }

    setStockFilter(key);

    if (isSameActive && allTargetSelected) {
      const targetIdSet = new Set(targetIds.map(String));
      setSelectedProductIds((prev) => prev.filter((id) => !targetIdSet.has(String(id))));
      setActiveFilterPill(null);
    } else {
      const merged = new Map<string, string | number>();
      selectedProductIds.forEach((id) => merged.set(String(id), id));
      targetIds.forEach((id) => merged.set(String(id), id));
      setSelectedProductIds(Array.from(merged.values()));
      setActiveFilterPill(key);
    }
  };

  const activeToast = toastMessage || (notification ? { text: notification.message, type: notification.type } : null);

  const getExportPillStyle = (key: ExportActionKey): React.CSSProperties => {
    const isPulsing = activeExportAction === key;
    return {
      background: '#111',
      color: isPulsing ? '#fff' : '#e5e7eb',
      border: isPulsing ? '1px solid #fff' : '1px solid #2d2d2d',
      boxShadow: isPulsing
        ? '0 0 0 2px rgba(255,255,255,0.55), 0 0 18px 6px rgba(255,255,255,0.28)'
        : 'none',
      borderRadius: '9999px',
      padding: '5px 11px',
      fontSize: '10px',
      fontFamily: 'monospace',
      fontWeight: key === 'print' ? 700 : 500,
      flexShrink: 0,
      cursor: 'pointer',
      transition: 'border-color 140ms ease, box-shadow 450ms ease-out, color 140ms ease',
    };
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
    { key: 'archive_vault', label: 'ARCHIVES', count: counts.archives },
  ];

  const getPillStyle = (pill: (typeof filterPills)[number]): React.CSSProperties => {
    const isActive = activeFilterPill === pill.key;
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

  if (showAddPage) {
    return (
      <ProductCreateView
        onSubmit={(e) => {
          void handleAddProduct(e, setShowAddPage);
        }}
        submitting={submitting}
        uploadingMedia={uploadingMedia}
        newCategory={newCategory}
        setNewCategory={setNewCategory}
        newName={newName}
        setNewName={setNewName}
        newDescription={newDescription}
        handleDescriptionChange={handleDescriptionChange}
        newPrice={newPrice}
        setNewPrice={setNewPrice}
        newStock={newStock}
        setNewStock={setNewStock}
        newSizes={newSizes}
        setNewSizes={setNewSizes}
        newColors={newColors}
        setNewColors={setNewColors}
        newMaterial={newMaterial}
        setNewMaterial={setNewMaterial}
        newGsm={newGsm}
        setNewGsm={setNewGsm}
        newCare={newCare}
        setNewCare={setNewCare}
        newSizeChart={newSizeChart}
        setNewSizeChart={setNewSizeChart}
        newRetentionYears={newRetentionYears}
        setNewRetentionYears={setNewRetentionYears}
        mediaPreviews={mediaPreviews}
        handleMediaChange={handleMediaChange}
        removeSelectedMedia={removeSelectedMedia}
      />
    );
  }

  if (editingProduct) {
    return (
      <ProductEditView
        editingProduct={editingProduct}
        onSubmit={handleUpdateProduct}
        onOpenDeleteConfirm={(type, id) => {
          setIsConfirmedChecked(false);
          setDeleteConfirmConfig({ type, productId: id });
        }}
        submitting={submitting}
        uploadingMedia={uploadingMedia}
        editCategory={editCategory}
        setEditCategory={setEditCategory}
        editName={editName}
        setEditName={setEditName}
        editDescription={editDescription}
        handleEditDescriptionChange={handleEditDescriptionChange}
        editPrice={editPrice}
        setEditPrice={setEditPrice}
        editStock={editStock}
        setEditStock={setEditStock}
        editSizes={editSizes}
        setEditSizes={setEditSizes}
        editColors={editColors}
        setEditColors={setEditColors}
        editMaterial={editMaterial}
        setEditMaterial={setEditMaterial}
        editGsm={editGsm}
        setEditGsm={setEditGsm}
        editCare={editCare}
        setEditCare={setEditCare}
        editSizeChart={editSizeChart}
        setEditSizeChart={setEditSizeChart}
        editRetentionYears={editRetentionYears}
        setEditRetentionYears={setEditRetentionYears}
        editExistingMedia={editExistingMedia}
        editMediaPreviews={editMediaPreviews}
        handleEditMediaChange={handleEditMediaChange}
        removeExistingMedia={removeExistingMedia}
        removeSelectedEditMedia={removeSelectedEditMedia}
      />
    );
  }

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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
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
                onClick={() => handleFilterPillClick(pill.key)}
                style={getPillStyle(pill)}
              >
                {pill.label} ({pill.count})
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '6px',
              alignItems: 'center',
              backgroundColor: '#0b0b0b',
              border: '1px solid #1f1f1f',
              borderRadius: '6px',
              padding: '6px 8px',
              fontFamily: 'monospace',
              fontSize: '10px',
              color: '#d1d5db',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>FROM</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  background: '#111',
                  color: '#fff',
                  border: '1px solid #2d2d2d',
                  borderRadius: '4px',
                  padding: '3px 6px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>TO</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  background: '#111',
                  color: '#fff',
                  border: '1px solid #2d2d2d',
                  borderRadius: '4px',
                  padding: '3px 6px',
                  fontSize: '10px',
                  fontFamily: 'monospace',
                }}
              />
            </label>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                style={{
                  background: '#18181b',
                  color: '#f3f4f6',
                  border: '1px solid #3f3f46',
                  borderRadius: '4px',
                  padding: '3px 8px',
                  fontSize: '10px',
                  cursor: 'pointer',
                }}
              >
                CLEAR DATE
              </button>
            )}
          </div>
        </div>
      )}

      {stockFilter !== 'archive_vault' && selectedProductIds.length > 0 && (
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
            onClick={() => {
              triggerExportFeedback('print');
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              printTagSheets(tagItems, {
                mode: 'back-only',
                sheetPaper: 'A4',
                tagsPerPage: 1,
                showCutGuides: true,
              });
            }}
            style={getExportPillStyle('print')}
          >
            PRINT ({tagItems.length})
          </button>

          <button
            type="button"
            onClick={() => {
              triggerExportFeedback('zip');
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              downloadSvgZip(tagItems, `nomad-tags-back-${tagItems.length}.zip`, {
                mode: 'back-only',
                showCutGuides: true,
              });
              showToast(`Downloaded ZIP (${tagItems.length}).`);
            }}
            style={getExportPillStyle('zip')}
          >
            SVG ZIP
          </button>

          <button
            type="button"
            onClick={() => {
              triggerExportFeedback('csv');
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              downloadTagsCsv(tagItems, `nomad-tags-back-${tagItems.length}.csv`);
              showToast(`Downloaded CSV (${tagItems.length}).`);
            }}
            style={getExportPillStyle('csv')}
          >
            CSV
          </button>

          <button
            type="button"
            onClick={() => {
              triggerExportFeedback('json');
              if (tagItems.length === 0) {
                showToast('No variant tags found.', 'error');
                return;
              }
              downloadTagsJson(tagItems, `nomad-tags-manifest-${tagItems.length}.json`);
              showToast(`Downloaded JSON (${tagItems.length}).`);
            }}
            style={getExportPillStyle('json')}
          >
            JSON
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          LOADING PRODUCTS...
        </div>
      ) : stockFilter === 'archive_vault' ? (
        archivedVariants.length === 0 ? (
          <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
            NO ARCHIVED SKUS FOUND.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {archivedVariants.map((row, idx) => (
              <div
                key={row.id ?? `${row.sku}-${idx}`}
                style={{
                  backgroundColor: '#080808',
                  border: '1px solid #1f1f1f',
                  borderRadius: '6px',
                  padding: '8px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontFamily: 'monospace',
                  fontSize: '11px',
                  color: '#e5e7eb',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#fff' }}>{row.sku || 'NO-SKU'}</div>
                  <div style={{ fontSize: '10px', color: '#9ca3af' }}>
                    {row.size || 'STD'} / {row.color || 'STD'} · STK {row.stock_quantity ?? 0}
                  </div>
                </div>
                <div style={{ fontSize: '10px', color: '#6b7280' }}>
                  {row.archived_at ? new Date(row.archived_at).toISOString().slice(0, 10) : ''}
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredProducts.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          NO PRODUCTS FOUND.
        </div>
      ) : (
        filteredProducts.map((product) => (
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
