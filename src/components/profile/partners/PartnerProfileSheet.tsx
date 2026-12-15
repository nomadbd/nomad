import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '@/supabaseClient';

interface PartnerProfileSheetProps {
  isOpen: boolean;
  onClose: () => void;
  profile: any;
  partnerData?: any;
  avatarUrl: string | null;
  getInitials: (name?: string, email?: string) => string;
}

export default function PartnerProfileSheet({
  isOpen,
  onClose,
  profile,
  partnerData,
  avatarUrl,
  getInitials,
}: PartnerProfileSheetProps) {
  const [partnerStats, setPartnerStats] = useState({ totalSold: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    fetchSummaryData();

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, profile?.id, partnerData?.id]);

  const fetchSummaryData = async () => {
    if (!profile?.id && !partnerData?.id) return;

    try {
      const targetIds = Array.from(
        new Set([partnerData?.id, partnerData?.user_id, profile?.id].filter(Boolean))
      );

      if (targetIds.length === 0) return;

      const { data: partnerOrders, error } = await supabase
        .from('orders')
        .select(`
          id,
          status,
          order_items (
            quantity
          )
        `)
        .in('partner_id', targetIds);

      if (error) throw error;

      if (partnerOrders) {
        let totalSold = 0;
        partnerOrders.forEach((ord: any) => {
          if (Array.isArray(ord.order_items)) {
            totalSold += ord.order_items.reduce(
              (acc: number, item: any) => acc + (Number(item.quantity) || 1),
              0
            );
          }
        });
        setPartnerStats({ totalSold });
      }
    } catch (err) {
      console.error('Error fetching partner stats:', err);
    }
  };

  if (!isOpen || !mounted || typeof document === 'undefined') return null;

  const displayName =
    partnerData?.display_name?.trim() ||
    profile?.name?.trim() ||
    profile?.full_name?.trim() ||
    'User Profile';

  const displayEmail = partnerData?.email || profile?.email || 'N/A';

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : 'N/A';

  const partnerSince = partnerData?.registered_at || partnerData?.created_at
    ? new Date(partnerData.registered_at || partnerData.created_at).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : memberSince;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        backgroundColor: 'rgba(0, 0, 0, 0.82)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        zIndex: 2147483000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        padding: 0,
        margin: 0,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: '#0F0F0F',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px',
          border: '1px solid #222222',
          borderBottom: 'none',
          padding: '18px 24px calc(28px + env(safe-area-inset-bottom, 0px)) 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          maxHeight: '85dvh',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: 'contain',
          boxSizing: 'border-box',
          boxShadow: '0 -12px 40px rgba(0, 0, 0, 0.75)',
        }}
      >
        <div
          style={{
            width: '32px',
            height: '4px',
            backgroundColor: '#27272A',
            borderRadius: '2px',
            margin: '0 auto',
            flexShrink: 0,
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#18181B',
              border: '1px solid #27272A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '15px',
              fontWeight: '600',
              color: '#EEEEEE',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Avatar"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              getInitials(displayName, displayEmail)
            )}
          </div>

          <div style={{ overflow: 'hidden' }}>
            <h3
              style={{
                margin: 0,
                fontSize: '16px',
                fontWeight: '600',
                color: '#FFFFFF',
                wordBreak: 'break-word',
              }}
            >
              {displayName}
            </h3>
            <span
              style={{
                fontSize: '12px',
                color: '#71717A',
                display: 'block',
                marginTop: '2px',
              }}
            >
              Affiliate Partner
            </span>
          </div>
        </div>

        <div style={{ height: '1px', backgroundColor: '#18181B', width: '100%', flexShrink: 0 }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <span
              style={{
                fontSize: '11px',
                color: '#71717A',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Email Address
            </span>
            <p
              style={{
                margin: '3px 0 0 0',
                fontSize: '14px',
                color: '#DDDDDD',
                fontFamily: 'monospace',
                wordBreak: 'break-all',
              }}
            >
              {displayEmail}
            </p>
          </div>

          <div>
            <span
              style={{
                fontSize: '11px',
                color: '#71717A',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Partner Since
            </span>
            <p style={{ margin: '3px 0 0 0', fontSize: '14px', color: '#DDDDDD' }}>
              {partnerSince}
            </p>
          </div>

          <div>
            <span
              style={{
                fontSize: '11px',
                color: '#71717A',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Total Products Sold
            </span>
            <p
              style={{
                margin: '3px 0 0 0',
                fontSize: '14px',
                color: '#DDDDDD',
                fontWeight: '500',
              }}
            >
              {partnerStats.totalSold}{' '}
              {partnerStats.totalSold === 1 ? 'item' : 'items'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: '6px',
            width: '100%',
            padding: '11px',
            backgroundColor: '#18181B',
            border: '1px solid #27272A',
            borderRadius: '10px',
            color: '#EEEEEE',
            fontWeight: '500',
            fontSize: '13px',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          Close
        </button>
      </div>
    </div>,
    document.body
  );
}
