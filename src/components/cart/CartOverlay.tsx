import React, { useState, useEffect } from 'react';
import { useCart } from './CartContext';
import Checkout from '..shop/checkout/Checkout';
import { CART_CONSTANTS } from './cart.constants';
import { CartOverlayProps } from './types';
import { CartErrorBoundary } from './CartErrorBoundary';
import EmptyCart from './EmptyCart';
import CartItemRow from './CartItemRow';
import CartFooter from './CartFooter';
import CartExpandedProductView from './CartExpandedProductView';

export type { CartItem, CartOverlayProps } from './types';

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
    incrementQuantity,
    decrementQuantity,
  } = useCart();

  const [internalIsCheckingOut, setInternalIsCheckingOut] = useState(false);
  const isCheckingOut = externalIsCheckingOut ?? internalIsCheckingOut;
  const setIsCheckingOut = externalSetIsCheckingOut ?? setInternalIsCheckingOut;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [checkoutSnapshot, setCheckoutSnapshot] = useState<typeof cartItems>([]);

  const [shouldRender, setShouldRender] = useState(isCartOpen);
  const [isVisible, setIsVisible] = useState(false);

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
      }, 260);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!isCheckingOut) {
      setCheckoutSnapshot([]);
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

  useEffect(() => {
    setSelectedIds(
      cartItems.map(
        (item) => `${item.id}-${item.color || ''}-${item.size || ''}`
      )
    );
  }, [cartItems]);

  if (!shouldRender) return null;

  const subtotal = cartItems
    .filter((item) =>
      selectedIds.includes(`${item.id}-${item.color || ''}-${item.size || ''}`)
    )
    .reduce((acc, item) => acc + item.price * item.quantity, 0);

  const selectedItemsForCheckout = cartItems.filter((item) =>
    selectedIds.includes(`${item.id}-${item.color || ''}-${item.size || ''}`)
  );

  const toggleSelect = (itemKey: string) => {
    if (selectedIds.includes(itemKey)) {
      setSelectedIds(selectedIds.filter((key) => key !== itemKey));
    } else {
      setSelectedIds([...selectedIds, itemKey]);
    }
  };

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
        paddingLeft: isCheckingOut
          ? CART_CONSTANTS.CHECKOUT_PADDING_HORIZONTAL
          : CART_CONSTANTS.DEFAULT_PADDING_HORIZONTAL,
        paddingRight: isCheckingOut
          ? CART_CONSTANTS.CHECKOUT_PADDING_HORIZONTAL
          : CART_CONSTANTS.DEFAULT_PADDING_HORIZONTAL,
        paddingBottom: CART_CONSTANTS.OVERLAY_PADDING_BOTTOM,
        opacity: isVisible ? 1 : 0,
        pointerEvents: isVisible ? 'auto' : 'none',
        transition: 'opacity 0.26s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: isCheckingOut
            ? '100%'
            : `${CART_CONSTANTS.MAX_CONTENT_WIDTH_PX}px`,
          margin: '0 auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          overflowX: 'hidden',
          boxSizing: 'border-box',
          transform: isVisible ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
          transition: 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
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
                checkoutSnapshot.length > 0
                  ? checkoutSnapshot
                  : selectedItemsForCheckout
              }
              onSuccess={() => {
                setCheckoutSnapshot([]);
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
            ) : (
              <>
                {inspectedCartItem ? (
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
                      const itemKey = `${item.id}-${item.color || ''}-${item.size || ''}`;
                      const isSelected = selectedIds.includes(itemKey);

                      return (
                        <CartItemRow
                          key={itemKey}
                          item={item}
                          itemKey={itemKey}
                          isSelected={isSelected}
                          onToggleSelect={toggleSelect}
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

                <CartFooter
                  subtotal={subtotal}
                  selectedCount={selectedIds.length}
                  onProceedToCheckout={() => {
                    setCheckoutSnapshot(selectedItemsForCheckout);
                    setIsCheckingOut(true);
                  }}
                />
              </>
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
