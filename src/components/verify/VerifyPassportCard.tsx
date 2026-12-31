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

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '430px',
        backgroundColor: '#151412',
        border: '1px solid #2b2824',
        borderRadius: '16px',
        padding: '28px 24px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        fontFamily: SANS,
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
      }}
    >
      <div
        style={{
          borderBottom: '1px solid #26231f',
          paddingBottom: '16px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span
            style={{
              fontFamily: SERIF,
              fontSize: '20px',
              fontWeight: 500,
              letterSpacing: '0.24em',
              textTransform: 'uppercase',
              color: '#f5f2ec',
              lineHeight: 1.15,
            }}
          >
            NOMAD
          </span>
          <span style={{ fontSize: '11px', color: '#8f887d', letterSpacing: '0.06em' }}>
            Authenticity Registry
          </span>
        </div>

        {!loading && !notFound && record && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '4px',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 500,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                color: headerStatusColor,
                whiteSpace: 'nowrap',
              }}
            >
              {headerStatusLabel}
            </span>
            {verifiedAt && (
              <span style={{ fontSize: '11px', color: '#787268' }}>{verifiedAt}</span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div
          style={{
            padding: '36px 12px',
            textAlign: 'center',
            fontFamily: SERIF,
            fontStyle: 'italic',
            fontSize: '15px',
            color: '#b5aea2',
          }}
        >
          Consulting the archive…
        </div>
      ) : notFound || !record ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '8px 0' }}>
          <span
            style={{
              fontSize: '11px',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#d89b94',
            }}
          >
            Record Not Found
          </span>
          <div style={{ fontFamily: SERIF, fontSize: '18px', color: '#f5f2ec', lineHeight: 1.35 }}>
            No official passport entry matched this code.
          </div>
          <div style={{ fontSize: '12px', color: '#9c9589' }}>
            Reference:{' '}
            <span style={{ fontFamily: MONO, color: '#e5e0d5', letterSpacing: '0.08em' }}>
              {displayReference}
            </span>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ fontFamily: SERIF, fontSize: '19px', color: '#f5f2ec', lineHeight: 1.3 }}>
              {record.name}
            </div>
            {variantSummary && (
              <div style={{ fontSize: '12px', color: '#9c9589' }}>{variantSummary}</div>
            )}
          </div>

          <div
            style={{
              borderTop: '1px solid #221f1c',
              paddingTop: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span
              style={{
                fontSize: '10px',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: '#8f887d',
              }}
            >
              Reference
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontSize: '13px',
                fontWeight: 600,
                color: '#f2efe9',
                letterSpacing: '0.12em',
              }}
            >
              {displayReference}
            </span>
          </div>

          {originValue && (
            <div
              style={{
                borderTop: '1px solid #221f1c',
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#8f887d',
                }}
              >
                Origin
              </span>
              <span style={{ fontSize: '13px', color: '#e5e0d5' }}>{originValue}</span>
            </div>
          )}

          {materialValue && (
            <div
              style={{
                borderTop: '1px solid #221f1c',
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#8f887d',
                }}
              >
                Material
              </span>
              <span style={{ fontSize: '13px', color: '#e5e0d5', lineHeight: 1.55 }}>
                {materialValue}
              </span>
            </div>
          )}

          <div
            style={{
              borderTop: '1px solid #221f1c',
              paddingTop: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <span
              style={{
                fontSize: '10px',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
                color: '#8f887d',
              }}
            >
              Care
            </span>
            <span style={{ fontSize: '13px', color: '#d6d1c7', lineHeight: 1.6 }}>
              {careValue ||
                'Specialist garment care recommended. Store on contoured support away from direct heat, humidity, and light.'}
            </span>
          </div>

          {isArchivedPassport && (
            <div
              style={{
                borderTop: '1px solid #221f1c',
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#d6be8a',
                }}
              >
                Archive Record
              </span>
              <span style={{ fontSize: '12px', color: '#c7c1b6', lineHeight: 1.5 }}>
                Authenticated under historical retention policy.
              </span>
              {formattedArchivedAt && (
                <span style={{ fontSize: '11px', color: '#9c9589' }}>
                  Archived: {formattedArchivedAt}
                </span>
              )}
              {formattedExpiresAt && (
                <span style={{ fontSize: '11px', color: '#9c9589' }}>
                  Retention until: {formattedExpiresAt}
                </span>
              )}
            </div>
          )}

          {isUnitVerified && record.unit_id && (
            <div
              style={{
                borderTop: '1px solid #221f1c',
                paddingTop: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#8f887d',
                }}
              >
                Unit Passport ID
              </span>
              <span
                style={{
                  fontFamily: MONO,
                  fontSize: '11px',
                  color: unitBadge.color,
                  wordBreak: 'break-all',
                }}
              >
                {record.unit_id}
              </span>
              {formattedSoldAt && (
                <span style={{ fontSize: '11px', color: '#9c9589' }}>
                  Dispatch / Sold: {formattedSoldAt}
                </span>
              )}
            </div>
          )}

          <div style={{ paddingTop: '6px', textAlign: 'center' }}>
            <button
              type="button"
              onClick={onOpenReport}
              style={{
                background: 'none',
                border: 'none',
                padding: '4px 0',
                color: '#9c9589',
                fontSize: '12px',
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

      <div
        style={{
          borderTop: '1px solid #26231f',
          paddingTop: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <a
          href="/"
          style={{
            fontSize: '12px',
            color: '#cfc8ba',
            textDecoration: 'none',
          }}
        >
          Official House
        </a>
        <span
          style={{
            fontSize: '10px',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: '#787268',
          }}
        >
          Archive Registry
        </span>
      </div>
    </div>
  );
};
