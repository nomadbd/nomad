import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { Reminder, AdminRemindersProps } from './types';
import CreateReminderModal from './CreateReminderModal';
import ReminderItem from './ReminderItem';

const DURATION_STORAGE_KEY = 'admin_reminder_duration_seconds';

export default function AdminReminders({ searchQuery = '', isAddOpen = false, onCloseAdd }: AdminRemindersProps) {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [internalShowForm, setInternalShowForm] = useState(false);

  const [durationSeconds, setDurationSeconds] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(DURATION_STORAGE_KEY);
      const parsed = Number(saved);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 120) return parsed;
    } catch {
      // Ignore storage read errors
    }
    return 10;
  });
  const [savingDuration, setSavingDuration] = useState(false);
  const [durationSavedMsg, setDurationSavedMsg] = useState(false);

  const showForm = isAddOpen || internalShowForm;

  useEffect(() => {
    fetchReminders();
  }, []);

  const fetchReminders = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('reminders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reminders:', error.message);
      setReminders([]);
    } else if (data && data.length > 0) {
      const dbDuration = Number((data[0] as any).display_duration_seconds);
      if (!Number.isNaN(dbDuration) && dbDuration >= 1 && dbDuration <= 120) {
        setDurationSeconds(dbDuration);
        try {
          localStorage.setItem(DURATION_STORAGE_KEY, String(dbDuration));
        } catch {
          // Ignore storage write errors
        }
      }

      const enhancedReminders = await Promise.all(
        data.map(async (item) => {
          if (item.created_by) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('name, designation, avatar_url')
              .eq('id', item.created_by)
              .single();
            return {
              ...item,
              profiles: profileData || { name: 'Admin User', designation: item.category, avatar_url: null }
            };
          }
          return { ...item, profiles: { name: 'Admin User', designation: item.category, avatar_url: null } };
        })
      );
      setReminders(enhancedReminders);
    } else {
      setReminders([]);
    }
    setLoading(false);
  };

  const handleSaveDuration = async () => {
    const validSeconds = Math.min(120, Math.max(1, Math.round(Number(durationSeconds) || 10)));
    setDurationSeconds(validSeconds);
    setSavingDuration(true);
    setDurationSavedMsg(false);

    try {
      localStorage.setItem(DURATION_STORAGE_KEY, String(validSeconds));
    } catch {
      // Ignore storage write errors
    }

    const { data: { user } } = await supabase.auth.getUser();

    if (reminders.length > 0) {
      const { error } = await supabase
        .from('reminders')
        .update({
          display_duration_seconds: validSeconds,
          updated_at: new Date().toISOString(),
          updated_by: user?.id,
        })
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (error) {
        alert('Error saving duration: ' + error.message);
        setSavingDuration(false);
        return;
      }
    }

    setSavingDuration(false);
    setDurationSavedMsg(true);
    setTimeout(() => setDurationSavedMsg(false), 2500);
  };

  const handleCreate = async ({ content, reference, category, is_active }: { content: string; reference: string; category: string; is_active: boolean }) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('reminders')
      .insert([{
        content,
        reference,
        category,
        is_active,
        display_duration_seconds: durationSeconds,
        created_by: user?.id,
        updated_by: user?.id
      }]);

    if (!error) {
      fetchReminders();
      if (onCloseAdd) onCloseAdd();
      setInternalShowForm(false);
    } else {
      alert('Error creating reminder: ' + error.message);
    }
  };

  const handleUpdate = async (id: string, content: string, reference: string, category: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('reminders')
      .update({
        content,
        reference,
        category,
        updated_at: new Date().toISOString(),
        updated_by: user?.id
      })
      .eq('id', id);

    if (!error) {
      fetchReminders();
    } else {
      alert('Error updating reminder: ' + error.message);
    }
  };

  const handleDelete = async (id: string) => {
    const oldData = reminders.find(r => r.id === id);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('reminders').delete().eq('id', id);

    if (!error) {
      await supabase.from('audit_logs').insert({
        entity_type: 'reminders',
        action_type: 'DELETE_REMINDER',
        user_id: user?.id,
        changes: { old: oldData },
        metadata: { reminder_id: id, content: oldData?.content }
      });
      fetchReminders();
    } else {
      alert('Error deleting reminder: ' + error.message);
    }
  };

  const filteredReminders = reminders.filter((item) => {
    const query = searchQuery ? searchQuery.trim().toLowerCase() : '';
    if (!query) return true;
    const contentMatch = item.content && item.content.toLowerCase().includes(query);
    const referenceMatch = item.reference && item.reference.toLowerCase().includes(query);
    const categoryMatch = item.category && item.category.toLowerCase().includes(query);
    return contentMatch || referenceMatch || categoryMatch;
  });

  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        backgroundColor: 'transparent',
        padding: '8px 0',
        color: '#ffffff',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '12px 14px',
          marginBottom: '16px',
          backgroundColor: '#0a0a0a',
          border: '1px solid #1f1f1f',
          borderRadius: '6px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontSize: '11px', fontFamily: 'monospace', letterSpacing: '1px', color: '#e4e4e7', fontWeight: 700 }}>
            ENTRY REMINDER DURATION
          </span>
          <span style={{ fontSize: '11px', color: '#71717a' }}>
            Admin panel entry screen display time (1–120 seconds)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="number"
            min={1}
            max={120}
            value={durationSeconds}
            onChange={(e) => setDurationSeconds(Number(e.target.value))}
            style={{
              width: '72px',
              backgroundColor: '#030303',
              border: '1px solid #2e2e2e',
              borderRadius: '4px',
              color: '#ffffff',
              padding: '6px 8px',
              fontSize: '12px',
              fontFamily: 'monospace',
              textAlign: 'center',
              outline: 'none',
            }}
          />
          <span style={{ fontSize: '11px', fontFamily: 'monospace', color: '#888888' }}>SEC</span>
          <button
            type="button"
            onClick={handleSaveDuration}
            disabled={savingDuration}
            style={{
              backgroundColor: '#ffffff',
              color: '#030303',
              border: 'none',
              borderRadius: '4px',
              padding: '6px 14px',
              fontSize: '11px',
              fontFamily: 'monospace',
              fontWeight: 700,
              letterSpacing: '0.8px',
              cursor: savingDuration ? 'not-allowed' : 'pointer',
              opacity: savingDuration ? 0.6 : 1,
            }}
          >
            {savingDuration ? 'SAVING...' : durationSavedMsg ? 'SAVED ✓' : 'SAVE'}
          </button>
        </div>
      </div>

      <CreateReminderModal
        isOpen={showForm}
        onClose={() => {
          if (onCloseAdd) onCloseAdd();
          setInternalShowForm(false);
        }}
        onSave={handleCreate}
        reminders={reminders}
      />

      {loading ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#71717a', fontSize: '11px', fontFamily: 'monospace' }}>
          LOADING REMINDERS...
        </div>
      ) : filteredReminders.length === 0 ? (
        <div style={{ padding: '30px', textAlign: 'center', color: '#71717a', fontSize: '11px', fontFamily: 'monospace' }}>
          NO REMINDERS FOUND
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '600px', overflowY: 'auto', paddingRight: '4px' }}>
          {filteredReminders.map((item) => (
            <ReminderItem
              key={item.id}
              item={item}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
