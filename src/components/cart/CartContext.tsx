import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/supabaseClient';
import { CART_CONSTANTS } from './cart.constants';
import type { CartItem, CartContextType } from './types';

export type { CartItem, CartContextType };

const CartContext = createContext<CartContextType | undefined>(undefined);

const GUEST_SELECTION_STORAGE_KEY = 'nomad_guest_selected_cart_keys';

const normalizePartnerSlug = (slug?: string | null): string => {
  if (!slug || typeof slug !== 'string') return '';
  return slug.trim().toLowerCase();
};

export const getCartItemKey = (
  item: Pick<CartItem, 'id' | 'color' | 'size' | 'partner_slug' | 'price'>
): string => {
  const slug = normalizePartnerSlug(item.partner_slug);
  const price = Number(item.price ?? 0);
  return `${item.id}::${item.color || ''}::${item.size || ''}::${slug}::${price}`;
};

const readInitialBagUrlState = (): { isOpen: boolean; itemKey: string | null } => {
  if (typeof window === 'undefined') return { isOpen: false, itemKey: null };
  const params = new URLSearchParams(window.location.search);
  const isOpen = params.get('bag') === '1' || params.get('checkout') === '1';
  const itemKey = isOpen ? params.get('bag_item') : null;
  return { isOpen, itemKey };
};

const syncBagUrlState = (isOpen: boolean, itemKey: string | null) => {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (isOpen) {
    url.searchParams.set('bag', '1');
    if (itemKey) {
      url.searchParams.set('bag_item', itemKey);
    } else {
      url.searchParams.delete('bag_item');
    }
  } else {
    url.searchParams.delete('bag');
    url.searchParams.delete('bag_item');
    url.searchParams.delete('checkout');
  }
  const nextRelative = `${url.pathname}${url.search}${url.hash}`;
  const currentRelative = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextRelative !== currentRelative) {
    window.history.replaceState(window.history.state, '', nextRelative);
  }
};

const aggregateCartItems = (items: CartItem[]): CartItem[] => {
  const map = new Map<string, CartItem>();
  items.forEach((item) => {
    const normalizedItem: CartItem = {
      ...item,
      price: Number(item.price ?? 0),
      partner_slug: normalizePartnerSlug(item.partner_slug) || null,
    };
    const key = getCartItemKey(normalizedItem);
    if (map.has(key)) {
      const existing = map.get(key)!;
      const mergedSelected =
        existing.is_selected !== undefined || normalizedItem.is_selected !== undefined
          ? Boolean(existing.is_selected ?? normalizedItem.is_selected)
          : true;
      map.set(key, {
        ...existing,
        quantity: existing.quantity + normalizedItem.quantity,
        is_selected: mergedSelected,
      });
    } else {
      map.set(key, {
        ...normalizedItem,
        is_selected: normalizedItem.is_selected !== undefined ? normalizedItem.is_selected : true,
      });
    }
  });
  return Array.from(map.values());
};

const readGuestSelection = (): string[] | null => {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(GUEST_SELECTION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const writeGuestSelection = (keys: string[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(GUEST_SELECTION_STORAGE_KEY, JSON.stringify(keys));
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved =
        localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.CART) ||
        localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
      const parsed: CartItem[] = saved ? JSON.parse(saved) : [];
      return aggregateCartItems(parsed);
    }
    return [];
  });

  const initialBagStateRef = useRef(readInitialBagUrlState());

  const [isCartOpen, setIsCartOpenState] = useState<boolean>(
    initialBagStateRef.current.isOpen
  );
  const [inspectedCartItem, setInspectedCartItemState] = useState<CartItem | null>(() => {
    const targetKey = initialBagStateRef.current.itemKey;
    if (!targetKey || typeof window === 'undefined') return null;
    const saved =
      localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.CART) ||
      localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
    const parsed: CartItem[] = saved ? aggregateCartItems(JSON.parse(saved)) : [];
    return parsed.find((item) => getCartItemKey(item) === targetKey) || null;
  });

  const setIsCartOpen = (open: boolean) => {
    setIsCartOpenState(open);
    if (!open) {
      setInspectedCartItemState(null);
      syncBagUrlState(false, null);
    } else {
      syncBagUrlState(true, inspectedCartItem ? getCartItemKey(inspectedCartItem) : null);
    }
  };

  const setInspectedCartItem = (item: CartItem | null) => {
    setInspectedCartItemState(item);
    if (isCartOpen) {
      syncBagUrlState(true, item ? getCartItemKey(item) : null);
    }
  };

  const [selectedItemKeys, setSelectedItemKeys] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    const savedCartRaw =
      localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.CART) ||
      localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
    const initialItems: CartItem[] = savedCartRaw ? aggregateCartItems(JSON.parse(savedCartRaw)) : [];
    const savedGuestSelection = readGuestSelection();
    if (savedGuestSelection !== null) {
      const validKeys = new Set(initialItems.map(getCartItemKey));
      return savedGuestSelection.filter((k) => validKeys.has(k));
    }
    return initialItems.map(getCartItemKey);
  });
  const [checkoutTriggerCount, setCheckoutTriggerCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [isCartInitialized, setIsCartInitialized] = useState(false);
  const syncSeqRef = useRef(0);
  const knownItemKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handlePopState = () => {
      const { isOpen, itemKey } = readInitialBagUrlState();
      setIsCartOpenState(isOpen);
      if (!isOpen) {
        setInspectedCartItemState(null);
      } else if (itemKey) {
        setCartItems((currentItems) => {
          const matched = currentItems.find((i) => getCartItemKey(i) === itemKey) || null;
          setInspectedCartItemState(matched);
          return currentItems;
        });
      } else {
        setInspectedCartItemState(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!isCartOpen) {
      setInspectedCartItemState(null);
    }
  }, [isCartOpen]);

  useEffect(() => {
    const validKeys = new Set(cartItems.map(getCartItemKey));
    setSelectedItemKeys((prev) => {
      const filtered = prev.filter((key) => validKeys.has(key));
      const newlyAddedKeys: string[] = [];
      cartItems.forEach((item) => {
        const key = getCartItemKey(item);
        if (!knownItemKeysRef.current.has(key)) {
          knownItemKeysRef.current.add(key);
          if (item.is_selected !== false && !filtered.includes(key)) {
            newlyAddedKeys.push(key);
          }
        }
      });
      knownItemKeysRef.current.forEach((existingKey) => {
        if (!validKeys.has(existingKey)) {
          knownItemKeysRef.current.delete(existingKey);
        }
      });
      return [...filtered, ...newlyAddedKeys];
    });

    const pendingInspectKey = initialBagStateRef.current.itemKey;
    if (pendingInspectKey && cartItems.length > 0) {
      const matched = cartItems.find((item) => getCartItemKey(item) === pendingInspectKey) || null;
      if (matched) {
        setInspectedCartItemState(matched);
      }
      initialBagStateRef.current.itemKey = null;
    }
  }, [cartItems]);

  useEffect(() => {
    if (authLoading || userId) return;
    writeGuestSelection(selectedItemKeys);
  }, [selectedItemKeys, userId, authLoading]);

  const selectedSubtotal = cartItems
    .filter((item) => selectedItemKeys.includes(getCartItemKey(item)))
    .reduce((acc, item) => acc + item.price * item.quantity, 0);

  const toggleCartItemSelection = (itemKey: string) => {
    setSelectedItemKeys((prev) => {
      const next = prev.includes(itemKey)
        ? prev.filter((key) => key !== itemKey)
        : [...prev, itemKey];

      setCartItems((items) =>
        items.map((item) =>
          getCartItemKey(item) === itemKey
            ? { ...item, is_selected: next.includes(itemKey) }
            : item
        )
      );

      return next;
    });
  };

  const clearCartSelection = () => {
    setSelectedItemKeys([]);
    setCartItems((items) => items.map((item) => ({ ...item, is_selected: false })));
  };

  const triggerHeaderCheckout = () => {
    setCheckoutTriggerCount((prev) => prev + 1);
  };

  const performDbSync = async (uid: string, items: CartItem[], activeSelectedKeys: string[]) => {
    const seq = ++syncSeqRef.current;
    try {
      const { error: deleteError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', uid);

      if (deleteError) throw deleteError;
      if (seq !== syncSeqRef.current) return;
      if (items.length === 0) return;

      const records = items.map((item) => {
        const key = getCartItemKey(item);
        return {
          user_id: uid,
          product_id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          color: item.color || null,
          size: item.size || null,
          partner_slug: normalizePartnerSlug(item.partner_slug) || null,
          image_url: item.image_url,
          is_selected: activeSelectedKeys.includes(key),
        };
      });

      const { error: insertError } = await supabase
        .from('cart_items')
        .insert(records);

      if (insertError) throw insertError;
    } catch (error) {
      if (seq === syncSeqRef.current) {
        console.error('Database sync failed:', error);
      }
    }
  };

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const uid = session?.user?.id || null;
      setUserId(uid);
      setAuthLoading(false);

      if (!uid) {
        setIsCartInitialized(true);
        if (event === 'SIGNED_OUT') {
          setCartItems([]);
          setInspectedCartItemState(null);
          setSelectedItemKeys([]);
          knownItemKeysRef.current.clear();
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.CART);
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
          localStorage.removeItem(GUEST_SELECTION_STORAGE_KEY);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (authLoading || !userId) return;

    const loadCartForUser = async () => {
      setIsCartInitialized(false);

      const { data: dbItems, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        console.error('Error fetching cart from DB:', error);
        setIsCartInitialized(true);
        return;
      }

      let finalItems: CartItem[] = dbItems
        ? dbItems.map((item: any) => ({
            id: item.product_id,
            name: item.name,
            price: Number(item.price ?? 0),
            quantity: item.quantity,
            color: item.color || undefined,
            size: item.size || undefined,
            partner_slug: normalizePartnerSlug(item.partner_slug) || null,
            image_url: item.image_url,
            is_selected: item.is_selected !== undefined ? Boolean(item.is_selected) : true,
            product_media: [],
          }))
        : [];

      finalItems = aggregateCartItems(finalItems);

      const guestStr = localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
      const guestSelection = readGuestSelection();
      if (guestStr) {
        const guestCart: CartItem[] = JSON.parse(guestStr);
        if (guestCart.length > 0) {
          const normalizedGuest = guestCart.map((gItem) => {
            const gKey = getCartItemKey(gItem);
            return {
              ...gItem,
              partner_slug: normalizePartnerSlug(gItem.partner_slug) || null,
              is_selected: guestSelection !== null ? guestSelection.includes(gKey) : true,
            };
          });
          finalItems = aggregateCartItems([...finalItems, ...normalizedGuest]);
          const mergedSelectedKeys = finalItems
            .filter((item) => item.is_selected !== false)
            .map(getCartItemKey);
          await performDbSync(userId, finalItems, mergedSelectedKeys);
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
          localStorage.removeItem(GUEST_SELECTION_STORAGE_KEY);
        }
      }

      const initialSelected = finalItems
        .filter((item) => item.is_selected !== false)
        .map(getCartItemKey);

      knownItemKeysRef.current = new Set(finalItems.map(getCartItemKey));
      setSelectedItemKeys(initialSelected);
      setCartItems(finalItems);
      localStorage.setItem(CART_CONSTANTS.STORAGE_KEYS.CART, JSON.stringify(finalItems));
      setIsCartInitialized(true);
    };

    loadCartForUser();
  }, [userId, authLoading]);

  useEffect(() => {
    if (authLoading) return;

    if (userId) {
      localStorage.setItem(CART_CONSTANTS.STORAGE_KEYS.CART, JSON.stringify(cartItems));

      if (isCartInitialized) {
        const timeout = setTimeout(() => {
          performDbSync(userId, cartItems, selectedItemKeys);
        }, CART_CONSTANTS.DB_SYNC_DEBOUNCE_MS);
        return () => clearTimeout(timeout);
      }
    } else {
      localStorage.setItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART, JSON.stringify(cartItems));
    }
  }, [cartItems, selectedItemKeys, userId, isCartInitialized, authLoading]);

  const addToCart = (product: any, color?: string, size?: string) => {
    const chosenColor = color || product.color || product.selected_color || undefined;
    const chosenSize = size || product.size || product.selected_size || undefined;
    const chosenPartnerSlug = normalizePartnerSlug(product.partner_slug) || null;
    const chosenPrice = Number(product.price ?? 0);

    const newItem: CartItem = {
      id: product.id,
      name: product.name,
      price: chosenPrice,
      quantity: 1,
      color: chosenColor,
      size: chosenSize,
      partner_slug: chosenPartnerSlug,
      image_url: product.image_url || product.product_media?.[0]?.media_url,
      is_selected: true,
      product_media: product.product_media,
    };

    const targetKey = getCartItemKey(newItem);

    setSelectedItemKeys((prev) => (prev.includes(targetKey) ? prev : [...prev, targetKey]));
    setCartItems((prev) => aggregateCartItems([...prev, newItem]));
  };

  const incrementQuantity = (itemKey: string) => {
    setCartItems((prev) =>
      aggregateCartItems(
        prev.map((item) =>
          getCartItemKey(item) === itemKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      )
    );
  };

  const decrementQuantity = (itemKey: string) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          getCartItemKey(item) === itemKey
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (itemKey: string) => {
    setSelectedItemKeys((prev) => prev.filter((k) => k !== itemKey));
    setCartItems((prev) => prev.filter((item) => getCartItemKey(item) !== itemKey));
  };

  const clearCart = async () => {
    setCartItems([]);
    setInspectedCartItemState(null);
    setSelectedItemKeys([]);
    knownItemKeysRef.current.clear();
    localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.CART);
    localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
    localStorage.removeItem(GUEST_SELECTION_STORAGE_KEY);
    if (userId) {
      await performDbSync(userId, [], []);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isCartOpen,
        setIsCartOpen,
        inspectedCartItem,
        setInspectedCartItem,
        selectedItemKeys,
        selectedSubtotal,
        toggleCartItemSelection,
        clearCartSelection,
        checkoutTriggerCount,
        triggerHeaderCheckout,
        addToCart,
        incrementQuantity,
        decrementQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within a CartProvider');
  return context;
};
