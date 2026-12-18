import React, { useState } from 'react';
import { supabase } from '@/supabaseClient';

interface WithdrawModalProps {
  partnerId: string;
  availableBalance: number;
  pendingBalance: number;
  savedMethod: string;
  savedAccount: string;
  hasPayoutDetails: boolean;
  onClose: () => void;
  onToast: (message: string, type: 'success' | 'error') => void;
  onSuccessRefresh?: () => void;
}

export default function WithdrawModal({
  partnerId,
  availableBalance,
  pendingBalance,
  savedMethod,
  savedAccount,
  hasPayoutDetails,
  onClose,
  onToast,
  onSuccessRefresh
}: WithdrawModalProps) {
  const [amount, setAmount] = useState<number | ''>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleWithdrawSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!hasPayoutDetails) {
      setErrorMsg('Please set up your payment method in Settings first.');
      return;
    }

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setErrorMsg('Please enter a valid amount.');
      return;
    }

    if (numericAmount > availableBalance) {
      setErrorMsg('Amount exceeds your available balance.');
      return;
    }

    setLoading(true);

    try {
      const { error: insertError } = await supabase
        .from('payout_requests')
        .insert([
          {
            partner_id: partnerId,
            amount: numericAmount,
            payout_method: savedMethod || 'bKash',
            account_number: savedAccount,
            status: 'PENDING'
          }
        ]);

      if (insertError) throw insertError;

      const { error: updateError } = await supabase
        .from('affiliate_partners')
        .update({
          unpaid_balance: Math.max(0, availableBalance - numericAmount),
          pending_balance: pendingBalance + numericAmount
        })
        .eq('id', partnerId);

      if (updateError) throw updateError;

      onToast('Withdrawal request submitted successfully!', 'success');

      onClose();
      setAmount('');

      if (onSuccessRefresh) onSuccessRefresh();
    } catch (err: any) {
      const errorText = err.message || 'Failed to submit withdrawal request.';
      setErrorMsg(errorText);
      onToast(errorText, 'error');
    } finally {
      setLoading(false);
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
        backgroundColor: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '16px'
      }}
    >
      <div
        style={{
          backgroundColor: '#0a0a0a',
          border: '1px solid #222222',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '380px',
          padding: '20px',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '13px', margin: 0, color: '#ffffff', letterSpacing: '1px' }}>
            REQUEST WITHDRAWAL
          </h3>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#888888', fontSize: '18px', cursor: 'pointer', lineHeight: '1', padding: 0 }}
          >
            &times;
          </button>
        </div>

        {errorMsg && (
          <div style={{ color: '#ef4444', fontSize: '11px', marginBottom: '12px', padding: '8px 10px', backgroundColor: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
            {errorMsg}
          </div>
        )}

        {!hasPayoutDetails ? (
          <div style={{ padding: '20px 10px', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 'bold', marginBottom: '8px' }}>
              No Payout Details Found
            </div>
            <p style={{ fontSize: '11px', color: '#aaaaaa', margin: 0, lineHeight: '1.5' }}>
              Please set up your payment method and account number in Settings before requesting a withdrawal.
            </p>
          </div>
        ) : (
          <form onSubmit={handleWithdrawSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ backgroundColor: '#111111', border: '1px solid #222222', borderRadius: '8px', padding: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ fontSize: '10px', color: '#888888' }}>METHOD</span>
                <span style={{ fontSize: '11px', color: '#ffffff', fontWeight: 'bold' }}>{savedMethod}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '10px', color: '#888888' }}>ACCOUNT NUMBER</span>
                <span style={{ fontSize: '11px', color: '#ffffff', fontWeight: 'bold' }}>{savedAccount}</span>
              </div>
            </div>

            <div>
              <label style={{ fontSize: '10px', color: '#888888', display: 'block', marginBottom: '6px' }}>
                AMOUNT (Max: ৳{availableBalance.toLocaleString()})
              </label>
              <input
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                style={{
                  width: '100%',
                  backgroundColor: '#111111',
                  border: '1px solid #222222',
                  color: '#ffffff',
                  padding: '10px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: '#ffffff',
                color: '#000000',
                border: 'none',
                padding: '10px',
                borderRadius: '20px',
                fontWeight: 'bold',
                fontSize: '11px',
                letterSpacing: '1px',
                marginTop: '4px',
                cursor: 'pointer'
              }}
            >
              {loading ? 'SUBMITTING...' : 'CONFIRM WITHDRAWAL'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
