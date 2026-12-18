import type { CustomerStats } from './useCustomerProfileStats';

interface CustomerProfileDetailsProps {
  profile: any;
  memberSince: string;
  customerStats: CustomerStats;
}

export default function CustomerProfileDetails({
  profile,
  memberSince,
  customerStats,
}: CustomerProfileDetailsProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <span
          style={{
            fontSize: '11px',
            color: '#71717A',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Email Address
        </span>
        <p
          style={{
            margin: '3px 0 0 0',
            fontSize: '14px',
            color: '#DDDDDD',
            fontFamily: 'monospace',
          }}
        >
          {profile?.email || 'N/A'}
        </p>
      </div>

      <div>
        <span
          style={{
            fontSize: '11px',
            color: '#71717A',
            textTransform: 'uppercase',
            letterSpacing: '0.8px',
          }}
        >
          Member Since
        </span>
        <p style={{ margin: '3px 0 0 0', fontSize: '14px', color: '#DDDDDD' }}>
          {memberSince}
        </p>
      </div>

      <div>
        <span
          style={{
            fontSize: '11px',
            color: '#71717A',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Purchases
        </span>
        <p style={{ margin: '3px 0 0 0', fontSize: '14px', color: '#DDDDDD' }}>
          {customerStats.totalOrders}{' '}
          {customerStats.totalOrders === 1 ? 'order' : 'orders'} (
          {customerStats.totalItems}{' '}
          {customerStats.totalItems === 1 ? 'product' : 'products'})
        </p>
      </div>

      <div>
        <span
          style={{
            fontSize: '11px',
            color: '#71717A',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Last Delivery Area
        </span>
        <p style={{ margin: '3px 0 0 0', fontSize: '14px', color: '#DDDDDD' }}>
          {customerStats.lastArea}
        </p>
      </div>
    </div>
  );
}
