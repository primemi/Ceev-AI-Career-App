import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGroundingSources,
  parseMarketTrendsText,
  sanitizeExternalUrl,
  validateMarketTrendsRole,
} from './marketTrends';

test('validateMarketTrendsRole rejects empty or oversized inputs and normalizes whitespace', () => {
  assert.equal(validateMarketTrendsRole('').valid, false);
  assert.equal(validateMarketTrendsRole('   ').valid, false);
  assert.equal(validateMarketTrendsRole(123).valid, false);
  assert.equal(validateMarketTrendsRole('A'.repeat(101)).valid, false);

  const ok = validateMarketTrendsRole('  Staff   Full-Stack Engineer  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.role, 'Staff Full-Stack Engineer');
});

test('sanitizeExternalUrl and extractGroundingSources deduplicate links and reject unsafe schemes', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('ftp://example.com/file'), null);
  assert.deepEqual(sanitizeExternalUrl('https://www.levels.fyi/t/software-engineer'), {
    url: 'https://www.levels.fyi/t/software-engineer',
    domain: 'levels.fyi',
  });

  const sources = extractGroundingSources([
    { web: { uri: 'https://www.bls.gov/ooh/computer/', title: 'BLS Outlook' } },
    { web: { uri: 'https://www.bls.gov/ooh/computer/', title: 'Duplicate BLS' } },
    { web: { uri: 'javascript:void(0)', title: 'Unsafe link' } },
    { web: { uri: 'https://blog.pragmaticengineer.com/hiring-2026', title: '' } },
  ]);

  assert.equal(sources.length, 2);
  assert.equal(sources[0].title, 'BLS Outlook');
  assert.equal(sources[0].domain, 'bls.gov');
  assert.equal(sources[1].title, 'blog.pragmaticengineer.com');
});

test('parseMarketTrendsText extracts structured sections cleanly', () => {
  const sampleModelOutput = `
OVERVIEW: Hiring for Staff Full-Stack Engineers remains selective in 2026, prioritizing engineers who ship production AI features and own system reliability end-to-end.
DEMAND_SIGNAL: Steady demand for senior-plus product engineers
SALARY_OUTLOOK: Strong equity refreshers; base bands flat to +4% YoY
HIRING_TRENDS:
- AI Workflow Integration: Teams expect full-stack leads to integrate LLM orchestration and evaluation pipelines alongside traditional APIs.
- Platform Consolidation: Companies are favoring versatile staff generalists over siloed frontend/backend specialists.
- Production Reliability Focus: Interview loops weight observability, latency tuning, and cost discipline heavily.
TOP_SKILLS: TypeScript, React, Distributed Systems, LLM Evaluation, AWS Architecture
CV_RECOMMENDATION: Quantify latency reductions, infrastructure cost savings, and AI feature adoption metrics in your top two roles.
`;

  const sources = [
    {
      title: 'Engineering Hiring Report',
      url: 'https://example.com/report',
      domain: 'example.com',
    },
  ];

  const report = parseMarketTrendsText(
    sampleModelOutput,
    'Staff Full-Stack Engineer',
    sources,
    ['Staff Full-Stack Engineer hiring trends 2026'],
    '2026-11-24T09:00:00.000Z'
  );

  assert.equal(report.targetRole, 'Staff Full-Stack Engineer');
  assert.match(report.overview, /selective in 2026/i);
  assert.equal(report.demandSignal, 'Steady demand for senior-plus product engineers');
  assert.equal(report.salaryOutlook, 'Strong equity refreshers; base bands flat to +4% YoY');
  assert.equal(report.trends.length, 3);
  assert.equal(report.trends[0].title, 'AI Workflow Integration');
  assert.deepEqual(report.inDemandSkills, [
    'TypeScript',
    'React',
    'Distributed Systems',
    'LLM Evaluation',
    'AWS Architecture',
  ]);
  assert.match(report.cvRecommendation, /Quantify latency reductions/i);
  assert.equal(report.sources.length, 1);
  assert.equal(report.searchQueries.length, 1);
});

test('parseMarketTrendsText degrades gracefully on unstructured markdown responses', () => {
  const prose = `Demand for Product Designers is shifting toward design systems and AI-native prototyping.

- Systems Thinking: Organizations are hiring designers who maintain token pipelines.
- Prototyping Fluency: Interactive code prototypes are replacing static handoffs.`;

  const report = parseMarketTrendsText(prose, 'Senior Product Designer', []);
  assert.match(report.overview, /Product Designers/);
  assert.equal(report.trends.length, 2);
  assert.equal(report.trends[0].title, 'Systems Thinking');
});
