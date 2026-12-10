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
}

export interface CartFooterProps {
  readonly subtotal: number;
  readonly selectedCount: number;
  readonly onProceedToCheckout: () => void;
}
