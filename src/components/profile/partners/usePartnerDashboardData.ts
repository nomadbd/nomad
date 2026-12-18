import { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { AssignedProduct } from './StorefrontProductsCard';

export function usePartnerDashboardData(
  initialPartnerData: any,
  profile: any,
  isOwner: boolean
) {
  const [partnerData, setPartnerData] = useState<any>(initialPartnerData);
  const partnerId = partnerData?.id || partnerData?.user_id || profile?.id;

  const [assignedProducts, setAssignedProducts] = useState<AssignedProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    if (initialPartnerData) {
      setPartnerData(initialPartnerData);
    }
  }, [initialPartnerData]);

  const refreshPartnerData = async () => {
    if (!partnerId || !isOwner) return;
    try {
      const { data, error } = await supabase
        .from('affiliate_partners')
        .select('*')
        .eq('id', partnerId)
        .single();

      if (!error && data) {
        setPartnerData(data);
      }
    } catch (err) {
      console.error('Error refreshing partner data:', err);
    }
  };

  const fetchProducts = async () => {
    if (!isOwner) {
      setLoadingProducts(false);
      return;
    }

    setLoadingProducts(true);

    try {
      const targetIds = [
        partnerData?.id,
        partnerData?.user_id,
        profile?.id
      ].filter(Boolean);

      if (targetIds.length === 0) {
        setLoadingProducts(false);
        return;
      }

      const { data: assignData, error: assignError } = await supabase
        .from('affiliate_partner_products')
        .select('product_id, is_visible, partner_id')
        .in('partner_id', targetIds);

      if (assignError) throw assignError;

      if (!assignData || assignData.length === 0) {
        setAssignedProducts([]);
        setLoadingProducts(false);
        return;
      }

      const productIds = assignData.map((item: any) => item.product_id);

      const { data: prodData, error: prodError } = await supabase
        .from('products')
        .select('id, name, price, category')
        .in('id', productIds);

      if (prodError) throw prodError;

      const { data: mediaData } = await supabase
        .from('product_media')
        .select('product_id, media_url, sort_order')
        .in('product_id', productIds)
        .order('sort_order', { ascending: true });

      const formatted: AssignedProduct[] = assignData
        .map((item: any) => {
          const prod = prodData?.find((p: any) => p.id === item.product_id);
          if (!prod) return null;

          const mediaObj = mediaData?.find((m: any) => m.product_id === prod.id);

          return {
            id: prod.id,
            title: prod.name || 'Untitled Product',
            price: prod.price || 0,
            regular_price: prod.price || 0,
            image_url: mediaObj?.media_url || '',
            category: prod.category || '',
            is_visible: item.is_visible ?? true,
          };
        })
        .filter((item): item is AssignedProduct => item !== null);

      setAssignedProducts(formatted);
    } catch (err: any) {
      console.error('Error fetching products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [partnerData, profile, isOwner]);

  const handleToggleVisibility = async (productId: string, currentStatus: boolean) => {
    if (!isOwner) return;
    const targetIds = [partnerData?.id, partnerData?.user_id, profile?.id].filter(Boolean);
    if (targetIds.length === 0) return;

    setTogglingId(productId);
    try {
      const newStatus = !currentStatus;
      const { error } = await supabase
        .from('affiliate_partner_products')
        .update({ is_visible: newStatus })
        .in('partner_id', targetIds)
        .eq('product_id', productId);

      if (error) throw error;

      setAssignedProducts((prev) =>
        prev.map((prod) => (prod.id === productId ? { ...prod, is_visible: newStatus } : prod))
      );
    } catch (err: any) {
      alert('Failed to update visibility: ' + err.message);
    } finally {
      setTogglingId(null);
    }
  };

  return {
    partnerData,
    partnerId,
    assignedProducts,
    loadingProducts,
    togglingId,
    refreshPartnerData,
    handleToggleVisibility,
  };
}
