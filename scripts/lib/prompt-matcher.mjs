function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Resolves a free-text user prompt against CV briefings using word-boundary
 * matching and specificity scoring (prevents false positives like "ai" in "email").
 */
export function resolveBriefing(rawQuery, briefings, fallback) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return fallback;

  let best = null;
  let bestScore = 0;

  for (const b of briefings || []) {
    let score = 0;
    for (const kw of b.keywords || []) {
      const normalizedKw = String(kw).trim().toLowerCase();
      if (!normalizedKw) continue;
      const pattern = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(normalizedKw)}(?:$|[^a-z0-9])`, 'i');
      if (pattern.test(q)) {
        score += 10 + normalizedKw.length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = b;
    }
  }

  return best || fallback;
}
