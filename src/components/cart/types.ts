import type React from 'react';

export interface ProductMediaItem {
  readonly media_type?: string;
  readonly media_url?: string;
}

export interface CartItem {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
  readonly image_url?: string;
  readonly product_media?: readonly ProductMediaItem[];
  readonly color?: string;
  readonly size?: string;
  readonly is_selected?: boolean;
}

export interface CartContextType {
  readonly cartItems: CartItem[];
  readonly isCartOpen: boolean;
  readonly setIsCartOpen: (isOpen: boolean) => void;
  readonly inspectedCartItem: CartItem | null;
  readonly setInspectedCartItem: (item: CartItem | null) => void;
  readonly selectedItemKeys: string[];
  readonly selectedSubtotal: number;
  readonly toggleCartItemSelection: (itemKey: string) => void;
  readonly clearCartSelection: () => void;
  readonly checkoutTriggerCount: number;
  readonly triggerHeaderCheckout: () => void;
  readonly addToCart: (product: any, color?: string, size?: string) => void;
  readonly incrementQuantity: (id: string, color?: string, size?: string) => void;
  readonly decrementQuantity: (id: string, color?: string, size?: string) => void;
  readonly removeFromCart: (id: string, color?: string, size?: string) => void;
  readonly clearCart: () => void;
}

export interface CartOverlayProps {
  readonly session?: unknown;
  readonly isCheckingOut?: boolean;
  readonly setIsCheckingOut?: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface CartItemRowProps {
  readonly item: CartItem;
  readonly itemKey: string;
  readonly isSelected: boolean;
  readonly onToggleSelect: (itemKey: string) => void;
  readonly onIncrement: (id: string, color?: string, size?: string) => void;
  readonly onDecrement: (id: string, color?: string, size?: string) => void;
  readonly onInspectProduct?: (item: CartItem) => void;
}

export interface CartFooterProps {
  readonly subtotal: number;
  readonly selectedCount: number;
  readonly onProceedToCheckout: () => void;
}
