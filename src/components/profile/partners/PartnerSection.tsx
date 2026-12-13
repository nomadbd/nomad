import AmbassadorDashboard from './PartnerDashboard';
import { usePartner } from './usePartner';

interface PartnerSectionProps {
  partnerData: any;
  profile: any;
}

export default function PartnerSection({
  partnerData,
  profile,
}: PartnerSectionProps) {
  const partnerState = useAmbassador(partnerData);

  return (
    <div style={{ marginTop: '10px' }}>
      <AmbassadorDashboard
        ambassadorData={partnerData}
        profile={profile}
        isOwner
        ambassadorState={partnerState}
      />
    </div>
  );
}
