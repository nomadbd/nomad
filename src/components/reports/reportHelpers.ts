import { IssueCategory } from './types';

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export const ISSUE_PILLS: { id: IssueCategory; label: string }[] = [
  { id: 'COUNTERFEIT', label: 'Counterfeit' },
  { id: 'WRONG_SKU', label: 'Wrong SKU' },
  { id: 'DAMAGED', label: 'Damaged' },
  { id: 'MISSING_INFO', label: 'Missing Info' },
  { id: 'GENERAL', label: 'General' },
  { id: 'CUSTOM', label: 'Custom' },
];
