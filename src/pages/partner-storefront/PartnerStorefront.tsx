import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import ProductCard from '@/components/products/ProductCard';
import { Product } from '@/components/products/productTypes';
import {
  StorefrontPartnerInfo,
  StorefrontProductItem,
  computeDiscountedPrice,
  savePartnerAttribution,
} from './storefront.types';

interface PartnerStorefrontProps {
  partnerData: any;
  searchQuery?: string;
  onClearSearch?: () => void;
}

export default function PartnerStorefront({
  partnerData,
  searchQuery = '',
  onClearSearch,
}: PartnerStorefrontProps) {
  const [products, setProducts] = useState<StorefrontProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const partnerInfo: StorefrontPartnerInfo = useMemo(() => {
    const slug = (partnerData?.assigned_slug || '').trim().toLowerCase();
    const displayName = (
      partnerData?.display_name ||
      partnerData?.full_name ||
      slug ||
      'PARTNER'
    )
      .trim()
      .toUpperCase();
    const discountPercent = Number(partnerData?.discount_percent ?? 0);

    return {
      id: partnerData?.id || '',
      userId: partnerData?.user_id || null,
      slug,
      displayName,
      discountPercent,
    };
  }, [partnerData]);

  useEffect(() => {
    if (partnerInfo.id && partnerInfo.slug) {
      savePartnerAttribution({
        partnerId: partnerInfo.id,
        partnerSlug: partnerInfo.slug,
        partnerName: partnerInfo.displayName,
        discountPercent: partnerInfo.discountPercent,
      });
    }
  }, [
    partnerInfo.id,
    partnerInfo.slug,
    partnerInfo.displayName,
    partnerInfo.discountPercent,
  ]);

  useEffect(() => {
    let isMounted = true;

    async function loadStorefrontProducts() {
      setLoading(true);
      try {
        const targetIds = Array.from(
          new Set([partnerData?.id, partnerData?.user_id].filter(Boolean))
        );

        if (targetIds.length === 0) {
          if (isMounted) setProducts([]);
          return;
        }

        const { data: assignedRows, error: assignErr } = await supabase
          .from('affiliate_partner_products')
          .select('product_id, is_visible')
          .in('partner_id', targetIds)
          .eq('is_visible', true);

        if (assignErr) throw assignErr;

        const visibleIds = (assignedRows || []).map((row: any) => row.product_id);
        if (visibleIds.length === 0) {
          if (isMounted) setProducts([]);
          return;
        }

        const { data: productRows, error: prodErr } = await supabase
          .from('products')
          .select('*')
          .in('id', visibleIds);

        if (prodErr) throw prodErr;

        const { data: mediaRows } = await supabase
          .from('product_media')
          .select('product_id, media_url, sort_order')
          .in('product_id', visibleIds)
          .order('sort_order', { ascending: true });

        const orderMap = new Map<string, number>();
        visibleIds.forEach((id: string, idx: number) => orderMap.set(id, idx));

        const formatted: StorefrontProductItem[] = (productRows || [])
          .filter((p: any) => !p.status || p.status !== 'archived')
          .sort(
            (a: any, b: any) =>
              (orderMap.get(a.id) ?? 999) - (orderMap.get(b.id) ?? 999)
          )
          .map((p: any) => {
            const regularPrice = Number(p.price ?? p.regular_price ?? 0);
            const discountedPrice = computeDiscountedPrice(
              regularPrice,
              partnerInfo.discountPercent
            );
            const productMediaList = (mediaRows || []).filter(
              (m: any) => m.product_id === p.id
            );
            const media = productMediaList[0];

            const colors = Array.isArray(p.colors)
              ? p.colors
              : typeof p.color === 'string' && p.color
                ? [p.color]
                : [];
            const sizes = Array.isArray(p.sizes)
              ? p.sizes
              : typeof p.size === 'string' && p.size
                ? [p.size]
                : [];

            return {
              id: p.id,
              name: p.name || p.title || 'Untitled Product',
              category: (p.category || '').trim(),
              regularPrice,
              discountedPrice,
              discountPercent: partnerInfo.discountPercent,
              hasDiscount:
                partnerInfo.discountPercent > 0 && discountedPrice < regularPrice,
              imageUrl: media?.media_url || p.image_url || '',
              colors,
              sizes,
              rawProduct: {
                ...p,
                product_media:
                  productMediaList.length > 0
                    ? productMediaList.map((m: any) => ({
                        media_url: m.media_url,
                        media_type: 'image',
                      }))
                    : p.product_media ||
                      (p.image_url
                        ? [{ media_url: p.image_url, media_type: 'image' }]
                        : []),
              },
            };
          });

        if (isMounted) {
          setProducts(formatted);
        }
      } catch (err) {
        console.error('Error loading partner storefront:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadStorefrontProducts();

    return () => {
      isMounted = false;
    };
  }, [partnerData?.id, partnerData?.user_id, partnerInfo.discountPercent]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(products.map((p) => p.category).filter(Boolean))
    );
    return ['ALL', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory =
        selectedCategory === 'ALL' ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, selectedCategory, searchQuery]);

  const hasActiveFilter =
    Boolean(searchQuery.trim()) || selectedCategory !== 'ALL';

  const emptyLines = hasActiveFilter
    ? ['NOTHING', 'MATCHES']
    : [partnerInfo.displayName, 'ARCHIVE', 'IS QUIET'];

  const emptySubtext = hasActiveFilter
    ? 'Try another keyword or reset the active category.'
    : `Curated pieces by ${partnerInfo.displayName} will appear here shortly.`;

  return (
    <section
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#000000',
        color: '#ffffff',
        padding: '0 0 72px 0',
        margin: 0,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ width: '100%', margin: 0 }}>
        {categories.length > 2 && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '12px',
              marginBottom: '4px',
            }}
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    backgroundColor: active ? '#ffffff' : '#0c0c0e',
                    color: active ? '#000000' : '#a1a1aa',
                    border: active ? '1px solid #ffffff' : '1px solid #222226',
                    borderRadius: '999px',
                    padding: '6px 14px',
                    fontSize: '10px',
                    fontWeight: 600,
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {searchQuery.trim() && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px',
              padding: '8px 12px',
              backgroundColor: '#09090b',
              border: '1px solid #18181b',
              borderRadius: '0px',
              fontSize: '11px',
              color: '#a1a1aa',
            }}
          >
            <span>
              Showing {filteredProducts.length} results for &ldquo;{searchQuery.trim()}&rdquo;
            </span>
            {onClearSearch && (
              <button
                type="button"
                onClick={onClearSearch}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: '11px',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                }}
              >
                Clear
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="showroom-section" style={{ marginBottom: '25px' }}>
            <div
              className="showroom-row-container is-expanded"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                width: '100%',
                scrollSnapType: 'none',
                overflowX: 'visible',
              }}
            >
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="showroom-card-item"
                  style={{
                    backgroundColor: '#070708',
                    border: '1px solid #18181b',
                    borderRadius: '0px',
                    padding: '0px',
                    flexShrink: 0,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '3 / 4',
                      backgroundColor: '#121215',
                      marginBottom: '10px',
                    }}
                  />
                  <div
                    style={{
                      width: '70%',
                      height: '12px',
                      backgroundColor: '#141418',
                      margin: '0 8px 8px 8px',
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            style={{
              minHeight: '55vh',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
              padding: '48px 4px',
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 'clamp(32px, 10.5vw, 50px)',
                fontWeight: 900,
                lineHeight: 0.98,
                letterSpacing: '0.03em',
                textTransform: 'uppercase',
                color: '#52525b',
              }}
            >
              {emptyLines.map((line) => (
                <span key={line} style={{ display: 'block' }}>
                  {line}
                </span>
              ))}
            </h3>

            <p
              style={{
                margin: '18px 0 0 0',
                maxWidth: '300px',
                fontSize: '12px',
                lineHeight: 1.5,
                letterSpacing: '0.04em',
                color: '#a1a1aa',
              }}
            >
              {emptySubtext}
            </p>

            {hasActiveFilter && (
              <div style={{ display: 'flex', gap: '16px', marginTop: '20px' }}>
                {selectedCategory !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('ALL')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#a1a1aa',
                      fontSize: '11px',
                      letterSpacing: '1.5px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    RESET CATEGORY
                  </button>
                )}
                {searchQuery.trim() && onClearSearch && (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#ffffff',
                      fontSize: '11px',
                      letterSpacing: '1.5px',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    CLEAR SEARCH
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="showroom-section" style={{ marginBottom: '25px' }}>
            <div
              className="showroom-row-container is-expanded"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                width: '100%',
                scrollSnapType: 'none',
                overflowX: 'visible',
              }}
            >
              {filteredProducts.map((item) => {
                const cardProduct: Product = {
                  ...(item.rawProduct || {}),
                  id: item.id,
                  name: item.name,
                  description: item.rawProduct?.description ?? '',
                  price: item.regularPrice,
                  category: item.category,
                  stock_quantity: item.rawProduct?.stock_quantity ?? 0,
                  status: item.rawProduct?.status ?? 'active',
                  sizes: item.sizes,
                  colors: item.colors,
                  created_at: item.rawProduct?.created_at ?? '',
                  product_media: item.rawProduct?.product_media ?? [],
                  details: item.rawProduct?.details ?? null,
                };

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      flexShrink: 0,
                    }}
                  >
                    <ProductCard
                      product={cardProduct}
                      partnerDiscountPercent={partnerInfo.discountPercent}
                      partnerSlug={partnerInfo.slug || null}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <style>{`
        .variant-scroll-container::-webkit-scrollbar {
          display: none;
        }

        .variant-scroll-container {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }

        @media (max-width: 767px) {
          .showroom-section {
            margin-left: calc(-50vw + 50%);
            margin-right: calc(-50vw + 50%);
            width: 100vw;
            padding-left: 0;
            padding-right: 0;
          }

          .showroom-card-item {
            width: 100vw !important;
            min-width: 100vw !important;
            margin-left: 0 !important;
            margin-right: 0 !important;
            padding: 0 !important;
          }
        }

        @media (min-width: 768px) {
          .showroom-section {
            padding: 0;
          }

          .showroom-card-item {
            width: 300px;
            min-width: 300px;
            margin-left: 0;
            margin-right: 0;
            padding: 0;
            margin-bottom: 25px;
          }
        }

        .showroom-row-container::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
