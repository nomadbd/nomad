import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';

interface Reminder {
  content: string;
  reference?: string;
  category?: string;
}

interface ReminderLoadingProps {
  label?: string;
  position?: 'top' | 'center' | 'bottom';
  category?: string;
}

export const ReminderLoading: React.FC<ReminderLoadingProps> = ({
  position = 'center',
  category,
}) => {
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    const fetchRandomReminder = async () => {
      try {
        const { data, error } = await supabase
          .from('reminders')
          .select('content, reference, category')
          .eq('is_active', true);

        if (!isMounted || error || !data || data.length === 0) {
          return;
        }

        const normalizedCategory = category ? category.trim().toLowerCase() : '';
        const matchingPool = normalizedCategory
          ? data.filter(
              (item) =>
                typeof item.category === 'string' &&
                item.category.trim().toLowerCase() === normalizedCategory
            )
          : [];

        const pool = matchingPool.length > 0 ? matchingPool : data;
        const randomIndex = Math.floor(Math.random() * pool.length);
        setReminder(pool[randomIndex]);
      } catch (err) {
        console.error('Error loading ethical reminder:', err);
      }
    };

    fetchRandomReminder();

    const fadeOutTimer = setTimeout(() => {
      if (isMounted) {
        setIsFadingOut(true);
      }
    }, 9400);

    return () => {
      isMounted = false;
      clearTimeout(fadeOutTimer);
    };
  }, [category]);

  const getJustifyContent = () => {
    if (position === 'top') return 'flex-start';
    if (position === 'bottom') return 'flex-end';
    return 'center';
  };

  const cleanContent = reminder?.content
    ? reminder.content.replace(/^["“”'‘’\s]+|["“”'‘’\s]+$/g, '')
    : '';

  return (
    <div
      style={{
        backgroundColor: '#0c0c0e',
        color: '#f1f5f9',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        zIndex: 99999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: getJustifyContent(),
        padding: '40px 32px',
        boxSizing: 'border-box',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {reminder && (
        <div
          className={isFadingOut ? 'animate-fade-out' : 'animate-fade-in'}
          style={{
            maxWidth: '480px',
            width: '100%',
            position: 'relative',
            padding: '20px 0',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            margin: '0 auto',
          }}
        >
          <div
            style={{
              fontSize: '64px',
              color: '#64748b',
              fontFamily: 'Georgia, serif',
              lineHeight: '0.5',
              marginBottom: '12px',
              userSelect: 'none',
              pointerEvents: 'none',
              alignSelf: 'flex-start',
            }}
          >
            “
          </div>

          <p
            style={{
              fontSize: '18px',
              lineHeight: '1.8',
              color: '#f8fafc',
              margin: '0 0 20px 0',
              fontWeight: 600,
              letterSpacing: '0.3px',
              textAlign: 'left',
              width: '100%',
            }}
          >
            {cleanContent}
          </p>

          <div
            style={{
              fontSize: '64px',
              color: '#64748b',
              fontFamily: 'Georgia, serif',
              lineHeight: '0.5',
              marginTop: '4px',
              marginBottom: '20px',
              userSelect: 'none',
              pointerEvents: 'none',
              alignSelf: 'flex-end',
            }}
          >
            ”
          </div>

          {reminder.reference && (
            <div
              style={{
                fontSize: '12px',
                color: '#94a3b8',
                letterSpacing: '0.8px',
                fontWeight: 700,
                textTransform: 'uppercase',
                textAlign: 'right',
                width: '100%',
              }}
            >
              {reminder.reference}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReminderLoading;
