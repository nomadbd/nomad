import React, { useEffect, useState } from 'react';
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
    products, filteredProducts, loading, showAddPage, setShowAddPage,
    submitting, editingProduct, setEditingProduct,
    setRemovedMediaUrls, editName, setEditName, editPrice, setEditPrice,
    editStock, setEditStock, editCategory, setEditCategory, editDescription, setEditDescription,
    editFit, setEditFit, editGsm, setEditGsm, editMadeIn, setEditMadeIn, editMaterial, setEditMaterial,
    editCare, setEditCare, editSleeve, setEditSleeve, editPattern, setEditPattern, editOccasion,
    setEditOccasion, editSizes, setEditSizes, editColors, setEditColors, editDetails, setEditDetails,
    editExistingMedia, editMediaFiles, editMediaPreviews, handleEditMediaChange, removeExistingMedia,
    removeSelectedEditMedia, handleEditDescriptionChange, handleUpdateProduct, handleStockUpdate,
    handleUnhideProduct, handleOpenEdit, handleAddProduct, handleMediaChange, removeSelectedMedia,
    handleDescriptionChange, newName, setNewName, newPrice, setNewPrice, newStock, setNewStock,
    newCategory, setNewCategory, newDescription, setNewDescription, newFit, setNewFit, newGsm,
    setNewGsm, newMadeIn, setNewMadeIn, newMaterial, setNewMaterial, newCare, setNewCare,
    newSleeve, setNewSleeve, newPattern, setNewPattern, newOccasion, setNewOccasion, newSizes,
    setNewSizes, newColors, setNewColors, newDetails, setNewDetails, mediaPreviews, uploadingMedia,
    stockFilter, setStockFilter, dateSort, setDateSort, priceSort, setPriceSort, startDate, setStartDate,
    endDate, setEndDate, minPrice, setMinPrice, maxPrice, setMaxPrice, notification, deleteConfirmConfig,
    setDeleteConfirmConfig, isConfirmedChecked, setIsConfirmedChecked, handleConfirmDeleteAction
  } = useAdminProducts(searchQuery, onCloseAdd, externalShowAddModal, externalSetShowAddModal);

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

  const totalCount = products.length;
  const lowStockCount = products.filter(p => p.stock_quantity > 0 && p.stock_quantity <= 5).length;
  const soldOutCount = products.filter(p => p.stock_quantity <= 0).length;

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
          newSleeve={newSleeve}
          setNewSleeve={setNewSleeve}
          newPattern={newPattern}
          setNewPattern={setNewPattern}
          newOccasion={newOccasion}
          setNewOccasion={setNewOccasion}
          newMadeIn={newMadeIn}
          setNewMadeIn={setNewMadeIn}
          newDetails={newDetails}
          setNewDetails={setNewDetails}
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
          editSleeve={editSleeve}
          setEditSleeve={setEditSleeve}
          editPattern={editPattern}
          setEditPattern={setEditPattern}
          editOccasion={editOccasion}
          setEditOccasion={setEditOccasion}
          editMadeIn={editMadeIn}
          setEditMadeIn={setEditMadeIn}
          editDetails={editDetails}
          setEditDetails={setEditDetails}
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
            />
          </div>
        </div>
      )}

      {!loading && (
        <div style={{ display: 'flex', gap: '8px', margin: '12px 0 16px 0', overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div style={{ backgroundColor: '#0d0d0d', border: '1px solid #262626', padding: '6px 12px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span style={{ fontSize: '10px', color: '#aaaaaa', fontFamily: 'monospace', letterSpacing: '0.5px' }}>PRODUCTS</span>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: '#ffffff', fontFamily: 'monospace' }}>{totalCount}</span>
          </div>

          <div style={{ backgroundColor: lowStockCount > 0 ? 'rgba(234, 179, 8, 0.12)' : '#0d0d0d', border: `1px solid ${lowStockCount > 0 ? 'rgba(234, 179, 8, 0.4)' : '#262626'}`, padding: '6px 12px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span style={{ fontSize: '10px', color: lowStockCount > 0 ? '#facc15' : '#aaaaaa', fontFamily: 'monospace', letterSpacing: '0.5px' }}>LOW STOCK</span>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: lowStockCount > 0 ? '#facc15' : '#ffffff', fontFamily: 'monospace' }}>{lowStockCount}</span>
          </div>

          <div style={{ backgroundColor: soldOutCount > 0 ? 'rgba(239, 68, 68, 0.12)' : '#0d0d0d', border: `1px solid ${soldOutCount > 0 ? 'rgba(239, 68, 68, 0.4)' : '#262626'}`, padding: '6px 12px', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <span style={{ fontSize: '10px', color: soldOutCount > 0 ? '#f87171' : '#aaaaaa', fontFamily: 'monospace', letterSpacing: '0.5px' }}>SOLD OUT</span>
            <span style={{ fontSize: '11px', fontWeight: 'bold', color: soldOutCount > 0 ? '#f87171' : '#ffffff', fontFamily: 'monospace' }}>{soldOutCount}</span>
          </div>
        </div>
      )}

      {!loading && (
        <div style={{ marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '50px 0', color: '#555', fontSize: '11px', fontFamily: 'monospace' }}>NO PRODUCTS FOUND</div>
          ) : (
            filteredProducts.map((product) => (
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
          color: #555;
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
