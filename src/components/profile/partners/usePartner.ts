import { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';

export function usePartner(partnerData: any) {
  const [slug, setSlug] = useState(partnerData?.assigned_slug || '');
  const [isEditingSlug, setIsEditingSlug] = useState(!partnerData?.assigned_slug);
  const [slugMsg, setSlugMsg] = useState({ type: '', text: '' });
  const [savingSlug, setSavingSlug] = useState(false);

  const [unpaidBalance, setUnpaidBalance] = useState(partnerData?.unpaid_balance || 0);
  const [totalEarned, setTotalEarned] = useState(partnerData?.total_earned || 0);

  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutDetails, setPayoutDetails] = useState('');
  const [payoutMsg, setPayoutMsg] = useState({ type: '', text: '' });
  const [submittingPayout, setSubmittingPayout] = useState(false);
  const [payoutRequests, setPayoutRequests] = useState<any[]>([]);

  const [assignedProducts, setAssignedProducts] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (partnerData?.id) {
      fetchDashboardDetails();
    }
  }, [partnerData?.id]);

  const logPartnerAction = async (actionType: string, changes: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from('audit_logs').insert({
        entity_type: 'affiliate_partner',
        action_type: actionType,
        user_id: user?.id || null,
        changes: changes,
        metadata: { partner_id: partnerData?.id },
        created_at: new Date().toISOString(),
      });
    } catch (auditErr) {
      console.error('Audit log failed for partner action:', auditErr);
    }
  };

  const fetchDashboardDetails = async () => {
    try {
      setLoadingData(true);

      const { data: partner } = await supabase
        .from('affiliate_partners')
        .select('unpaid_balance, total_earned, assigned_slug')
        .eq('id', partnerData.id)
        .single();

      if (partner) {
        setUnpaidBalance(partner.unpaid_balance || 0);
        setTotalEarned(partner.total_earned || 0);
        if (partner.assigned_slug) {
          setSlug(partner.assigned_slug);
          setIsEditingSlug(false);
        }
      }

      const { data: payouts } = await supabase
        .from('payout_requests')
        .select('*')
        .eq('partner_id', partnerData.id)
        .order('created_at', { ascending: false });

      if (payouts) setPayoutRequests(payouts);

      const { data: products } = await supabase
        .from('affiliate_partner_products')
        .select('product_id, products(*)')
        .eq('partner_id', partnerData.id);

      if (products) {
        setAssignedProducts(products.map((p: any) => p.products).filter(Boolean));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSaveSlug = async () => {
    const formattedSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    if (!formattedSlug) {
      setSlugMsg({ type: 'error', text: 'Please enter a valid slug' });
      return;
    }

    try {
      setSavingSlug(true);
      setSlugMsg({ type: '', text: '' });

      const { data: existing } = await supabase
        .from('affiliate_partners')
        .select('id')
        .eq('assigned_slug', formattedSlug)
        .neq('id', partnerData.id)
        .maybeSingle();

      if (existing) {
        setSlugMsg({ type: 'error', text: 'This URL slug is already taken.' });
        return;
      }

      const oldSlug = partnerData?.assigned_slug;

      const { error } = await supabase
        .from('affiliate_partners')
        .update({ assigned_slug: formattedSlug })
        .eq('id', partnerData.id);

      if (error) throw error;

      await logPartnerAction('UPDATE_PARTNER_SLUG', {
        assigned_slug: { old: oldSlug, new: formattedSlug }
      });

      setSlug(formattedSlug);
      setIsEditingSlug(false);
      setSlugMsg({ type: 'success', text: 'Custom link updated successfully!' });
    } catch (err: any) {
      setSlugMsg({ type: 'error', text: err.message || 'Failed to update link' });
    } finally {
      setSavingSlug(false);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(payoutAmount);

    if (isNaN(amountNum) || amountNum <= 0) {
      setPayoutMsg({ type: 'error', text: 'Enter a valid amount.' });
      return;
    }

    if (amountNum > unpaidBalance) {
      setPayoutMsg({ type: 'error', text: 'Amount exceeds available unpaid balance.' });
      return;
    }

    if (!payoutDetails.trim()) {
      setPayoutMsg({ type: 'error', text: 'Please provide payment details (e.g. bKash number).' });
      return;
    }

    try {
      setSubmittingPayout(true);
      setPayoutMsg({ type: '', text: '' });

      const { data, error } = await supabase
        .from('payout_requests')
        .insert([
          {
            partner_id: partnerData.id,
            amount: amountNum,
            payout_details: payoutDetails.trim(),
            status: 'PENDING'
          }
        ])
        .select()
        .single();

      if (error) throw error;

      await logPartnerAction('REQUEST_PAYOUT', {
        amount: amountNum,
        payout_details: payoutDetails.trim(),
        status: 'PENDING'
      });

      setPayoutRequests([data, ...payoutRequests]);
      setPayoutAmount('');
      setPayoutDetails('');
      setPayoutMsg({ type: 'success', text: 'Payout request submitted successfully!' });
    } catch (err: any) {
      setPayoutMsg({ type: 'error', text: err.message || 'Failed to submit request.' });
    } finally {
      setSubmittingPayout(false);
    }
  };

  return {
    slug,
    setSlug,
    isEditingSlug,
    setIsEditingSlug,
    slugMsg,
    savingSlug,
    unpaidBalance,
    totalEarned,
    payoutAmount,
    setPayoutAmount,
    payoutDetails,
    setPayoutDetails,
    payoutMsg,
    submittingPayout,
    payoutRequests,
    assignedProducts,
    loadingData,
    handleSaveSlug,
    handleRequestPayout
  };
}
