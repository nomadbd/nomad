import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/supabaseClient';
import { ProductItem, ProductManagerProps, ProductMedia } from './productManagerTypes';
import { ProductManagerFilters } from './ProductManagerFilters';
import { ProductManagerGrid } from './ProductManagerGrid';

export default function ProductManager({
  partnerId,
  ambassadorId,
  onSuccess,
}: ProductManagerProps) {
  const activePartnerId = partnerId || ambassadorId || '';

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [initialAssignedIds, setInitialAssignedIds] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED'>('ALL');

  useEffect(() => {
    if (activePartnerId) {
      loadProductsAndAssignments();
    } else {
      setLoading(false);
      setErrorMessage('Missing partner identifier.');
    }
  }, [activePartnerId]);

  const loadProductsAndAssignments = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data: productsData, error: prodError } = await supabase
        .from('products')
        .select(`
          id,
          name,
          price,
          category,
          stock_quantity,
          status,
          product_media (
            media_url,
            sort_order
          )
        `)
        .order('created_at', { ascending: false });

      if (prodError) throw prodError;

      const formattedProducts: ProductItem[] = (productsData || []).map((p: any) => {
        const mediaList: ProductMedia[] = p.product_media || [];
        const sortedMedia = [...mediaList].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
        return {
          id: p.id,
          name: p.name || 'Unnamed Product',
          price: p.price || 0,
          category: p.category || 'Uncategorized',
          stock_quantity: p.stock_quantity ?? 0,
          status: p.status || 'active',
          image_url: sortedMedia[0]?.media_url || null,
        };
      });

      setProducts(formattedProducts);

      const uniqueCats = Array.from(
        new Set(formattedProducts.map((p) => p.category).filter(Boolean) as string[])
      );
      setCategories(uniqueCats);

      const { data: assignedData, error: assignError } = await supabase
        .from('affiliate_partner_products')
        .select('product_id')
        .eq('partner_id', activePartnerId)
        .eq('is_visible', true);

      if (assignError) throw assignError;

      const assignedSet = new Set((assignedData || []).map((item: any) => item.product_id));
      setSelectedProductIds(new Set(assignedSet));
      setInitialAssignedIds(new Set(assignedSet));
    } catch (err: any) {
      console.error('Error fetching products assignment:', err.message);
      setErrorMessage(err.message || 'Failed to load product data.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleProduct = (productId: string) => {
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.add(productId);
      }
      return next;
    });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      if (selectedCategory !== 'ALL' && prod.category !== selectedCategory) {
        return false;
      }

      const isAssigned = selectedProductIds.has(prod.id);
      if (activeTab === 'ASSIGNED' && !isAssigned) return false;
      if (activeTab === 'UNASSIGNED' && isAssigned) return false;

      if (searchQuery.trim() !== '') {
        const query = searchQuery.trim().toLowerCase();
        const matchesName = prod.name.toLowerCase().includes(query);
        const matchesCategory = prod.category?.toLowerCase().includes(query);
        if (!matchesName && !matchesCategory) return false;
      }

      return true;
    });
  }, [products, selectedCategory, activeTab, searchQuery, selectedProductIds]);

  const handleSelectAllFiltered = () => {
    const allFilteredSelected = filteredProducts.every((p) => selectedProductIds.has(p.id));
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        filteredProducts.forEach((p) => next.delete(p.id));
      } else {
        filteredProducts.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const handleSaveChanges = async () => {
    if (!activePartnerId) return;
    setSaving(true);
    try {
      const currentSelected = Array.from(selectedProductIds);
      const initialSelected = Array.from(initialAssignedIds);

      const toAdd = currentSelected.filter((id) => !initialAssignedIds.has(id));
      const toRemove = initialSelected.filter((id) => !selectedProductIds.has(id));

      if (toRemove.length > 0) {
        const { error: delError } = await supabase
          .from('affiliate_partner_products')
          .delete()
          .eq('partner_id', activePartnerId)
          .in('product_id', toRemove);

        if (delError) throw delError;
      }

      if (toAdd.length > 0) {
        const upsertRows = toAdd.map((prodId) => ({
          partner_id: activePartnerId,
          product_id: prodId,
          is_visible: true,
        }));

        const { error: upsertError } = await supabase
          .from('affiliate_partner_products')
          .upsert(upsertRows, { onConflict: 'partner_id,product_id' });

        if (upsertError) throw upsertError;
      }

      setInitialAssignedIds(new Set(selectedProductIds));
      alert('Product assignments updated successfully!');
      if (onSuccess) onSuccess();
    } catch (err: any) {
      alert('Failed to update product assignments: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        backgroundColor: '#000000',
        color: '#ffffff',
        fontFamily: 'monospace',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <ProductManagerFilters
        searchQuery={searchQuery}
        selectedCategory={selectedCategory}
        categories={categories}
        activeTab={activeTab}
        filteredCount={filteredProducts.length}
        totalCount={products.length}
        assignedCount={selectedProductIds.size}
        onSearchChange={setSearchQuery}
        onCategoryChange={setSelectedCategory}
        onTabChange={setActiveTab}
        onSelectAllFiltered={handleSelectAllFiltered}
      />

      <ProductManagerGrid
        loading={loading}
        errorMessage={errorMessage}
        filteredProducts={filteredProducts}
        selectedProductIds={selectedProductIds}
        onToggleProduct={handleToggleProduct}
      />

      {hasUnsavedChanges(selectedProductIds, initialAssignedIds) && (
        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={saving}
          style={{
            margin: '12px 16px 24px',
            padding: '10px 16px',
            borderRadius: '9999px',
            border: 'none',
            backgroundColor: '#ffffff',
            color: '#000000',
            fontWeight: 700,
            cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      )}
    </div>
  );
}

function hasUnsavedChanges(selected: Set<string>, initial: Set<string>) {
  if (selected.size !== initial.size) return true;
  for (const id of selected) {
    if (!initial.has(id)) return true;
  }
  return false;
}
