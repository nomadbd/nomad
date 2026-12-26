import React from 'react';
import { CloseIcon, HistoryIcon } from '@/components/icons';
import type { AdminProfileSummary } from './staffBottomSheet.types';

interface StaffAuditLogsViewProps {
  logs: any[];
  adminProfiles: Record<string, AdminProfileSummary>;
  loadingLogs: boolean;
  isPrimaryOwner: boolean;
  onBack: () => void;
}

export const StaffAuditLogsView: React.FC<StaffAuditLogsViewProps> = ({
  logs,
  adminProfiles,
  loadingLogs,
  isPrimaryOwner,
  onBack,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '22px 20px 36px 20px',
        boxSizing: 'border-box',
        gap: '18px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <HistoryIcon
            style={{ width: '16px', height: '16px', color: '#38bdf8' }}
          />
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: '#ffffff',
            }}
          >
            Activity & Audit Logs
          </span>
        </div>
        <button
          type="button"
          onClick={onBack}
          aria-label="Close audit logs"
          style={{
            backgroundColor: 'transparent',
            border: 'none',
            color: '#ffffff',
            width: '32px',
            height: '32px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <CloseIcon width={15} height={15} stroke="#ffffff" />
        </button>
      </div>

      {loadingLogs ? (
        <div
          style={{
            fontSize: '12px',
            color: '#71717a',
            padding: '24px 0',
          }}
        >
          Loading audit logs...
        </div>
      ) : logs.length === 0 ? (
        <div
          style={{
            fontSize: '12px',
            color: '#71717a',
            padding: '24px 0',
          }}
        >
          No audit history found.
        </div>
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            overflowY: 'auto',
            maxHeight: '58dvh',
          }}
        >
          {logs.map((log) => {
            const fetchedAdmin = adminProfiles[log.performed_by];
            const adminName =
              fetchedAdmin?.name || log.metadata?.admin_name || 'Admin User';
            const adminEmail =
              fetchedAdmin?.email || log.metadata?.admin_email || '';
            const rawAdminRole =
              fetchedAdmin?.role || log.metadata?.admin_role || 'ADMIN';
            const adminRole =
              !isPrimaryOwner && rawAdminRole === 'SUPER_ADMIN'
                ? 'ADMIN'
                : rawAdminRole;
            const adminDesignation =
              fetchedAdmin?.designation ||
              log.metadata?.admin_designation ||
              '';

            const changeItems: Array<{
              label: string;
              oldVal: string;
              newVal: string;
            }> = [];

            if (log.changes && typeof log.changes === 'object') {
              Object.entries(log.changes).forEach(
                ([key, val]: [string, any]) => {
                  if (!isPrimaryOwner && key.toLowerCase() === 'owner') {
                    return;
                  }
                  changeItems.push({
                    label: key,
                    oldVal: String(val.old ?? 'None'),
                    newVal: String(val.new ?? 'None'),
                  });
                }
              );
            } else if (log.field_name) {
              changeItems.push({
                label:
                  log.field_name.charAt(0).toUpperCase() +
                  log.field_name.slice(1),
                oldVal: String(log.old_value ?? 'None'),
                newVal: String(log.new_value ?? 'None'),
              });
            }

            return (
              <div
                key={log.id}
                style={{
                  backgroundColor: '#0c0c0f',
                  border: '1px solid #1c1c21',
                  borderRadius: '12px',
                  padding: '14px',
                  fontSize: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      color: '#38bdf8',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}
                  >
                    {log.action_type || 'UPDATE'}
                  </span>
                  <span style={{ color: '#71717a', fontSize: '11px' }}>
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '5px',
                  }}
                >
                  {changeItems.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        color: '#e4e4e7',
                        fontSize: '12px',
                        lineHeight: 1.45,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      <span style={{ color: '#a1a1aa' }}>{item.label}: </span>
                      <span style={{ color: '#ef4444' }}>
                        {item.oldVal.startsWith('http')
                          ? '[Previous Image]'
                          : item.oldVal}
                      </span>
                      <span style={{ color: '#71717a', margin: '0 6px' }}>
                        →
                      </span>
                      <span style={{ color: '#22c55e' }}>
                        {item.newVal.startsWith('http')
                          ? '[Image Updated]'
                          : item.newVal}
                      </span>
                    </div>
                  ))}
                </div>

                {log.reason && (
                  <div
                    style={{
                      color: '#d4d4d8',
                      fontSize: '12px',
                      lineHeight: 1.45,
                      overflowWrap: 'anywhere',
                      paddingTop: '4px',
                      borderTop: '1px solid #18181b',
                    }}
                  >
                    <span style={{ color: '#71717a' }}>Reason: </span>
                    {log.reason}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    color: '#a1a1aa',
                    fontSize: '11px',
                    overflowWrap: 'anywhere',
                    paddingTop: '6px',
                    borderTop: '1px solid #18181b',
                  }}
                >
                  <div>
                    <span style={{ color: '#71717a' }}>By: </span>
                    <strong style={{ color: '#ffffff', fontWeight: 600 }}>
                      {adminName}
                    </strong>
                    {(adminDesignation || adminRole) && (
                      <span style={{ color: '#a1a1aa' }}>
                        {' '}
                        (
                        {adminDesignation
                          ? `${adminDesignation} • ${adminRole}`
                          : adminRole}
                        )
                      </span>
                    )}
                  </div>
                  {adminEmail && (
                    <div style={{ color: '#71717a', fontSize: '11px' }}>
                      {adminEmail}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
