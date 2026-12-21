import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { PartnerProfile } from './PartnerCard';

interface PayoutRequestRow {
  id: string;
  partner_id?: string | null;
  amount?: number | null;
  status?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

interface PayoutManagerProps {
  isFilterOpen?: boolean;
  partner?: PartnerProfile | null;
  partnerId?: string;
  onSuccess?: () => void;
}

export default function PayoutManager({
  isFilterOpen = true,
  partner = null,
  partnerId,
}: PayoutManagerProps) {
  const activePartnerId = partnerId || partner?.partner_id || partner?.id || '';

  const [requests, setRequests] = useState<PayoutRequestRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadPayouts();
  }, [activePartnerId]);

  const loadPayouts = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      let query = supabase
        .from('payout_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (activePartnerId) {
        query = query.eq('partner_id', activePartnerId);
      }

      const { data, error } = await query;
      if (error) throw error;

      setRequests((data || []) as PayoutRequestRow[]);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load payout requests.');
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = useMemo(() => {
    return requests.filter((row) => {
      const normalizedStatus = String(row.status || '').toUpperCase();
      if (statusFilter === 'PENDING' && normalizedStatus !== 'PENDING') {
        return false;
      }

      if (searchQuery.trim() !== '') {
        const q = searchQuery.trim().toLowerCase();
        const matchesId = String(row.id || '').toLowerCase().includes(q);
        const matchesPartner = String(row.partner_id || '').toLowerCase().includes(q);
        const matchesStatus = normalizedStatus.toLowerCase().includes(q);
        if (!matchesId && !matchesPartner && !matchesStatus) return false;
      }

      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  return (
    <div
      style={{
        width: '100%',
        minHeight: '320px',
        backgroundColor: '#000000',
        color: '#ffffff',
        fontFamily: 'monospace',
        padding: '16px',
        borderRadius: '12px',
        border: '1px solid #1f1f23',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.8px' }}>
            PAYOUTS
          </div>
          <div style={{ fontSize: '10px', color: '#a1a1aa', marginTop: '2px' }}>
            {partner
              ? `${partner.name} · UNPAID: ৳${(partner.unpaid_balance || 0).toLocaleString()}`
              : 'ALL PARTNERS'}
          </div>
        </div>

        <button
          type="button"
          onClick={loadPayouts}
          style={{
            backgroundColor: '#121215',
            color: '#e4e4e7',
            border: '1px solid #27272a',
            borderRadius: '8px',
            padding: '6px 10px',
            fontSize: '10px',
            cursor: 'pointer',
          }}
        >
          REFRESH
        </button>
      </div>

      {isFilterOpen && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="SEARCH ID / STATUS"
            style={{
              flex: 1,
              minWidth: '180px',
              backgroundColor: '#09090b',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '8px 10px',
              color: '#ffffff',
              fontSize: '11px',
              outline: 'none',
            }}
          />

          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            style={{
              backgroundColor: statusFilter === 'ALL' ? '#ffffff' : '#121215',
              color: statusFilter === 'ALL' ? '#000000' : '#a1a1aa',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ALL
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('PENDING')}
            style={{
              backgroundColor: statusFilter === 'PENDING' ? '#ffffff' : '#121215',
              color: statusFilter === 'PENDING' ? '#000000' : '#a1a1aa',
              border: '1px solid #27272a',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '10px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            PENDING
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: '11px', color: '#a1a1aa', padding: '16px 0' }}>
          LOADING PAYOUTS...
        </div>
      ) : errorMessage ? (
        <div
          style={{
            backgroundColor: '#110505',
            border: '1px solid #441111',
            color: '#ff6b6b',
            padding: '12px',
            borderRadius: '8px',
            fontSize: '11px',
          }}
        >
          ERROR: {errorMessage}
        </div>
      ) : filteredRequests.length === 0 ? (
        <div
          style={{
            backgroundColor: '#09090b',
            border: '1px solid #27272a',
            borderRadius: '8px',
            padding: '24px',
            textAlign: 'center',
            fontSize: '11px',
            color: '#a1a1aa',
          }}
        >
          NO PAYOUT REQUESTS FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredRequests.map((item) => (
            <div
              key={item.id}
              style={{
                backgroundColor: '#09090b',
                border: '1px solid #1f1f23',
                borderRadius: '8px',
                padding: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '11px', fontWeight: 700 }}>
                  ৳{Number(item.amount || 0).toLocaleString()}
                </div>
                <div style={{ fontSize: '10px', color: '#a1a1aa', marginTop: '2px' }}>
                  ID: {item.id}
                </div>
              </div>
              <div
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: String(item.status || '').toUpperCase() === 'PENDING' ? '#eab308' : '#22c55e',
                }}
              >
                {String(item.status || 'UNKNOWN').toUpperCase()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
