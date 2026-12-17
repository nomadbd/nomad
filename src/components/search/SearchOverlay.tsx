import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/supabaseClient';
import { SearchOverlayProps, SearchProduct } from './searchTypes';
import { scoreSearchProduct } from './searchScoring';
import ProductCard from '@/components/products/ProductCard';
import { Product } from '@/components/products/productTypes';

interface ExtendedSearchOverlayProps extends SearchOverlayProps {
  activeCategory?: string;
  searchInCategoryOnly?: boolean;
  onResultsCountChange?: (count: number) => void;
  partnerSlug?: string | null;
  partnerDiscountPercent?: number;
}

export default function SearchOverlay({
  isOpen,
  onClose,
  searchQuery,
  activeCategory,
  searchInCategoryOnly = true,
  onResultsCountChange,
  partnerSlug = null,
  partnerDiscountPercent = 0,
}: ExtendedSearchOverlayProps) {
  const [allProducts, setAllProducts] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isRevealed, setIsRevealed] = useState(false);

  const onCloseRef = useRef(onClose);

  const normalizedPartnerSlug = useMemo(() => {
    const clean = (partnerSlug || '').trim().toLowerCase();
    return clean.length > 0 ? clean : null;
  }, [partnerSlug]);

  const effectiveDiscountPercent = useMemo(() => {
    return normalizedPartnerSlug ? Number(partnerDiscountPercent) || 0 : 0;
  }, [normalizedPartnerSlug, partnerDiscountPercent]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    let rafId: number;
    let timerId: ReturnType<typeof setTimeout>;

    if (isOpen) {
      setShouldRender(true);
      rafId = requestAnimationFrame(() => {
        rafId = requestAnimationFrame(() => {
          setIsRevealed(true);
        });
      });
    } else {
      setIsRevealed(false);
      timerId = setTimeout(() => {
        setShouldRender(false);
      }, 260);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    const fetchCatalog = async () => {
      try {
        setIsLoading(true);

        if (normalizedPartnerSlug) {
          const { data: partnerRow, error: partnerErr } = await supabase
            .from('affiliate_partners')
            .select('id, user_id, is_registered, is_active')
            .eq('assigned_slug', normalizedPartnerSlug)
            .eq('is_registered', true)
            .eq('is_active', true)
            .maybeSingle();

          if (partnerErr) throw partnerErr;

          if (!partnerRow) {
            if (isMounted) setAllProducts([]);
            return;
          }

          const targetIds = Array.from(
            new Set([partnerRow.id, partnerRow.user_id].filter(Boolean))
          );

          if (targetIds.length === 0) {
            if (isMounted) setAllProducts([]);
            return;
          }

          const { data: assignedRows, error: assignErr } = await supabase
            .from('affiliate_partner_products')
            .select('product_id, is_visible')
            .in('partner_id', targetIds)
            .eq('is_visible', true);

          if (assignErr) throw assignErr;

          const visibleIds = (assignedRows || []).map(
            (row: { product_id: string }) => row.product_id
          );

          if (visibleIds.length === 0) {
            if (isMounted) setAllProducts([]);
            return;
          }

          const { data, error } = await supabase
            .from('products')
            .select(`
              *,
              product_media (
                media_url,
                media_type
              )
            `)
            .in('id', visibleIds)
            .order('created_at', { ascending: false });

          if (error) throw error;

          if (isMounted && data) {
            setAllProducts(data as SearchProduct[]);
          }
          return;
        }

        const { data, error } = await supabase
          .from('products')
          .select(`
            *,
            product_media (
              media_url,
              media_type
            )
          `)
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (isMounted && data) {
          setAllProducts(data as SearchProduct[]);
        }
      } catch (err) {
        console.error('Error loading search catalog:', err);
        if (isMounted && normalizedPartnerSlug) {
          setAllProducts([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchCatalog();

    return () => {
      isMounted = false;
    };
  }, [isOpen, normalizedPartnerSlug]);

  const scopedProducts = useMemo(() => {
    if (!activeCategory || !searchInCategoryOnly) {
      return allProducts;
    }

    return allProducts.filter(
      (product) =>
        product.category &&
        product.category.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [allProducts, activeCategory, searchInCategoryOnly]);

  const rankedResults = useMemo(() => {
    const trimmed = searchQuery.trim();

    if (!trimmed) return [];

    return scopedProducts
      .map((product) => ({
        product,
        score: scoreSearchProduct(product, trimmed),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) {
          return b.score - a.score;
        }

        return (
          new Date(b.product.created_at).getTime() -
          new Date(a.product.created_at).getTime()
        );
      })
      .map((entry) => entry.product);
  }, [scopedProducts, searchQuery]);

  const trimmedQuery = searchQuery.trim();
  const hasQuery = trimmedQuery.length > 0;

  useEffect(() => {
    if (onResultsCountChange) {
      onResultsCountChange(
        hasQuery && !isLoading ? rankedResults.length : 0
      );
    }
  }, [rankedResults.length, hasQuery, isLoading, onResultsCountChange]);

  if (!shouldRender) return null;

  const showResults = hasQuery && !isLoading && rankedResults.length > 0;
  const showEmptyState = hasQuery && !isLoading && rankedResults.length === 0;

  return (
    <div
      id="search-overlay-scroll"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100dvh',
        backgroundColor: '#000',
        zIndex: 900,
        boxSizing: 'border-box',
        overflowY: 'auto',
        fontFamily: 'sans-serif',
        paddingTop: '84px',
        paddingBottom: '40px',
        opacity: isRevealed ? 1 : 0,
        pointerEvents: isRevealed ? 'auto' : 'none',
        transition: 'opacity 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          color: 'white',
          width: '100%',
          boxSizing: 'border-box',
          transform: isRevealed
            ? 'translate3d(0, 0, 0)'
            : 'translate3d(0, 12px, 0)',
          transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {showResults && (
          <div className="enterprise-page-transition">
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
                {rankedResults.map((product) => (
                  <div
                    key={product.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      flexShrink: 0,
                    }}
                  >
                    <ProductCard
                      product={product as unknown as Product}
                      partnerDiscountPercent={effectiveDiscountPercent}
                      partnerSlug={normalizedPartnerSlug}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {showEmptyState && (
          <div
            className="enterprise-page-transition"
            style={{
              padding: '36px 24px 0',
              maxWidth: '520px',
            }}
          >
            <div
              style={{
                fontSize: 'clamp(28px, 8vw, 44px)',
                fontWeight: 900,
                lineHeight: 0.96,
                letterSpacing: '-0.02em',
                color: '#404040',
                textTransform: 'uppercase',
                userSelect: 'none',
              }}
            >
              <div>NO</div>
              <div>PRODUCTS</div>
              <div>FOUND</div>
            </div>

            <p
              style={{
                marginTop: '14px',
                fontSize: '11px',
                fontFamily: 'monospace',
                letterSpacing: '0.14em',
                color: '#666666',
                textTransform: 'uppercase',
                wordBreak: 'break-word',
              }}
            >
              FOR "{trimmedQuery}"
            </p>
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
    </div>
  );
}
