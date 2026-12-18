import StoreLink from './StoreLink';
import EarningsCard from './EarningsCard';
import SalesAndOrdersCard from './SalesAndOrdersCard';
import StorefrontProductsCard from './StorefrontProductsCard';
import PartnerDashboardSkeleton from './PartnerDashboardSkeleton';
import { usePartnerDashboardData } from './usePartnerDashboardData';

interface PartnerDashboardProps {
  partnerData: any;
  profile: any;
  partnerState: any;
  isOwner?: boolean;
}

export default function PartnerDashboard({
  partnerData: initialPartnerData,
  profile,
  partnerState,
  isOwner = false
}: PartnerDashboardProps) {
  const {
    partnerData,
    partnerId,
    assignedProducts,
    loadingProducts,
    togglingId,
    refreshPartnerData,
    handleToggleVisibility,
  } = usePartnerDashboardData(initialPartnerData, profile, isOwner);

  if (!isOwner) {
    return null;
  }

  const partnerCommissionRate = Number(partnerData?.commission_rate ?? 0);
  const customerDiscountRate = Number(partnerData?.discount_percent ?? 0);
  const isDashboardLoading = Boolean(partnerState?.loading) || (!partnerData && !profile);

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '100%',
        margin: '0 auto',
        padding: '0',
        color: '#ffffff',
        fontFamily: "'Inter', sans-serif",
        boxSizing: 'border-box'
      }}
    >
      {isDashboardLoading ? (
        <PartnerDashboardSkeleton />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', width: '100%', boxSizing: 'border-box' }}>
          <StoreLink partnerData={partnerData} profile={profile} isPartnerActive={true} />

          <EarningsCard
            partnerId={partnerId}
            availableBalance={partnerData?.unpaid_balance ?? partnerData?.available_balance ?? partnerState?.available_balance ?? 0}
            pendingBalance={partnerData?.pending_balance ?? partnerState?.pending_balance ?? 0}
            totalEarned={partnerData?.total_earned ?? partnerState?.total_earned ?? 0}
            payoutDetails={partnerData?.payout_details}
            onSuccessRefresh={refreshPartnerData}
          />

          <SalesAndOrdersCard partnerId={partnerId} />

          <StorefrontProductsCard
            assignedProducts={assignedProducts}
            loadingProducts={loadingProducts}
            togglingId={togglingId}
            onToggleVisibility={handleToggleVisibility}
            partnerCommissionRate={partnerCommissionRate}
            customerDiscountRate={customerDiscountRate}
          />
        </div>
      )}
    </div>
  );
}
