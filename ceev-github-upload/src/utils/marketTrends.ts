export interface GroundingSource {
  title: string;
  url: string;
  domain: string;
}

export interface MarketTrendItem {
  title: string;
  detail: string;
}

export interface MarketTrendsReport {
  targetRole: string;
  fetchedAt: string;
  demandSignal: string;
  salaryOutlook: string;
  overview: string;
  trends: MarketTrendItem[];
  inDemandSkills: string[];
  cvRecommendation: string;
  sources: GroundingSource[];
  searchQueries: string[];
}

export interface RoleValidationResult {
  valid: boolean;
  role: string;
  error?: string;
}

const MAX_ROLE_LENGTH = 100;

export function validateMarketTrendsRole(input: unknown): RoleValidationResult {
  if (typeof input !== 'string') {
    return { valid: false, role: '', error: 'Target role must be a text string.' };
  }
  const trimmed = input.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { valid: false, role: '', error: 'Please specify a target role to inspect market trends.' };
  }
  if (trimmed.length > MAX_ROLE_LENGTH) {
    return {
      valid: false,
      role: '',
      error: `Target role must be ${MAX_ROLE_LENGTH} characters or fewer.`,
    };
  }
  return { valid: true, role: trimmed };
}

export function sanitizeExternalUrl(rawUrl: unknown): { url: string; domain: string } | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const domain = parsed.hostname.replace(/^www\./i, '');
    return { url: parsed.toString(), domain };
  } catch {
    return null;
  }
}

interface RawGroundingChunk {
  web?: {
    uri?: string | null;
    title?: string | null;
  } | null;
}

export function extractGroundingSources(
  chunks: RawGroundingChunk[] | null | undefined,
  maxSources = 6
): GroundingSource[] {
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const results: GroundingSource[] = [];

  for (const chunk of chunks) {
    const rawUri = chunk?.web?.uri;
    const safe = sanitizeExternalUrl(rawUri);
    if (!safe) continue;

    const dedupeKey = safe.url.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const rawTitle = typeof chunk?.web?.title === 'string' ? chunk.web.title.trim() : '';
    const title = rawTitle || safe.domain;
    results.push({
      title,
      url: safe.url,
      domain: safe.domain,
    });

    if (results.length >= maxSources) break;
  }

  return results;
}

function stripMarkdownFormatting(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTaggedSection(text: string, tag: string): string {
  const regex = new RegExp(
    `(?:^|\\n)\\s*(?:\\*{1,2}|#{1,3}\\s*)?${tag}(?:\\*{1,2})?\\s*:\\s*([\\s\\S]*?)(?=\\n\\s*(?:\\*{1,2}|#{1,3}\\s*)?(?:OVERVIEW|DEMAND_SIGNAL|SALARY_OUTLOOK|HIRING_TRENDS|TOP_SKILLS|CV_RECOMMENDATION)(?:\\*{1,2})?\\s*:|$)`,
    'i'
  );
  const match = text.match(regex);
  return match ? match[1].trim() : '';
}

function parseBulletItems(block: string): string[] {
  if (!block) return [];
  return block
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim())
    .filter((line) => line.length > 0);
}

export function parseMarketTrendsText(
  rawText: string,
  targetRole: string,
  sources: GroundingSource[],
  searchQueries: string[] = [],
  fetchedAt = new Date().toISOString()
): MarketTrendsReport {
  const cleanRaw = (rawText ?? '').trim();

  const overviewBlock = extractTaggedSection(cleanRaw, 'OVERVIEW');
  const demandBlock = extractTaggedSection(cleanRaw, 'DEMAND_SIGNAL');
  const salaryBlock = extractTaggedSection(cleanRaw, 'SALARY_OUTLOOK');
  const trendsBlock = extractTaggedSection(cleanRaw, 'HIRING_TRENDS');
  const skillsBlock = extractTaggedSection(cleanRaw, 'TOP_SKILLS');
  const cvTipBlock = extractTaggedSection(cleanRaw, 'CV_RECOMMENDATION');

  const rawTrendBullets = parseBulletItems(trendsBlock);
  const trends: MarketTrendItem[] = rawTrendBullets.slice(0, 4).map((line) => {
    const cleaned = stripMarkdownFormatting(line);
    const separatorIdx = cleaned.indexOf(' — ') !== -1
      ? cleaned.indexOf(' — ')
      : cleaned.indexOf(': ');
    if (separatorIdx > 4 && separatorIdx < 90) {
      const title = cleaned.slice(0, separatorIdx).trim();
      const detail = cleaned.slice(separatorIdx + (cleaned[separatorIdx] === ':' ? 2 : 3)).trim();
      return { title, detail: detail || title };
    }
    return {
      title: 'Hiring Trend',
      detail: cleaned,
    };
  });

  // Fallback if model replied in natural prose/bullets without tags
  let overview = stripMarkdownFormatting(overviewBlock);
  if (!overview && cleanRaw) {
    const paragraphs = cleanRaw
      .split(/\n{2,}/)
      .map((p) => stripMarkdownFormatting(p))
      .filter((p) => p.length > 20);
    overview = paragraphs[0] ?? stripMarkdownFormatting(cleanRaw).slice(0, 320);
  }

  if (trends.length === 0 && cleanRaw) {
    const fallbackBullets = cleanRaw
      .split('\n')
      .filter((line) => /^\s*(?:[-*•]|\d+[.)])\s+/.test(line))
      .map((line) => stripMarkdownFormatting(line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '')))
      .filter((line) => line.length > 15)
      .slice(0, 4);

    for (const item of fallbackBullets) {
      const colonIdx = item.indexOf(': ');
      if (colonIdx > 4 && colonIdx < 80) {
        trends.push({
          title: item.slice(0, colonIdx).trim(),
          detail: item.slice(colonIdx + 2).trim(),
        });
      } else {
        trends.push({ title: 'Market Shift', detail: item });
      }
    }
  }

  const parsedSkills = skillsBlock
    ? skillsBlock
        .split(/[\n,|]+/)
        .map((s) => stripMarkdownFormatting(s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '')))
        .filter((s) => s.length >= 2 && s.length <= 45)
    : [];

  const uniqueSkills = Array.from(new Set(parsedSkills)).slice(0, 6);

  return {
    targetRole,
    fetchedAt,
    demandSignal: stripMarkdownFormatting(demandBlock) || 'Active selective hiring',
    salaryOutlook: stripMarkdownFormatting(salaryBlock) || 'Stable competitive bands',
    overview:
      overview ||
      `Recent hiring data for ${targetRole} emphasizes measurable impact, modern tooling fluency, and cross-functional delivery.`,
    trends,
    inDemandSkills: uniqueSkills,
    cvRecommendation:
      stripMarkdownFormatting(cvTipBlock) ||
      `Highlight measurable outcomes and core ${targetRole} skills near the top of your CV summary.`,
    sources,
    searchQueries: searchQueries.filter((q) => typeof q === 'string' && q.trim().length > 0).slice(0, 4),
  };
}
