import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { ChevronDownIcon, BackIcon } from '@/components/icons';

interface ProductMedia {
  media_url: string;
  media_type?: string;
  sort_order?: number;
}

interface ProductItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock_quantity: number;
  status: string;
  created_at: string;
  image_url: string | null;
  details: Record<string, any>;
  sizes: string[];
  colors: string[];
  product_media: ProductMedia[];
}

interface ProductManagerProps {
  partnerId?: string;
  ambassadorId?: string;
  partnerName?: string;
  ambassadorName?: string;
  partnerSlug?: string;
  partnerAvatarUrl?: string | null;
  partnerUserId?: string;
  onBack?: () => void;
  onClose?: () => void;
  onSuccess?: () => void;
}

const PAGE_SIZE = 25;

const hasValidValue = (val: any) => {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string' && val.trim() === '') return false;
  if (Array.isArray(val) && val.length === 0) return false;
  return true;
};

export default function ProductManager({
  partnerId,
  ambassadorId,
  partnerName,
  ambassadorName,
  partnerAvatarUrl,
  partnerUserId,
  onBack,
  onClose,
  onSuccess,
}: ProductManagerProps) {
  const activePartnerId = partnerId || ambassadorId || '';
  const activeDisplayName = partnerName || ambassadorName || 'Partner';
  const handleDismiss = onBack || onClose || (() => {});

  const [avatarUrl, setAvatarUrl] = useState<string | null>(partnerAvatarUrl ?? null);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [totalCatalogCount, setTotalCatalogCount] = useState<number>(0);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [initialAssignedIds, setInitialAssignedIds] = useState<Set<string>>(new Set());
  const [expandedProductIds, setExpandedProductIds] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const [searchInput, setSearchInput] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ASSIGNED' | 'UNASSIGNED'>('ALL');

  useEffect(() => {
    setAvatarUrl(partnerAvatarUrl ?? null);
  }, [partnerAvatarUrl, activePartnerId]);

  useEffect(() => {
    let active = true;
    const resolveAvatar = async () => {
      if (partnerAvatarUrl) {
        setAvatarUrl(partnerAvatarUrl);
        return;
      }
      if (!activePartnerId && !partnerUserId) return;

      try {
        if (partnerUserId) {
          const { data } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', partnerUserId)
            .maybeSingle();
          if (active && data?.avatar_url) {
            setAvatarUrl(data.avatar_url);
            return;
          }
        }

        const { data: partnerRow } = await supabase
          .from('affiliate_partners')
          .select('user_id')
          .eq('id', activePartnerId)
          .maybeSingle();

        if (active && partnerRow?.user_id) {
          const { data: profileRow } = await supabase
            .from('profiles')
            .select('avatar_url')
            .eq('id', partnerRow.user_id)
            .maybeSingle();
          if (active && profileRow?.avatar_url) {
            setAvatarUrl(profileRow.avatar_url);
          }
        }
      } catch {
        // Ignore avatar lookup failure
      }
    };
    resolveAvatar();
    return () => {
      active = false;
    };
  }, [activePartnerId, partnerUserId, partnerAvatarUrl]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadAssignedIds = useCallback(async () => {
    if (!activePartnerId) return new Set<string>();
    const { data, error } = await supabase
      .from('affiliate_partner_products')
      .select('product_id')
      .eq('partner_id', activePartnerId)
      .eq('is_visible', true);

    if (error) throw error;
    return new Set<string>((data || []).map((row: any) => String(row.product_id)));
  }, [activePartnerId]);

  const fetchProductsPage = useCallback(
    async (pageIndex: number, append: boolean, assignedSetOverride?: Set<string>) => {
      if (!activePartnerId) return;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);

      try {
        const from = pageIndex * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        let query = supabase
          .from('products')
          .select(
            `
            *,
            product_media (
              media_url,
              media_type,
              sort_order
            )
          `,
            { count: 'exact' }
          )
          .neq('status', 'archived')
          .neq('status', 'hidden')
          .order('created_at', { ascending: false });

        if (selectedCategory !== 'ALL') {
          query = query.eq('category', selectedCategory);
        }

        if (activeTab === 'ASSIGNED') {
          const ids = Array.from(assignedSetOverride ?? selectedProductIds);
          if (ids.length === 0) {
            setProducts([]);
            setHasMore(false);
            return;
          }
          query = query.in('id', ids);
        } else if (activeTab === 'UNASSIGNED') {
          const ids = Array.from(assignedSetOverride ?? selectedProductIds);
          if (ids.length > 0) {
            query = query.not('id', 'in', `(${ids.map((id) => `"${id}"`).join(',')})`);
          }
        }

        if (debouncedSearch) {
          const escaped = debouncedSearch.replace(/[%_]/g, '\\$&');
          query = query.or(
            `name.ilike.%${escaped}%,category.ilike.%${escaped}%,description.ilike.%${escaped}%`
          );
        }

        const { data, error, count } = await query.range(from, to);
        if (error) throw error;

        const formatted: ProductItem[] = (data || []).map((p: any) => {
          const sortedMedia = [...(p.product_media || [])].sort(
            (a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
          );
          return {
            id: String(p.id),
            name: p.name || 'Unnamed Product',
            description: p.description || '',
            price: Number(p.price || 0),
            category: p.category || 'GENERAL',
            stock_quantity: Number(p.stock_quantity ?? 0),
            status: p.status || 'active',
            created_at: p.created_at || '',
            image_url: p.image_url || sortedMedia[0]?.media_url || null,
            details: p.details || {},
            sizes: Array.isArray(p.sizes) ? p.sizes : [],
            colors: Array.isArray(p.colors) ? p.colors : [],
            product_media: sortedMedia,
          };
        });

        setProducts((prev) => {
          if (!append) return formatted;
          const seen = new Set(prev.map((item) => item.id));
          const merged = [...prev];
          for (const item of formatted) {
            if (!seen.has(item.id)) {
              merged.push(item);
              seen.add(item.id);
            }
          }
          return merged;
        });

        if (typeof count === 'number') {
          setTotalCatalogCount(count);
          setHasMore(from + formatted.length < count);
        } else {
          setHasMore(formatted.length === PAGE_SIZE);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to load products.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [activePartnerId, selectedCategory, activeTab, debouncedSearch, selectedProductIds]
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      if (!activePartnerId) {
        setLoading(false);
        setErrorMessage('Missing partner identifier.');
        return;
      }
      try {
        const [assignedSet, catRes] = await Promise.all([
          loadAssignedIds(),
          supabase
            .from('products')
            .select('category')
            .neq('status', 'archived')
            .neq('status', 'hidden'),
        ]);
        if (!active) return;

        setSelectedProductIds(new Set(assignedSet));
        setInitialAssignedIds(new Set(assignedSet));

        if (!catRes.error && catRes.data) {
          const uniqueCats = Array.from(
            new Set(catRes.data.map((r: any) => r.category).filter(Boolean))
          ) as string[];
          setCategories(uniqueCats);
        }

        await fetchProductsPage(0, false, assignedSet);
      } catch (err: any) {
        if (!active) return;
        setLoading(false);
        setErrorMessage(err.message || 'Failed to initialize product assignments.');
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [activePartnerId]);

  useEffect(() => {
    if (!activePartnerId) return;
    fetchProductsPage(0, false);
  }, [debouncedSearch, selectedCategory, activeTab]);

  const toggleExpand = (productId: string) => {
    setExpandedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const toggleAssign = (productId: string) => {
    setFeedback(null);
    setSelectedProductIds((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const hasUnsavedChanges = useMemo(() => {
    if (selectedProductIds.size !== initialAssignedIds.size) return true;
    for (const id of selectedProductIds) {
      if (!initialAssignedIds.has(id)) return true;
    }
    return false;
  }, [selectedProductIds, initialAssignedIds]);

  const handleSaveChanges = async () => {
    if (!activePartnerId || saving || !hasUnsavedChanges) return;
    setSaving(true);
    setFeedback(null);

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

      const nextInitial = new Set(selectedProductIds);
      setInitialAssignedIds(nextInitial);
      setFeedback({ text: 'Assignments saved.', type: 'success' });
      if (onSuccess) onSuccess();
      if (activeTab !== 'ALL') {
        await fetchProductsPage(0, false, nextInitial);
      }
    } catch (err: any) {
      setFeedback({ text: err.message || 'Failed to save assignments.', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const initials =
    activeDisplayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'P';

  const categoryChips = ['ALL', ...categories];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 0,
        backgroundColor: '#09090b',
        color: '#ffffff',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Fixed/Sticky Header: Back icon, avatar, partner name, Save pill */}
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid #18181b',
          backgroundColor: 'rgba(9, 9, 11, 0.96)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexShrink: 0,
          zIndex: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Back"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9999px',
              backgroundColor: '#121215',
              border: '1px solid #27272a',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <BackIcon size={16} color="currentColor" />
          </button>

          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={activeDisplayName}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9999px',
                objectFit: 'cover',
                border: '1px solid #27272a',
                flexShrink: 0,
              }}
            />
          ) : (
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9999px',
                backgroundColor: '#18181b',
                border: '1px solid #27272a',
                color: '#e4e4e7',
                fontSize: '12px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
          )}

          <div
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#ffffff',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeDisplayName}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveChanges}
          disabled={saving || !hasUnsavedChanges}
          style={{
            backgroundColor: '#ffffff',
            color: '#09090b',
            border: '1px solid #ffffff',
            padding: '7px 16px',
            fontSize: '12px',
            fontWeight: 700,
            borderRadius: '9999px',
            cursor: hasUnsavedChanges && !saving ? 'pointer' : 'not-allowed',
            opacity: hasUnsavedChanges && !saving ? 1 : 0.45,
            flexShrink: 0,
            whiteSpace: 'nowrap',
          }}
        >
          {saving ? 'Saving' : 'Save'}
        </button>
      </div>

      {/* Scrollable Body: Filters + Smoothly expandable product list */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid #18181b',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            flexShrink: 0,
          }}
        >
          <input
            type="text"
            placeholder="Search products..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              backgroundColor: '#121215',
              border: '1px solid #27272a',
              color: '#ffffff',
              padding: '10px 16px',
              fontSize: '13px',
              borderRadius: '9999px',
              outline: 'none',
            }}
          />

          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '2px',
              scrollbarWidth: 'none',
            }}
          >
            {categoryChips.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    backgroundColor: active ? '#ffffff' : '#121215',
                    color: active ? '#09090b' : '#d4d4d8',
                    border: `1px solid ${active ? '#ffffff' : '#27272a'}`,
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: active ? 700 : 500,
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat === 'ALL' ? 'All' : cat}
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(
                [
                  { key: 'ALL', label: 'All' },
                  { key: 'ASSIGNED', label: 'Assigned' },
                  { key: 'UNASSIGNED', label: 'Unassigned' },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    style={{
                      backgroundColor: active ? '#27272a' : 'transparent',
                      color: active ? '#ffffff' : '#a1a1aa',
                      border: '1px solid #27272a',
                      padding: '5px 12px',
                      fontSize: '11px',
                      fontWeight: active ? 600 : 400,
                      borderRadius: '9999px',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', flexShrink: 0 }}>
              <strong style={{ color: '#ffffff' }}>{selectedProductIds.size}</strong>/{totalCatalogCount}
            </div>
          </div>

          {feedback && (
            <div
              style={{
                fontSize: '12px',
                padding: '8px 14px',
                borderRadius: '9999px',
                backgroundColor:
                  feedback.type === 'error' ? 'rgba(239, 68, 68, 0.12)' : 'rgba(34, 197, 94, 0.12)',
                border: `1px solid ${
                  feedback.type === 'error' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(34, 197, 94, 0.35)'
                }`,
                color: feedback.type === 'error' ? '#f87171' : '#4ade80',
              }}
            >
              {feedback.text}
            </div>
          )}
        </div>

        <div style={{ padding: '14px 18px 28px 18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#71717a', fontSize: '12px' }}>
              Loading...
            </div>
          ) : errorMessage ? (
            <div
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#f87171',
                padding: '12px',
                borderRadius: '10px',
                fontSize: '12px',
              }}
            >
              {errorMessage}
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#71717a', fontSize: '12px' }}>
              No products found
            </div>
          ) : (
            products.map((product) => {
              const isAssigned = selectedProductIds.has(product.id);
              const isExpanded = expandedProductIds.has(product.id);
              const thumb = product.image_url || product.product_media?.[0]?.media_url || null;

              const rawDetails = (product.details || {}) as Record<string, any>;
              const specs: Record<string, any> = { ...rawDetails };
              if (hasValidValue(product.sizes) && !specs.SIZES && !specs.sizes) {
                specs.SIZES = product.sizes.join(', ');
              }
              if (hasValidValue(product.colors) && !specs.COLORS && !specs.colors) {
                specs.COLORS = product.colors.join(', ');
              }
              const specEntries = Object.entries(specs).filter(([, v]) => hasValidValue(v));

              return (
                <div
                  key={product.id}
                  style={{
                    backgroundColor: isAssigned ? '#0b1d14' : '#121215',
                    border: `1px solid ${isAssigned ? '#165e31' : '#27272a'}`,
                    borderRadius: '12px',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0px',
                    transition: 'background-color 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={isAssigned}
                      onChange={() => toggleAssign(product.id)}
                      aria-label={`Assign ${product.name}`}
                      style={{
                        width: '16px',
                        height: '16px',
                        accentColor: '#22c55e',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    />

                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        style={{
                          width: '44px',
                          height: '44px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '1px solid #27272a',
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '44px',
                          height: '44px',
                          borderRadius: '8px',
                          backgroundColor: '#09090b',
                          border: '1px solid #27272a',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '9px',
                          color: '#71717a',
                          flexShrink: 0,
                        }}
                      >
                        NO IMG
                      </div>
                    )}

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#ffffff',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {product.name}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginTop: '3px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: '#64ffda', fontWeight: 600 }}>
                          ৳{product.price}
                        </span>
                        <span
                          style={{
                            fontSize: '11px',
                            color: product.stock_quantity > 0 ? '#a1a1aa' : '#f87171',
                          }}
                        >
                          {product.stock_quantity > 0 ? `Stock: ${product.stock_quantity}` : 'Out of stock'}
                        </span>
                        <span style={{ fontSize: '11px', color: '#71717a' }}>{product.category}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(product.id)}
                      aria-label={isExpanded ? 'Hide details' : 'Show details'}
                      style={{
                        background: 'transparent',
                        border: '1px solid #27272a',
                        borderRadius: '9999px',
                        color: '#a1a1aa',
                        width: '30px',
                        height: '30px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}
                    >
                      <ChevronDownIcon
                        size={15}
                        color="currentColor"
                        style={{
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    </button>
                  </div>

                  {/* Smooth CSS Grid accordion transition */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateRows: isExpanded ? '1fr' : '0fr',
                      opacity: isExpanded ? 1 : 0,
                      transition:
                        'grid-template-rows 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease',
                    }}
                  >
                    <div style={{ overflow: 'hidden' }}>
                      <div
                        style={{
                          borderTop: '1px solid #27272a',
                          marginTop: '8px',
                          paddingTop: '10px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        {product.description && (
                          <div>
                            <div style={{ fontSize: '10px', color: '#a1a1aa', textTransform: 'uppercase' }}>
                              Description
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: '#e4e4e7',
                                lineHeight: 1.45,
                                marginTop: '2px',
                              }}
                            >
                              {product.description}
                            </div>
                          </div>
                        )}

                        {specEntries.length > 0 && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                              gap: '8px 12px',
                              backgroundColor: '#09090b',
                              padding: '10px',
                              borderRadius: '8px',
                              border: '1px solid #1f1f1f',
                            }}
                          >
                            {specEntries.map(([key, value]) => (
                              <div key={key} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                <span style={{ fontSize: '9px', color: '#a1a1aa', textTransform: 'uppercase' }}>
                                  {key.replace(/_/g, ' ')}
                                </span>
                                <span
                                  style={{ fontSize: '12px', color: '#ffffff', wordBreak: 'break-word' }}
                                >
                                  {Array.isArray(value) ? value.join(', ') : String(value)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {hasMore && !loading && (
            <button
              type="button"
              onClick={() => fetchProductsPage(Math.floor(products.length / PAGE_SIZE), true)}
              disabled={loadingMore}
              style={{
                marginTop: '6px',
                backgroundColor: '#121215',
                border: '1px solid #27272a',
                color: '#e4e4e7',
                padding: '10px',
                borderRadius: '9999px',
                fontSize: '12px',
                cursor: loadingMore ? 'not-allowed' : 'pointer',
              }}
            >
              {loadingMore ? 'Loading more...' : 'Load more'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
