import { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '@/supabaseClient';
import { SearchOverlayProps, SearchProduct } from './searchTypes';
import { scoreSearchProduct } from './searchScoring';
import SearchProductCard from './SearchProductCard';

interface ExtendedSearchOverlayProps extends SearchOverlayProps {
  activeCategory?: string;
  searchInCategoryOnly?: boolean;
  onResultsCountChange?: (count: number) => void;
}

export default function SearchOverlay({
  isOpen,
  onClose,
  searchQuery,
  activeCategory,
  searchInCategoryOnly = true,
  onResultsCountChange,
}: ExtendedSearchOverlayProps) {
  const [allProducts, setAllProducts] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isRevealed, setIsRevealed] = useState(false);

  const onCloseRef = useRef(onClose);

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
  }, [isOpen]);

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
          transform: isRevealed ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
          transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {showResults && (
          <div className="enterprise-page-transition">
            <div className="search-results-container">
              {rankedResults.map((product) => (
                <SearchProductCard key={product.id} product={product} />
              ))}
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
        @media (max-width: 767px) {
          .search-results-container {
            width: 100vw;
            display: flex;
            flex-direction: column;
            gap: 40px;
          }

          .search-card-item {
            width: 100vw !important;
            min-width: 100vw !important;
            padding: 0 24px !important;
          }
        }

        @media (min-width: 768px) {
          .search-results-container {
            display: flex;
            flex-wrap: wrap;
            gap: 30px;
            padding: 0 24px;
          }

          .search-card-item {
            width: 300px;
            min-width: 300px;
            margin-bottom: 30px;
          }
        }
      `}</style>
    </div>
  );
}
