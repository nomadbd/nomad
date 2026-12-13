import React from 'react';
import PartnerDashboard from './PartnerDashboard';
import { usePartner } from './usePartner';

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
