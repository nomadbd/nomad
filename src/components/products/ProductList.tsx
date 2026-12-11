import { useEffect, useLayoutEffect, useState, useRef, useCallback } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { toCategorySlug } from '@/App';
import { useGlobalLoading } from '@/context/LoadingContext';
import { BannerSlot } from '@/components/banners/BannerSlot';
import { PRODUCT_LOADING_FALLBACK_MS } from '@/components/products/productConstants';
import { Product, ProductListProps } from '@/components/products/productTypes';
import {
  fetchCatalogProducts,
  getProductsByCategory,
  resolveActiveCategorySlug,
} from '@/components/products/productHelpers';
import ProductCard from '@/components/products/ProductCard';
import HomeCategoryShowcase from '@/components/products/HomeCategoryShowcase';
import ProductErrorBoundary from '@/components/products/ProductErrorBoundary';
import '@/components/products/HomeCategoryShowcase.css';

export default function ProductList({ categorySlug }: ProductListProps) {
  const { categoryName } = useParams<{ categoryName?: string }>();
  const location = useLocation();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [productsReady, setProductsReady] = useState<boolean>(false);
  const [bannerSettled, setBannerSettled] = useState<boolean>(false);
  const loadingTokenRef = useRef<number | null>(null);

  const { setIsPageLoading } = useGlobalLoading();

  const activeCategorySlug = resolveActiveCategorySlug(categorySlug, categoryName);
  const isCategoryPage = Boolean(activeCategorySlug);

  const startPageLoading = useCallback(() => {
    if (loadingTokenRef.current !== null) return;
    const token = setIsPageLoading(true, {
      view: isCategoryPage ? 'category' : 'home',
    });
    loadingTokenRef.current = token;
  }, [isCategoryPage, setIsPageLoading]);

  const stopPageLoading = useCallback(() => {
    if (loadingTokenRef.current === null) return;
    setIsPageLoading(false, undefined, loadingTokenRef.current);
    loadingTokenRef.current = null;
  }, [setIsPageLoading]);

  const handleBannerReady = useCallback(() => {
    setBannerSettled(true);
  }, []);

  useLayoutEffect(() => {
    let isMounted = true;
    setProductsReady(false);
    setBannerSettled(isCategoryPage);
    startPageLoading();

    const fallbackTimer = window.setTimeout(() => {
      if (isMounted) {
        setProductsReady(true);
        setBannerSettled(true);
      }
    }, PRODUCT_LOADING_FALLBACK_MS);

    const loadProducts = async () => {
      try {
        const result = await fetchCatalogProducts();
        if (isMounted) {
          setProducts(result.products);
          setCategories(result.categories);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (isMounted) {
          setProductsReady(true);
        }
      }
    };

    loadProducts();

    return () => {
      isMounted = false;
      window.clearTimeout(fallbackTimer);
      stopPageLoading();
    };
  }, [startPageLoading, stopPageLoading, isCategoryPage, activeCategorySlug]);

  const isCatalogVisible = productsReady && (isCategoryPage || bannerSettled);

  useEffect(() => {
    if (isCatalogVisible) {
      stopPageLoading();
    }
  }, [isCatalogVisible, stopPageLoading]);

  const matchedCategory = activeCategorySlug
    ? categories.find((cat) => toCategorySlug(cat) === activeCategorySlug) ||
      activeCategorySlug
    : undefined;

  const visibleCategories =
    isCategoryPage && matchedCategory ? [matchedCategory] : categories;

  const searchParams = new URLSearchParams(location.search);
  const pinnedProductId = searchParams.get('p') || searchParams.get('product');

  return (
    <ProductErrorBoundary>
      <div
        style={{
          backgroundColor: '#000',
          width: '100%',
          minHeight: '100vh',
          boxSizing: 'border-box',
        }}
      >
        {!isCategoryPage && (
          <div
            className="banner-slot-fullbleed"
            style={{
              opacity: isCatalogVisible ? 1 : 0,
              transition: 'opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <BannerSlot
              slotKey="top_below_header"
              onReady={handleBannerReady}
            />
            <div className="banner-bottom-mask" aria-hidden="true" />
          </div>
        )}

        <div
          className={`catalog-smooth-reveal ${isCatalogVisible ? 'is-visible' : ''}`}
          style={{
            paddingTop: isCategoryPage ? '18px' : '12px',
            pointerEvents: isCatalogVisible ? 'auto' : 'none',
          }}
        >
          {productsReady &&
            visibleCategories.map((category) => {
              const categoryProducts = getProductsByCategory(
                products,
                category,
                isCategoryPage ? pinnedProductId : null
              );

              if (!isCategoryPage) {
                const featuredProduct = categoryProducts[0];
                if (!featuredProduct) return null;

                return (
                  <HomeCategoryShowcase
                    key={category}
                    category={category}
                    product={featuredProduct}
                  />
                );
              }

              return (
                <div
                  key={category}
                  className="showroom-section"
                  style={{ marginBottom: '25px' }}
                >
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
                    {categoryProducts.map((product) => (
                      <div
                        key={product.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          flexShrink: 0,
                        }}
                      >
                        <ProductCard product={product} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
        </div>

        <style>{`
          .catalog-smooth-reveal {
            opacity: 0;
            transform: translateY(14px);
            will-change: opacity, transform;
            transition:
              opacity 0.55s cubic-bezier(0.22, 1, 0.36, 1),
              transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
          }

          .catalog-smooth-reveal.is-visible {
            opacity: 1;
            transform: translateY(0);
          }

          .banner-slot-fullbleed {
            position: relative;
            width: 100%;
            margin-bottom: 18px;
            background-color: #000;
          }

          .banner-bottom-mask {
            position: relative;
            width: 100%;
            height: 36px;
            margin-top: -36px;
            background: linear-gradient(
              to bottom,
              rgba(0, 0, 0, 0) 0%,
              rgba(0, 0, 0, 0.72) 65%,
              #000000 100%
            );
            pointer-events: none;
          }

          .variant-scroll-container::-webkit-scrollbar {
            display: none;
          }

          .variant-scroll-container {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }

          @media (max-width: 767px) {
            .banner-slot-fullbleed {
              margin-left: calc(-50vw + 50%);
              margin-right: calc(-50vw + 50%);
              width: 100vw;
            }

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
    </ProductErrorBoundary>
  );
}
