import { SearchProduct } from './searchTypes';

const CONCEPT_GROUPS: string[][] = [
  ['t-shirt', 'tshirt', 't shirt', 'tee', 'tees', 'টিশার্ট', 'টি-শার্ট', 'টি শার্ট', 'টি-সার্ট', 'টিসার্ট', 'টিশার্ট', 'टी-शर्ट', 'टीशर्ट', 'تي شيرت'],
  ['shirt', 'শার্ট', 'সার্ট', 'शर्ट', 'قميص'],
  ['polo', 'পোলো', 'पोलो'],
  ['hoodie', 'hoody', 'হুডি', 'हुडी'],
  ['jacket', 'জ্যাকেট', 'য্যাকেট', 'जैकेट', 'جاكيت'],
  ['pant', 'pants', 'trouser', 'trousers', 'প্যান্ট', 'পেন্ট', 'পাজামা', 'पैंट', 'بنطلون'],
  ['jeans', 'denim', 'জিন্স', 'ডেনিম', 'जींस'],
  ['black', 'blk', 'কালো', 'কালা', 'kalo', 'kala', 'काला', 'أسود'],
  ['white', 'wht', 'সাদা', 'sada', 'shada', 'सफेद', 'أبيض'],
  ['blue', 'navy', 'নীল', 'নেভি', 'nil', 'neel', 'नीला', 'أزرق'],
  ['red', 'লাল', 'lal', 'लाल', 'أحمر'],
  ['green', 'olive', 'সবুজ', 'অলিভ', 'sobuj', 'हरा', 'أخضر'],
  ['grey', 'gray', 'ash', 'ধূসর', 'অ্যাশ', 'ধূষর', 'dhusor', 'सलेटी', 'رمادي'],
  ['beige', 'cream', 'offwhite', 'off white', 'বেইজ', 'ক্রিম', 'অফ হোয়াইট'],
  ['oversized', 'drop shoulder', 'drop', 'ওভারসাইজ', 'ড্রপ শোল্ডার'],
  ['small', 'sm', 'ছোট', 'স্মল'],
  ['medium', 'md', 'মিডিয়াম', 'মাঝারি'],
  ['large', 'lg', 'বড়', 'লার্জ'],
  ['xl', 'extra large', 'এক্সএল'],
  ['xxl', '2xl', 'ডাবল এক্সএল'],
];

const normalizeSpacedText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[-_/.\\]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const compactText = (text: string): string =>
  normalizeSpacedText(text).replace(/\s+/g, '');

const CONCEPT_LOOKUP = (() => {
  const map = new Map<string, string[]>();
  CONCEPT_GROUPS.forEach((group) => {
    const normalizedGroup = Array.from(
      new Set(
        group.flatMap((term) => {
          const s = normalizeSpacedText(term);
          const c = compactText(term);
          return [s, c].filter(Boolean);
        })
      )
    );
    normalizedGroup.forEach((term) => {
      map.set(term, normalizedGroup);
    });
  });
  return map;
})();

const editDistance = (a: string, b: string): number => {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );

      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + cost);
      }

      dp[i][j] = best;
    }
  }

  return dp[m][n];
};

const maxTypoAllowance = (tokenLen: number): number => {
  if (tokenLen < 4) return 0;
  if (tokenLen <= 6) return 1;
  if (tokenLen <= 10) return 2;
  return 3;
};

const expandQueryTokens = (rawQuery: string): string[] => {
  const normalized = normalizeSpacedText(rawQuery);
  if (!normalized) return [];

  const tokens = normalized.split(' ').filter(Boolean);
  const compactWhole = compactText(rawQuery);
  const expanded = new Set<string>([normalized, compactWhole, ...tokens]);

  const addConceptMatches = (term: string) => {
    const direct = CONCEPT_LOOKUP.get(term);
    if (direct) {
      direct.forEach((alias) => expanded.add(alias));
    }
  };

  addConceptMatches(normalized);
  addConceptMatches(compactWhole);

  tokens.forEach((token) => {
    const comp = compactText(token);
    if (comp) expanded.add(comp);
    addConceptMatches(token);
    addConceptMatches(comp);
  });

  CONCEPT_GROUPS.forEach((group) => {
    const hit = group.some((term) => {
      const normTerm = normalizeSpacedText(term);
      const compTerm = compactText(term);
      return (
        (normTerm.length >= 2 && normalized.includes(normTerm)) ||
        (compTerm.length >= 3 && compactWhole.includes(compTerm))
      );
    });
    if (hit) {
      group.forEach((alias) => {
        const s = normalizeSpacedText(alias);
        const c = compactText(alias);
        if (s) expanded.add(s);
        if (c) expanded.add(c);
      });
    }
  });

  return Array.from(expanded).filter(Boolean);
};

const scoreFieldAgainstTerm = (
  spacedField: string,
  compactField: string,
  words: string[],
  term: string,
  weights: {
    exact: number;
    prefix: number;
    substring: number;
    typo: number;
  }
): number => {
  const spacedTerm = normalizeSpacedText(term);
  const compactTerm = compactText(term);
  if (!spacedTerm && !compactTerm) return 0;

  if (
    (spacedTerm && spacedField === spacedTerm) ||
    (compactTerm && compactField === compactTerm)
  ) {
    return weights.exact;
  }

  if (
    (spacedTerm && spacedField.startsWith(spacedTerm)) ||
    (compactTerm && compactField.startsWith(compactTerm)) ||
    (compactTerm && words.some((w) => compactText(w).startsWith(compactTerm)))
  ) {
    return weights.prefix;
  }

  if (
    (spacedTerm && spacedField.includes(spacedTerm)) ||
    (compactTerm && compactField.includes(compactTerm))
  ) {
    return weights.substring;
  }

  const candidate = compactTerm || spacedTerm;
  const allowance = maxTypoAllowance(candidate.length);
  if (allowance > 0) {
    for (const word of words) {
      const compWord = compactText(word);
      if (!compWord) continue;
      if (Math.abs(compWord.length - candidate.length) > allowance) continue;
      const dist = editDistance(compWord, candidate);
      if (dist > 0 && dist <= allowance) {
        return Math.max(10, weights.typo - (dist - 1) * 10);
      }
    }

    if (
      compactField.length >= candidate.length &&
      Math.abs(compactField.length - candidate.length) <= allowance + 2
    ) {
      const dist = editDistance(compactField, candidate);
      if (dist > 0 && dist <= allowance) {
        return Math.max(8, weights.typo - (dist - 1) * 12);
      }
    }
  }

  return 0;
};

export const scoreSearchProduct = (
  product: SearchProduct,
  rawQuery: string
): number => {
  const query = normalizeSpacedText(rawQuery);
  const queryCompact = compactText(rawQuery);
  if (!query && !queryCompact) return 0;

  let score = 0;

  const rawName = product.name || '';
  const rawCategory = product.category || '';
  const rawDescription = product.description || '';

  const name = normalizeSpacedText(rawName);
  const nameCompact = compactText(rawName);
  const nameWords = name.split(' ').filter(Boolean);

  const category = normalizeSpacedText(rawCategory);
  const categoryCompact = compactText(rawCategory);
  const categoryWords = category.split(' ').filter(Boolean);

  const description = normalizeSpacedText(rawDescription);
  const descriptionCompact = compactText(rawDescription);
  const descriptionWords = description.split(' ').filter(Boolean);

  const sizes = (product.sizes || []).map((s) => ({
    spaced: normalizeSpacedText(String(s)),
    compact: compactText(String(s)),
  }));

  const colors = (product.colors || []).map((c) => ({
    spaced: normalizeSpacedText(String(c)),
    compact: compactText(String(c)),
  }));

  const detailsRaw = product.details
    ? Object.entries(product.details)
        .map(([k, v]) => `${k} ${v}`)
        .join(' ')
    : '';
  const detailsSpaced = normalizeSpacedText(detailsRaw);
  const detailsCompact = compactText(detailsRaw);
  const detailsWords = detailsSpaced.split(' ').filter(Boolean);

  const expandedTerms = expandQueryTokens(rawQuery);
  const queryTokens = query.split(' ').filter(Boolean);

  score += scoreFieldAgainstTerm(name, nameCompact, nameWords, query, {
    exact: 150,
    prefix: 115,
    substring: 88,
    typo: 58,
  });

  if (queryCompact && queryCompact !== query) {
    score += scoreFieldAgainstTerm(
      name,
      nameCompact,
      nameWords,
      queryCompact,
      {
        exact: 145,
        prefix: 110,
        substring: 85,
        typo: 55,
      }
    );
  }

  expandedTerms.forEach((term) => {
    score += scoreFieldAgainstTerm(
      category,
      categoryCompact,
      categoryWords,
      term,
      {
        exact: 95,
        prefix: 75,
        substring: 58,
        typo: 42,
      }
    );
  });

  let matchedNameTokens = 0;
  queryTokens.forEach((token) => {
    const tokenAliases = expandQueryTokens(token);
    let bestTokenNameScore = 0;
    let bestTokenCatScore = 0;

    tokenAliases.forEach((alias) => {
      const nScore = scoreFieldAgainstTerm(
        name,
        nameCompact,
        nameWords,
        alias,
        {
          exact: 38,
          prefix: 32,
          substring: 22,
          typo: 18,
        }
      );
      if (nScore > bestTokenNameScore) bestTokenNameScore = nScore;

      const cScore = scoreFieldAgainstTerm(
        category,
        categoryCompact,
        categoryWords,
        alias,
        {
          exact: 28,
          prefix: 24,
          substring: 18,
          typo: 14,
        }
      );
      if (cScore > bestTokenCatScore) bestTokenCatScore = cScore;
    });

    if (bestTokenNameScore > 0) {
      matchedNameTokens += 1;
      score += bestTokenNameScore;
    }
    score += bestTokenCatScore;
  });

  if (queryTokens.length > 1 && matchedNameTokens === queryTokens.length) {
    score += 42;
  }

  queryTokens.forEach((token) => {
    const tokenAliases = expandQueryTokens(token);
    const compToken = compactText(token);

    if (sizes.some((s) => s.spaced === token || s.compact === compToken)) {
      score += 75;
    } else if (
      token.length >= 2 &&
      sizes.some((s) => s.spaced.includes(token) || s.compact.includes(compToken))
    ) {
      score += 40;
    }

    const matchedColor = colors.some((c) =>
      tokenAliases.some((alias) => {
        const compAlias = compactText(alias);
        if (c.spaced === alias || c.compact === compAlias) return true;
        if (
          compAlias.length >= 3 &&
          (c.spaced.includes(alias) || c.compact.includes(compAlias))
        ) {
          return true;
        }
        const allowance = maxTypoAllowance(compAlias.length);
        return (
          allowance > 0 &&
          Math.abs(c.compact.length - compAlias.length) <= allowance &&
          editDistance(c.compact, compAlias) <= allowance
        );
      })
    );

    if (matchedColor) {
      score += 65;
    }
  });

  const numericMatches = rawQuery.replace(/,/g, '').match(/\d+(\.\d+)?/g);
  if (numericMatches && numericMatches.length > 0) {
    const targetPrice = parseFloat(numericMatches[0]);
    if (!Number.isNaN(targetPrice) && targetPrice > 0) {
      const diff = Math.abs(product.price - targetPrice);
      if (diff === 0) {
        score += 85;
      } else if (diff <= targetPrice * 0.1) {
        score += 50;
      } else if (diff <= targetPrice * 0.25) {
        score += 25;
      } else if (
        String(product.price).startsWith(String(Math.floor(targetPrice)))
      ) {
        score += 30;
      }
    }
  }

  const descScore = scoreFieldAgainstTerm(
    description,
    descriptionCompact,
    descriptionWords,
    query,
    {
      exact: 30,
      prefix: 26,
      substring: 22,
      typo: 14,
    }
  );
  if (descScore > 0) {
    score += descScore;
  } else {
    queryTokens.forEach((token) => {
      if (token.length >= 2) {
        const tokDescScore = scoreFieldAgainstTerm(
          description,
          descriptionCompact,
          descriptionWords,
          token,
          {
            exact: 14,
            prefix: 12,
            substring: 10,
            typo: 8,
          }
        );
        score += tokDescScore;
      }
    });
  }

  if (detailsSpaced) {
    score += scoreFieldAgainstTerm(
      detailsSpaced,
      detailsCompact,
      detailsWords,
      query,
      {
        exact: 24,
        prefix: 20,
        substring: 18,
        typo: 12,
      }
    );
  }

  if (
    score > 0 &&
    product.status === 'active' &&
    product.stock_quantity > 0
  ) {
    score += 5;
  }

  return score;
};
