import { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';

export interface CustomerStats {
  totalOrders: number;
  totalItems: number;
  lastArea: string;
}

export function useCustomerProfileStats(isOpen: boolean, profile: any) {
  const [customerStats, setCustomerStats] = useState<CustomerStats>({
    totalOrders: 0,
    totalItems: 0,
    lastArea: 'N/A',
  });

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      fetchSummaryData();
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen, profile?.id, profile?.email]);

  const fetchSummaryData = async () => {
    if (!profile?.id && !profile?.email) return;

    try {
      let userFilter = `user_id.eq.${profile.id}`;
      if (profile?.email) {
        userFilter += `,customer_email.eq.${profile.email}`;
      }

      const { data: orders, error } = await supabase
        .from('orders')
        .select(`
          id,
          status,
          shipping_address,
          created_at,
          order_items (
            quantity
          )
        `)
        .or(userFilter)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (orders && orders.length > 0) {
        const totalOrders = orders.length;
        let deliveredItemsCount = 0;

        orders.forEach((ord: any) => {
          const statusLower = ord.status?.toLowerCase() || '';

          if (statusLower === 'delivered' || statusLower === 'completed') {
            if (Array.isArray(ord.order_items)) {
              deliveredItemsCount += ord.order_items.reduce(
                (acc: number, item: any) => acc + (Number(item.quantity) || 1),
                0
              );
            }
          }
        });

        const lastOrder = orders[0];
        let areaStr = 'N/A';
        if (lastOrder?.shipping_address) {
          if (typeof lastOrder.shipping_address === 'object') {
            areaStr =
              lastOrder.shipping_address?.area ||
              lastOrder.shipping_address?.city ||
              lastOrder.shipping_address?.address ||
              'N/A';
          } else if (typeof lastOrder.shipping_address === 'string') {
            areaStr = lastOrder.shipping_address;
          }
        }

        setCustomerStats({
          totalOrders,
          totalItems: deliveredItemsCount,
          lastArea: areaStr,
        });
      } else {
        setCustomerStats({ totalOrders: 0, totalItems: 0, lastArea: 'N/A' });
      }
    } catch (err) {
      console.error('Error fetching customer stats:', err);
    }
  };

  return customerStats;
}
