import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { useCart, getCartItemKey } from '@/components/cart/CartContext';
import { printInvoice } from '@/utils/invoiceUtils';
import { CartItem, CountryInfo, ALL_COUNTRIES } from './checkoutTypes';
import { validateEmailAddress, validatePhoneByCountry } from './checkoutValidation';
import { createCheckoutStyles } from './checkoutStyles';
import CountryPickerModal from './CountryPickerModal';
import OrderSuccessView from './OrderSuccessView';
import OrderSummarySection from './OrderSummarySection';

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'STAFF'];

interface ValidatedPartnerInfo {
  id: string;
  assigned_slug: string;
  discount_percent: number;
  visibleProductIds: Set<string>;
}

export default function Checkout({
  selectedItems,
  onSuccess,
  onOrderPlaced
}: {
  selectedItems: CartItem[],
  onSuccess: () => void,
  onOrderPlaced?: (placed: boolean) => void
}) {
  const { removeFromCart } = useCart();

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [staffRestrictionNotice, setStaffRestrictionNotice] = useState<boolean>(false);

  const [loggedInUserId, setLoggedInUserId] = useState<string | null>(null);
  const [isEmailLocked, setIsEmailLocked] = useState<boolean>(false);

  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(ALL_COUNTRIES[0]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const [formData, setFormData] = useState({ name: '', email: '', phone: '', address: '' });
  const [isMobile, setIsMobile] = useState(false);
  const [isOrderPlacedState, setIsOrderPlacedState] = useState(false);

  const [deliveryCharge, setDeliveryCharge] = useState<number>(100);
  const [vatRate, setVatRate] = useState<number>(5);
  const [placedOrderDetails, setPlacedOrderDetails] = useState<any>(null);
  const [isEntered, setIsEntered] = useState(false);

  useEffect(() => {
    let rafId = 0;
    rafId = requestAnimationFrame(() => {
      rafId = requestAnimationFrame(() => {
        setIsEntered(true);
      });
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 960);
    handleResize();
    window.addEventListener('resize', handleResize);

    const fetchInitialData = async () => {
      try {
        const { data, error = null } = await supabase
          .from('store_settings')
          .select('delivery_charge, vat_rate')
          .single();

        if (data && !error) {
          setDeliveryCharge(data.delivery_charge);
          setVatRate(Number(data.vat_rate));
        }
      } catch (err) {
        console.error("Settings fetch failed, using fallbacks:", err);
      }

      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.id) {
          setLoggedInUserId(user.id);
          const accountEmail = user.email || '';
          if (accountEmail) {
            setFormData(prev => ({ ...prev, email: accountEmail }));
            setIsEmailLocked(true);
          }
        } else {
          setLoggedInUserId(null);
          setIsEmailLocked(false);
        }
      } catch (err) {
        console.error("Session fetch failed:", err);
      }
    };

    fetchInitialData();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (isOrderPlacedState) {
      window.scrollTo(0, 0);
      if (onOrderPlaced) {
        onOrderPlaced(true);
      }
    }
  }, [isOrderPlacedState, onOrderPlaced]);

  const subtotal = selectedItems.reduce((acc: number, item: CartItem) => acc + item.price * item.quantity, 0);
  const vatAmount = Math.round((subtotal * vatRate) / 100);
  const grandTotal = subtotal + deliveryCharge + vatAmount;

  const filteredCountries = ALL_COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.code.includes(countrySearch)
  );

  const validatePartnerItems = async (
    items: CartItem[]
  ): Promise<{ valid: boolean; message?: string; partnerMap: Map<string, ValidatedPartnerInfo> }> => {
    const partnerMap = new Map<string, ValidatedPartnerInfo>();

    const slugs = Array.from(
      new Set(
        items
          .map((item) => (item.partner_slug || '').trim().toLowerCase())
          .filter(Boolean)
      )
    );

    if (slugs.length === 0) {
      return { valid: true, partnerMap };
    }

    const { data: partners, error: partnerError } = await supabase
      .from('affiliate_partners')
      .select('id, assigned_slug, discount_percent, is_registered, is_active')
      .in('assigned_slug', slugs)
      .eq('is_registered', true)
      .eq('is_active', true);

    if (partnerError) {
      return {
        valid: false,
        message: 'UNABLE TO VERIFY PARTNER STORE STATUS. PLEASE TRY AGAIN.',
        partnerMap,
      };
    }

    const activeBySlug = new Map<string, { id: string; assigned_slug: string; discount_percent: number }>();
    (partners || []).forEach((p: any) => {
      const normalized = String(p.assigned_slug || '').trim().toLowerCase();
      if (normalized && p.id) {
        activeBySlug.set(normalized, {
          id: p.id,
          assigned_slug: normalized,
          discount_percent: Number(p.discount_percent ?? 0),
        });
      }
    });

    for (const slug of slugs) {
      if (!activeBySlug.has(slug)) {
        return {
          valid: false,
          message: `PARTNER STORE "${slug.toUpperCase()}" IS INACTIVE OR UNAVAILABLE. REMOVE ITS ITEMS FROM CART TO PROCEED.`,
          partnerMap,
        };
      }
    }

    const partnerIds = Array.from(activeBySlug.values()).map((p) => p.id);
    const { data: accessRows, error: accessError } = await supabase
      .from('affiliate_partner_products')
      .select('partner_id, product_id, is_visible')
      .in('partner_id', partnerIds)
      .eq('is_visible', true);

    if (accessError) {
      return {
        valid: false,
        message: 'UNABLE TO VERIFY PARTNER PRODUCT ACCESS. PLEASE TRY AGAIN.',
        partnerMap,
      };
    }

    const visibleByPartnerId = new Map<string, Set<string>>();
    (accessRows || []).forEach((row: any) => {
      if (!row.partner_id || !row.product_id) return;
      const set = visibleByPartnerId.get(row.partner_id) || new Set<string>();
      set.add(String(row.product_id));
      visibleByPartnerId.set(row.partner_id, set);
    });

    activeBySlug.forEach((info, slug) => {
      partnerMap.set(slug, {
        ...info,
        visibleProductIds: visibleByPartnerId.get(info.id) || new Set<string>(),
      });
    });

    for (const item of items) {
      const slug = (item.partner_slug || '').trim().toLowerCase();
      if (!slug) continue;
      const info = partnerMap.get(slug);
      if (!info || !info.visibleProductIds.has(String(item.id))) {
        return {
          valid: false,
          message: `"${item.name}" IS NO LONGER AVAILABLE UNDER PARTNER "${slug.toUpperCase()}". REMOVE IT FROM CART TO PROCEED.`,
          partnerMap,
        };
      }
    }

    return { valid: true, partnerMap };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStaffRestrictionNotice(false);

    if (!formData.name.trim() || !formData.address.trim()) {
      return setErrorMessage('PLEASE FILL IN YOUR FULL NAME AND COMPLETE SHIPPING ADDRESS.');
    }

    const emailCheck = validateEmailAddress(formData.email);
    if (!emailCheck.valid) {
      return setErrorMessage(emailCheck.message || 'INVALID EMAIL ADDRESS.');
    }

    const phoneCheck = validatePhoneByCountry(formData.phone, selectedCountry);
    if (!phoneCheck.valid) {
      return setErrorMessage(phoneCheck.message || 'INVALID PHONE NUMBER FOR SELECTED COUNTRY.');
    }

    const cleanEmail = formData.email.trim();
    const normalizedEmail = cleanEmail.toLowerCase();
    const fullPhone = phoneCheck.fullPhone;

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const activeUserId = user?.id || loggedInUserId || null;

      if (activeUserId) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', activeUserId)
          .single();

        const normalizedRole = profileData?.role
          ? String(profileData.role).toUpperCase().trim()
          : '';

        if (STAFF_ROLES.includes(normalizedRole)) {
          setStaffRestrictionNotice(true);
          setLoading(false);
          return;
        }
      } else {
        const { data: existingProfiles } = await supabase
          .from('profiles')
          .select('id, email, role')
          .ilike('email', normalizedEmail)
          .limit(1);

        const matchedProfile = existingProfiles && existingProfiles.length > 0
          ? existingProfiles[0]
          : null;

        if (matchedProfile) {
          const matchedRole = matchedProfile.role
            ? String(matchedProfile.role).toUpperCase().trim()
            : '';

          if (STAFF_ROLES.includes(matchedRole)) {
            setStaffRestrictionNotice(true);
            setLoading(false);
            return;
          }

          setErrorMessage('AN ACCOUNT ALREADY EXISTS WITH THIS EMAIL ADDRESS. PLEASE SIGN IN TO YOUR ACCOUNT TO PLACE AN ORDER.');
          setLoading(false);
          return;
        }
      }

      const partnerValidation = await validatePartnerItems(selectedItems);
      if (!partnerValidation.valid) {
        setErrorMessage(partnerValidation.message || 'PARTNER OFFER VALIDATION FAILED.');
        setLoading(false);
        return;
      }

      const distinctPartners = Array.from(partnerValidation.partnerMap.values());
      const primaryPartner = distinctPartners.length === 1 ? distinctPartners[0] : null;

      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          user_id: activeUserId,
          customer_name: formData.name.trim(),
          customer_email: cleanEmail,
          customer_phone: fullPhone,
          shipping_address: formData.address.trim(),
          payment_method: 'cod',
          delivery_charge: deliveryCharge,
          vat_amount: vatAmount,
          total_amount: grandTotal,
          status: 'pending',
          partner_id: primaryPartner ? primaryPartner.id : null,
          partner_slug: primaryPartner ? primaryPartner.assigned_slug : null,
          partner_discount_percent: primaryPartner ? primaryPartner.discount_percent : 0,
        }])
        .select().single();

      if (orderError) throw orderError;

      const items = selectedItems.map((item: CartItem) => {
        const slug = (item.partner_slug || '').trim().toLowerCase();
        const partnerInfo = slug ? partnerValidation.partnerMap.get(slug) : undefined;

        return {
          order_id: order.id,
          product_id: item.id,
          quantity: item.quantity,
          price_at_purchase: item.price,
          size: item.size || null,
          color: item.color || null,
          product_name: item.name || 'NOMAD PREMIUM APPAREL',
          product_image: item.image_url || 'https://via.placeholder.com/65x80',
          partner_id: partnerInfo ? partnerInfo.id : null,
          partner_slug: partnerInfo ? partnerInfo.assigned_slug : null,
          source_type: partnerInfo ? 'partner_store' : 'main_store',
          discount_percent: partnerInfo ? partnerInfo.discount_percent : 0,
        };
      });

      const { error: itemsError } = await supabase.from('order_items').insert(items);
      if (itemsError) throw itemsError;

      setPlacedOrderDetails({
        orderId: order.id,
        customerName: formData.name.trim(),
        customerEmail: cleanEmail,
        customerPhone: fullPhone,
        shippingAddress: formData.address.trim(),
        items: [...selectedItems],
        subtotal,
        deliveryCharge,
        vatAmount,
        grandTotal
      });

      selectedItems.forEach((item: CartItem) => {
        removeFromCart(getCartItemKey(item));
      });

      setIsOrderPlacedState(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'ORDER FAILED. PLEASE TRY AGAIN.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = () => {
    if (!placedOrderDetails) return;
    printInvoice(placedOrderDetails);
  };

  const styles = createCheckoutStyles(isMobile);

  if (isOrderPlacedState) {
    return (
      <OrderSuccessView
        styles={styles}
        onDownloadInvoice={handleDownloadInvoice}
        onSuccess={onSuccess}
      />
    );
  }

  return (
    <div
      style={{
        ...styles.container,
        opacity: isEntered ? 1 : 0,
        transform: isEntered ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)',
        transition: 'opacity 0.32s cubic-bezier(0.22, 1, 0.36, 1), transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <style>{`
        .nomad-checkout-field::placeholder {
          color: #b5b5b5;
          opacity: 1;
        }
      `}</style>

      {staffRestrictionNotice && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(0, 0, 0, 0.86)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              backgroundColor: '#0a0a0a',
              border: '1px solid #262626',
              padding: '32px 28px',
              boxSizing: 'border-box',
              textAlign: 'left',
              color: '#ffffff',
            }}
          >
            <div
              style={{
                fontSize: '10px',
                letterSpacing: '2px',
                color: '#888888',
                textTransform: 'uppercase',
                marginBottom: '12px',
              }}
            >
              INTERNAL ACCESS POLICY
            </div>

            <div
              style={{
                fontSize: '15px',
                fontWeight: 600,
                letterSpacing: '1.2px',
                textTransform: 'uppercase',
                lineHeight: '1.5',
                marginBottom: '14px',
                color: '#ffffff',
              }}
            >
              ORDER PLACEMENT RESTRICTED
            </div>

            <p
              style={{
                fontSize: '12px',
                lineHeight: '1.8',
                color: '#b3b3b3',
                margin: '0 0 24px 0',
                letterSpacing: '0.3px',
              }}
            >
              Administrative and staff accounts are permitted to preview the store and test checkout flows, but cannot place live orders. To make a personal purchase, please sign in with a separate customer account.
            </p>

            <button
              type="button"
              onClick={() => setStaffRestrictionNotice(false)}
              style={{
                width: '100%',
                padding: '14px 20px',
                backgroundColor: '#ffffff',
                color: '#000000',
                border: 'none',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '2px',
                textTransform: 'uppercase',
                cursor: 'pointer',
              }}
            >
              UNDERSTOOD
            </button>
          </div>
        </div>
      )}

      {isPickerOpen && (
        <CountryPickerModal
          styles={styles}
          countrySearch={countrySearch}
          onSearchChange={setCountrySearch}
          filteredCountries={filteredCountries}
          onSelectCountry={(c) => {
            setSelectedCountry(c);
            setIsPickerOpen(false);
            setCountrySearch('');
            setErrorMessage(null);
          }}
          onClose={() => setIsPickerOpen(false)}
        />
      )}

      <form onSubmit={handleSubmit} noValidate style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
        <div style={styles.layoutGrid}>
          <div style={styles.leftColumn}>
            <input
              className="nomad-checkout-field"
              style={styles.input}
              placeholder="FULL NAME"
              required
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errorMessage) setErrorMessage(null);
              }}
            />
            <input
              className="nomad-checkout-field"
              style={{
                ...styles.input,
                ...(isEmailLocked ? { opacity: 0.72, cursor: 'not-allowed' } : {}),
              }}
              placeholder="EMAIL ADDRESS"
              required
              type="email"
              readOnly={isEmailLocked}
              value={formData.email}
              onChange={(e) => {
                if (isEmailLocked) return;
                setFormData({ ...formData, email: e.target.value });
                if (errorMessage) setErrorMessage(null);
              }}
            />

            <div style={styles.phoneContainer}>
              <button
                type="button"
                style={styles.countryBtn}
                onClick={() => setIsPickerOpen(true)}
              >
                <span>{selectedCountry.flag}</span>
                <span>{selectedCountry.code}</span>
                <span style={{ fontSize: '8px', color: '#bbbbbb' }}>▼</span>
              </button>

              <input
                className="nomad-checkout-field"
                style={styles.phoneInput}
                placeholder="PHONE NUMBER"
                required
                type="tel"
                value={formData.phone}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </div>

            <textarea
              className="nomad-checkout-field"
              style={styles.textarea}
              placeholder="COMPLETE SHIPPING ADDRESS"
              required
              value={formData.address}
              onChange={(e) => {
                setFormData({ ...formData, address: e.target.value });
                if (errorMessage) setErrorMessage(null);
              }}
            />
            <div style={styles.paymentRow}>
              <span style={styles.paymentText}>CASH ON DELIVERY</span>
              <div style={styles.customCircleCheckbox}>✓</div>
            </div>
            {errorMessage && <div style={{ color: '#ff6666', fontSize: '10px', letterSpacing: '1px', marginTop: '16px', textTransform: 'uppercase', lineHeight: '1.6' }}>{errorMessage}</div>}
            <button type="submit" disabled={loading} style={styles.submitBtn}>{loading ? 'PROCESSING...' : 'PLACE ORDER'}</button>
          </div>

          <OrderSummarySection
            styles={styles}
            selectedItems={selectedItems}
            subtotal={subtotal}
            deliveryCharge={deliveryCharge}
            vatRate={vatRate}
            vatAmount={vatAmount}
            grandTotal={grandTotal}
          />
        </div>
      </form>
    </div>
  );
}
