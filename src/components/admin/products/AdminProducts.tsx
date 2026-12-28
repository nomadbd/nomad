import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AdminProductsProps } from './products.types';
import { ProductShowroomCard } from './ProductShowroomCard';
import { ProductCreateView } from './ProductCreateView';
import { ProductEditView } from './ProductEditView';
import { ProductDeleteModal } from './ProductDeleteModal';
import { ProductFilterPanel } from './ProductFilterPanel';
import { ProductsErrorBoundary } from './ProductsErrorBoundary';
import { useAdminProducts } from './useAdminProducts';

const AdminProductsContent: React.FC<AdminProductsProps> = ({
  showAddModal: externalShowAddModal,
  setShowAddModal: externalSetShowAddModal,
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen,
  onCloseAdd
}) => {
  const {
    products, categories, filteredProducts, loading, showAddPage, setShowAddPage,
    submitting, editingProduct, setEditingProduct,
    setRemovedMediaUrls, editName, setEditName, editPrice, setEditPrice,
    editStock, setEditStock, editCategory, setEditCategory, editDescription, setEditDescription,
    editFit, setEditFit, editGsm, setEditGsm, editMadeIn, setEditMadeIn, editMaterial, setEditMaterial,
    editCare, setEditCare, editSizes, setEditSizes, editColors, setEditColors, editDetails, setEditDetails,
    editSizeChart, setEditSizeChart, editVariantSkuOverrides, setEditVariantSkuOverrides,
    editExistingMedia, editMediaPreviews, handleEditMediaChange, removeExistingMedia,
    removeSelectedEditMedia, handleEditDescriptionChange, handleUpdateProduct, handleStockUpdate,
    handleUnhideProduct, handleOpenEdit, handleAddProduct, handleMediaChange, removeSelectedMedia,
    handleDescriptionChange, newName, setNewName, newPrice, setNewPrice, newStock, setNewStock,
    newCategory, setNewCategory, newDescription, setNewDescription, newFit, setNewFit, newGsm,
    setNewGsm, newMadeIn, setNewMadeIn, newMaterial, setNewMaterial, newCare, setNewCare,
    newSizes, setNewSizes, newColors, setNewColors, newDetails, setNewDetails,
    newSizeChart, setNewSizeChart, newVariantSkuOverrides, setNewVariantSkuOverrides,
    mediaPreviews, uploadingMedia,
    stockFilter, setStockFilter, dateSort, setDateSort, priceSort, setPriceSort, startDate, setStartDate,
    endDate, setEndDate, minPrice, setMinPrice, maxPrice, setMaxPrice, notification, deleteConfirmConfig,
    setDeleteConfirmConfig, isConfirmedChecked, setIsConfirmedChecked, handleConfirmDeleteAction
  } = useAdminProducts(searchQuery, onCloseAdd, externalShowAddModal, externalSetShowAddModal);

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [dismissedLowSig, setDismissedLowSig] = useState<string | null>(null);
  const [dismissedSoldSig, setDismissedSoldSig] = useState<string | null>(null);

  useEffect(() => {
    if (isAddOpen !== undefined) {
      setShowAddPage(isAddOpen);
    } else if (externalShowAddModal !== undefined) {
      setShowAddPage(externalShowAddModal);
    }
  }, [isAddOpen, externalShowAddModal]);

  const handleSetShowAddModal = (value: boolean) => {
    setShowAddPage(value);
    if (externalSetShowAddModal) {
      externalSetShowAddModal(value);
    }
    if (!value && onCloseAdd) {
      onCloseAdd();
    }
  };

  const activeProducts = useMemo(
    () => products.filter(p => p.status !== 'archived' && p.status !== 'hidden'),
    [products]
  );

  const hiddenProducts = useMemo(
    () => products.filter(p => p.status === 'archived' || p.status === 'hidden'),
    [products]
  );

  const lowStockItems = useMemo(
    () => activeProducts.filter(p => p.stock_quantity > 0 && p.stock_quantity <= 5),
    [activeProducts]
  );

  const soldOutItems = useMemo(
    () => activeProducts.filter(p => p.stock_quantity <= 0),
    [activeProducts]
  );

  const stockCounts = useMemo(
    () => ({
      all: activeProducts.length,
      inStock: activeProducts.filter(p => p.stock_quantity > 0).length,
      lowStock: lowStockItems.length,
      soldOut: soldOutItems.length,
      hidden: hiddenProducts.length,
    }),
    [activeProducts, lowStockItems, soldOutItems, hiddenProducts]
  );

  const mergedCategories = useMemo(() => {
    const set = new Set<string>();
    (categories || []).forEach(c => {
      if (typeof c === 'string' && c.trim() && c.trim().toUpperCase() !== 'ALL') {
        set.add(c.trim());
      }
    });
    activeProducts.forEach(p => {
      const cat = (p.category || 'GENERAL').trim();
      if (cat && cat.toUpperCase() !== 'ALL') {
        set.add(cat);
      }
    });
    return Array.from(set);
  }, [categories, activeProducts]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    mergedCategories.forEach(cat => {
      counts[cat] = 0;
    });
    activeProducts.forEach(p => {
      const cat = (p.category || 'GENERAL').trim() || 'GENERAL';
      counts[cat] = (counts[cat] ?? 0) + 1;
    });
    return counts;
  }, [mergedCategories, activeProducts]);

  const lowStockSig = lowStockItems.map(p => `${p.id}:${p.stock_quantity}`).join(',');
  const soldOutSig = soldOutItems.map(p => `${p.id}`).join(',');

  useEffect(() => {
    try {
      const savedLow = sessionStorage.getItem('admin_dismissed_low_stock_sig');
      const savedSold = sessionStorage.getItem('admin_dismissed_sold_out_sig');
      if (savedLow) setDismissedLowSig(savedLow);
      if (savedSold) setDismissedSoldSig(savedSold);
    } catch {
      // ignore storage errors
    }
  }, []);

  const dismissLowAlert = () => {
    setDismissedLowSig(lowStockSig);
    try {
      sessionStorage.setItem('admin_dismissed_low_stock_sig', lowStockSig);
    } catch {
      // ignore storage errors
    }
  };

  const dismissSoldAlert = () => {
    setDismissedSoldSig(soldOutSig);
    try {
      sessionStorage.setItem('admin_dismissed_sold_out_sig', soldOutSig);
    } catch {
      // ignore storage errors
    }
  };

  const showLowAlert = !loading && lowStockItems.length > 0 && dismissedLowSig !== lowStockSig;
  const showSoldAlert = !loading && soldOutItems.length > 0 && dismissedSoldSig !== soldOutSig;

  const displayedProducts = useMemo(() => {
    const baseList =
      stockFilter === 'low_stock'
        ? activeProducts.filter(p => p.stock_quantity > 0 && p.stock_quantity <= 5)
        : filteredProducts;

    if (categoryFilter === 'ALL') return baseList;
    return baseList.filter(p => (p.category || 'GENERAL') === categoryFilter);
  }, [stockFilter, activeProducts, filteredProducts, categoryFilter]);

  if (showAddPage) {
    return (
      <>
        {notification && createPortal(
          <div className="animate-pop" style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 10001, backgroundColor: '#0d0d0d', border: `1px solid ${notification.type === 'error' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(34, 197, 94, 0.4)'}`, boxShadow: notification.type === 'error' ? '0 10px 30px rgba(239, 68, 68, 0.15)' : '0 10px 30px rgba(34, 197, 94, 0.15)', color: '#ffffff', padding: '12px 18px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '11px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: notification.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)', color: notification.type === 'error' ? '#ef4444' : '#22c55e', fontSize: '11px', fontWeight: 'bold', padding: 0, lineHeight: 1 }}>{notification.type === 'error' ? '✕' : '✓'}</span>
            <span>{notification.message}</span>
          </div>,
          document.body
        )}
        <ProductCreateView
          onClose={() => handleSetShowAddModal(false)}
          onSubmit={(e) => handleAddProduct(e, setShowAddPage)}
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
          newFit={newFit}
          setNewFit={setNewFit}
          newGsm={newGsm}
          setNewGsm={setNewGsm}
          newSizes={newSizes}
          setNewSizes={setNewSizes}
          newColors={newColors}
          setNewColors={setNewColors}
          newMaterial={newMaterial}
          setNewMaterial={setNewMaterial}
          newCare={newCare}
          setNewCare={setNewCare}
          newMadeIn={newMadeIn}
          setNewMadeIn={setNewMadeIn}
          newDetails={newDetails}
          setNewDetails={setNewDetails}
          newSizeChart={newSizeChart}
          setNewSizeChart={setNewSizeChart}
          newVariantSkuOverrides={newVariantSkuOverrides}
          setNewVariantSkuOverrides={setNewVariantSkuOverrides}
          mediaPreviews={mediaPreviews}
          handleMediaChange={handleMediaChange}
          removeSelectedMedia={removeSelectedMedia}
        />
      </>
    );
  }

  if (editingProduct) {
    return (
      <>
        {notification && createPortal(
          <div className="animate-pop" style={{ position: 'fixed', top: '20px', right: '20px', zIndex: 10001, backgroundColor: '#0d0d0d', border: `1px solid ${notification.type === 'error' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(34, 197, 94, 0.4)'}`, boxShadow: notification.type === 'error' ? '0 10px 30px rgba(239, 68, 68, 0.15)' : '0 10px 30px rgba(34, 197, 94, 0.15)', color: '#ffffff', padding: '12px 18px', borderRadius: '8px', fontFamily: 'monospace', fontSize: '11px', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: notification.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)', color: notification.type === 'error' ? '#ef4444' : '#22c55e', fontSize: '11px', fontWeight: 'bold', padding: 0, lineHeight: 1 }}>{notification.type === 'error' ? '✕' : '✓'}</span>
            <span>{notification.message}</span>
          </div>,
          document.body
        )}
        <ProductEditView
          editingProduct={editingProduct}
          onClose={() => {
            setEditingProduct(null);
            setRemovedMediaUrls([]);
          }}
          onSubmit={handleUpdateProduct}
          onOpenDeleteConfirm={(type, productId) => {
            setDeleteConfirmConfig({ type, productId });
            setIsConfirmedChecked(false);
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
          editFit={editFit}
          setEditFit={setEditFit}
          editGsm={editGsm}
          setEditGsm={setEditGsm}
          editSizes={editSizes}
          setEditSizes={setEditSizes}
          editColors={editColors}
          setEditColors={setEditColors}
          editMaterial={editMaterial}
          setEditMaterial={setEditMaterial}
          editCare={editCare}
          setEditCare={setEditCare}
          editMadeIn={editMadeIn}
          setEditMadeIn={setEditMadeIn}
          editDetails={editDetails}
          setEditDetails={setEditDetails}
          editSizeChart={editSizeChart}
          setEditSizeChart={setEditSizeChart}
          editVariantSkuOverrides={editVariantSkuOverrides}
          setEditVariantSkuOverrides={setEditVariantSkuOverrides}
          editExistingMedia={editExistingMedia}
          editMediaPreviews={editMediaPreviews}
          handleEditMediaChange={handleEditMediaChange}
          removeExistingMedia={removeExistingMedia}
          removeSelectedEditMedia={removeSelectedEditMedia}
        />
        <ProductDeleteModal
          config={deleteConfirmConfig}
          isChecked={isConfirmedChecked}
          onCheckChange={setIsConfirmedChecked}
          onCancel={() => {
            setDeleteConfirmConfig(null);
            setIsConfirmedChecked(false);
          }}
          onConfirm={handleConfirmDeleteAction}
        />
      </>
    );
  }

  return (
    <div className="admin-products-container animate-fade-in" style={{ width: '100%', maxWidth: '100%', overflow: 'hidden', position: 'relative', backgroundColor: '#000', minHeight: '100vh', padding: '0 20px 20px 20px', boxSizing: 'border-box' }}>
      {notification && createPortal(
        <div
          className="animate-pop"
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 10001,
            backgroundColor: '#0d0d0d',
            border: `1px solid ${notification.type === 'error' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(34, 197, 94, 0.4)'}`,
            boxShadow: notification.type === 'error'
              ? '0 10px 30px rgba(239, 68, 68, 0.15)'
              : '0 10px 30px rgba(34, 197, 94, 0.15)',
            color: '#ffffff',
            padding: '12px 18px',
            borderRadius: '8px',
            fontFamily: 'monospace',
            fontSize: '11px',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            backgroundColor: notification.type === 'error' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(34, 197, 94, 0.15)',
            color: notification.type === 'error' ? '#ef4444' : '#22c55e',
            fontSize: '11px',
            fontWeight: 'bold',
            padding: 0,
            lineHeight: 1
          }}>
            <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>{notification.type === 'error' ? '✕' : '✓'}</span>
          </span>
          <span>{notification.message}</span>
        </div>,
        document.body
      )}

      {(showLowAlert || showSoldAlert) && (
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', marginBottom: '10px' }}>
          {showLowAlert && (
            <div
              style={{
                width: '100%',
                boxSizing: 'border-box',
                backgroundColor: 'rgba(234, 179, 8, 0.08)',
                borderTop: '1px solid rgba(234, 179, 8, 0.35)',
                borderBottom: '1px solid rgba(234, 179, 8, 0.35)',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <button
                type="button"
                onClick={() => setStockFilter('low_stock')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: '#facc15',
                  fontSize: '11px',
                  fontWeight: 600,
                  fontFamily: 'monospace',
                  letterSpacing: '0.4px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                LOW STOCK ALERT · {lowStockItems.length} {lowStockItems.length === 1 ? 'ITEM' : 'ITEMS'} (≤ 5)
              </button>
              <button
                type="button"
                onClick={dismissLowAlert}
                aria-label="Dismiss low stock alert"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#b8b8b8',
                  fontSize: '13px',
                  cursor: 'pointer',
                  padding: '0 4px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>
          )}

          {showSoldAlert && (
            <div
              style={{
                width: '100%',
                boxSizing: 'border-box',
                backgroundColor: 'rgba(239, 68, 68, 0.09)',
                borderTop: '1px solid rgba(239, 68, 68, 0.38)',
                borderBottom: '1px solid rgba(239, 68, 68, 0.38)',
                padding: '8px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <button
                type="button"
                onClick={() => setStockFilter('sold_out')}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  color: '#f87171',
                  fontSize: '11px',
                  fontWeight: 600,
                  fontFamily: 'monospace',
                  letterSpacing: '0.4px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  flex: 1,
                }}
              >
                SOLD OUT ALERT · {soldOutItems.length} {soldOutItems.length === 1 ? 'ITEM' : 'ITEMS'}
              </button>
              <button
                type="button"
                onClick={dismissSoldAlert}
                aria-label="Dismiss sold out alert"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#b8b8b8',
                  fontSize: '13px',
                  cursor: 'pointer',
                  padding: '0 4px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}

      {isFilterOpen && (
        <div className="filter-expand-wrapper open">
          <div className="filter-expand-content">
            <ProductFilterPanel
              stockFilter={stockFilter}
              setStockFilter={setStockFilter}
              dateSort={dateSort}
              setDateSort={setDateSort}
              priceSort={priceSort}
              setPriceSort={setPriceSort}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              minPrice={minPrice}
              setMinPrice={setMinPrice}
              maxPrice={maxPrice}
              setMaxPrice={setMaxPrice}
              categories={mergedCategories}
              categoryCounts={categoryCounts}
              stockCounts={stockCounts}
              selectedCategory={categoryFilter}
              onSelectCategory={setCategoryFilter}
            />
          </div>
        </div>
      )}

      {!loading && (
        <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {displayedProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px 0', color: '#b8b8b8', fontSize: '11px', fontWeight: 600, fontFamily: 'monospace' }}>NO PRODUCTS FOUND</div>
          ) : (
            displayedProducts.map((product) => (
              <ProductShowroomCard
                key={product.id}
                product={product}
                onUpdateStock={handleStockUpdate}
                onEdit={handleOpenEdit}
                onUnhide={handleUnhideProduct}
              />
            ))
          )}
        </div>
      )}

      <style>{`
        @keyframes swapFadeIn {
          from { opacity: 0; transform: translateY(1px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .minimal-input {
          background: transparent !important;
          border: none !important;
          border-bottom: 1px solid #262626 !important;
          color: #fff !important;
          font-size: 11px !important;
          outline: none !important;
          padding: 8px 0 !important;
          width: 100%;
          box-sizing: border-box;
          transition: border-color 0.2s ease;
          font-family: inherit;
        }
        .minimal-input:focus {
          border-bottom-color: #555 !important;
        }
        .minimal-input::placeholder {
          color: #b8b8b8;
        }
        .filter-expand-wrapper {
          display: grid;
          grid-template-rows: 0fr;
          transition: grid-template-rows 0.35s cubic-bezier(0.4, 0, 0.2, 1);
          overflow: hidden;
        }
        .filter-expand-wrapper.open {
          grid-template-rows: 1fr;
        }
        .filter-expand-content {
          min-height: 0;
          transition: opacity 0.3s ease-in-out, transform 0.3s ease-in-out;
          opacity: 0;
          transform: translateY(-8px);
          overflow: hidden;
        }
        .filter-expand-wrapper.open .filter-expand-content {
          opacity: 1;
          transform: translateY(0);
        }
        @media (max-width: 767px) {
          .admin-products-container {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
        }
      `}</style>
    </div>
  );
};

const AdminProducts: React.FC<AdminProductsProps> = (props) => {
  const [boundaryKey, setBoundaryKey] = useState(0);

  return (
    <ProductsErrorBoundary
      key={boundaryKey}
      onReset={() => {
        setBoundaryKey((k) => k + 1);
      }}
    >
      <AdminProductsContent {...props} />
    </ProductsErrorBoundary>
  );
};

export default AdminProducts;
