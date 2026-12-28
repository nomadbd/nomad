import { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { Order } from '@/utils/messageUtils';
import { SupabaseOrderResponse } from './adminOrders.types';

export const useAdminOrders = (showToast: (msg: string, type?: 'success' | 'error') => void) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchAdminOrders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            id,
            order_id,
            product_id,
            variant_id,
            unit_id,
            sku,
            quantity,
            size,
            color,
            price_at_purchase,
            product_name,
            product_image,
            product_image_url
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        showToast(`DBG orders err: ${error.message}`, 'error');
        throw error;
      }

      if (data) {
        const orderRows = data as unknown as SupabaseOrderResponse[];
        const nestedCount = orderRows.reduce((sum, o) => sum + (o.order_items?.length || 0), 0);

        const orderIds = orderRows.map((o) => o.id);
        const { data: directItems, error: directErr } = orderIds.length
          ? await supabase
              .from('order_items')
              .select('id, order_id, product_id, sku, size, color, quantity, price_at_purchase, product_name, product_image')
              .in('order_id', orderIds)
          : { data: [], error: null };

        if (directErr || nestedCount === 0) {
          showToast(
            `DBG ord:${orderRows.length} joinItems:${nestedCount} dirItems:${directItems?.length ?? 0} err:${directErr?.message || 'none'}`,
            'error'
          );
        }

        const directByOrder = new Map<string, typeof directItems>();
        (directItems || []).forEach((it) => {
          const list = directByOrder.get(it.order_id) || [];
          list.push(it);
          directByOrder.set(it.order_id, list);
        });

        const unitIds = Array.from(
          new Set(
            orderRows.flatMap((o) => {
              const src = (o.order_items && o.order_items.length > 0 ? o.order_items : directByOrder.get(o.id)) || [];
              return src.map((it) => (it as { unit_id?: string | null }).unit_id).filter((id): id is string => Boolean(id));
            })
          )
        );

        const productIds = Array.from(
          new Set(
            orderRows.flatMap((o) => {
              const src = (o.order_items && o.order_items.length > 0 ? o.order_items : directByOrder.get(o.id)) || [];
              return src.map((it) => it.product_id).filter((id): id is string => Boolean(id));
            })
          )
        );

        const unitMap = new Map<string, { status: string | null; sku: string | null }>();
        if (unitIds.length > 0) {
          const { data: unitsData } = await supabase
            .from('product_units')
            .select('id, status, sku')
            .in('id', unitIds);

          (unitsData || []).forEach((u: { id: string; status?: string | null; sku?: string | null }) => {
            unitMap.set(u.id, { status: u.status ?? null, sku: u.sku ?? null });
          });
        }

        const productMap = new Map<string, { name?: string | null; image?: string | null }>();
        if (productIds.length > 0) {
          const { data: productsData } = await supabase
            .from('products')
            .select('id, name, product_media ( media_url )')
            .in('id', productIds);

          (
            productsData || []
          ).forEach((p: { id: string; name?: string | null; product_media?: { media_url?: string }[] }) => {
            productMap.set(p.id, {
              name: p.name ?? null,
              image: p.product_media?.[0]?.media_url ?? null,
            });
          });
        }

        const formatted = orderRows.map((order) => {
          const sourceItems =
            order.order_items && order.order_items.length > 0
              ? order.order_items
              : (directByOrder.get(order.id) || []);

          const items = sourceItems.map((item) => {
            const rec = item as unknown as Record<string, unknown>;
            const unitId = (rec.unit_id as string | null) || null;
            const unitInfo = unitId ? unitMap.get(unitId) : undefined;
            const productInfo = item.product_id ? productMap.get(item.product_id) : undefined;

            return {
              order_item_id: item.id,
              product_id: item.product_id || '',
              variant_id: (rec.variant_id as string | null) || null,
              unit_id: unitId,
              sku: item.sku || unitInfo?.sku || null,
              unit_status: unitInfo?.status || null,
              product_name: item.product_name || productInfo?.name || 'NOMAD APPAREL',
              product_image:
                item.product_image ||
                (rec.product_image_url as string | undefined) ||
                productInfo?.image ||
                'https://via.placeholder.com/80x100',
              size: item.size || 'N/A',
              color: item.color || 'N/A',
              quantity: item.quantity ? Number(item.quantity) : 1,
              price: Number(item.price_at_purchase ?? 0),
            };
          });

          return {
            id: order.id,
            created_at: order.created_at,
            total_amount: order.total_amount,
            status: order.status === 'Delivered / Completed' ? 'Delivered' : (order.status || 'Pending'),
            customer_name: order.customer_name || undefined,
            customer_phone: order.customer_phone || undefined,
            customer_email: order.customer_email || undefined,
            shipping_address: order.shipping_address || undefined,
            delivery_charge: order.delivery_charge ?? undefined,
            vat_amount: order.vat_amount ?? undefined,
            payment_status: order.payment_status || 'Unpaid / COD',
            courier_name: order.courier_name || '',
            tracking_id: order.tracking_id || '',
            admin_notes: order.admin_notes || '',
            customer_notes: order.customer_notes || '',
            return_reason: order.return_reason || '',
            partner_slug: order.partner_slug || undefined,
            partner_discount_percent: order.partner_discount_percent ?? undefined,
            items,
          };
        });
        setOrders(formatted);
      }
    } catch (err) {
      console.error('Error fetching admin orders:', err);
      const msg = (err as { message?: string })?.message || 'unknown';
      showToast(`Failed to fetch orders: ${msg}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminOrders();
  }, []);

  const logOrderAction = async (actionType: string, entityId: string, changes: Record<string, unknown>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('audit_logs').insert({
        entity_type: 'orders',
        action_type: actionType,
        user_id: user?.id || null,
        changes,
        metadata: { order_id: entityId },
        created_at: new Date().toISOString(),
      });
    } catch (auditErr) {
      console.error('Audit log failed for order action:', auditErr);
    }
  };

  const syncUnitsForOrderStatus = async (orderId: string, oldStatus: string | undefined, newStatus: string) => {
    const nowIso = new Date().toISOString();

    if (newStatus === 'Cancelled' && oldStatus !== 'Cancelled' && oldStatus !== 'Shipped' && oldStatus !== 'Delivered') {
      const { error: releaseUnitsError } = await supabase
        .from('product_units')
        .update({
          status: 'active',
          order_id: null,
          order_item_id: null,
          reserved_at: null,
          sold_at: null,
        })
        .eq('order_id', orderId);

      if (releaseUnitsError) throw releaseUnitsError;

      const { error: clearItemUnitError } = await supabase
        .from('order_items')
        .update({ unit_id: null })
        .eq('order_id', orderId);

      if (clearItemUnitError) throw clearItemUnitError;
    }

    if ((newStatus === 'Shipped' || newStatus === 'Delivered') && oldStatus !== 'Cancelled') {
      const { error: markSoldError } = await supabase
        .from('product_units')
        .update({
          status: newStatus === 'Delivered' ? 'sold' : 'reserved',
          sold_at: nowIso,
        })
        .eq('order_id', orderId)
        .is('sold_at', null);

      if (markSoldError) throw markSoldError;
    }
  };

  const handleUpdateDetails = async (
    orderId: string,
    updatedFields: {
      payment_status: string;
      courier_name: string;
      tracking_id: string;
      admin_notes: string;
      customer_notes: string;
      return_reason?: string;
    }
  ) => {
    try {
      const currentOrder = orders.find((o) => o.id === orderId);

      const { error } = await supabase
        .from('orders')
        .update({
          payment_status: updatedFields.payment_status,
          courier_name: updatedFields.courier_name,
          tracking_id: updatedFields.tracking_id,
          admin_notes: updatedFields.admin_notes,
          customer_notes: updatedFields.customer_notes,
          return_reason: updatedFields.return_reason || null,
        })
        .eq('id', orderId);

      if (error) throw error;

      await logOrderAction('UPDATE_ORDER_DETAILS', orderId, {
        payment_status: { old: currentOrder?.payment_status, new: updatedFields.payment_status },
        courier_name: { old: currentOrder?.courier_name, new: updatedFields.courier_name },
        tracking_id: { old: currentOrder?.tracking_id, new: updatedFields.tracking_id },
        admin_notes: { old: currentOrder?.admin_notes, new: updatedFields.admin_notes },
      });

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...updatedFields,
                return_reason: updatedFields.return_reason || '',
              }
            : o
        )
      );

      showToast('Order details updated successfully!', 'success');
    } catch (err) {
      console.error('Failed to update order details:', err);
      showToast('Failed to update details.', 'error');
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string, cancelReason?: string) => {
    try {
      const currentOrder = orders.find((o) => o.id === orderId);
      const oldStatus = currentOrder?.status;

      const updateData: { status: string; is_seen?: boolean; seen_at?: string; return_reason?: string | null } = {
        status: newStatus,
      };
      if (newStatus !== 'Pending') {
        updateData.is_seen = true;
        updateData.seen_at = new Date().toISOString();
      }
      if (newStatus === 'Cancelled') {
        updateData.return_reason = cancelReason || null;
      } else {
        updateData.return_reason = null;
      }

      const { error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', orderId);

      if (error) throw error;

      await syncUnitsForOrderStatus(orderId, oldStatus, newStatus);

      if (newStatus === 'Cancelled' && oldStatus !== 'Cancelled' && oldStatus !== 'Shipped' && oldStatus !== 'Delivered') {
        if (currentOrder && currentOrder.items) {
          for (const item of currentOrder.items) {
            const prodId = (item as { product_id?: string }).product_id;
            const qty = item.quantity;
            if (prodId) {
              const { data: prodData } = await supabase
                .from('products')
                .select('stock_quantity')
                .eq('id', prodId)
                .single();

              if (prodData) {
                const currentStock = prodData.stock_quantity ?? 0;
                const newStock = currentStock + qty;
                await supabase
                  .from('products')
                  .update({ stock_quantity: newStock })
                  .eq('id', prodId);
              }
            }
          }
        }
      }

      await logOrderAction('UPDATE_ORDER_STATUS', orderId, {
        status: { old: oldStatus, new: newStatus },
        return_reason: { old: currentOrder?.return_reason, new: cancelReason || null },
      });

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: newStatus,
                return_reason: cancelReason || '',
                items:
                  newStatus === 'Cancelled'
                    ? o.items.map((it) => ({ ...it, unit_id: null, unit_status: 'active' }))
                    : o.items,
              }
            : o
        )
      );

      await fetchAdminOrders();
      showToast(`Order marked as ${newStatus}`, 'success');
    } catch (err) {
      console.error('Failed to update status:', err);
      showToast('Failed to update status.', 'error');
    }
  };

  const handleBulkPaymentStatusChange = async (selectedOrderIds: string[], newPaymentStatus: string) => {
    if (selectedOrderIds.length === 0) return;
    try {
      setLoading(true);
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: newPaymentStatus })
        .in('id', selectedOrderIds);

      if (error) throw error;

      for (const id of selectedOrderIds) {
        const oldStatus = orders.find((o) => o.id === id)?.payment_status;
        await logOrderAction('BULK_UPDATE_PAYMENT_STATUS', id, {
          payment_status: { old: oldStatus, new: newPaymentStatus },
        });
      }

      setOrders((prev) =>
        prev.map((o) => (selectedOrderIds.includes(o.id) ? { ...o, payment_status: newPaymentStatus } : o))
      );

      showToast(`Updated payment status to "${newPaymentStatus}" for ${selectedOrderIds.length} orders.`, 'success');
    } catch (err) {
      console.error('Failed to bulk update payment status:', err);
      showToast('Failed to update payment status.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkStatusChange = async (selectedOrderIds: string[], newStatus: string) => {
    if (selectedOrderIds.length === 0) return;
    try {
      setLoading(true);
      const updateData: { status: string; is_seen?: boolean; seen_at?: string } = { status: newStatus };
      if (newStatus !== 'Pending') {
        updateData.is_seen = true;
        updateData.seen_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('orders')
        .update(updateData)
        .in('id', selectedOrderIds);

      if (error) throw error;

      for (const id of selectedOrderIds) {
        const oldStatus = orders.find((o) => o.id === id)?.status;
        await syncUnitsForOrderStatus(id, oldStatus, newStatus);
        await logOrderAction('BULK_UPDATE_ORDER_STATUS', id, {
          status: { old: oldStatus, new: newStatus },
        });
      }

      await fetchAdminOrders();
      showToast(`Updated order status to "${newStatus}" for ${selectedOrderIds.length} orders.`, 'success');
    } catch (err) {
      console.error('Failed to bulk update order status:', err);
      showToast('Failed to update status.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return {
    orders,
    loading,
    handleUpdateDetails,
    handleStatusChange,
    handleBulkPaymentStatusChange,
    handleBulkStatusChange,
    refetchOrders: fetchAdminOrders,
  };
};
