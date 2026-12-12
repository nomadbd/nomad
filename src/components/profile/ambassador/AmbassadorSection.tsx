import AmbassadorDashboard from '@/components/ambassador/dashboard/AmbassadorDashboard';
import { useAmbassador } from '@/components/ambassador/dashboard/useAmbassador';

interface AmbassadorSectionProps {
  ambassadorData: any;
  profile: any;
}

export default function AmbassadorSection({
  ambassadorData,
  profile,
}: AmbassadorSectionProps) {
  const ambassadorState = useAmbassador(ambassadorData);

  return (
    <div style={{ marginTop: '10px' }}>
      <AmbassadorDashboard
        ambassadorData={ambassadorData}
        profile={profile}
        isOwner
        ambassadorState={ambassadorState}
      />
    </div>
  );
}
