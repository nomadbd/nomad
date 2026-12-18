import { useState } from 'react';
import WithdrawModal from './WithdrawModal';
import PayoutHistorySheet from './PayoutHistorySheet';

interface EarningsCardProps {
  partnerId: string;
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  payoutDetails?: string;
  onSuccessRefresh?: () => void;
}

export default function EarningsCard({
  partnerId,
  availableBalance = 0,
  pendingBalance = 0,
  totalEarned = 0,
  payoutDetails = '',
  onSuccessRefresh
}: EarningsCardProps) {
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showHistoryBottomSheet, setShowHistoryBottomSheet] = useState(false);
  const [isAnimatingOut, setIsAnimatingOut] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  let savedMethod = '';
  let savedAccount = '';

  if (payoutDetails && payoutDetails.trim() !== '') {
    if (payoutDetails.includes(':')) {
      const parts = payoutDetails.split(':');
      savedMethod = parts[0]?.trim() || '';
      savedAccount = parts[1]?.trim() || '';
    } else {
      savedAccount = payoutDetails.trim();
      savedMethod = 'Default';
    }
  }

  const hasPayoutDetails = Boolean(savedAccount);

  const openBottomSheet = () => {
    setIsAnimatingOut(false);
    setShowHistoryBottomSheet(true);
  };

  const closeBottomSheet = () => {
    setIsAnimatingOut(true);
    setTimeout(() => {
      setShowHistoryBottomSheet(false);
      setIsAnimatingOut(false);
    }, 240);
  };

  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: '#050505',
        border: '1px solid #1a1a1a',
        borderRadius: '16px',
        padding: '16px',
        color: '#ffffff',
        fontFamily: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif"
      }}
    >
      <style>{`
        @keyframes iosSlideUp {
          from { transform: translate3d(0, 100%, 0); }
          to { transform: translate3d(0, 0, 0); }
        }
        @keyframes iosSlideDown {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(0, 100%, 0); }
        }
        @keyframes iosFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes iosFadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
        @keyframes skeletonPulse {
          0% { opacity: 0.25; }
          50% { opacity: 0.6; }
          100% { opacity: 0.25; }
        }
        @keyframes toastBounceIn {
          0% { transform: translate3d(-50%, -30px, 0) scale(0.95); opacity: 0; }
          70% { transform: translate3d(-50%, 4px, 0) scale(1.02); opacity: 1; }
          100% { transform: translate3d(-50%, 0, 0) scale(1); opacity: 1; }
        }
        .apple-sheet-enter {
          animation: iosSlideUp 0.32s cubic-bezier(0.32, 0.72, 0, 1) forwards;
          will-change: transform;
        }
        .apple-sheet-exit {
          animation: iosSlideDown 0.24s cubic-bezier(0.32, 0.72, 0, 1) forwards;
          will-change: transform;
        }
        .apple-backdrop-enter {
          animation: iosFadeIn 0.25s ease-out forwards;
        }
        .apple-backdrop-exit {
          animation: iosFadeOut 0.24s ease-in forwards;
        }
        .skeleton-pulse {
          animation: skeletonPulse 1.4s infinite ease-in-out;
          background-color: #1e1e1e;
          border-radius: 6px;
        }
        .toast-animate {
          animation: toastBounceIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {toast && (
        <div
          className="toast-animate"
          style={{
            position: 'fixed',
            top: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10000,
            backgroundColor: '#0f0f11',
            border: `1px solid ${toast.type === 'success' ? 'rgba(52, 211, 153, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
            boxShadow: '0 12px 32px rgba(0, 0, 0, 0.8), 0 2px 6px rgba(0, 0, 0, 0.4)',
            borderRadius: '100px',
            padding: '10px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            maxWidth: '90vw',
            pointerEvents: 'none'
          }}
        >
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: toast.type === 'success' ? '#34d399' : '#ef4444',
              boxShadow: `0 0 10px ${toast.type === 'success' ? '#34d399' : '#ef4444'}`,
              flexShrink: 0
            }}
          />
          <span
            style={{
              fontSize: '12px',
              fontWeight: '600',
              color: '#ffffff',
              letterSpacing: '0.2px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {toast.message}
          </span>
        </div>
      )}

      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '18px',
          marginBottom: '14px',
          boxSizing: 'border-box'
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            fontSize: '11px',
            fontWeight: '700',
            color: '#888888',
            letterSpacing: '1.5px',
            textTransform: 'uppercase'
          }}
        >
          WALLET
        </span>

        <button
          type="button"
          onClick={openBottomSheet}
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            background: 'none',
            border: 'none',
            color: '#888888',
            fontSize: '11px',
            fontWeight: '700',
            letterSpacing: '1.5px',
            cursor: 'pointer',
            padding: 0,
            textTransform: 'uppercase'
          }}
        >
          HISTORY &rsaquo;
        </button>
      </div>

      <div
        style={{
          backgroundColor: '#0a0a0a',
          border: '1px solid #1a1a1a',
          borderRadius: '12px',
          padding: '14px',
          marginBottom: '10px',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        <div style={{ fontSize: '10px', color: '#888888', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '500', marginBottom: '8px' }}>
          AVAILABLE BALANCE
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '12px' }}>
          <span
            style={{
              fontSize: '22px',
              fontWeight: '700',
              color: '#ffffff',
              lineHeight: '1',
              whiteSpace: 'nowrap'
            }}
          >
            ৳{availableBalance.toLocaleString()}
          </span>

          <button
            type="button"
            onClick={() => setShowWithdrawModal(true)}
            disabled={availableBalance <= 0}
            style={{
              flexShrink: 0,
              backgroundColor: availableBalance > 0 ? '#ffffff' : '#1c1c1c',
              color: availableBalance > 0 ? '#000000' : '#555555',
              border: 'none',
              padding: '6px 14px',
              borderRadius: '20px',
              fontSize: '10px',
              fontWeight: 'bold',
              letterSpacing: '0.5px',
              cursor: availableBalance > 0 ? 'pointer' : 'not-allowed',
              whiteSpace: 'nowrap'
            }}
          >
            WITHDRAW
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ backgroundColor: '#0a0a0a', border: '1px solid #1a1a1a', padding: '12px', borderRadius: '10px' }}>
          <div style={{ fontSize: '10px', color: '#888888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>PENDING</div>
          <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#f59e0b', marginTop: '4px' }}>
            ৳{pendingBalance.toLocaleString()}
          </div>
        </div>
        <div style={{ backgroundColor: '#0a0a0a', border: '1px solid #1a1a1a', padding: '12px', borderRadius: '10px' }}>
          <div style={{ fontSize: '10px', color: '#888888', textTransform: 'uppercase', letterSpacing: '0.5px' }}>TOTAL EARNED</div>
          <div style={{ fontSize: '15px', fontWeight: 'bold', color: '#34d399', marginTop: '4px' }}>
            ৳{totalEarned.toLocaleString()}
          </div>
        </div>
      </div>

      {showWithdrawModal && (
        <WithdrawModal
          partnerId={partnerId}
          availableBalance={availableBalance}
          pendingBalance={pendingBalance}
          savedMethod={savedMethod}
          savedAccount={savedAccount}
          hasPayoutDetails={hasPayoutDetails}
          onClose={() => setShowWithdrawModal(false)}
          onToast={showToast}
          onSuccessRefresh={onSuccessRefresh}
        />
      )}

      {showHistoryBottomSheet && (
        <PayoutHistorySheet
          partnerId={partnerId}
          isAnimatingOut={isAnimatingOut}
          onClose={closeBottomSheet}
        />
      )}
    </div>
  );
}
