import React from 'react';
import { PartnerProfile } from './PartnerCard';

interface PartnerCardMetricsProps {
  partner: PartnerProfile;
  onOpenProducts: (partner: PartnerProfile) => void;
  onOpenSalesBreakdown?: (partner: PartnerProfile) => void;
  onOpenPayouts?: (partner: PartnerProfile) => void;
}

export const PartnerCardMetrics: React.FC<PartnerCardMetricsProps> = ({
  partner,
  onOpenProducts,
  onOpenSalesBreakdown,
  onOpenPayouts,
}) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '8px',
      }}
    >
      <div
        onClick={() => onOpenSalesBreakdown?.(partner)}
        style={{
          backgroundColor: '#121215',
          border: '1px solid #1f1f23',
          padding: '10px 12px',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            fontSize: '8px',
            color: '#71717a',
            fontFamily: 'monospace',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
          }}
        >
          TOTAL SALES
        </div>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 'bold',
            color: '#ffffff',
            marginTop: '4px',
            fontFamily: 'monospace',
          }}
        >
          ৳{(partner.total_sales || 0).toLocaleString()}
        </div>
      </div>

      <div
        onClick={() => onOpenSalesBreakdown?.(partner)}
        style={{
          backgroundColor: '#121215',
          border: '1px solid #1f1f23',
          padding: '10px 12px',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            fontSize: '8px',
            color: '#71717a',
            fontFamily: 'monospace',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
          }}
        >
          EARNINGS
        </div>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 'bold',
            color: '#22c55e',
            marginTop: '4px',
            fontFamily: 'monospace',
          }}
        >
          ৳{(partner.total_earned || 0).toLocaleString()}
          {partner.commission_rate ? (
            <span
              style={{
                fontSize: '9px',
                color: '#71717a',
                fontWeight: 'normal',
                marginLeft: '4px',
              }}
            >
              ({partner.commission_rate}%)
            </span>
          ) : null}
        </div>
      </div>

      <div
        onClick={() => onOpenPayouts?.(partner)}
        style={{
          backgroundColor: '#121215',
          border: '1px solid #1f1f23',
          padding: '10px 12px',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            fontSize: '8px',
            color: '#71717a',
            fontFamily: 'monospace',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
          }}
        >
          UNPAID BAL
        </div>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 'bold',
            color: '#eab308',
            marginTop: '4px',
            fontFamily: 'monospace',
          }}
        >
          ৳{(partner.unpaid_balance || 0).toLocaleString()}
        </div>
      </div>

      <div
        onClick={() => onOpenProducts(partner)}
        style={{
          backgroundColor: '#121215',
          border: '1px solid #1f1f23',
          padding: '10px 12px',
          borderRadius: '8px',
          cursor: 'pointer',
        }}
      >
        <div
          style={{
            fontSize: '8px',
            color: '#71717a',
            fontFamily: 'monospace',
            letterSpacing: '0.8px',
            textTransform: 'uppercase',
          }}
        >
          PRODUCTS
        </div>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 'bold',
            color: '#ffffff',
            marginTop: '4px',
            fontFamily: 'monospace',
          }}
        >
          {partner.assigned_products_count || 0}{' '}
          <span
            style={{
              fontSize: '9px',
              color: '#71717a',
              fontWeight: 'normal',
            }}
          >
            items
          </span>
        </div>
      </div>
    </div>
  );
};
