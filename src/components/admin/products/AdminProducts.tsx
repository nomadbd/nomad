import React, { useEffect, useMemo, useState } from 'react';
import { AdminProductsProps } from './products.types';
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
    dateSort,
    setDateSort,
    priceSort,
    setPriceSort,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    minPrice,
    setMinPrice,
    maxPrice,
    setMaxPrice,
    notification,
    deleteConfirmConfig,
    setDeleteConfirmConfig,
    isConfirmedChecked,
    setIsConfirmedChecked,
    handleConfirmDeleteAction,
  } = useAdminProducts(searchQuery, onCloseAdd, showAddModal, setShowAddModal);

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

  const pillInputStyle: React.CSSProperties = {
    background: '#111',
    color: '#e5e7eb',
    border: '1px solid #2d2d2d',
    borderRadius: '9999px',
    padding: '5px 10px',
    fontSize: '10px',
    fontFamily: 'monospace',
    width: '78px',
    flexShrink: 0,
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
            padding: '6px 4px',
            scrollbarWidth: 'none',
          }}
        >
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
            style={pillSelectStyle}
          >
            <option value="all">ALL</option>
            <option value="in_stock">IN STOCK</option>
            <option value="sold_out">SOLD OUT</option>
            <option value="hidden">HIDDEN</option>
          </select>

          <select
            value={priceSort}
            onChange={(e) => setPriceSort(e.target.value as typeof priceSort)}
            style={pillSelectStyle}
          >
            <option value="none">PRICE</option>
            <option value="price_low">LOW→HIGH</option>
            <option value="price_high">HIGH→LOW</option>
          </select>

          <select
            value={dateSort}
            onChange={(e) => setDateSort(e.target.value as typeof dateSort)}
            style={pillSelectStyle}
          >
            <option value="none">DATE</option>
            <option value="newest">NEWEST</option>
            <option value="oldest">OLDEST</option>
          </select>

          <input
            type="number"
            placeholder="MIN ৳"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            style={pillInputStyle}
          />
          <input
            type="number"
            placeholder="MAX ৳"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            style={pillInputStyle}
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ ...pillInputStyle, width: '112px' }}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ ...pillInputStyle, width: '112px' }}
          />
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
