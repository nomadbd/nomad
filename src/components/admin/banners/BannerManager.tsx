import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import { BannerPostModal } from './BannerPostModal';
import { BannerListItem, BannerRecord } from './BannerListItem';

interface BannerManagerProps {
  isAddOpen?: boolean;
  onCloseAdd?: () => void;
  onLogActivity?: (payload: {
    action: 'deleted';
    entity: 'banner';
    record: BannerRecord;
  }) => Promise<void> | void;
}

export const BannerManager: React.FC<BannerManagerProps> = ({
  isAddOpen = false,
  onCloseAdd = () => {},
  onLogActivity,
}) => {
  const [banners, setBanners] = useState<BannerRecord[]>([]);
  const [editingBanner, setEditingBanner] = useState<BannerRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('banners')
      .select('*')
      .order('sort_order', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (!error && data) {
      setBanners(data as BannerRecord[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const handleCloseModal = () => {
    setEditingBanner(null);
    onCloseAdd();
  };

  const handleDeleted = async (item: BannerRecord) => {
    if (onLogActivity) {
      await onLogActivity({
        action: 'deleted',
        entity: 'banner',
        record: item,
      });
    }
  };

  const isModalOpen = isAddOpen || Boolean(editingBanner);

  return (
    <div
      style={{
        padding: '14px 12px',
        color: '#f4f4f5',
        backgroundColor: '#09090b',
        minHeight: '100vh',
        fontFamily: 'inherit',
      }}
    >
      <div style={{ maxWidth: '580px', margin: '0 auto' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            marginBottom: '12px',
          }}
        >
          <span
            style={{
              fontSize: '11px',
              letterSpacing: '0.04em',
              color: '#a1a1aa',
              backgroundColor: '#111114',
              border: '1px solid #222229',
              padding: '4px 10px',
              borderRadius: '999px',
            }}
          >
            {banners.length} posts
          </span>
        </div>

        <BannerPostModal
          isOpen={isModalOpen}
          editingItem={editingBanner}
          onClose={handleCloseModal}
          onSaved={fetchBanners}
        />

        {loading ? (
          <p style={{ color: '#71717a', fontSize: '13px', textAlign: 'center', margin: '18px 0' }}>
            Loading...
          </p>
        ) : banners.length === 0 ? (
          <div
            style={{
              backgroundColor: '#0e0e12',
              border: '1px solid #1f1f25',
              borderRadius: '14px',
              padding: '22px 14px',
              textAlign: 'center',
              fontSize: '12px',
              color: '#71717a',
            }}
          >
            No posts yet. Tap + in header to create one.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '10px' }}>
            {banners.map((item) => (
              <BannerListItem
                key={item.id}
                item={item}
                onChanged={fetchBanners}
                onEdit={(target) => setEditingBanner(target)}
                onDeleted={handleDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BannerManager;
