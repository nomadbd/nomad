import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/supabaseClient';
import { CART_CONSTANTS } from './cart.constants';
import type { CartItem, CartContextType } from './types';

export type { CartItem, CartContextType };

const CartContext = createContext<CartContextType | undefined>(undefined);

const getCartItemKey = (item: Pick<CartItem, 'id' | 'color' | 'size'>): string =>
  `${item.id}-${item.color || ''}-${item.size || ''}`;

const aggregateCartItems = (items: CartItem[]): CartItem[] => {
  const map = new Map<string, CartItem>();
  items.forEach((item) => {
    const key = `${item.id}_${item.color || ''}_${item.size || ''}`;
    if (map.has(key)) {
      const existing = map.get(key)!;
      map.set(key, {
        ...existing,
        quantity: existing.quantity + item.quantity,
      });
    } else {
      map.set(key, { ...item });
    }
  });
  return Array.from(map.values());
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved =
        localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.CART) ||
        localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [inspectedCartItem, setInspectedCartItem] = useState<CartItem | null>(null);
  const [selectedItemKeys, setSelectedItemKeys] = useState<string[]>([]);
  const [checkoutTriggerCount, setCheckoutTriggerCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(true);
  const [isCartInitialized, setIsCartInitialized] = useState(false);
  const syncSeqRef = useRef(0);

  useEffect(() => {
    if (!isCartOpen) {
      setInspectedCartItem(null);
      setSelectedItemKeys([]);
    }
  }, [isCartOpen]);

  useEffect(() => {
    const validKeys = new Set(cartItems.map(getCartItemKey));
    setSelectedItemKeys((prev) => prev.filter((key) => validKeys.has(key)));
  }, [cartItems]);

  const selectedSubtotal = cartItems
    .filter((item) => selectedItemKeys.includes(getCartItemKey(item)))
    .reduce((acc, item) => acc + item.price * item.quantity, 0);

  const toggleCartItemSelection = (itemKey: string) => {
    setSelectedItemKeys((prev) =>
      prev.includes(itemKey)
        ? prev.filter((key) => key !== itemKey)
        : [...prev, itemKey]
    );
  };

  const clearCartSelection = () => {
    setSelectedItemKeys([]);
  };

  const triggerHeaderCheckout = () => {
    setCheckoutTriggerCount((prev) => prev + 1);
  };

  const performDbSync = async (uid: string, items: CartItem[]) => {
    const seq = ++syncSeqRef.current;
    try {
      const { error: deleteError } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', uid);

      if (deleteError) throw deleteError;
      if (seq !== syncSeqRef.current) return;
      if (items.length === 0) return;

      const records = items.map((item) => ({
        user_id: uid,
        product_id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        color: item.color || null,
        size: item.size || null,
        image_url: item.image_url,
      }));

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
          setInspectedCartItem(null);
          setSelectedItemKeys([]);
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.CART);
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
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
            price: item.price,
            quantity: item.quantity,
            color: item.color || undefined,
            size: item.size || undefined,
            image_url: item.image_url,
            product_media: [],
          }))
        : [];

      finalItems = aggregateCartItems(finalItems);

      const guestStr = localStorage.getItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
      if (guestStr) {
        const guestCart: CartItem[] = JSON.parse(guestStr);
        if (guestCart.length > 0) {
          finalItems = aggregateCartItems([...finalItems, ...guestCart]);
          await performDbSync(userId, finalItems);
          localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
        }
      }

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
          performDbSync(userId, cartItems);
        }, CART_CONSTANTS.DB_SYNC_DEBOUNCE_MS);
        return () => clearTimeout(timeout);
      }
    } else {
      localStorage.setItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART, JSON.stringify(cartItems));
    }
  }, [cartItems, userId, isCartInitialized, authLoading]);

  const addToCart = (product: any, color?: string, size?: string) => {
    const chosenColor = color || product.color || product.selected_color || undefined;
    const chosenSize = size || product.size || product.selected_size || undefined;

    setCartItems((prev) => {
      const updated = [...prev];
      const index = updated.findIndex(
        (i) => i.id === product.id && i.color === chosenColor && i.size === chosenSize
      );

      if (index > -1) {
        updated[index] = {
          ...updated[index],
          quantity: updated[index].quantity + 1,
        };
      } else {
        updated.push({
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
          color: chosenColor,
          size: chosenSize,
          image_url: product.image_url || product.product_media?.[0]?.media_url,
          product_media: product.product_media,
        });
      }
      return aggregateCartItems(updated);
    });
  };

  const incrementQuantity = (id: string, color?: string, size?: string) => {
    setCartItems((prev) =>
      aggregateCartItems(
        prev.map((item) => {
          const match = item.id === id && item.color === color && item.size === size;
          return match ? { ...item, quantity: item.quantity + 1 } : item;
        })
      )
    );
  };

  const decrementQuantity = (id: string, color?: string, size?: string) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          const match = item.id === id && item.color === color && item.size === size;
          return match ? { ...item, quantity: item.quantity - 1 } : item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string, color?: string, size?: string) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.id === id && item.color === color && item.size === size)
      )
    );
  };

  const clearCart = async () => {
    setCartItems([]);
    setInspectedCartItem(null);
    setSelectedItemKeys([]);
    localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.CART);
    localStorage.removeItem(CART_CONSTANTS.STORAGE_KEYS.GUEST_CART);
    if (userId) {
      await performDbSync(userId, []);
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
