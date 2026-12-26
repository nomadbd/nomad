import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';

interface AdminCustomersProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  dateFormat?: string;
}

interface Customer {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'blocked';
  created_at: string;
}

export default function AdminCustomers({ searchQuery = '' }: AdminCustomersProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'CUSTOMER')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCustomers(data || []);
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleStatusAction = async (id: string, currentStatus: string) => {
    if (confirmingId !== id) {
      setConfirmingId(id);
      return;
    }

    const newStatus = currentStatus === 'blocked' ? 'active' : 'blocked';
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;
      setConfirmingId(null);
      fetchCustomers();
    } catch (err: any) {
      alert('Failed to change status: ' + err.message);
      setConfirmingId(null);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCustomers = customers.filter((cust) => {
    if (!normalizedQuery) return true;
    const matchesName = cust.name?.toLowerCase().includes(normalizedQuery);
    const matchesEmail = cust.email?.toLowerCase().includes(normalizedQuery);
    const matchesStatus = cust.status?.toLowerCase().includes(normalizedQuery);
    return Boolean(matchesName || matchesEmail || matchesStatus);
  });

  const emptyLines = normalizedQuery
    ? ['NO', 'CUSTOMERS', 'FOUND']
    : ['NO', 'CUSTOMERS', 'YET'];

  return (
    <div style={{
      color: '#f1f5f9',
      width: '100%',
      maxWidth: '100%',
      margin: '0 auto',
      padding: '16px',
      boxSizing: 'border-box',
      overflowX: 'hidden',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {loading ? (
        <div style={{ fontSize: '12px', color: '#94a3b8', padding: '40px 0', textAlign: 'center', letterSpacing: '1px' }}>
          LOADING CUSTOMERS...
        </div>
      ) : filteredCustomers.length === 0 ? (
        <div style={{
          padding: '72px 8px',
          textAlign: 'left',
          textTransform: 'uppercase',
          fontWeight: 900,
          fontSize: 'clamp(40px, 12vw, 64px)',
          lineHeight: 0.94,
          letterSpacing: '-0.03em',
          color: '#2b2b2e',
          userSelect: 'none'
        }}>
          {emptyLines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          {filteredCustomers.map((cust) => {
            const isBlocked = cust.status === 'blocked';
            const isConfirming = confirmingId === cust.id;

            return (
              <div
                key={cust.id}
                style={{
                  backgroundColor: '#0c0c0e',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: '14px',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 12px 32px rgba(0, 0, 0, 0.4)',
                  boxSizing: 'border-box',
                  width: '100%',
                  overflow: 'hidden'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '14px' }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '15px', fontWeight: 600, color: '#f8fafc', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {cust.name || 'GUEST USER'}
                      </div>
                      <div style={{ fontSize: '12px', color: '#94a3b8', wordBreak: 'break-all' }}>
                        {cust.email}
                      </div>
                    </div>
                    <div
                      title={isBlocked ? 'Blocked' : 'Active'}
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: isBlocked ? '#ef4444' : '#22c55e',
                        boxShadow: `0 0 8px ${isBlocked ? '#ef4444' : '#22c55e'}`,
                        flexShrink: 0,
                        marginTop: '6px'
                      }}
                    />
                  </div>

                  <div style={{
                    fontSize: '11px',
                    color: '#64748b',
                    paddingTop: '12px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.04)',
                    marginBottom: '16px'
                  }}>
                    Joined: <strong style={{ color: '#cbd5e1' }}>{new Date(cust.created_at).toLocaleDateString()}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                  {isConfirming && (
                    <button
                      onClick={() => setConfirmingId(null)}
                      style={{
                        backgroundColor: 'transparent',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        color: '#94a3b8',
                        padding: '6px 12px',
                        fontSize: '11px',
                        borderRadius: '8px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      CANCEL
                    </button>
                  )}
                  <button
                    onClick={() => handleStatusAction(cust.id, cust.status)}
                    style={{
                      backgroundColor: isConfirming ? (isBlocked ? '#22c55e' : '#ef4444') : 'transparent',
                      border: `1px solid ${isBlocked ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                      color: isConfirming ? '#fff' : (isBlocked ? '#4ade80' : '#f87171'),
                      padding: '6px 16px',
                      fontSize: '11px',
                      borderRadius: '8px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      letterSpacing: '0.5px',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {isConfirming ? 'CONFIRM?' : (isBlocked ? 'UNBLOCK' : 'BLOCK')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
