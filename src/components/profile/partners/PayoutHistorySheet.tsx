import { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';

interface PayoutRequest {
  id: string;
  amount: number;
  payout_method: string;
  account_number: string;
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED';
  created_at: string;
}

interface PayoutHistorySheetProps {
  partnerId: string;
  isAnimatingOut: boolean;
  onClose: () => void;
}

export default function PayoutHistorySheet({
  partnerId,
  isAnimatingOut,
  onClose
}: PayoutHistorySheetProps) {
  const [history, setHistory] = useState<PayoutRequest[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);

  const fetchHistory = async () => {
    if (!partnerId) return;
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('payout_requests')
        .select('*')
        .eq('partner_id', partnerId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setHistory(data || []);
    } catch (err: any) {
      console.error('History fetch error:', err.message);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (!isAnimatingOut) {
      fetchHistory();
    }
  }, [partnerId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'APPROVED':
        return '#34d399';
      case 'REJECTED':
        return '#f87171';
      case 'PENDING':
      default:
        return '#fbbf24';
    }
  };

  return (
    <div
      onClick={onClose}
      className={isAnimatingOut ? 'apple-backdrop-exit' : 'apple-backdrop-enter'}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.75)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={isAnimatingOut ? 'apple-sheet-exit' : 'apple-sheet-enter'}
        style={{
          backgroundColor: '#0d0d0d',
          borderTop: '1px solid #222222',
          borderLeft: '1px solid #222222',
          borderRight: '1px solid #222222',
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px',
          width: '100%',
          maxWidth: '500px',
          height: '70vh',
          maxHeight: '600px',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          padding: '12px 20px 20px 20px',
          boxShadow: '0 -12px 40px rgba(0,0,0,0.9)',
          transform: 'translate3d(0, 0, 0)'
        }}
      >
        <div
          onClick={onClose}
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            padding: '4px 0 14px 0',
            cursor: 'pointer'
          }}
        >
          <div
            style={{
              width: '36px',
              height: '5px',
              backgroundColor: '#333333',
              borderRadius: '10px'
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexShrink: 0 }}>
          <h3 style={{ fontSize: '13px', margin: 0, color: '#ffffff', letterSpacing: '1.5px', fontWeight: '700' }}>
            PAYOUT HISTORY
          </h3>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#888888',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '4px',
              lineHeight: '1'
            }}
          >
            &times;
          </button>
        </div>

        <div
          style={{
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            flex: 1,
            paddingRight: '2px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          {loadingHistory ? (
            <>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  style={{
                    backgroundColor: '#111111',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: '1px solid #1a1a1a',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    height: '84px',
                    boxSizing: 'border-box'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div className="skeleton-pulse" style={{ height: '16px', width: '30%' }} />
                    <div className="skeleton-pulse" style={{ height: '18px', width: '20%' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div className="skeleton-pulse" style={{ height: '12px', width: '40%' }} />
                    <div className="skeleton-pulse" style={{ height: '12px', width: '20%' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div className="skeleton-pulse" style={{ height: '10px', width: '25%' }} />
                    <div className="skeleton-pulse" style={{ height: '10px', width: '20%' }} />
                  </div>
                </div>
              ))}
            </>
          ) : history.length === 0 ? (
            <div style={{ fontSize: '12px', color: '#666666', textAlign: 'center', padding: '60px 0' }}>
              No payout history found.
            </div>
          ) : (
            history.map((item) => {
              const dateObj = new Date(item.created_at);
              const year = dateObj.getFullYear();
              const month = String(dateObj.getMonth() + 1).padStart(2, '0');
              const day = String(dateObj.getDate()).padStart(2, '0');
              const formattedDate = `${year}/${month}/${day}`;

              const formattedTime = dateObj.toLocaleTimeString('en-US', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: true
              });

              return (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: '#111111',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    border: '1px solid #1a1a1a',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    flexShrink: 0
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '16px', fontWeight: '700', color: '#ffffff' }}>
                      ৳{item.amount.toLocaleString()}
                    </span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '700',
                        letterSpacing: '0.8px',
                        color: getStatusColor(item.status)
                      }}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                    <span style={{ color: '#cccccc', fontFamily: "'SF Mono', Consolas, monospace", fontSize: '11px' }}>
                      {item.account_number}
                    </span>
                    <span style={{ color: '#aaaaaa', fontWeight: '500' }}>{item.payout_method}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', color: '#666666' }}>
                    <span>{formattedDate}</span>
                    <span>{formattedTime}</span>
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
