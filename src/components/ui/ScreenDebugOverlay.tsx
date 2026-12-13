import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';

interface DebugIssue {
  source: string;
  message: string;
  detail?: string;
}

export default function ScreenDebugOverlay() {
  const [issues, setIssues] = useState<DebugIssue[]>([]);
  const [diagInfo, setDiagInfo] = useState<string>('');
  const [minimized, setMinimized] = useState<boolean>(false);

  const pushIssue = (source: string, message: string, detail?: string) => {
    setIssues((prev) => {
      const exists = prev.some(
        (item) => item.source === source && item.message === message
      );
      if (exists) return prev;
      return [...prev, { source, message, detail }];
    });
  };

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      pushIssue(
        'Window Error',
        event.message || 'Unknown runtime error',
        event.filename ? `${event.filename}:${event.lineno}` : undefined
      );
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason || 'Unhandled promise rejection');
      pushIssue('Promise Rejection', reason);
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    const runChecks = async () => {
      try {
        const {
          data: { user },
          error: authErr,
        } = await supabase.auth.getUser();

        if (authErr) {
          pushIssue('Auth', authErr.message);
        }

        if (!user) {
          setDiagInfo('Auth: No logged-in user');
          return;
        }

        const { data: prof, error: profErr } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (profErr) {
          pushIssue('profiles query', profErr.message, profErr.code);
        }

        const { data: partner, error: partnerErr } = await supabase
          .from('affiliate_partners')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (partnerErr) {
          pushIssue(
            'affiliate_partners query',
            partnerErr.message,
            partnerErr.code
          );
        }

        const roleVal = prof?.role ?? 'none';
        const destVal = prof?.destination ?? 'none';
        const partnerStatus = partner ? partner.status : 'NO_ROW';

        setDiagInfo(
          `uid:${user.id.slice(0, 8)} | role:${roleVal} | dest:${destVal} | partner:${partnerStatus}`
        );

        if (!partner) {
          pushIssue(
            'Root Cause',
            'affiliate_partners টেবিলে এই user_id এর কোনো row পাওয়া যায়নি বা RLS আটকেছে।'
          );
        } else if (partner.status !== 'active') {
          pushIssue(
            'Root Cause',
            `affiliate_partners.status হলো "${String(partner.status)}", কিন্তু কোড "active" আশা করছে।`
          );
        }
      } catch (e: any) {
        pushIssue('Diagnostic Check', e?.message || String(e));
      }
    };

    runChecks();

    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  if (issues.length === 0 && !diagInfo) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '12px',
        left: '12px',
        right: '12px',
        zIndex: 99999,
        backgroundColor: 'rgba(18, 18, 22, 0.96)',
        border: '1px solid #ef4444',
        borderRadius: '10px',
        padding: '10px 12px',
        color: '#ffffff',
        fontFamily: 'monospace, sans-serif',
        fontSize: '11px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.7)',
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
        <strong style={{ color: '#f87171', letterSpacing: '0.5px' }}>
          DEBUG ({issues.length})
        </strong>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            style={{
              background: '#27272a',
              color: '#fff',
              border: '1px solid #3f3f46',
              borderRadius: '6px',
              padding: '2px 8px',
              fontSize: '10px',
            }}
          >
            {minimized ? 'Show' : 'Hide'}
          </button>
          <button
            type="button"
            onClick={() => setIssues([])}
            style={{
              background: '#27272a',
              color: '#fff',
              border: '1px solid #3f3f46',
              borderRadius: '6px',
              padding: '2px 8px',
              fontSize: '10px',
            }}
          >
            Clear
          </button>
        </div>
      </div>

      {diagInfo && (
        <div
          style={{
            marginTop: '6px',
            color: '#93c5fd',
            wordBreak: 'break-word',
          }}
        >
          {diagInfo}
        </div>
      )}

      {!minimized &&
        issues.map((item, idx) => (
          <div
            key={idx}
            style={{
              marginTop: '8px',
              paddingTop: '8px',
              borderTop: '1px solid #27272a',
              wordBreak: 'break-word',
            }}
          >
            <div style={{ color: '#fca5a5', fontWeight: 'bold' }}>
              [{item.source}] {item.message}
            </div>
            {item.detail && (
              <div style={{ color: '#a1a1aa', marginTop: '2px' }}>
                {item.detail}
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
