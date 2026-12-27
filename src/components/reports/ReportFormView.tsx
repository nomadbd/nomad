import React from 'react';
import { IssueCategory } from './types';
import { ISSUE_PILLS } from './reportHelpers';

interface ReportFormViewProps {
  formId: string;
  reporterName: string;
  reporterEmail: string;
  issueCategory: IssueCategory;
  customIssueType: string;
  details: string;
  detailsExpanded: boolean;
  formError: string;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onCategoryChange: (value: IssueCategory) => void;
  onCustomIssueChange: (value: string) => void;
  onDetailsChange: (value: string) => void;
  onToggleDetailsExpanded: (expanded: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const ReportFormView: React.FC<ReportFormViewProps> = ({
  formId,
  reporterName,
  reporterEmail,
  issueCategory,
  customIssueType,
  details,
  detailsExpanded,
  formError,
  onNameChange,
  onEmailChange,
  onCategoryChange,
  onCustomIssueChange,
  onDetailsChange,
  onToggleDetailsExpanded,
  onSubmit,
}) => {
  return (
    <form
      id={formId}
      onSubmit={onSubmit}
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        gap: '22px',
      }}
    >
      {!detailsExpanded ? (
        <>
          <input
            type="text"
            required
            value={reporterName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Full name"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid #3f3f46',
              padding: '12px 2px',
              fontSize: '15px',
              color: '#ffffff',
              outline: 'none',
            }}
          />

          <input
            type="email"
            required
            value={reporterEmail}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="Email address"
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid #3f3f46',
              padding: '12px 2px',
              fontSize: '15px',
              color: '#ffffff',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div
              style={{
                display: 'flex',
                gap: '8px',
                overflowX: 'auto',
                paddingBottom: '4px',
                scrollbarWidth: 'none',
              }}
            >
              {ISSUE_PILLS.map((pill) => {
                const active = issueCategory === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => onCategoryChange(pill.id)}
                    style={{
                      flexShrink: 0,
                      padding: '8px 14px',
                      borderRadius: '999px',
                      border: active ? '1px solid #f4f4f5' : '1px solid #27272a',
                      backgroundColor: active ? '#f4f4f5' : '#111114',
                      color: active ? '#09090b' : '#a1a1aa',
                      fontSize: '12px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            {issueCategory === 'CUSTOM' && (
              <input
                type="text"
                value={customIssueType}
                onChange={(e) => onCustomIssueChange(e.target.value)}
                placeholder="Specify issue type"
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid #3f3f46',
                  padding: '10px 2px',
                  fontSize: '14px',
                  color: '#ffffff',
                  outline: 'none',
                }}
              />
            )}
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  letterSpacing: '1.6px',
                  textTransform: 'uppercase',
                  color: '#a1a1aa',
                }}
              >
                Details
              </span>
              <button
                type="button"
                onClick={() => onToggleDetailsExpanded(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#71717a',
                  fontSize: '11px',
                  cursor: 'pointer',
                }}
              >
                Expand
              </button>
            </div>

            <textarea
              required
              value={details}
              onFocus={() => onToggleDetailsExpanded(true)}
              onChange={(e) => onDetailsChange(e.target.value)}
              rows={4}
              style={{
                width: '100%',
                flex: 1,
                minHeight: '110px',
                background: 'transparent',
                border: 'none',
                borderBottom: '1px solid #3f3f46',
                padding: '8px 2px',
                fontSize: '14px',
                lineHeight: 1.65,
                color: '#ffffff',
                resize: 'none',
                outline: 'none',
              }}
            />
          </div>
        </>
      ) : (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: '11px',
                letterSpacing: '1.8px',
                textTransform: 'uppercase',
                color: '#e4e4e7',
              }}
            >
              Details
            </span>
            <button
              type="button"
              onClick={() => onToggleDetailsExpanded(false)}
              style={{
                background: 'none',
                border: 'none',
                color: '#a1a1aa',
                fontSize: '12px',
                cursor: 'pointer',
              }}
            >
              Back to fields
            </button>
          </div>

          <textarea
            required
            autoFocus
            value={details}
            onChange={(e) => onDetailsChange(e.target.value)}
            style={{
              width: '100%',
              flex: 1,
              background: 'transparent',
              border: 'none',
              borderBottom: '1px solid #52525b',
              padding: '10px 2px',
              fontSize: '15px',
              lineHeight: 1.75,
              color: '#ffffff',
              resize: 'none',
              outline: 'none',
            }}
          />
        </div>
      )}

      {formError && (
        <div style={{ fontSize: '12px', color: '#fca5a5' }}>{formError}</div>
      )}
    </form>
  );
};
