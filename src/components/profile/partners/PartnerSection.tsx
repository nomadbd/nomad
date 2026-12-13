import PartnerDashboard from '@/components/partners/PartnerDashboard';
import { usePartner } from '@/components/partners/usePartner';

interface PartnerSectionProps {
  partnerData: any;
  profile: any;
}

export default function PartnerSection({
  partnerData,
  profile,
}: PartnerSectionProps) {
  const partnerState = usePartner(partnerData);

  return (
    <div style={{ marginTop: '10px' }}>
      <PartnerDashboard
        partnerData={partnerData}
        profile={profile}
        isOwner
        partnerState={partnerState}
      />
    </div>
  );
}
