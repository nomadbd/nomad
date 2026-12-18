import { CSSProperties } from 'react';

export default function PartnerDashboardSkeleton() {
  const shimmerStyle: CSSProperties = {
    backgroundColor: '#2A2A2E',
    backgroundImage:
      'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0) 100%)',
    backgroundSize: '200% 100%',
    animation: 'fbPartnerShimmer 1.35s ease-in-out infinite',
  };

  const sectionCardStyle: CSSProperties = {
    backgroundColor: '#09090B',
    border: '1px solid #18181B',
    borderRadius: '16px',
    padding: '18px',
    boxSizing: 'border-box',
  };

  const innerBoxStyle: CSSProperties = {
    backgroundColor: '#0E0E11',
    border: '1px solid #1C1C21',
    borderRadius: '12px',
    padding: '14px',
    boxSizing: 'border-box',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', boxSizing: 'border-box' }}>
      <style>{`
        @keyframes fbPartnerShimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>

      <div style={{ padding: '4px 2px', boxSizing: 'border-box' }}>
        <div style={{ ...shimmerStyle, width: '148px', height: '10px', borderRadius: '4px', marginBottom: '12px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...shimmerStyle, width: '168px', height: '13px', borderRadius: '4px', marginBottom: '6px' }} />
            <div style={{ ...shimmerStyle, width: '132px', height: '18px', borderRadius: '4px' }} />
          </div>
          <div style={{ ...shimmerStyle, width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0 }} />
        </div>
      </div>

      <div style={sectionCardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ ...shimmerStyle, width: '64px', height: '10px', borderRadius: '4px' }} />
          <div style={{ ...shimmerStyle, width: '72px', height: '10px', borderRadius: '4px' }} />
        </div>

        <div style={{ ...innerBoxStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ ...shimmerStyle, width: '124px', height: '10px', borderRadius: '4px', marginBottom: '10px' }} />
            <div style={{ ...shimmerStyle, width: '56px', height: '24px', borderRadius: '6px' }} />
          </div>
          <div style={{ ...shimmerStyle, width: '104px', height: '38px', borderRadius: '10px', flexShrink: 0 }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          <div style={innerBoxStyle}>
            <div style={{ ...shimmerStyle, width: '66px', height: '10px', borderRadius: '4px', marginBottom: '10px' }} />
            <div style={{ ...shimmerStyle, width: '42px', height: '20px', borderRadius: '5px' }} />
          </div>
          <div style={innerBoxStyle}>
            <div style={{ ...shimmerStyle, width: '96px', height: '10px', borderRadius: '4px', marginBottom: '10px' }} />
            <div style={{ ...shimmerStyle, width: '42px', height: '20px', borderRadius: '5px' }} />
          </div>
        </div>
      </div>

      <div style={sectionCardStyle}>
        <div style={{ ...shimmerStyle, width: '62px', height: '10px', borderRadius: '4px', marginBottom: '14px' }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          {[1, 2, 3, 4].map((box) => (
            <div key={box} style={innerBoxStyle}>
              <div style={{ ...shimmerStyle, width: '68px', height: '10px', borderRadius: '4px', marginBottom: '10px' }} />
              <div style={{ ...shimmerStyle, width: '28px', height: '22px', borderRadius: '5px' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
