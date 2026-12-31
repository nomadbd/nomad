import { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { uploadToCloudinary, deleteFromCloudinary } from '@/cloudinary';
import { Product, ProductVariant } from './products.types';
import { SizeChartData } from '@/components/products/productTypes';
import {
  buildVariantMatrix,
  buildVariantSku,
  fetchVariantsByProductIds,
  makeVariantPairKey,
  syncProductVariants,
} from './productVariantService';
import {
  DEFAULT_SIZE_CHART,
  buildDetailsPayload,
  extractDetailValue,
  normalizeSearchKey,
  normalizeSizeChartForSave,
  parseCommaList,
} from './productFormHelpers';

type RetentionYears = 10 | 20 | 30;
const DEFAULT_RETENTION_YEARS: RetentionYears = 20;
const LOW_STOCK_THRESHOLD = 5;

export function useAdminProducts(
  searchQuery: string = '',
  onCloseAdd?: () => void,
  externalShowAddModal?: boolean,
  setShowAddModalExternal?: (val: boolean) => void
) {
  const [products, setProducts] = useState<Product[]>([]);
  const [archivedVariants, setArchivedVariants] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddPage, setShowAddPage] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [removedMediaUrls, setRemovedMediaUrls] = useState<string[]>([]);
  const [editName, setEditName] = useState<string>('');
  const [editPrice, setEditPrice] = useState<string>('');
  const [editStock, setEditStock] = useState<string>('');
  const [editCategory, setEditCategory] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editMaterial, setEditMaterial] = useState<string>('');
  const [editGsm, setEditGsm] = useState<string>('');
  const [editCare, setEditCare] = useState<string>('');
  const [editSizes, setEditSizes] = useState<string>('');
  const [editColors, setEditColors] = useState<string>('');
  const [editSizeChart, setEditSizeChart] = useState<SizeChartData>(DEFAULT_SIZE_CHART);
  const [editRetentionYears, setEditRetentionYears] = useState<RetentionYears>(DEFAULT_RETENTION_YEARS);
  const [editVariantSkuOverrides, setEditVariantSkuOverrides] = useState<Record<string, string>>({});
  const [editExistingMedia, setEditExistingMedia] = useState<{ id?: string | number; media_url: string; media_type: string }[]>([]);
  const [editMediaFiles, setEditMediaFiles] = useState<File[]>([]);
  const [editMediaPreviews, setEditMediaPreviews] = useState<{ url: string; type: 'image' | 'video' }[]>([]);

  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'sold_out' | 'hidden' | 'archive_vault'>('all');
  const [dateSort, setDateSort] = useState<'none' | 'newest' | 'oldest'>('none');
  const [priceSort, setPriceSort] = useState<'none' | 'price_low' | 'price_high'>('none');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  const [newName, setNewName] = useState<string>('');
  const [newPrice, setNewPrice] = useState<string>('');
  const [newStock, setNewStock] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('');
  const [newDescription, setNewDescription] = useState<string>('');

  const [newMaterial, setNewMaterial] = useState<string>('');
  const [newGsm, setNewGsm] = useState<string>('');
  const [newCare, setNewCare] = useState<string>('');
  const [newSizes, setNewSizes] = useState<string>('');
  const [newColors, setNewColors] = useState<string>('');
  const [newSizeChart, setNewSizeChart] = useState<SizeChartData>(DEFAULT_SIZE_CHART);
  const [newRetentionYears, setNewRetentionYears] = useState<RetentionYears>(DEFAULT_RETENTION_YEARS);
  const [newVariantSkuOverrides, setNewVariantSkuOverrides] = useState<Record<string, string>>({});

  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<{ url: string; type: 'image' | 'video' }[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);

  const [updatingStockIds, setUpdatingStockIds] = useState<Record<string, boolean>>({});
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [deleteConfirmConfig, setDeleteConfirmConfig] = useState<{ type: 'soft' | 'hard'; productId: string | number } | null>(null);
  const [isConfirmedChecked, setIsConfirmedChecked] = useState<boolean>(false);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          product_media (
            media_url,
            media_type,
            sort_order
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const variantMap = await fetchVariantsByProductIds(data.map((p: any) => p.id));

        const formatted: Product[] = data.map((p: any) => {
          const sortedMedia = p.product_media?.sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
          const prodVariants: ProductVariant[] = variantMap[String(p.id)] || [];

          return {
            id: p.id,
            sku: p.sku || buildVariantSku(p.id, 'STD', 'STD', null),
            name: p.name,
            description: p.description || '',
            details: p.details || {},
            size_chart: p.size_chart || null,
            sizes: p.sizes || [],
            colors: p.colors || [],
            variants: prodVariants,
            price: p.price,
            stock_quantity: Number(p.stock_quantity ?? 0),
            status: p.status || 'active',
            category: p.category || 'GENERAL',
            created_at: p.created_at,
            product_media: sortedMedia || [],
            image_url: p.image_url,
          };
        });

        setProducts(formatted);
        const uniqueCategories = Array.from(new Set(formatted.map((p: Product) => p.category))) as string[];
        setCategories(uniqueCategories);
      }

      const { data: archivesData } = await supabase
        .from('product_variant_archives')
        .select('*')
        .order('archived_at', { ascending: false });

      setArchivedVariants(Array.isArray(archivesData) ? archivesData : []);
    } catch (err) {
      console.error('Error fetching admin products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (typeof externalShowAddModal === 'boolean') {
      setShowAddPage(externalShowAddModal);
      if (externalShowAddModal) {
        setEditingProduct(null);
      }
    }
  }, [externalShowAddModal]);

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setMediaFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((file) => ({
        url: URL.createObjectURL(file),
        type: file.type.startsWith('video') ? ('video' as const) : ('image' as const),
      }));
      setMediaPreviews((prev) => [...prev, ...newPreviews]);
    }
    e.target.value = '';
  };

  const removeSelectedMedia = (index: number) => {
    setMediaPreviews((prev) => {
      if (prev[index]?.url) URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    mediaPreviews.forEach((m) => {
      if (m.url) URL.revokeObjectURL(m.url);
    });
    setNewName('');
    setNewPrice('');
    setNewStock('');
    setNewDescription('');
    setNewCategory('');
    setNewMaterial('');
    setNewGsm('');
    setNewCare('');
    setNewSizes('');
    setNewColors('');
    setNewSizeChart(DEFAULT_SIZE_CHART);
    setNewRetentionYears(DEFAULT_RETENTION_YEARS);
    setNewVariantSkuOverrides({});
    setMediaFiles([]);
    setMediaPreviews([]);
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const words = val.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 200 || val.length < newDescription.length) {
      setNewDescription(val);
    }
  };

  const handleAddProduct = async (e: React.FormEvent, setShowAddPageFn: (val: boolean) => void) => {
    e.preventDefault();
    if (!newName.trim() || !newPrice.trim()) {
      showNotification('Name and price are required.', 'error');
      return;
    }

    try {
      setSubmitting(true);

      const detailsJson = buildDetailsPayload({
        material: newMaterial,
        gsm: newGsm,
        care: newCare,
      });

      const sizesArray = parseCommaList(newSizes, false);
      const colorsArray = parseCommaList(newColors, true);
      const sizeChartPayload = normalizeSizeChartForSave(newSizeChart);
      const priceNum = parseFloat(newPrice);
      const stockNum = parseInt(newStock || '0', 10);

      const { data: newProd, error: prodError } = await supabase
        .from('products')
        .insert([
          {
            name: newName.trim(),
            price: Number.isFinite(priceNum) ? priceNum : 0,
            stock_quantity: Number.isFinite(stockNum) ? Math.max(0, stockNum) : 0,
            category: newCategory.trim() || 'GENERAL',
            description: newDescription,
            details: detailsJson,
            size_chart: sizeChartPayload,
            sizes: sizesArray,
            colors: colorsArray,
          },
        ])
        .select()
        .single();

      if (prodError) throw prodError;

      if (newProd) {
        const matrix = buildVariantMatrix(
          newProd.id,
          sizesArray,
          colorsArray,
          Number.isFinite(stockNum) ? Math.max(0, stockNum) : 0,
          Number.isFinite(priceNum) ? priceNum : 0,
          newProd.sku || null,
          newVariantSkuOverrides
        );
        await syncProductVariants(newProd.id, matrix, newRetentionYears);
      }

      if (mediaFiles.length > 0 && newProd) {
        setUploadingMedia(true);
        for (let i = 0; i < mediaFiles.length; i++) {
          const file = mediaFiles[i];
          const mediaUrl = await uploadToCloudinary(file, 'products');
          const mediaType = file.type.startsWith('video') ? 'video' : 'image';

          await supabase.from('product_media').insert([
            {
              product_id: newProd.id,
              media_url: mediaUrl,
              media_type: mediaType,
              sort_order: i,
            },
          ]);
        }
        setUploadingMedia(false);
      }

      setShowAddPageFn(false);
      if (setShowAddModalExternal) setShowAddModalExternal(false);
      if (onCloseAdd) onCloseAdd();
      resetForm();
      fetchProducts();
      showNotification('Product & variant SKUs published.');
    } catch (err: any) {
      console.error('Error creating product:', err);
      showNotification(err.message || 'Failed to create product.', 'error');
    } finally {
      setSubmitting(false);
      setUploadingMedia(false);
    }
  };

  const handleOpenEdit = (product: Product) => {
    setShowAddPage(false);
    if (setShowAddModalExternal) setShowAddModalExternal(false);

    setEditingProduct(product);
    setRemovedMediaUrls([]);
    setEditName('');
    setEditPrice('');
    setEditStock('');
    setEditCategory('');
    setEditDescription('');
    setEditMaterial('');
    setEditGsm('');
    setEditCare('');
    setEditSizes('');
    setEditColors('');

    const existingChart = product.size_chart as SizeChartData | null | undefined;
    setEditSizeChart({
      unit: existingChart?.unit || 'in',
      columns: existingChart?.columns?.length ? existingChart.columns : ['chest', 'length', 'shoulder'],
      rows: Array.isArray(existingChart?.rows) ? existingChart.rows : [],
      model_info: '',
    });

    const initialRetention = (product.variants?.[0] as any)?.retention_years;
    setEditRetentionYears(
      initialRetention === 10 || initialRetention === 20 || initialRetention === 30
        ? initialRetention
        : DEFAULT_RETENTION_YEARS
    );

    const overrides: Record<string, string> = {};
    (product.variants || []).forEach((v) => {
      overrides[makeVariantPairKey(v.size || 'STD', v.color || 'STD')] = v.sku;
    });
    setEditVariantSkuOverrides(overrides);

    setEditExistingMedia(product.product_media || []);
    setEditMediaFiles([]);
    setEditMediaPreviews([]);
  };

  const handleEditMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setEditMediaFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((file) => ({
        url: URL.createObjectURL(file),
        type: file.type.startsWith('video') ? ('video' as const) : ('image' as const),
      }));
      setEditMediaPreviews((prev) => [...prev, ...newPreviews]);
    }
    e.target.value = '';
  };

  const removeSelectedEditMedia = (index: number) => {
    setEditMediaPreviews((prev) => {
      if (prev[index]?.url) URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
    setEditMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeExistingMedia = (index: number) => {
    const mediaToRemove = editExistingMedia[index];
    if (mediaToRemove?.media_url) {
      setRemovedMediaUrls((prev) => [...prev, mediaToRemove.media_url]);
    }
    setEditExistingMedia((prev) => prev.filter((_, i) => i !== index));
  };

  const handleEditDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const words = val.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 200 || val.length < editDescription.length) {
      setEditDescription(val);
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const finalName = editName.trim() || editingProduct.name;
    const parsedPrice = editPrice.trim() ? parseFloat(editPrice) : Number(editingProduct.price);
    const finalPrice = Number.isFinite(parsedPrice) ? parsedPrice : Number(editingProduct.price ?? 0);
    const parsedStock = editStock.trim() ? parseInt(editStock, 10) : Number(editingProduct.stock_quantity ?? 0);
    const finalStock = Number.isFinite(parsedStock) ? Math.max(0, parsedStock) : Number(editingProduct.stock_quantity ?? 0);
    const finalCategory = editCategory.trim() || editingProduct.category || 'GENERAL';
    const finalDescription = editDescription.trim() || editingProduct.description || '';

    if (!finalName) {
      showNotification('Name is required.', 'error');
      return;
    }

    try {
      setSubmitting(true);

      const existingDetails = (editingProduct.details || {}) as Record<string, unknown>;
      const finalMaterial = editMaterial.trim() || extractDetailValue(existingDetails, ['MATERIAL', 'material']);
      const finalGsm = editGsm.trim() || extractDetailValue(existingDetails, ['GSM', 'gsm']);
      const finalCare = editCare.trim() || extractDetailValue(existingDetails, ['CARE', 'care']);
      const finalMadeIn = extractDetailValue(existingDetails, ['MADE IN', 'made in', 'ORIGIN', 'origin']);
      const finalFit = extractDetailValue(existingDetails, ['FIT', 'fit']);

      const detailsJson = buildDetailsPayload({
        material: finalMaterial,
        gsm: finalGsm,
        care: finalCare,
        madeIn: finalMadeIn,
        fit: finalFit,
      });

      const sizesArray = editSizes.trim()
        ? parseCommaList(editSizes, false)
        : editingProduct.sizes || [];
      const colorsArray = editColors.trim()
        ? parseCommaList(editColors, true)
        : editingProduct.colors || [];

      const existingChart = editingProduct.size_chart as SizeChartData | null | undefined;
      const normalizedChart = normalizeSizeChartForSave(editSizeChart);
      const sizeChartPayload = normalizedChart
        ? {
            ...normalizedChart,
            model_info: normalizedChart.model_info || existingChart?.model_info || '',
          }
        : existingChart || null;

      const { error: updateError } = await supabase
        .from('products')
        .update({
          name: finalName,
          price: finalPrice,
          stock_quantity: finalStock,
          category: finalCategory,
          description: finalDescription,
          details: detailsJson,
          size_chart: sizeChartPayload,
          sizes: sizesArray,
          colors: colorsArray,
        })
        .eq('id', editingProduct.id);

      if (updateError) throw updateError;

      const matrix = buildVariantMatrix(
        editingProduct.id,
        sizesArray,
        colorsArray,
        finalStock,
        finalPrice,
        editingProduct.sku || null,
        editVariantSkuOverrides,
        editingProduct.variants
      );
      await syncProductVariants(editingProduct.id, matrix, editRetentionYears);

      if (removedMediaUrls.length > 0 && typeof deleteFromCloudinary === 'function') {
        for (const url of removedMediaUrls) {
          try {
            await deleteFromCloudinary(url);
          } catch (e) {
            console.error('Failed to delete media from Cloudinary during edit:', e);
          }
        }
      }

      await supabase.from('product_media').delete().eq('product_id', editingProduct.id);

      for (let i = 0; i < editExistingMedia.length; i++) {
        await supabase.from('product_media').insert([
          {
            product_id: editingProduct.id,
            media_url: editExistingMedia[i].media_url,
            media_type: editExistingMedia[i].media_type,
            sort_order: i,
          },
        ]);
      }

      if (editMediaFiles.length > 0) {
        setUploadingMedia(true);
        const startOrder = editExistingMedia.length;
        for (let i = 0; i < editMediaFiles.length; i++) {
          const file = editMediaFiles[i];
          const mediaUrl = await uploadToCloudinary(file, 'products');
          const mediaType = file.type.startsWith('video') ? 'video' : 'image';

          await supabase.from('product_media').insert([
            {
              product_id: editingProduct.id,
              media_url: mediaUrl,
              media_type: mediaType,
              sort_order: startOrder + i,
            },
          ]);
        }
        setUploadingMedia(false);
      }

      setEditingProduct(null);
      setRemovedMediaUrls([]);
      fetchProducts();
      showNotification('Product & variant SKUs updated.');
    } catch (err: any) {
      console.error('Error updating product:', err);
      showNotification(err.message || 'Failed to update product.', 'error');
    } finally {
      setSubmitting(false);
      setUploadingMedia(false);
    }
  };

  const handleStockUpdate = async (productId: string | number, currentStock: number, change: number) => {
    const key = String(productId);
    if (updatingStockIds[key]) return;

    const baseStock = Number.isFinite(Number(currentStock)) ? Number(currentStock) : 0;
    const delta = Number.isFinite(Number(change)) ? Number(change) : 0;
    const updated = Math.max(0, baseStock + delta);

    const targetProduct = products.find((p) => String(p.id) === key);
    const prevStock = targetProduct ? Number(targetProduct.stock_quantity ?? 0) : baseStock;
    const prevVariants = targetProduct?.variants;
    const primaryVariant = prevVariants?.[0];

    setUpdatingStockIds((prev) => ({ ...prev, [key]: true }));
    setProducts((prev) =>
      prev.map((p) =>
        String(p.id) === key
          ? {
              ...p,
              stock_quantity: updated,
              variants: Array.isArray(p.variants)
                ? p.variants.map((v, index) => (index === 0 ? { ...v, stock_quantity: updated } : v))
                : p.variants,
            }
          : p
      )
    );

    try {
      const { data: updatedProduct, error } = await supabase
        .from('products')
        .update({ stock_quantity: updated })
        .eq('id', productId)
        .select('id, stock_quantity')
        .single();

      if (error) throw error;
      if (!updatedProduct) {
        throw new Error('Stock update did not match any product row.');
      }

      if (primaryVariant?.id !== undefined && primaryVariant?.id !== null) {
        const { data: updatedVariant, error: variantError } = await supabase
          .from('product_variants')
          .update({ stock_quantity: updated })
          .eq('id', primaryVariant.id)
          .select('id, stock_quantity')
          .single();

        if (variantError) throw variantError;
        if (updatedVariant) {
          setProducts((prev) =>
            prev.map((p) =>
              String(p.id) === key
                ? {
                    ...p,
                    variants: Array.isArray(p.variants)
                      ? p.variants.map((v, index) =>
                          index === 0 ? { ...v, stock_quantity: Number(updatedVariant.stock_quantity ?? updated) } : v
                        )
                      : p.variants,
                  }
                : p
            )
          );
        }
      }

      showNotification('Stock updated.');
    } catch (err: any) {
      console.error('Failed to update stock:', err);
      setProducts((prev) =>
        prev.map((p) =>
          String(p.id) === key
            ? {
                ...p,
                stock_quantity: prevStock,
                variants: prevVariants,
              }
            : p
        )
      );
      showNotification(err?.message || 'Failed to update stock.', 'error');
    } finally {
      setUpdatingStockIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleUnhideProduct = async (productId: string | number) => {
    const previousProducts = products;
    try {
      setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, status: 'active' } : p)));
      const { error } = await supabase.from('products').update({ status: 'active' }).eq('id', productId);
      if (error) throw error;
      showNotification('Product restored to catalog.');
    } catch (err) {
      console.error('Failed to unhide product:', err);
      setProducts(previousProducts);
      showNotification('Unable to restore product.', 'error');
    }
  };

  const handleConfirmDeleteAction = async () => {
    if (!deleteConfirmConfig) return;
    const { type, productId } = deleteConfirmConfig;
    setDeleteConfirmConfig(null);
    setIsConfirmedChecked(false);
    if (type === 'soft') {
      const previousProducts = products;
      setEditingProduct(null);
      try {
        setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, status: 'archived' } : p)));
        const { error } = await supabase.from('products').update({ status: 'archived' }).eq('id', productId);
        if (error) throw error;
        showNotification('Product hidden from catalog.');
      } catch (err) {
        console.error('Failed to hide product:', err);
        setProducts(previousProducts);
        showNotification('Unable to hide product.', 'error');
      }
    } else {
      const prodToDel = products.find((p) => p.id === productId);
      const mediaList = prodToDel?.product_media || [];
      const previousProducts = products;
      setEditingProduct(null);
      try {
        setProducts((prev) => prev.filter((p) => p.id !== productId));

        if (prodToDel?.variants && prodToDel.variants.length > 0) {
          const retentionYears = editRetentionYears;
          const expiresAt = new Date();
          expiresAt.setFullYear(expiresAt.getFullYear() + retentionYears);
          const nowIso = new Date().toISOString();

          const archiveRows = prodToDel.variants.map((v) => ({
            original_variant_id: v.id ?? null,
            product_id: String(productId),
            size: v.size || 'STD',
            color: v.color || 'STD',
            sku: String(v.sku || '').toUpperCase(),
            stock_quantity: Number(v.stock_quantity ?? 0),
            reason: 'product_deleted_permanently',
            archived_at: nowIso,
            retention_years: retentionYears,
            expires_at: expiresAt.toISOString(),
            snapshot: v,
          }));

          const { error: archiveError } = await supabase
            .from('product_variant_archives')
            .insert(archiveRows);

          if (archiveError) throw archiveError;
        }

        if (mediaList.length > 0 && typeof deleteFromCloudinary === 'function') {
          for (const media of mediaList) {
            if (media.media_url) {
              try {
                await deleteFromCloudinary(media.media_url);
              } catch (e) {
                console.error('Failed to delete media from Cloudinary:', e);
              }
            }
          }
        }
        const { error: delVarError } = await supabase.from('product_variants').delete().eq('product_id', productId);
        if (delVarError) throw delVarError;
        await supabase.from('product_media').delete().eq('product_id', productId);
        const { error } = await supabase.from('products').delete().eq('id', productId);
        if (error) throw error;
        showNotification('Product removed & variant SKUs archived.');
      } catch (err) {
        console.error('Failed to delete product:', err);
        setProducts(previousProducts);
        showNotification('Unable to delete product.', 'error');
      }
    }
  };

  const activeSearch = searchQuery.trim().toLowerCase();
  const searchTokens = activeSearch ? activeSearch.split(/\s+/).filter(Boolean) : [];
  const searchScoreMap = new Map<string | number, number>();

  let filteredProducts = products.filter((p) => {
    const isHiddenProduct = p.status === 'archived' || p.status === 'hidden';
    const qty = Number(p.stock_quantity ?? 0);

    if (stockFilter === 'hidden') {
      if (!isHiddenProduct) return false;
    } else if (stockFilter === 'archive_vault') {
      return false;
    } else {
      if (isHiddenProduct) return false;
      if (stockFilter === 'in_stock' && qty <= 0) return false;
      if (stockFilter === 'low_stock' && (qty <= 0 || qty > LOW_STOCK_THRESHOLD)) return false;
      if (stockFilter === 'sold_out' && qty > 0) return false;
    }

    if (searchTokens.length > 0) {
      const idStr = String(p.id).toLowerCase();
      const skuRaw = (p.sku || '').toLowerCase();
      const variantSkus = (p.variants || []).map((v) => (v.sku || '').toLowerCase()).join(' ');
      const skuCompact = normalizeSearchKey(`${skuRaw} ${variantSkus}`);
      const queryCompact = normalizeSearchKey(activeSearch);
      const nameStr = (p.name || '').toLowerCase();
      const nameCompact = normalizeSearchKey(nameStr);
      const descStr = (p.description || '').toLowerCase();
      const catStr = (p.category || '').toLowerCase();
      const priceStr = String(p.price);
      const colorsStr = (p.colors || []).join(' ').toLowerCase();
      const sizesStr = (p.sizes || []).join(' ').toLowerCase();
      const detailsStr = p.details
        ? Object.entries(p.details).map(([k, v]) => `${k} ${v}`).join(' ').toLowerCase()
        : '';

      let dateStr = '';
      if (p.created_at) {
        const d = new Date(p.created_at);
        if (!isNaN(d.getTime())) {
          const y = d.getFullYear();
          const m = String(d.getMonth() + 1).padStart(2, '0');
          const day = String(d.getDate()).padStart(2, '0');
          dateStr = `${y} ${m} ${day} ${y},${m},${day} ${y}-${m}-${day}`.toLowerCase();
        }
      }

      const combinedText = `${idStr} ${skuRaw} ${variantSkus} ${nameStr} ${descStr} ${catStr} ${priceStr} ${colorsStr} ${sizesStr} ${detailsStr} ${dateStr}`;
      const combinedCompact = `${skuCompact} ${nameCompact} ${normalizeSearchKey(catStr)}`;

      const matchesAllTokens = searchTokens.every((token) => {
        const tokenCompact = normalizeSearchKey(token);
        return (
          combinedText.includes(token) ||
          (tokenCompact.length > 0 && combinedCompact.includes(tokenCompact))
        );
      });

      if (!matchesAllTokens) return false;

      let score = 0;
      if (skuRaw === activeSearch || variantSkus.includes(activeSearch)) score += 1000;
      else if (skuCompact && queryCompact && skuCompact.includes(queryCompact)) score += 700;

      if (nameStr.startsWith(activeSearch)) score += 300;
      else if (nameStr.includes(activeSearch)) score += 180;

      if (catStr.includes(activeSearch)) score += 100;
      if (detailsStr.includes(activeSearch) || colorsStr.includes(activeSearch) || sizesStr.includes(activeSearch)) score += 60;
      if (descStr.includes(activeSearch)) score += 30;
      if (idStr.includes(activeSearch) || priceStr.includes(activeSearch) || dateStr.includes(activeSearch)) score += 15;

      searchScoreMap.set(p.id, score);
    }

    const hasMin = minPrice !== '' && !isNaN(parseFloat(minPrice));
    const hasMax = maxPrice !== '' && !isNaN(parseFloat(maxPrice));

    if (hasMin && hasMax) {
      if (p.price < parseFloat(minPrice) || p.price > parseFloat(maxPrice)) return false;
    } else if (hasMin) {
      if (p.price !== parseFloat(minPrice)) return false;
    } else if (hasMax) {
      if (p.price !== parseFloat(maxPrice)) return false;
    }

    const hasStart = startDate !== '';
    const hasEnd = endDate !== '';
    const pTime = new Date(p.created_at).getTime();

    if (hasStart && hasEnd) {
      const sTime = new Date(`${startDate}T00:00:00`).getTime();
      const eTime = new Date(`${endDate}T23:59:59.999`).getTime();
      if (pTime < sTime || pTime > eTime) return false;
    } else if (hasStart) {
      const sTime = new Date(`${startDate}T00:00:00`).getTime();
      const eTime = new Date(`${startDate}T23:59:59.999`).getTime();
      if (pTime < sTime || pTime > eTime) return false;
    } else if (hasEnd) {
      const sTime = new Date(`${endDate}T00:00:00`).getTime();
      const eTime = new Date(`${endDate}T23:59:59.999`).getTime();
      if (pTime < sTime || pTime > eTime) return false;
    }

    return true;
  });

  filteredProducts.sort((a, b) => {
    if (priceSort === 'price_low') {
      if (a.price !== b.price) return a.price - b.price;
    } else if (priceSort === 'price_high') {
      if (a.price !== b.price) return b.price - a.price;
    }

    if (dateSort === 'newest') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    } else if (dateSort === 'oldest') {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }

    if (searchTokens.length > 0) {
      const scoreDiff = (searchScoreMap.get(b.id) || 0) - (searchScoreMap.get(a.id) || 0);
      if (scoreDiff !== 0) return scoreDiff;
    }

    return 0;
  });

  const filteredCategories = Array.from(new Set(filteredProducts.map((p) => p.category))) as string[];

  return {
    products,
    setProducts,
    archivedVariants,
    filteredProducts,
    filteredCategories,
    loading,
    showAddPage,
    setShowAddPage,
    submitting,
    expandedCategories,
    setExpandedCategories,
    editingProduct,
    setEditingProduct,
    removedMediaUrls,
    setRemovedMediaUrls,
    editName,
    setEditName,
    editPrice,
    setEditPrice,
    editStock,
    setEditStock,
    editCategory,
    setEditCategory,
    editDescription,
    setEditDescription,
    editMaterial,
    setEditMaterial,
    editGsm,
    setEditGsm,
    editCare,
    setEditCare,
    editSizes,
    setEditSizes,
    editColors,
    setEditColors,
    editSizeChart,
    setEditSizeChart,
    editRetentionYears,
    setEditRetentionYears,
    editVariantSkuOverrides,
    setEditVariantSkuOverrides,
    editExistingMedia,
    editMediaFiles,
    editMediaPreviews,
    handleEditMediaChange,
    removeExistingMedia,
    removeSelectedEditMedia,
    handleEditDescriptionChange,
    handleUpdateProduct,
    handleStockUpdate,
    updatingStockIds,
    handleUnhideProduct,
    handleOpenEdit,
    handleAddProduct,
    handleMediaChange,
    removeSelectedMedia,
    handleDescriptionChange,
    newName,
    setNewName,
    newPrice,
    setNewPrice,
    newStock,
    setNewStock,
    newCategory,
    setNewCategory,
    newDescription,
    setNewDescription,
    newMaterial,
    setNewMaterial,
    newGsm,
    setNewGsm,
    newCare,
    setNewCare,
    newSizes,
    setNewSizes,
    newColors,
    setNewColors,
    newSizeChart,
    setNewSizeChart,
    newRetentionYears,
    setNewRetentionYears,
    newVariantSkuOverrides,
    setNewVariantSkuOverrides,
    mediaPreviews,
    uploadingMedia,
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
  };
}
