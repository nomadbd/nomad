import React from 'react';
import { formatLuxurySku } from '@/utils/skuFormat';
import { VerifiedProductRecord } from './types';
import { extractSpecValue, formatUnitDate } from './verifyHelpers';

type PassportVerifyStatus = 'VERIFIED' | 'VERIFIED_ARCHIVED' | 'INVALID_REVOKED';

type VerifiedPassportCardRecord = VerifiedProductRecord & {
  size?: string | null;
  color?: string | null;
  unit_id?: string | null;
  unit_status?: string | null;
  sold_at?: string | null;
  verification_scope?: 'unit' | 'variant' | 'passport';
  passport_status?: PassportVerifyStatus;
  archived_at?: string | null;
  expires_at?: string | null;
};

interface VerifyPassportCardProps {
  loading: boolean;
  record: VerifiedPassportCardRecord | null;
  notFound: boolean;
  verifiedAt: string;
  resolvedSku: string;
  onOpenReport: () => void;
}

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const EASE_LUXURY = 'cubic-bezier(0.22, 1, 0.36, 1)';

const getUnitBadgeStyle = (status?: string | null) => {
  const normalized = (status || '').toLowerCase().trim();
  if (normalized === 'sold') return { text: 'Sold', color: '#a7c4b5' };
  if (normalized === 'reserved') return { text: 'Reserved', color: '#d6be8a' };
  if (normalized === 'active') return { text: 'Active', color: '#c8c3b8' };
  return { text: (status || 'Verified').toUpperCase(), color: '#d6d1c7' };
};

export const VerifyPassportCard: React.FC<VerifyPassportCardProps> = ({
  loading,
  record,
  notFound,
  verifiedAt,
  resolvedSku,
  onOpenReport,
}) => {
  const materialValue = extractSpecValue(record?.details, [
    'material',
    'fabric',
    'composition',
    'materials',
  ]);
  const originValue = extractSpecValue(record?.details, [
    'made_in',
    'made in',
    'origin',
    'atelier',
  ]);
  const careValue = extractSpecValue(record?.details, [
    'care',
    'care_instructions',
    'care instructions',
    'maintenance',
  ]);

  const isArchivedPassport =
    record?.passport_status === 'VERIFIED_ARCHIVED' ||
    String(record?.status || '').toLowerCase() === 'archived';
  const isUnitVerified = record?.verification_scope === 'unit' && Boolean(record?.unit_id);
  const unitBadge = getUnitBadgeStyle(record?.unit_status);
  const formattedSoldAt = formatUnitDate(record?.sold_at);
  const formattedArchivedAt = formatUnitDate(record?.archived_at);
  const formattedExpiresAt = formatUnitDate(record?.expires_at);

  const displayReference = formatLuxurySku(record?.sku || resolvedSku) || resolvedSku;
  const variantSummary = [record?.size, record?.color].filter(Boolean).join(' · ');

  const headerStatusLabel = isArchivedPassport
    ? 'Archived Record'
    : isUnitVerified
      ? `Verified · ${unitBadge.text}`
      : 'Digital Passport';

  const headerStatusColor = isArchivedPassport ? '#d6be8a' : '#cfc8ba';

  const revealKey = loading
    ? 'state-loading'
    : notFound || !record
      ? `state-not-found-${displayReference}`
      : `state-verified-${record.id}-${displayReference}`;

  return (
    <section
      style={{
        width: '100%',
        maxWidth: '540px',
        margin: '0 auto',
        padding: '14px 8px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '26px',
        fontFamily: SANS,
      }}
    >
      <style>{`
        @keyframes passportFadeUp {
          0% {
            opacity: 0;
            transform: translate3d(0, 12px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }

        .passport-reveal {
          animation: passportFadeUp 0.65s ${EASE_LUXURY} both;
          will-change: opacity, transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .passport-reveal {
            animation: none;
          }
        }
      `}</style>

      <header
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          paddingBottom: '18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px 16px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: 'clamp(22px, 6vw, 26px)',
              fontWeight: 500,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: '#f5f2ec',
              lineHeight: 1.15,
            }}
          >
            NOMAD
          </span>
          <span
            style={{
              fontSize: '11px',
              color: '#8f887d',
              letterSpacing: '0.08em',
              whiteSpace: 'nowrap',
            }}
          >
            Authenticity Registry
          </span>
        </div>

        {!loading && !notFound && record && (
          <div
            key={`badge-${record.id}`}
            className="passport-reveal"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '4px',
              marginLeft: 'auto',
              animationDuration: '0.5s',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 500,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: headerStatusColor,
              }}
            >
              {headerStatusLabel}
            </span>
            {verifiedAt && (
              <span style={{ fontSize: '11px', color: '#787268' }}>{verifiedAt}</span>
            )}
          </div>
        )}
      </header>

      <div key={revealKey} className="passport-reveal">
        {loading ? (
          <div
            style={{
              padding: '48px 12px',
              textAlign: 'center',
              fontFamily: SERIF,
              fontStyle: 'italic',
              fontSize: '16px',
              color: '#b5aea2',
            }}
          >
            Consulting the archive…
          </div>
        ) : notFound || !record ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px 0' }}>
            <span
              style={{
                fontSize: '11px',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: '#d89b94',
              }}
            >
              Record Not Found
            </span>
            <h1
              style={{
                margin: 0,
                fontFamily: SERIF,
                fontWeight: 500,
                fontSize: 'clamp(20px, 5vw, 24px)',
                color: '#f5f2ec',
                lineHeight: 1.35,
                overflowWrap: 'anywhere',
              }}
            >
              No official passport entry matched this code.
            </h1>
            <div style={{ fontSize: '13px', color: '#9c9589', overflowWrap: 'anywhere' }}>
              Reference:{' '}
              <span
                style={{
                  fontFamily: MONO,
                  color: '#e5e0d5',
                  letterSpacing: '0.1em',
                }}
              >
                {displayReference}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <h1
                style={{
                  margin: 0,
                  fontFamily: SERIF,
                  fontWeight: 500,
                  fontSize: 'clamp(22px, 5.5vw, 26px)',
                  color: '#f5f2ec',
                  lineHeight: 1.28,
                  overflowWrap: 'anywhere',
                }}
              >
                {record.name}
              </h1>
              {variantSummary && (
                <div
                  style={{
                    fontSize: '13px',
                    color: '#9c9589',
                    letterSpacing: '0.03em',
                    lineHeight: 1.45,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {variantSummary}
                </div>
              )}
            </div>

            <div
              style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: '#8f887d',
                }}
              >
                Reference
              </span>
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: 'clamp(13px, 3.8vw, 14px)',
                  fontWeight: 600,
                  color: '#f2efe9',
                  letterSpacing: '0.12em',
                  overflowWrap: 'anywhere',
                }}
              >
                {displayReference}
              </span>
            </div>

            {originValue && (
              <div
                style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    color: '#8f887d',
                  }}
                >
                  Origin
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    color: '#e5e0d5',
                    lineHeight: 1.5,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {originValue}
                </span>
              </div>
            )}

            {materialValue && (
              <div
                style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    color: '#8f887d',
                  }}
                >
                  Material
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    color: '#e5e0d5',
                    lineHeight: 1.65,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {materialValue}
                </span>
              </div>
            )}

            <div
              style={{
                borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                paddingTop: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: '#8f887d',
                }}
              >
                Care
              </span>
              <span
                style={{
                  fontSize: '14px',
                  color: '#d6d1c7',
                  lineHeight: 1.68,
                  overflowWrap: 'anywhere',
                }}
              >
                {careValue ||
                  'Specialist garment care recommended. Store on contoured support away from direct heat, humidity, and light.'}
              </span>
            </div>

            {isArchivedPassport && (
              <div
                style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    color: '#d6be8a',
                  }}
                >
                  Archive Record
                </span>
                <span style={{ fontSize: '13px', color: '#c7c1b6', lineHeight: 1.55 }}>
                  Authenticated under historical retention policy.
                </span>
                {formattedArchivedAt && (
                  <span style={{ fontSize: '12px', color: '#9c9589' }}>
                    Archived: {formattedArchivedAt}
                  </span>
                )}
                {formattedExpiresAt && (
                  <span style={{ fontSize: '12px', color: '#9c9589' }}>
                    Retention until: {formattedExpiresAt}
                  </span>
                )}
              </div>
            )}

            {isUnitVerified && record.unit_id && (
              <div
                style={{
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  paddingTop: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <span
                  style={{
                    fontSize: '10px',
                    letterSpacing: '0.18em',
                    textTransform: 'uppercase',
                    color: '#8f887d',
                  }}
                >
                  Unit Passport ID
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontSize: '12px',
                    color: unitBadge.color,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {record.unit_id}
                </span>
                {formattedSoldAt && (
                  <span style={{ fontSize: '12px', color: '#9c9589' }}>
                    Dispatch / Sold: {formattedSoldAt}
                  </span>
                )}
              </div>
            )}

            <div style={{ paddingTop: '8px' }}>
              <button
                type="button"
                onClick={onOpenReport}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '4px 0',
                  color: '#9c9589',
                  fontSize: '13px',
                  textDecoration: 'underline',
                  textUnderlineOffset: '4px',
                  cursor: 'pointer',
                }}
              >
                Report an issue
              </button>
            </div>
          </div>
        )}
      </div>

      <footer
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          paddingTop: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px 16px',
        }}
      >
        <a
          href="/"
          style={{
            fontSize: '13px',
            color: '#cfc8ba',
            textDecoration: 'none',
          }}
        >
          Official House
        </a>
        <span
          style={{
            fontSize: '10px',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#787268',
          }}
        >
          Archive Registry
        </span>
      </footer>
    </section>
  );
};
