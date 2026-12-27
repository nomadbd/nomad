import React from 'react';
import type { EnrichedAuditEntry } from './types';
import { formatAbsoluteDateTime } from './reportHelpers';

interface ReportHistoryStripProps {
  entries: EnrichedAuditEntry[];
  loading: boolean;
}

export const ReportHistoryStrip: React.FC<ReportHistoryStripProps> = ({
  entries,
  loading,
}) => (
  <div
    style={{
      border: '1px solid #27272a',
      borderRadius: '12px',
      backgroundColor: '#09090b',
      padding: '12px',
      display: 'flex',
      gap: '10px',
      overflowX: 'auto',
      flexDirection: 'row',
    }}
  >
    {loading ? (
      <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#71717a' }}>
        LOADING HISTORY...
      </div>
    ) : entries.length === 0 ? (
      <div style={{ fontSize: '12px', color: '#71717a' }}>
        No audit entries recorded yet.
      </div>
    ) : (
      entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            flexShrink: 0,
            width: '250px',
            border: '1px solid #27272a',
            borderRadius: '10px',
            backgroundColor: '#111114',
            padding: '11px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {entry.actor_avatar_url ? (
              <img
                src={entry.actor_avatar_url}
                alt={entry.actor_name || 'Admin'}
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '999px',
                  objectFit: 'cover',
                  border: '1px solid #3f3f46',
                }}
              />
            ) : (
              <div
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '999px',
                  backgroundColor: '#18181b',
                  border: '1px solid #3f3f46',
                  color: '#e4e4e7',
                  fontSize: '11px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {(entry.actor_name || 'A').slice(0, 1).toUpperCase()}
              </div>
            )}

            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {entry.actor_name || 'Admin'}
              </div>
              <div style={{ fontSize: '10px', color: '#71717a' }}>
                {entry.actor_designation || 'Staff'}
              </div>
            </div>
          </div>

          <div
            style={{
              fontSize: '10px',
              fontFamily: 'monospace',
              fontWeight: 700,
              color: '#e4e4e7',
            }}
          >
            {entry.action === 'SEEN' ? 'OPENED REPORT' : entry.action.replace(/_/g, ' ')}
            {entry.from_status && entry.to_status && entry.action !== 'SEEN'
              ? ` · ${entry.from_status} → ${entry.to_status}`
              : ''}
          </div>

          {entry.note && (
            <div
              style={{
                fontSize: '12px',
                color: '#d4d4d8',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap',
              }}
            >
              {entry.note}
            </div>
          )}

          <div style={{ fontSize: '10px', fontFamily: 'monospace', color: '#71717a' }}>
            {formatAbsoluteDateTime(entry.created_at)}
          </div>
        </div>
      ))
    )}
  </div>
);
