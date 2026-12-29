import React, { useEffect, useMemo, useState } from 'react';
import { CheckIcon } from '@/components/icons';
import { AdminProductsProps, Product } from './products.types';
import { useAdminProducts } from './useAdminProducts';
import { ProductShowroomCard } from './ProductShowroomCard';
import { BulkTagStudioModal } from './BulkTagStudioModal';
import {
  buildTwoSidedTagSvg,
  downloadSvgFile,
  downloadTagsPdf,
  flattenProductTagItems,
  printTwoSidedTags,
  shareTagItems,
} from './tagExportUtils';

interface ProductBulkBarProps {
  filteredProducts: Product[];
  selectedProductIds: Array<string | number>;
  onToggleAllFiltered: () => void;
  onClearSelection: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const ProductBulkBar: React.FC<ProductBulkBarProps> = ({
  filteredProducts,
  selectedProductIds,
  onToggleAllFiltered,
  onClearSelection,
  onNotify,
}) => {
  const [studioOpen, setStudioOpen] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedProductIds.map(String)),
    [selectedProductIds]
  );

  const isAllFilteredSelected =
    filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedSet.has(String(p.id)));

  const selectedProducts = useMemo(
    () => filteredProducts.filter((p) => selectedSet.has(String(p.id))),
    [filteredProducts, selectedSet]
  );

  const tagItems = useMemo(
    () => flattenProductTagItems(selectedProducts),
    [selectedProducts]
  );

  if (filteredProducts.length === 0 && selectedProductIds.length === 0) return null;

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          backgroundColor: selectedProductIds.length > 0 ? '#111' : '#0a0a0a',
          border: '1px solid #222',
          borderRadius: '4px',
          padding: '10px 14px',
          marginBottom: '10px',
          fontFamily: 'monospace',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              role="checkbox"
              aria-checked={isAllFilteredSelected}
              tabIndex={0}
              onClick={onToggleAllFiltered}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleAllFiltered();
                }
              }}
              style={{
                width: '18px',
                height: '18px',
                borderRadius: '3px',
                border: isAllFilteredSelected ? '1px solid #fff' : '1px solid #444',
                backgroundColor: isAllFilteredSelected ? '#fff' : '#000',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              {isAllFilteredSelected && <CheckIcon width="11" height="11" stroke="#000" strokeWidth="3.5" />}
            </div>
            <span
              onClick={onToggleAllFiltered}
              style={{ fontSize: '11px', color: '#fff', cursor: 'pointer', fontWeight: 700 }}
            >
              SELECT ALL FILTERED ({filteredProducts.length})
            </span>
          </div>

          {selectedProductIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              style={{
                background: 'transparent',
                border: '1px solid #333',
                color: '#a1a1aa',
                padding: '3px 8px',
                fontSize: '10px',
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              CLEAR ({selectedProductIds.length})
            </button>
          )}
        </div>

        {selectedProductIds.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setStudioOpen(true)}
              style={{
                background: '#fff',
                color: '#000',
                border: '1px solid #fff',
                padding: '6px 10px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              2-SIDED TAGS ({tagItems.length})
            </button>
            <button
              type="button"
              onClick={() => {
                downloadTagsPdf(tagItems, `nomad-tags-${tagItems.length}.pdf`);
                onNotify(`Exported PDF for ${tagItems.length} variant tag(s).`);
              }}
              style={{
                background: '#000',
                color: '#fff',
                border: '1px solid #444',
                padding: '6px 10px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              PDF
            </button>
            <button
              type="button"
              onClick={() => {
                tagItems.forEach((item) =>
                  downloadSvgFile(buildTwoSidedTagSvg(item), `${item.sku}-tag.svg`)
                );
                onNotify(`Downloaded ${tagItems.length} SVG tag(s).`);
              }}
              style={{
                background: '#000',
                color: '#fff',
                border: '1px solid #444',
                padding: '6px 10px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              SVG
            </button>
            <button
              type="button"
              onClick={() => printTwoSidedTags(tagItems)}
              style={{
                background: '#000',
                color: '#fff',
                border: '1px solid #444',
                padding: '6px 10px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              PRINT
            </button>
            <button
              type="button"
              onClick={() => {
                void shareTagItems(tagItems, (msg) => onNotify(msg));
              }}
              style={{
                background: '#000',
                color: '#fff',
                border: '1px solid #444',
                padding: '6px 10px',
                fontSize: '10px',
                fontWeight: 700,
                cursor: 'pointer',
                borderRadius: '2px',
              }}
            >
              SHARE
            </button>
          </div>
        )}
      </div>

      <BulkTagStudioModal
        isOpen={studioOpen}
        products={selectedProducts}
        onClose={() => setStudioOpen(false)}
        onNotify={onNotify}
      />
    </>
  );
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
    filteredCategories,
    loading,
    showAddPage,
    setShowAddPage,
    expandedCategories,
    setExpandedCategories,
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

  const toggleProductSelection = (id: string | number) => {
    const target = String(id);
    setSelectedProductIds((prev) =>
      prev.some((item) => String(item) === target)
        ? prev.filter((item) => String(item) !== target)
        : [...prev, id]
    );
  };

  const toggleAllFiltered = () => {
    const filteredIds = filteredProducts.map((p) => p.id);
    const allSelected =
      filteredIds.length > 0 &&
      filteredIds.every((id) => selectedSet.has(String(id)));

    if (allSelected) {
      setSelectedProductIds((prev) =>
        prev.filter((id) => !filteredIds.some((fid) => String(fid) === String(id)))
      );
    } else {
      setSelectedProductIds((prev) => {
        const merged = new Map<string, string | number>();
        prev.forEach((id) => merged.set(String(id), id));
        filteredIds.forEach((id) => merged.set(String(id), id));
        return Array.from(merged.values());
      });
    }
  };

  const activeToast = toastMessage || (notification ? { text: notification.message, type: notification.type } : null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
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
            flexWrap: 'wrap',
            gap: '8px',
            padding: '10px',
            backgroundColor: '#090909',
            border: '1px solid #1e1e1e',
            borderRadius: '6px',
            fontFamily: 'monospace',
            fontSize: '11px',
          }}
        >
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
            style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          >
            <option value="all">ALL</option>
            <option value="in_stock">IN STOCK</option>
            <option value="sold_out">SOLD OUT</option>
            <option value="hidden">HIDDEN</option>
          </select>

          <select
            value={priceSort}
            onChange={(e) => setPriceSort(e.target.value as typeof priceSort)}
            style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          >
            <option value="none">PRICE SORT</option>
            <option value="price_low">LOW → HIGH</option>
            <option value="price_high">HIGH → LOW</option>
          </select>

          <select
            value={dateSort}
            onChange={(e) => setDateSort(e.target.value as typeof dateSort)}
            style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          >
            <option value="none">DATE SORT</option>
            <option value="newest">NEWEST</option>
            <option value="oldest">OLDEST</option>
          </select>

          <input
            type="number"
            placeholder="Min ৳"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            style={{ width: '80px', background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          />
          <input
            type="number"
            placeholder="Max ৳"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            style={{ width: '80px', background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ background: '#000', color: '#fff', border: '1px solid #333', padding: '5px 8px' }}
          />
        </div>
      )}

      <ProductBulkBar
        filteredProducts={filteredProducts}
        selectedProductIds={selectedProductIds}
        onToggleAllFiltered={toggleAllFiltered}
        onClearSelection={() => setSelectedProductIds([])}
        onNotify={showToast}
      />

      {loading ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          LOADING PRODUCTS...
        </div>
      ) : filteredProducts.length === 0 ? (
        <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af', fontFamily: 'monospace', fontSize: '12px' }}>
          NO PRODUCTS FOUND.
        </div>
      ) : (
        filteredCategories.map((category) => {
          const categoryProducts = filteredProducts.filter((p) => p.category === category);
          const isOpen = expandedCategories[category] ?? true;

          return (
            <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <button
                type="button"
                onClick={() =>
                  setExpandedCategories((prev) => ({
                    ...prev,
                    [category]: !(prev[category] ?? true),
                  }))
                }
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  width: '100%',
                  background: '#0d0d0d',
                  border: '1px solid #1f1f1f',
                  borderRadius: '4px',
                  color: '#e5e7eb',
                  padding: '7px 10px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span>{category} ({categoryProducts.length})</span>
                <span>{isOpen ? '−' : '+'}</span>
              </button>

              {isOpen &&
                categoryProducts.map((product) => (
                  <ProductShowroomCard
                    key={product.id}
                    product={product}
                    isSelected={selectedSet.has(String(product.id))}
                    onSelectToggle={toggleProductSelection}
                    onUpdateStock={handleStockUpdate}
                    onEdit={handleOpenEdit}
                    onUnhide={handleUnhideProduct}
                  />
                ))}
            </div>
          );
        })
      )}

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
