import React, { useEffect, useState } from 'react';
import { supabase } from '@/supabaseClient';
import { IssueCategory, ReportSheetProps, SubmittedReportReceipt } from './types';
import { validateReportInput } from './reportHelpers';
import { ReportSheetHeader } from './ReportSheetHeader';
import { ReportFormView } from './ReportFormView';
import { ReportReceiptView } from './ReportReceiptView';

const FORM_ID = 'nomad-report-form';

export const ReportSheet: React.FC<ReportSheetProps> = ({
  isOpen,
  productId,
  sku,
  verifyUrl,
  onClose,
}) => {
  const [issueCategory, setIssueCategory] = useState<IssueCategory>('COUNTERFEIT');
  const [customIssueType, setCustomIssueType] = useState<string>('');
  const [reporterName, setReporterName] = useState<string>('');
  const [reporterEmail, setReporterEmail] = useState<string>('');
  const [details, setDetails] = useState<string>('');
  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [receipt, setReceipt] = useState<SubmittedReportReceipt | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setReceipt(null);
    setDetailsExpanded(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setDetailsExpanded(false);
    setFormError('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const result = validateReportInput({
      reporterName,
      reporterEmail,
      issueCategory,
      customIssueType,
      details,
    });

    if (!result.valid) {
      setDetailsExpanded(Boolean(result.expandDetails));
      setFormError(result.error || 'Please review your submission before sending.');
      return;
    }

    const rpcCategory = issueCategory === 'CUSTOM' ? 'GENERAL' : issueCategory;

    setSubmitting(true);
    setFormError('');

    try {
      const { data, error } = await supabase.rpc('submit_authenticity_report', {
        p_product_id: productId,
        p_sku: sku,
        p_verify_url: verifyUrl,
        p_issue_category: rpcCategory,
        p_reporter_name: result.normalizedName,
        p_reporter_email: result.normalizedEmail,
        p_details: result.normalizedDetails,
        p_custom_issue_type:
          issueCategory === 'CUSTOM' ? result.normalizedCustomType : null,
      });

      if (error) throw error;

      const row = Array.isArray(data) ? data[0] : data;
      setReceipt({
        reference_code: row?.reference_code || 'RPT-PENDING',
        status: row?.status || 'OPEN',
        reporter_name: result.normalizedName,
        reporter_email: result.normalizedEmail,
        sku,
      });
      setDetailsExpanded(false);
      setDetails('');
      setCustomIssueType('');
    } catch (err: any) {
      setFormError(
        err?.message || 'Unable to submit your report right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Report Authenticity Issue"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: '#09090b',
        color: '#f4f4f5',
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 20px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          margin: '0 auto',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: '20px',
        }}
      >
        <ReportSheetHeader
          title={receipt ? 'REPORT LOGGED' : 'REPORT ISSUE'}
          sku={sku}
          disabled={submitting}
          onClose={handleClose}
        />

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: receipt ? 'center' : 'flex-start',
            transition: 'all 220ms ease',
          }}
        >
          {receipt ? (
            <ReportReceiptView receipt={receipt} />
          ) : (
            <ReportFormView
              formId={FORM_ID}
              reporterName={reporterName}
              reporterEmail={reporterEmail}
              issueCategory={issueCategory}
              customIssueType={customIssueType}
              details={details}
              detailsExpanded={detailsExpanded}
              formError={formError}
              onNameChange={setReporterName}
              onEmailChange={setReporterEmail}
              onCategoryChange={setIssueCategory}
              onCustomIssueChange={setCustomIssueType}
              onDetailsChange={setDetails}
              onToggleDetailsExpanded={setDetailsExpanded}
              onSubmit={handleSubmit}
            />
          )}
        </div>

        {receipt ? (
          <button
            type="button"
            onClick={handleClose}
            style={{
              width: '100%',
              padding: '13px 16px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#f4f4f5',
              color: '#09090b',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '1.5px',
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Done
          </button>
        ) : (
          <button
            type="submit"
            form={FORM_ID}
            disabled={submitting}
            style={{
              width: '100%',
              padding: '13px 16px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#f4f4f5',
              color: '#09090b',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '1.5px',
              textTransform: 'uppercase',
              cursor: submitting ? 'default' : 'pointer',
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Report'}
          </button>
        )}
      </div>
    </div>
  );
};
