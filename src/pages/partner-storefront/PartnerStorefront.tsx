import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import StorefrontProductCard from './StorefrontProductCard';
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
            const media = (mediaRows || []).find((m: any) => m.product_id === p.id);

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
              rawProduct: p,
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

  return (
    <section
      style={{
        minHeight: '100vh',
        backgroundColor: '#000000',
        color: '#ffffff',
        padding: '24px 16px 72px 16px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
        <div
          style={{
            borderBottom: '1px solid #18181b',
            paddingBottom: '20px',
            marginBottom: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              color: '#888888',
              letterSpacing: '2.5px',
              textTransform: 'uppercase',
            }}
          >
            CURATED SELECTION
          </span>

          <h1
            style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: 500,
              letterSpacing: '1.8px',
              color: '#ffffff',
              textTransform: 'uppercase',
            }}
          >
            {partnerInfo.displayName}
          </h1>

          {partnerInfo.discountPercent > 0 && (
            <div
              style={{
                marginTop: '4px',
                padding: '4px 12px',
                borderRadius: '999px',
                border: '1px solid rgba(52, 211, 153, 0.35)',
                backgroundColor: 'rgba(52, 211, 153, 0.08)',
                color: '#34d399',
                fontSize: '10px',
                fontWeight: 600,
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            >
              {partnerInfo.discountPercent}% EXCLUSIVE PARTNER DISCOUNT APPLIED
            </div>
          )}
        </div>

        {categories.length > 2 && (
          <div
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '16px',
              marginBottom: '8px',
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
              marginBottom: '16px',
              padding: '8px 12px',
              backgroundColor: '#09090b',
              border: '1px solid #18181b',
              borderRadius: '8px',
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
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: '14px',
            }}
          >
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                style={{
                  backgroundColor: '#070708',
                  border: '1px solid #18181b',
                  borderRadius: '10px',
                  padding: '10px',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    aspectRatio: '3 / 4',
                    backgroundColor: '#121215',
                    borderRadius: '7px',
                    marginBottom: '10px',
                  }}
                />
                <div
                  style={{
                    width: '70%',
                    height: '12px',
                    backgroundColor: '#141418',
                    borderRadius: '4px',
                  }}
                />
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div
            style={{
              border: '1px dashed #222226',
              backgroundColor: '#050506',
              borderRadius: '10px',
              padding: '48px 16px',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '12px',
                color: '#888888',
                letterSpacing: '1px',
                textTransform: 'uppercase',
              }}
            >
              NO PRODUCTS AVAILABLE IN THIS STOREFRONT YET.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))',
              gap: '14px',
            }}
          >
            {filteredProducts.map((product) => (
              <StorefrontProductCard
                key={product.id}
                product={product}
                partnerSlug={partnerInfo.slug}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
