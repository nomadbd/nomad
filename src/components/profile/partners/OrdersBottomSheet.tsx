interface OrderItem {
  id: string;
  quantity: number;
  products?: {
    name: string;
  } | null;
}

export interface PartnerOrder {
  id: string;
  created_at: string;
  status: string;
  total_amount: number;
  partner_commission: number;
  order_items?: OrderItem[];
}

interface OrdersBottomSheetProps {
  title: string;
  orders: PartnerOrder[];
  onClose: () => void;
}

export default function OrdersBottomSheet({
  title,
  orders,
  onClose,
}: OrdersBottomSheetProps) {
  const getStatusBadgeStyle = (status: string) => {
    const s = status.toLowerCase();
    if (['delivered', 'received', 'completed'].includes(s)) {
      return { bg: '#082210', color: '#4dff88', border: '#115522' };
    }
    if (['pending', 'processing', 'shipped'].includes(s)) {
      return { bg: '#291d03', color: '#ffcc00', border: '#5c4308' };
    }
    return { bg: '#290909', color: '#ff4d4d', border: '#5c1111' };
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        zIndex: 9999,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        backdropFilter: 'blur(3px)',
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '500px',
          maxHeight: '75vh',
          backgroundColor: '#0a0a0a',
          borderTopLeftRadius: '16px',
          borderTopRightRadius: '16px',
          border: '1px solid #222',
          padding: '16px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px',
            borderBottom: '1px solid #1f1f1f',
            paddingBottom: '10px',
          }}
        >
          <h3 style={{ fontSize: '13px', margin: 0, color: '#fff', fontWeight: '600' }}>
            {title} ({orders.length})
          </h3>
          <button
            onClick={onClose}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              color: '#888',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '2px 6px',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#555', fontSize: '12px' }}>
              No orders found.
            </div>
          ) : (
            orders.map((order) => {
              const badge = getStatusBadgeStyle(order.status);
              const orderDate = new Date(order.created_at).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={order.id}
                  style={{
                    backgroundColor: '#050505',
                    border: '1px solid #1a1a1a',
                    borderRadius: '6px',
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '600', color: '#fff' }}>
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span style={{ fontSize: '10px', color: '#555', marginLeft: '8px' }}>
                        {orderDate}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: '9px',
                        fontWeight: '600',
                        padding: '2px 6px',
                        borderRadius: '3px',
                        backgroundColor: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {order.status}
                    </span>
                  </div>

                  {order.order_items && order.order_items.length > 0 && (
                    <div style={{ fontSize: '10px', color: '#aaa', paddingLeft: '2px' }}>
                      {order.order_items.map((item, idx) => (
                        <div key={item.id || idx}>
                          • {item.products?.name || 'Item'} (x{item.quantity})
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '1px solid #151515',
                      paddingTop: '6px',
                      marginTop: '2px',
                    }}
                  >
                    <span style={{ fontSize: '10px', color: '#777' }}>
                      Total: <strong style={{ color: '#eee' }}>৳{(order.total_amount || 0).toLocaleString()}</strong>
                    </span>
                    <span style={{ fontSize: '10px', color: '#34d399', fontWeight: '600' }}>
                      Commission: ৳{(order.partner_commission || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
