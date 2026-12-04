import { useEffect, useLayoutEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { useGlobalLoading } from '@/context/LoadingContext';
import { BannerSlot } from '@/components/admin/banners/BannerSlot';
import { Product } from './productTypes';
import ProductCard from './ProductCard';

export default function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [productsReady, setProductsReady] = useState<boolean>(false);
  const [bannerSettled, setBannerSettled] = useState<boolean>(false);
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});
  const loadingTokenRef = useRef<number | null>(null);

  const { setIsPageLoading } = useGlobalLoading();

  const startPageLoading = () => {
    if (loadingTokenRef.current !== null) return;
    const token = setIsPageLoading(true, { view: 'home' });
    loadingTokenRef.current = token;
  };

  const stopPageLoading = useCallback(() => {
    if (loadingTokenRef.current === null) return;

    setIsPageLoading(
      false,
      undefined,
      loadingTokenRef.current
    );
    loadingTokenRef.current = null;
  }, [setIsPageLoading]);

  const handleBannerReady = useCallback(() => {
    setBannerSettled(true);
  }, []);

  useLayoutEffect(() => {
    let isMounted = true;
    setProductsReady(false);
    setBannerSettled(false);
    startPageLoading();

    const fallbackTimer = window.setTimeout(() => {
      if (isMounted) {
        setProductsReady(true);
        setBannerSettled(true);
      }
    }, 3500);

    const fetchProducts = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select(`
            *,
            product_media (
              media_url,
              media_type
            )
          `)
          .in('status', ['active', 'sold_out'])
          .order('created_at', { ascending: false });

        if (error) throw error;

        if (data && isMounted) {
          const shuffledProducts = [...data].sort(
            () => Math.random() - 0.5
          );

          const uniqueCategories = Array.from(
            new Set(shuffledProducts.map((item) => item.category))
          ).sort(() => Math.random() - 0.5);

          setProducts(shuffledProducts as Product[]);
          setCategories(uniqueCategories);
        }
      } catch (err) {
        console.error('Error fetching products:', err);
      } finally {
        if (isMounted) {
          setProductsReady(true);
        }
      }
    };

    fetchProducts();

    return () => {
      isMounted = false;
      window.clearTimeout(fallbackTimer);
      stopPageLoading();
    };
  }, [stopPageLoading]);

  useEffect(() => {
    if (productsReady && bannerSettled) {
      stopPageLoading();
    }
  }, [productsReady, bannerSettled, stopPageLoading]);

  useEffect(() => {
    if (productsReady && bannerSettled && products.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('p') || params.get('product');

      if (targetId) {
        const targetProduct = products.find(
          (item) => String(item.id) === String(targetId)
        );

        if (targetProduct && targetProduct.category) {
          setExpandedCategories((previous) => ({
            ...previous,
            [targetProduct.category]: true,
          }));
        }

        const scrollTimer = window.setTimeout(() => {
          const element = document.getElementById(
            `product-${targetId}`
          );

          if (element) {
            element.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          }
        }, 300);

        return () => window.clearTimeout(scrollTimer);
      }
    }
  }, [productsReady, bannerSettled, products]);

  const isCatalogVisible = productsReady && bannerSettled;

  return (
    <div
      style={{
        backgroundColor: '#000',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div className="banner-slot-fullbleed">
        <BannerSlot
          slotKey="top_below_header"
          onReady={handleBannerReady}
        />
        <div className="banner-bottom-mask" aria-hidden="true" />
      </div>

      <div
        className="catalog-smooth-reveal"
        style={{
          opacity: isCatalogVisible ? 1 : 0,
          transform: isCatalogVisible ? 'translateY(0)' : 'translateY(8px)',
          pointerEvents: isCatalogVisible ? 'auto' : 'none',
          transition:
            'opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1), transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {productsReady &&
          categories.map((category) => {
            const categoryProducts = products.filter(
              (item) => item.category === category
            );
            const isExpanded = !!expandedCategories[category];
            const showActionButton = categoryProducts.length > 1;

            return (
              <div
                key={category}
                className="showroom-section"
                style={{ marginBottom: '25px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0 15px 12px 15px',
                    borderBottom: '1px solid #141414',
                  }}
                >
                  <h3
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      letterSpacing: '2.5px',
                      color: '#b3b3b3',
                      textTransform: 'uppercase',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span>{category}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        color: '#777',
                        letterSpacing: '1px',
                      }}
                    >
                      ({categoryProducts.length})
                    </span>
                  </h3>

                  {showActionButton && (
                    <button
                      onClick={() =>
                        setExpandedCategories((previous) => ({
                          ...previous,
                          [category]: !isExpanded,
                        }))
                      }
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#fff',
                        fontSize: '11px',
                        letterSpacing: '2px',
                        cursor: 'pointer',
                        opacity: 0.75,
                        display: 'inline-flex',
                        padding: 0,
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        textTransform: 'uppercase',
                        transition: 'opacity 0.2s ease',
                      }}
                    >
                      {isExpanded ? 'SHOW LESS' : 'VIEW ALL'}
                    </button>
                  )}
                </div>

                <div
                  className={`showroom-row-container ${
                    isExpanded ? 'is-expanded' : 'is-collapsed'
                  }`}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    flexWrap: isExpanded ? 'wrap' : 'nowrap',
                    width: '100%',
                    scrollSnapType: isExpanded ? 'none' : 'x mandatory',
                    overflowX: isExpanded ? 'visible' : 'auto',
                    scrollBehavior: 'smooth',
                    animation: 'swapFadeIn 0.3s ease',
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

        @keyframes swapFadeIn {
          from { opacity: 0.4; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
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
          }

          .showroom-card-item {
            width: 100vw !important;
            min-width: 100vw !important;
            padding: 0 15px !important;
          }
        }

        @media (min-width: 768px) {
          .showroom-section {
            padding: 0 15px;
          }

          .showroom-card-item {
            width: 300px;
            min-width: 300px;
            padding: 0 10px;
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
