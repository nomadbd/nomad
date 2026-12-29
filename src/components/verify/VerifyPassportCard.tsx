import React from 'react';
import { VerifiedProductRecord } from './types';
import { extractSpecValue, formatUnitDate } from './verifyHelpers';

type PassportVerifyStatus = 'VERIFIED' | 'VERIFIED_ARCHIVED' | 'INVALID_REVOKED';

type VerifiedPassportCardRecord = VerifiedProductRecord & {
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

const getUnitBadgeStyle = (status?: string | null) => {
  const normalized = (status || '').toLowerCase().trim();
  if (normalized === 'sold') {
    return { text: 'SOLD', color: '#6ee7b7' };
  }
  if (normalized === 'reserved') {
    return { text: 'RESERVED', color: '#fbbf24' };
  }
  if (normalized === 'active') {
    return { text: 'ACTIVE', color: '#93c5fd' };
  }
  return { text: (status || 'VERIFIED').toUpperCase(), color: '#d4d4d8' };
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

  const headerStatusLabel = isArchivedPassport
    ? 'VERIFIED · ARCHIVED'
    : isUnitVerified
      ? `VERIFIED · ${unitBadge.text}`
      : 'CATALOG MATCH';

  const headerStatusColor = isArchivedPassport ? '#fbbf24' : '#6ee7b7';

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '420px',
        backgroundColor: '#111114',
        border: '1px solid #27272a',
        borderRadius: '14px',
        padding: '22px 20px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <div
        style={{
          borderBottom: '1px solid #27272a',
          paddingBottom: '12px',
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <span
          style={{
            fontSize: '17px',
            fontWeight: 800,
            letterSpacing: '2.8px',
            textTransform: 'uppercase',
            color: '#ffffff',
            lineHeight: 1.2,
          }}
        >
          NOMAD
        </span>

        {!loading && !notFound && record && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '3px',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '2.4px',
                textTransform: 'uppercase',
                color: headerStatusColor,
                whiteSpace: 'nowrap',
                lineHeight: 1.2,
              }}
            >
              {headerStatusLabel}
            </span>
            {verifiedAt && (
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 500,
                  color: '#71717a',
                  letterSpacing: '0.3px',
                  whiteSpace: 'nowrap',
                }}
              >
                {verifiedAt}
              </span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div
          style={{
            padding: '30px 12px',
            textAlign: 'center',
            fontSize: '12px',
            fontFamily: 'monospace',
            color: '#a1a1aa',
          }}
        >
          CONSULTING ARCHIVE...
        </div>
      ) : notFound || !record ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '1.2px',
              textTransform: 'uppercase',
              color: '#f87171',
            }}
          >
            RECORD NOT FOUND
          </span>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#ffffff' }}>
            No official passport entry matched this code
          </div>
          <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
            Reference:{' '}
            <span
              style={{
                fontFamily: 'monospace',
                color: '#e4e4e7',
                whiteSpace: 'nowrap',
              }}
            >
              {resolvedSku}
            </span>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                color: '#a1a1aa',
                letterSpacing: '1.1px',
                textTransform: 'uppercase',
              }}
            >
              REFERENCE
            </span>
            <span
              style={{
                fontSize: '12px',
                fontFamily: 'monospace',
                fontWeight: 700,
                color: '#f4f4f5',
                whiteSpace: 'nowrap',
                overflowX: 'auto',
              }}
            >
              {record.sku || resolvedSku}
            </span>
          </div>

          {isArchivedPassport && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '11px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#fbbf24',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                ARCHIVE RECORD
              </span>
              <span style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.5 }}>
                Authenticated under historical retention policy.
              </span>
              {formattedArchivedAt && (
                <span style={{ fontSize: '11px', color: '#a1a1aa' }}>
                  Archived: {formattedArchivedAt}
                </span>
              )}
              {formattedExpiresAt && (
                <span style={{ fontSize: '11px', color: '#a1a1aa' }}>
                  Retention Until: {formattedExpiresAt}
                </span>
              )}
            </div>
          )}

          {isUnitVerified && record.unit_id && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '11px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                UNIT PASSPORT ID
              </span>
              <span
                style={{
                  fontSize: '11px',
                  fontFamily: 'monospace',
                  color: unitBadge.color,
                  wordBreak: 'break-all',
                }}
              >
                {record.unit_id}
              </span>
              {formattedSoldAt && (
                <span style={{ fontSize: '11px', color: '#a1a1aa', marginTop: '2px' }}>
                  Dispatch / Sold: {formattedSoldAt}
                </span>
              )}
            </div>
          )}

          {originValue && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '11px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                ORIGIN
              </span>
              <span style={{ fontSize: '13px', color: '#e4e4e7' }}>
                {originValue}
              </span>
            </div>
          )}

          {materialValue && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
                borderTop: '1px solid #1f1f23',
                paddingTop: '11px',
              }}
            >
              <span
                style={{
                  fontSize: '10px',
                  fontFamily: 'monospace',
                  color: '#a1a1aa',
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                }}
              >
                MATERIAL
              </span>
              <span style={{ fontSize: '13px', color: '#e4e4e7', lineHeight: 1.5 }}>
                {materialValue}
              </span>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
              borderTop: '1px solid #1f1f23',
              paddingTop: '11px',
            }}
          >
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'monospace',
                color: '#a1a1aa',
                letterSpacing: '1.1px',
                textTransform: 'uppercase',
              }}
            >
              CARE
            </span>
            <span style={{ fontSize: '12px', color: '#d4d4d8', lineHeight: 1.55 }}>
              {careValue ||
                'Specialist garment care recommended. Store on contoured support away from direct heat, humidity, and harsh light.'}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            style={{
              width: '100%',
              marginTop: '4px',
              padding: '11px 14px',
              borderRadius: '8px',
              border: '1px solid #3f3f46',
              backgroundColor: '#18181b',
              color: '#f4f4f5',
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '1.4px',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            REPORT ISSUE
          </button>
        </div>
      )}

      <div
        style={{
          borderTop: '1px solid #27272a',
          paddingTop: '12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <a
          href="/"
          style={{
            fontSize: '12px',
            color: '#b8b8b8',
            textDecoration: 'none',
          }}
        >
          Official House
        </a>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
          ARCHIVE REGISTRY
        </span>
      </div>
    </div>
  );
};
