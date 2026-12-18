import React, { useState, useEffect } from 'react';
import { CloseIcon, MessageIcon, EmailIcon, CartIcon, HistoryIcon } from '@/components/icons';
import { PartnerProfile } from './PartnerCard';
import { supabase } from '@/supabaseClient';
import { ActivityLogs } from './ActivityLogs';
import { logAuditActivity } from '@/utils/auditLogger';
import ConfirmModal from '@/components/ui/ConfirmModal';

interface PartnerBottomSheetProps {
  partner: PartnerProfile;
  onClose: () => void;
  onSendMessage: (partner: PartnerProfile) => void;
  onOpenEmail: (email: string) => void;
  onOpenProducts: (partner: PartnerProfile) => void;
  onOpenPayouts: () => void;
  onToggleStatus: (partner: PartnerProfile) => void;
  onUpdateSuccess?: () => void;
}

export const PartnerBottomSheet: React.FC<PartnerBottomSheetProps> = ({
  partner,
  onClose,
  onSendMessage,
  onOpenEmail,
  onOpenProducts,
  onOpenPayouts,
  onToggleStatus,
  onUpdateSuccess,
}) => {
  const targetDbId = partner.ambassador_id || partner.partner_id || partner.id;
  const isPendingReview = String(partner.status || '').toUpperCase() === 'PENDING_REVIEW';
  const isActive = typeof partner.is_active === 'boolean'
    ? partner.is_active
    : partner.status?.toUpperCase() === 'ACTIVE';

  const isBlocked = !isActive;

  const [currentView, setCurrentView] = useState<'main' | 'activity_logs'>('main');

  const [displayCommission, setDisplayCommission] = useState<number>(partner.commission_rate ?? 0);
  const [displayDiscount, setDisplayDiscount] = useState<number>(partner.discount_percent ?? 0);

  const [commissionRate, setCommissionRate] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);
  const [reviewAction, setReviewAction] = useState<'restore' | 'approve_delete' | null>(null);
  const [rateFeedback, setRateFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const hasChanges = commissionRate !== '' || discountPercent !== '';

  useEffect(() => {
    setCurrentView('main');
    setDisplayCommission(partner.commission_rate ?? 0);
    setDisplayDiscount(partner.discount_percent ?? 0);
    setCommissionRate('');
    setDiscountPercent('');
    setRateFeedback(null);
    setStatusFeedback(null);
    setReviewAction(null);
  }, [partner]);

  const getInitials = (name: string) => {
    if (!name) return 'PA';
    const parts = name.trim().split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  };

  const handleSaveRates = async () => {
    setRateFeedback(null);

    const commNum = Number(commissionRate);
    const discNum = Number(discountPercent);

    if (commissionRate !== '' && (Number.isNaN(commNum) || commNum < 0 || commNum > 100)) {
      setRateFeedback({ text: 'Commission must be between 0% and 100%.', type: 'error' });
      return;
    }

    if (discountPercent !== '' && (Number.isNaN(discNum) || discNum < 0 || discNum > 100)) {
      setRateFeedback({ text: 'Customer discount must be between 0% and 100%.', type: 'error' });
      return;
    }

    const isCommChanged = commissionRate !== '' && commNum !== displayCommission;
    const isDiscChanged = discountPercent !== '' && discNum !== displayDiscount;

    if (!isCommChanged && !isDiscChanged) {
      setRateFeedback({ text: 'No changes detected in rates.', type: 'error' });
      return;
    }

    setIsSaving(true);

    const finalCommission = isCommChanged ? commNum : displayCommission;
    const finalDiscount = isDiscChanged ? discNum : displayDiscount;

    try {
      const { error } = await supabase
        .from('affiliate_partners')
        .update({
          commission_rate: finalCommission,
          discount_percent: finalDiscount,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetDbId);

      if (error) throw error;

      let fieldName = 'Commission & Discount';
      let oldValue = `${displayCommission}% Commission / ${displayDiscount}% Discount`;
      let newValue = `${finalCommission}% Commission / ${finalDiscount}% Discount`;

      if (isCommChanged && !isDiscChanged) {
        fieldName = 'Commission Rate';
        oldValue = `${displayCommission}%`;
        newValue = `${finalCommission}%`;
      } else if (!isCommChanged && isDiscChanged) {
        fieldName = 'Customer Discount';
        oldValue = `${displayDiscount}%`;
        newValue = `${finalDiscount}%`;
      }

      await logAuditActivity({
        entityType: 'partner',
        entityId: targetDbId,
        actionType: 'RATE_UPDATE',
        fieldName,
        oldValue,
        newValue,
        reason: 'Updated rate configuration from bottom sheet',
      });

      setDisplayCommission(finalCommission);
      setDisplayDiscount(finalDiscount);
      setCommissionRate('');
      setDiscountPercent('');

      setRateFeedback({ text: 'Rates updated successfully.', type: 'success' });

      if (onUpdateSuccess) {
        onUpdateSuccess();
      }
    } catch (err: any) {
      console.error('Error updating rates:', err.message);
      setRateFeedback({ text: err.message || 'Failed to update rates.', type: 'error' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    setStatusFeedback(null);
    setIsSaving(true);

    const nextIsActive = !isActive;

    try {
      const { error } = await supabase
        .from('affiliate_partners')
        .update({
          is_active: nextIsActive,
          updated_at: new Date().toISOString(),
        })
        .eq('id', targetDbId);

      if (error) throw error;

      await logAuditActivity({
        entityType: 'partner',
        entityId: targetDbId,
        actionType: 'STATUS_CHANGE',
        fieldName: 'is_active',
        oldValue: isActive ? 'ACTIVE' : 'INACTIVE',
        newValue: nextIsActive ? 'ACTIVE' : 'INACTIVE',
        reason: nextIsActive ? 'Account Reactivated' : 'Account Deactivated',
      });

      setStatusFeedback({
        text: `Account ${nextIsActive ? 'activated' : 'deactivated'} successfully.`,
        type: 'success',
      });

      if (onToggleStatus) {
        onToggleStatus({
          ...partner,
          is_active: nextIsActive,
          status: nextIsActive ? 'ACTIVE' : 'INACTIVE',
        });
      }
      if (onUpdateSuccess) {
        onUpdateSuccess();
      }
    } catch (err: any) {
      console.error('Error toggling status:', err.message);
      setStatusFeedback({ text: err.message || 'Failed to update status.', type: 'error' });
    } finally {
      setIsSaving(false);
      setShowConfirmModal(false);
    }
  };

  const handleResolveDeletion = async () => {
    if (!reviewAction) return;
    setStatusFeedback(null);
    setIsSaving(true);

    try {
      const { error } = await supabase.rpc('admin_resolve_partner_deletion', {
        target_partner_id: targetDbId,
        decision: reviewAction,
      });

      if (error) throw error;

      await logAuditActivity({
        entityType: 'partner',
        entityId: targetDbId,
        actionType: reviewAction === 'restore' ? 'DELETION_REJECTED' : 'DELETION_APPROVED',
        fieldName: 'status',
        oldValue: 'PENDING_REVIEW',
        newValue: reviewAction === 'restore' ? 'ACTIVE' : 'DELETED',
        reason:
          reviewAction === 'restore'
            ? 'Admin rejected deletion request and restored partner access'
            : 'Admin approved deletion request and anonymized personal data',
      });

      if (onUpdateSuccess) {
        onUpdateSuccess();
      }

      if (reviewAction === 'restore') {
        setStatusFeedback({
          text: 'Partner access restored successfully.',
          type: 'success',
        });
        onToggleStatus({
          ...partner,
          is_active: true,
          status: 'ACTIVE',
        });
      } else {
        onClose();
      }
    } catch (err: any) {
      console.error('Error resolving deletion request:', err.message);
      setStatusFeedback({ text: err.message || 'Failed to resolve request.', type: 'error' });
    } finally {
      setIsSaving(false);
      setReviewAction(null);
    }
  };

  return (
    <>
      <ConfirmModal
        isOpen={showConfirmModal}
        title={isBlocked ? 'Activate Partner Account' : 'Deactivate Partner Account'}
        message={`Are you sure you want to ${isBlocked ? 'activate' : 'deactivate'} ${partner.name}'s account?`}
        confirmText={isBlocked ? 'Yes, Activate' : 'Yes, Deactivate'}
        cancelText="Cancel"
        variant={isBlocked ? 'success' : 'danger'}
        isLoading={isSaving}
        onConfirm={handleToggleStatus}
        onCancel={() => setShowConfirmModal(false)}
      />

      <ConfirmModal
        isOpen={reviewAction !== null}
        title={
          reviewAction === 'restore'
            ? 'Restore Partner Access'
            : 'Approve Account Deletion'
        }
        message={
          reviewAction === 'restore'
            ? `Are you sure you want to reject the deletion request and restore access for ${partner.name}?`
            : `Are you sure you want to approve deletion for ${partner.name}? Login and personal details will be removed while financial records remain.`
        }
        confirmText={reviewAction === 'restore' ? 'Yes, Restore' : 'Yes, Approve Deletion'}
        cancelText="Cancel"
        variant={reviewAction === 'restore' ? 'success' : 'danger'}
        isLoading={isSaving}
        onConfirm={handleResolveDeletion}
        onCancel={() => setReviewAction(null)}
      />

      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(6px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingTop: '80px',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: '100%',
            maxWidth: '500px',
            backgroundColor: '#09090b',
            borderTop: '1px solid #27272a',
            borderRadius: '20px 20px 0 0',
            padding: currentView === 'activity_logs' ? '0' : '24px 20px 28px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxHeight: 'calc(100dvh - 80px)',
            minHeight: currentView === 'activity_logs' ? '450px' : 'auto',
            overflowY: 'auto',
            boxSizing: 'border-box',
          }}
        >
          {currentView === 'activity_logs' ? (
            <ActivityLogs
              partnerId={targetDbId}
              ambassadorId={targetDbId}
              onBack={() => setCurrentView('main')}
            />
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                  {partner.avatar_url ? (
                    <img
                      src={partner.avatar_url}
                      alt={partner.name}
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '1px solid #3f3f46',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        backgroundColor: '#18181b',
                        border: '1px solid #3f3f46',
                        color: '#f4f4f5',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        letterSpacing: '0.5px',
                      }}
                    >
                      {getInitials(partner.name)}
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: '700',
                        color: '#ffffff',
                        lineHeight: '1.3',
                        wordBreak: 'break-word',
                      }}
                    >
                      {partner.name}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                        marginTop: '3px',
                        wordBreak: 'break-all',
                      }}
                    >
                      {partner.email}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  style={{
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    color: '#d4d4d8',
                    borderRadius: '50%',
                    width: '32px',
                    height: '32px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <CloseIcon style={{ width: '14px', height: '14px' }} />
                </button>
              </div>

              {isPendingReview && (
                <div
                  style={{
                    backgroundColor: 'rgba(251, 191, 36, 0.08)',
                    border: '1px solid rgba(251, 191, 36, 0.35)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#fbbf24',
                      fontFamily: 'monospace',
                      letterSpacing: '0.8px',
                    }}
                  >
                    PENDING DELETION REVIEW
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: '#d4d4d8',
                      lineHeight: 1.4,
                    }}
                  >
                    Access is currently revoked. Restore access to cancel the request, or approve deletion to anonymize personal data while keeping financial records.
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setStatusFeedback(null);
                        setReviewAction('restore');
                      }}
                      style={{
                        backgroundColor: 'rgba(34, 197, 94, 0.14)',
                        border: '1px solid rgba(34, 197, 94, 0.4)',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        color: '#4ade80',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Restore Access
                    </button>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setStatusFeedback(null);
                        setReviewAction('approve_delete');
                      }}
                      style={{
                        backgroundColor: 'rgba(239, 68, 68, 0.14)',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        color: '#f87171',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Approve Deletion
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => onSendMessage(partner)}
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <MessageIcon style={{ width: '18px', height: '18px', color: '#ffffff' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#ffffff' }}>Send Message</div>
                      <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '2px' }}>
                        Chat directly with partner
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenEmail(partner.email)}
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <EmailIcon style={{ width: '18px', height: '18px', color: '#ffffff' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#ffffff' }}>Send Email</div>
                      <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '2px' }}>
                        Open default email client
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenProducts(partner)}
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <CartIcon style={{ width: '18px', height: '18px', color: '#ffffff' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#ffffff' }}>Manage Products</div>
                      <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '2px' }}>
                        {partner.assigned_products_count || 0} products currently assigned
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenPayouts}
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <HistoryIcon style={{ width: '18px', height: '18px', color: '#ffffff' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#ffffff' }}>Payout Requests & History</div>
                      <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '2px' }}>
                        View all payouts for this partner
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentView('activity_logs')}
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    color: '#ffffff',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <HistoryIcon style={{ width: '18px', height: '18px', color: '#38bdf8' }} />
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', color: '#ffffff' }}>Activity & Audit Logs</div>
                      <div style={{ fontSize: '11px', color: '#a1a1aa', fontFamily: 'monospace', marginTop: '2px' }}>
                        View all audit logs and admin changes
                      </div>
                    </div>
                  </div>
                </button>

                <div
                  style={{
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '26px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#d4d4d8', fontFamily: 'monospace', letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                      CONFIGURE RATES
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveRates}
                      disabled={isSaving || !hasChanges}
                      style={{
                        backgroundColor: '#ffffff',
                        color: '#000000',
                        border: 'none',
                        borderRadius: '20px',
                        padding: '4px 14px',
                        fontSize: '11px',
                        fontWeight: '700',
                        fontFamily: 'monospace',
                        cursor: isSaving ? 'not-allowed' : 'pointer',
                        letterSpacing: '0.5px',
                        boxShadow: '0 2px 8px rgba(255, 255, 255, 0.2)',
                        opacity: hasChanges ? 1 : 0,
                        visibility: hasChanges ? 'visible' : 'hidden',
                        transition: 'opacity 0.2s ease, visibility 0.2s ease',
                        pointerEvents: hasChanges ? 'auto' : 'none',
                      }}
                    >
                      {isSaving ? 'SAVING...' : 'SAVE'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '10px', color: '#a1a1aa', fontFamily: 'monospace', marginBottom: '6px', textTransform: 'uppercase' }}>
                        COMMISSION (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={commissionRate}
                        onChange={(e) => {
                          setCommissionRate(e.target.value);
                          if (rateFeedback) setRateFeedback(null);
                        }}
                        placeholder={String(displayCommission)}
                        style={{
                          width: '100%',
                          backgroundColor: '#09090b',
                          border: '1px solid #3f3f46',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          color: '#22c55e',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          fontFamily: 'monospace',
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '10px', color: '#a1a1aa', fontFamily: 'monospace', marginBottom: '6px', textTransform: 'uppercase' }}>
                        CUST. DISCOUNT (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={discountPercent}
                        onChange={(e) => {
                          setDiscountPercent(e.target.value);
                          if (rateFeedback) setRateFeedback(null);
                        }}
                        placeholder={String(displayDiscount)}
                        style={{
                          width: '100%',
                          backgroundColor: '#09090b',
                          border: '1px solid #3f3f46',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          color: '#3b82f6',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          fontFamily: 'monospace',
                          outline: 'none',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>
                  </div>

                  {rateFeedback && (
                    <div
                      style={{
                        fontSize: '11px',
                        fontFamily: 'monospace',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        backgroundColor:
                          rateFeedback.type === 'error'
                            ? 'rgba(239, 68, 68, 0.12)'
                            : 'rgba(34, 197, 94, 0.12)',
                        border: `1px solid ${
                          rateFeedback.type === 'error'
                            ? 'rgba(239, 68, 68, 0.35)'
                            : 'rgba(34, 197, 94, 0.35)'
                        }`,
                        color: rateFeedback.type === 'error' ? '#f87171' : '#4ade80',
                      }}
                    >
                      {rateFeedback.text}
                    </div>
                  )}
                </div>

                {!isPendingReview && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFeedback(null);
                      setShowConfirmModal(true);
                    }}
                    disabled={isSaving}
                    style={{
                      backgroundColor: '#121215',
                      border: `1px solid ${isBlocked ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                      borderRadius: '12px',
                      padding: '14px 16px',
                      color: isBlocked ? '#22c55e' : '#ef4444',
                      fontSize: '13px',
                      fontWeight: '600',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: isSaving ? 'not-allowed' : 'pointer',
                      textAlign: 'center',
                      opacity: isSaving ? 0.6 : 1,
                    }}
                  >
                    {isBlocked ? 'Activate Partner Account' : 'Deactivate Partner Account'}
                  </button>
                )}

                {statusFeedback && (
                  <div
                    style={{
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor:
                        statusFeedback.type === 'error'
                          ? 'rgba(239, 68, 68, 0.12)'
                          : 'rgba(34, 197, 94, 0.12)',
                      border: `1px solid ${
                        statusFeedback.type === 'error'
                          ? 'rgba(239, 68, 68, 0.35)'
                          : 'rgba(34, 197, 94, 0.35)'
                      }`,
                      color: statusFeedback.type === 'error' ? '#f87171' : '#4ade80',
                    }}
                  >
                    {statusFeedback.text}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};
