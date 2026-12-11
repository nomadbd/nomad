import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/supabaseClient';
import {
  AUDIT_LOGS_TABLE,
  BANNERS_TABLE,
  DEFAULT_BANNER_SLOT,
  DELETE_BANNER_ACTION,
} from '@/components/admin/banners/bannerConstants';
import { BannerRecord } from '@/components/admin/banners/bannerTypes';
import { BannerPostModal } from '@/components/admin/banners/BannerPostModal';
import { BannerListItem } from '@/components/admin/banners/BannerListItem';
import { BannerErrorBoundary } from '@/components/admin/banners/BannerErrorBoundary';

interface BannerManagerProps {
  isAddOpen?: boolean;
  onCloseAdd?: () => void;
}

const BannerManagerContent: React.FC<BannerManagerProps> = ({
  isAddOpen = false,
  onCloseAdd = () => {},
}) => {
  const [banners, setBanners] = useState<BannerRecord[]>([]);
  const [editingBanner, setEditingBanner] = useState<BannerRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchBanners = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from(BANNERS_TABLE)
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

  const handleLogDeletedBanner = async (item: BannerRecord) => {
    const { data: userData } = await supabase.auth.getUser();
    const actorId = userData?.user?.id ?? null;

    const summaryText = [
      item.title ? `Title: ${item.title}` : '',
      item.article_body || item.subtitle
        ? `Text: ${item.article_body || item.subtitle}`
        : '',
      item.slot_key ? `Slot: ${item.slot_key}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    await supabase.from(AUDIT_LOGS_TABLE).insert([
      {
        action_type: DELETE_BANNER_ACTION,
        entity_type: BANNERS_TABLE,
        performed_by: actorId,
        user_id: actorId,
        field_name: 'banner',
        old_value: summaryText || item.id,
        new_value: null,
        metadata: {
          id: item.id,
          title: item.title,
          content: item.article_body || item.subtitle || null,
          slot_key: item.slot_key || DEFAULT_BANNER_SLOT,
          image_url: item.image_url || null,
          video_url: item.video_url || null,
          link_url: item.link_url || null,
          cta_text: item.cta_text || null,
        },
        changes: {
          deleted: {
            old: {
              id: item.id,
              title: item.title,
              content: item.article_body || item.subtitle || null,
            },
            new: null,
          },
        },
      },
    ]);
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
                onDeleted={handleLogDeletedBanner}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const BannerManager: React.FC<BannerManagerProps> = (props) => {
  return (
    <BannerErrorBoundary>
      <BannerManagerContent {...props} />
    </BannerErrorBoundary>
  );
};

export default BannerManager;
