import { IssueCategory } from './types';

export const EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export const NAME_MIN_LENGTH = 4;
export const NAME_MAX_LENGTH = 80;
export const DETAILS_MIN_LENGTH = 40;
export const DETAILS_MAX_LENGTH = 2000;
export const CUSTOM_ISSUE_MIN_LENGTH = 3;
export const CUSTOM_ISSUE_MAX_LENGTH = 80;

const BLOCKED_NAME_TOKENS = new Set([
  'test',
  'testing',
  'asdf',
  'qwerty',
  'admin',
  'root',
  'user',
  'unknown',
  'na',
  'n/a',
  'none',
  'null',
  'undefined',
  'fake',
  'demo',
  'abc',
  'xyz',
]);

const BLOCKED_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'throwaway.email',
  'yopmail.com',
  'sharklasers.com',
  'getnada.com',
  'dispostable.com',
]);

const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'hotnail.com': 'hotmail.com',
  'yaho.com': 'yahoo.com',
  'outlok.com': 'outlook.com',
};

export const ISSUE_PILLS: { id: IssueCategory; label: string }[] = [
  { id: 'COUNTERFEIT', label: 'Counterfeit' },
  { id: 'WRONG_SKU', label: 'Wrong SKU' },
  { id: 'DAMAGED', label: 'Damaged' },
  { id: 'MISSING_INFO', label: 'Missing Info' },
  { id: 'GENERAL', label: 'General' },
  { id: 'CUSTOM', label: 'Custom' },
];

export interface ReportValidationResult {
  valid: boolean;
  error?: string;
  expandDetails?: boolean;
  normalizedName: string;
  normalizedEmail: string;
  normalizedCustomType: string;
  normalizedDetails: string;
}

const hasRepeatedRun = (value: string, runLength: number): boolean => {
  const escaped = new RegExp(`(.)\\1{${runLength - 1},}`, 'u');
  return escaped.test(value.replace(/\s+/g, ''));
};

export const validateReportInput = (params: {
  reporterName: string;
  reporterEmail: string;
  issueCategory: IssueCategory;
  customIssueType: string;
  details: string;
}): ReportValidationResult => {
  const normalizedName = params.reporterName.trim().replace(/\s+/g, ' ');
  const normalizedEmail = params.reporterEmail.trim().toLowerCase();
  const normalizedCustomType = params.customIssueType.trim().replace(/\s+/g, ' ');
  const normalizedDetails = params.details.trim();

  const nameTokens = normalizedName.split(' ').filter(Boolean);
  const hasInvalidNameChars = /[^\p{L}\p{M}.'-]/u.test(normalizedName.replace(/\s+/g, ''));
  const isBlockedName =
    nameTokens.length === 1 && BLOCKED_NAME_TOKENS.has(normalizedName.toLowerCase());

  const nameValid =
    normalizedName.length >= NAME_MIN_LENGTH &&
    normalizedName.length <= NAME_MAX_LENGTH &&
    nameTokens.length >= 2 &&
    nameTokens.every((part) => part.replace(/[.'-]/g, '').length >= 2) &&
    !hasInvalidNameChars &&
    !hasRepeatedRun(normalizedName, 4) &&
    !isBlockedName;

  const [localPart, domainPart] = normalizedEmail.split('@');
  const emailValid =
    EMAIL_REGEX.test(normalizedEmail) &&
    Boolean(localPart) &&
    Boolean(domainPart) &&
    !normalizedEmail.includes('..') &&
    !BLOCKED_EMAIL_DOMAINS.has(domainPart) &&
    !EMAIL_DOMAIN_TYPOS[domainPart] &&
    !hasRepeatedRun(localPart, 5);

  const customValid =
    params.issueCategory !== 'CUSTOM' ||
    (normalizedCustomType.length >= CUSTOM_ISSUE_MIN_LENGTH &&
      normalizedCustomType.length <= CUSTOM_ISSUE_MAX_LENGTH &&
      !hasRepeatedRun(normalizedCustomType, 4));

  const detailWords = normalizedDetails.split(/\s+/).filter(Boolean);
  const detailsValid =
    normalizedDetails.length >= DETAILS_MIN_LENGTH &&
    normalizedDetails.length <= DETAILS_MAX_LENGTH &&
    detailWords.length >= 6 &&
    !hasRepeatedRun(normalizedDetails, 6);

  const invalidCount = [nameValid, emailValid, customValid, detailsValid].filter(
    (ok) => !ok
  ).length;

  if (invalidCount === 0) {
    return {
      valid: true,
      normalizedName,
      normalizedEmail,
      normalizedCustomType,
      normalizedDetails,
    };
  }

  if (invalidCount >= 2) {
    return {
      valid: false,
      expandDetails: false,
      error: 'One or more fields are invalid. Check your name, email, and details.',
      normalizedName,
      normalizedEmail,
      normalizedCustomType,
      normalizedDetails,
    };
  }

  if (!nameValid) {
    return {
      valid: false,
      expandDetails: false,
      error: 'Enter your full name (at least two words, no symbols or placeholders).',
      normalizedName,
      normalizedEmail,
      normalizedCustomType,
      normalizedDetails,
    };
  }

  if (!emailValid) {
    const suggestedDomain = domainPart ? EMAIL_DOMAIN_TYPOS[domainPart] : undefined;
    return {
      valid: false,
      expandDetails: false,
      error: suggestedDomain
        ? `Check your email domain (did you mean ${localPart}@${suggestedDomain}?).`
        : 'Enter a valid personal or work email address.',
      normalizedName,
      normalizedEmail,
      normalizedCustomType,
      normalizedDetails,
    };
  }

  if (!customValid) {
    return {
      valid: false,
      expandDetails: false,
      error: 'Enter a clear custom issue type (3–80 characters).',
      normalizedName,
      normalizedEmail,
      normalizedCustomType,
      normalizedDetails,
    };
  }

  return {
    valid: false,
    expandDetails: true,
    error: `Provide more specific details (${DETAILS_MIN_LENGTH}–${DETAILS_MAX_LENGTH} characters, at least 6 words).`,
    normalizedName,
    normalizedEmail,
    normalizedCustomType,
    normalizedDetails,
  };
};
