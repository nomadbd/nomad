import React, { useState, useEffect, useRef } from 'react';
import { useCart, getCartItemKey } from './CartContext';
import Checkout from '@/components/checkout/Checkout';
import { CART_CONSTANTS } from './cart.constants';
import { CartOverlayProps } from './types';
import { CartErrorBoundary } from './CartErrorBoundary';
import EmptyCart from './EmptyCart';
import CartItemRow from './CartItemRow';
import CartExpandedProductView from './CartExpandedProductView';
import CartFooter from './CartFooter';

export type { CartItem, CartOverlayProps } from './types';

const CHECKOUT_SNAPSHOT_SESSION_KEY = 'nomad_checkout_snapshot';

const readSessionCheckoutSnapshot = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(CHECKOUT_SNAPSHOT_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSessionCheckoutSnapshot = (items: unknown[]) => {
  if (typeof window === 'undefined') return;
  try {
    if (items.length > 0) {
      sessionStorage.setItem(CHECKOUT_SNAPSHOT_SESSION_KEY, JSON.stringify(items));
    } else {
      sessionStorage.removeItem(CHECKOUT_SNAPSHOT_SESSION_KEY);
    }
  } catch {
    return;
  }
};

const CartOverlayContent: React.FC<CartOverlayProps> = ({
  isCheckingOut: externalIsCheckingOut,
  setIsCheckingOut: externalSetIsCheckingOut,
}) => {
  const {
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
    incrementQuantity,
    decrementQuantity,
  } = useCart();

  const [internalIsCheckingOut, setInternalIsCheckingOut] = useState(false);
  const isCheckingOut = externalIsCheckingOut ?? internalIsCheckingOut;
  const setIsCheckingOut = externalSetIsCheckingOut ?? setInternalIsCheckingOut;

  const [checkoutSnapshot, setCheckoutSnapshot] = useState<typeof cartItems>(() =>
    readSessionCheckoutSnapshot()
  );

  const [shouldRender, setShouldRender] = useState(isCartOpen);
  const [isVisible, setIsVisible] = useState(false);
  const lastCheckoutTriggerRef = useRef(checkoutTriggerCount);

  useEffect(() => {
    let rafId: number;
    let timerId: ReturnType<typeof setTimeout>;

    if (isCartOpen) {
      setShouldRender(true);
      rafId = requestAnimationFrame(() => {
        rafId = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      timerId = setTimeout(() => {
        setShouldRender(false);
      }, 220);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!isCheckingOut) {
      setCheckoutSnapshot([]);
      writeSessionCheckoutSnapshot([]);
    } else {
      setInspectedCartItem(null);
    }
  }, [isCheckingOut, setInspectedCartItem]);

  useEffect(() => {
    if (isCartOpen) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
    } else {
      const scrollY = document.body.style.top;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0', 10) * -1);
      }
      setIsCheckingOut(false);
      setCheckoutSnapshot([]);
      writeSessionCheckoutSnapshot([]);
      setInspectedCartItem(null);
    }
    return () => {
      const scrollY = document.body.style.top;
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0', 10) * -1);
      }
    };
  }, [isCartOpen, setIsCheckingOut, setInspectedCartItem]);

  const selectedItemsForCheckout = cartItems.filter((item) =>
    selectedItemKeys.includes(getCartItemKey(item))
  );

  const hydratedCheckoutSnapshot = checkoutSnapshot.map((snapItem) => {
    const liveMatch = cartItems.find(
      (liveItem) => getCartItemKey(liveItem) === getCartItemKey(snapItem)
    );
    if (!liveMatch) return snapItem;
    return {
      ...snapItem,
      variant_id: snapItem.variant_id || liveMatch.variant_id || null,
      sku: snapItem.sku || liveMatch.sku || null,
      unit_id: snapItem.unit_id || liveMatch.unit_id || null,
    };
  });

  useEffect(() => {
    if (!isCheckingOut) return;
    if (checkoutSnapshot.length === 0 && selectedItemsForCheckout.length > 0) {
      setCheckoutSnapshot(selectedItemsForCheckout);
      writeSessionCheckoutSnapshot(selectedItemsForCheckout);
    }
  }, [isCheckingOut, checkoutSnapshot.length, selectedItemsForCheckout]);

  useEffect(() => {
    if (checkoutTriggerCount === lastCheckoutTriggerRef.current) return;
    lastCheckoutTriggerRef.current = checkoutTriggerCount;

    if (selectedItemsForCheckout.length === 0) return;
    setCheckoutSnapshot(selectedItemsForCheckout);
    writeSessionCheckoutSnapshot(selectedItemsForCheckout);
    setIsCheckingOut(true);
  }, [checkoutTriggerCount, selectedItemsForCheckout, setIsCheckingOut]);

  const handleProceedToCheckout = () => {
    if (selectedItemsForCheckout.length === 0) return;
    setCheckoutSnapshot(selectedItemsForCheckout);
    writeSessionCheckoutSnapshot(selectedItemsForCheckout);
    setIsCheckingOut(true);
  };

  if (!shouldRender) return null;

  const isInspectingItem = !isCheckingOut && Boolean(inspectedCartItem);
  const showCartFooter = cartItems.length > 0 && !inspectedCartItem;
  const horizontalPadding = isCheckingOut
    ? CART_CONSTANTS.CHECKOUT_PADDING_HORIZONTAL
    : isInspectingItem
      ? 0
      : CART_CONSTANTS.DEFAULT_PADDING_HORIZONTAL;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        maxWidth: '100vw',
        height: '100dvh',
        backgroundColor: '#000',
        zIndex: CART_CONSTANTS.OVERLAY_Z_INDEX,
        overflow: 'hidden',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        paddingTop: CART_CONSTANTS.OVERLAY_PADDING_TOP,
        paddingLeft: horizontalPadding,
        paddingRight: horizontalPadding,
        paddingBottom: isInspectingItem ? 0 : CART_CONSTANTS.OVERLAY_PADDING_BOTTOM,
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? 'auto' : 'none',
        transition: 'opacity 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth:
            isCheckingOut || isInspectingItem
              ? '100%'
              : `${CART_CONSTANTS.MAX_CONTENT_WIDTH_PX}px`,
          margin: '0 auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          transform: isVisible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 8px, 0)',
          transition: 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {isCheckingOut ? (
          <div
            key="checkout-view"
            className="enterprise-page-transition"
            style={{
              flex: 1,
              width: '100%',
              overflowY: 'auto',
              overflowX: 'hidden',
              paddingBottom: '40px',
              boxSizing: 'border-box',
            }}
          >
            <Checkout
              selectedItems={
                hydratedCheckoutSnapshot.length > 0
                  ? hydratedCheckoutSnapshot
                  : selectedItemsForCheckout
              }
              onSuccess={() => {
                setCheckoutSnapshot([]);
                writeSessionCheckoutSnapshot([]);
                clearCartSelection();
                setIsCheckingOut(false);
                setIsCartOpen(false);
              }}
            />
          </div>
        ) : (
          <div
            key="cart-view"
            className="enterprise-page-transition"
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {cartItems.length === 0 ? (
              <EmptyCart />
            ) : inspectedCartItem ? (
              <CartExpandedProductView item={inspectedCartItem} />
            ) : (
              <div
                className="cart-items-scroll-area"
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '24px',
                  paddingRight: '5px',
                  paddingBottom: '20px',
                }}
              >
                {cartItems.map((item) => {
                  const itemKey = getCartItemKey(item);
                  const isSelected = selectedItemKeys.includes(itemKey);

                  return (
                    <CartItemRow
                      key={itemKey}
                      item={item}
                      itemKey={itemKey}
                      isSelected={isSelected}
                      onToggleSelect={toggleCartItemSelection}
                      onIncrement={incrementQuantity}
                      onDecrement={decrementQuantity}
                      onInspectProduct={(clickedItem) =>
                        setInspectedCartItem(clickedItem)
                      }
                    />
                  );
                })}
              </div>
            )}

            {showCartFooter && (
              <CartFooter
                subtotal={selectedSubtotal}
                selectedCount={selectedItemKeys.length}
                onProceedToCheckout={handleProceedToCheckout}
              />
            )}
          </div>
        )}
      </div>

      <style>{`
        .cart-items-scroll-area::-webkit-scrollbar { display: none; }
        .cart-items-scroll-area { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

const CartOverlay: React.FC<CartOverlayProps> = (props) => {
  return (
    <CartErrorBoundary>
      <CartOverlayContent {...props} />
    </CartErrorBoundary>
  );
};

export default CartOverlay;
