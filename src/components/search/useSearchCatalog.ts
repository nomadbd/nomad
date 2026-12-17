import { useEffect, useState } from 'react';
import { fetchSearchCatalog } from './searchCatalogService';
import { SearchProduct } from './searchTypes';

interface UseSearchCatalogResult {
  products: SearchProduct[];
  isLoading: boolean;
}

export function useSearchCatalog(
  isOpen: boolean,
  partnerSlug: string | null
): UseSearchCatalogResult {
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    let isCancelled = false;

    const run = async () => {
      setIsLoading(true);
      try {
        const items = await fetchSearchCatalog(partnerSlug);
        if (!isCancelled) {
          setProducts(items);
        }
      } catch (err) {
        console.error('Error loading search catalog:', err);
        if (!isCancelled) {
          setProducts([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    run();

    return () => {
      isCancelled = true;
    };
  }, [isOpen, partnerSlug]);

  return { products, isLoading };
}
