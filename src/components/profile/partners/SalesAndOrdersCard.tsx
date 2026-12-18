import { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import OrdersBottomSheet, { PartnerOrder } from './OrdersBottomSheet';

interface SalesAndOrdersCardProps {
  partnerId: string;
}

export default function SalesAndOrdersCard({ partnerId }: SalesAndOrdersCardProps) {
  const [orders, setOrders] = useState<PartnerOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'SUCCESS' | 'PENDING' | 'CANCELLED' | null>(null);

  useEffect(() => {
    if (!partnerId) return;

    const fetchOrders = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('orders')
          .select(`
            id,
            created_at,
            status,
            total_amount,
            partner_commission,
            order_items (
              id,
              quantity,
              products ( name )
            )
          `)
          .eq('partner_id', partnerId)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setOrders((data as unknown as PartnerOrder[]) || []);
      } catch (err) {
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [partnerId]);

  const successfulOrders = orders.filter((o) => ['Delivered', 'Received', 'Completed'].includes(o.status));
  const pendingOrders = orders.filter((o) => ['Pending', 'Processing', 'Shipped'].includes(o.status));
  const cancelledOrders = orders.filter((o) => ['Cancelled', 'Returned', 'Failed'].includes(o.status));

  const getFilteredOrders = () => {
    if (activeFilter === 'SUCCESS') return successfulOrders;
    if (activeFilter === 'PENDING') return pendingOrders;
    if (activeFilter === 'CANCELLED') return cancelledOrders;
    return orders;
  };

  const filteredOrders = getFilteredOrders();

  const getFilterTitle = () => {
    switch (activeFilter) {
      case 'SUCCESS': return 'Successful Orders';
      case 'PENDING': return 'Pending Orders';
      case 'CANCELLED': return 'Cancelled Orders';
      default: return 'All Orders';
    }
  };

  return (
    <>
      <section
        style={{
          backgroundColor: '#050505',
          border: '1px solid #1a1a1a',
          padding: '16px 14px',
          borderRadius: '12px',
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <h2 style={{ fontSize: '11px', margin: 0, textTransform: 'uppercase', letterSpacing: '0.8px', color: '#888', fontWeight: '700' }}>
            ORDERS
          </h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: '10px',
          }}
        >
          <div
            onClick={() => setActiveFilter('ALL')}
            style={{
              backgroundColor: '#0a0a0a',
              border: '1px solid #222',
              padding: '12px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '10px', color: '#888', textTransform: 'uppercase', fontWeight: '600' }}>TOTAL</span>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#fff', marginTop: '2px' }}>
              {loading ? '...' : orders.length}
            </div>
          </div>

          <div
            onClick={() => setActiveFilter('SUCCESS')}
            style={{
              backgroundColor: '#04140a',
              border: '1px solid #0a381b',
              padding: '12px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '10px', color: '#4dff88', textTransform: 'uppercase', fontWeight: '600' }}>SUCCESS</span>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#4dff88', marginTop: '2px' }}>
              {loading ? '...' : successfulOrders.length}
            </div>
          </div>

          <div
            onClick={() => setActiveFilter('PENDING')}
            style={{
              backgroundColor: '#171103',
              border: '1px solid #3d2d06',
              padding: '12px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '10px', color: '#ffcc00', textTransform: 'uppercase', fontWeight: '600' }}>PENDING</span>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ffcc00', marginTop: '2px' }}>
              {loading ? '...' : pendingOrders.length}
            </div>
          </div>

          <div
            onClick={() => setActiveFilter('CANCELLED')}
            style={{
              backgroundColor: '#1c0808',
              border: '1px solid #401313',
              padding: '12px',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <span style={{ fontSize: '10px', color: '#ff4d4d', textTransform: 'uppercase', fontWeight: '600' }}>CANCELLED</span>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#ff4d4d', marginTop: '2px' }}>
              {loading ? '...' : cancelledOrders.length}
            </div>
          </div>
        </div>
      </section>

      {activeFilter !== null && (
        <OrdersBottomSheet
          title={getFilterTitle()}
          orders={filteredOrders}
          onClose={() => setActiveFilter(null)}
        />
      )}
    </>
  );
}
