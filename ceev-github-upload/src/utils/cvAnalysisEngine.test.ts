import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCvFile, formatFileSize, MAX_CV_FILE_SIZE_BYTES } from './cvValidation';
import { evaluateCvDocument, matchesKeyword, ROLE_KEYWORDS } from './cvAnalysisEngine';
import { generateAssistantReply } from './careerAssistantEngine';
import {
  SAMPLE_PARSED_CV_EARLY_DRAFT,
  SAMPLE_PARSED_CV_SENIOR_ENG,
  TARGET_ROLE_OPTIONS,
} from '../data/sampleCvs';

test('validateCvFile accepts valid PDF and DOCX files under 10 MB', () => {
  const pdfResult = validateCvFile({
    name: 'Elena_Vance_CV.pdf',
    size: 420_000,
    type: 'application/pdf',
  });
  assert.equal(pdfResult.valid, true);
  assert.equal(pdfResult.format, 'PDF');

  const docxResult = validateCvFile({
    name: 'Engineering_Manager_Resume.DOCX',
    size: 250_000,
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  assert.equal(docxResult.valid, true);
  assert.equal(docxResult.format, 'DOCX');
});

test('validateCvFile rejects unsupported extensions, empty files, and oversized files', () => {
  const txtResult = validateCvFile({ name: 'resume.txt', size: 1024 });
  assert.equal(txtResult.valid, false);
  assert.match(txtResult.error ?? '', /Unsupported file format/i);

  const emptyResult = validateCvFile({ name: 'empty.pdf', size: 0 });
  assert.equal(emptyResult.valid, false);
  assert.match(emptyResult.error ?? '', /empty/i);

  const hugeResult = validateCvFile({
    name: 'portfolio_cv.pdf',
    size: MAX_CV_FILE_SIZE_BYTES + 1,
  });
  assert.equal(hugeResult.valid, false);
  assert.match(hugeResult.error ?? '', /exceeds the 10 MB/i);
});

test('formatFileSize formats bytes, KB, and MB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(428_032), '418 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
});

test('evaluateCvDocument scores detailed senior CV higher than minimal early draft', () => {
  const seniorAnalysis = evaluateCvDocument(
    SAMPLE_PARSED_CV_SENIOR_ENG,
    'Staff Full-Stack Engineer'
  );
  const draftAnalysis = evaluateCvDocument(
    SAMPLE_PARSED_CV_EARLY_DRAFT,
    'Staff Full-Stack Engineer'
  );

  assert.ok(
    seniorAnalysis.overallScore > draftAnalysis.overallScore + 15,
    `Expected senior score (${seniorAnalysis.overallScore}) to exceed draft (${draftAnalysis.overallScore}) by >15`
  );
  assert.ok(seniorAnalysis.atsScore > draftAnalysis.atsScore);
  assert.ok(seniorAnalysis.extractedSkills.length > 0);
  assert.ok(seniorAnalysis.strengths.length >= 2);
});

test('evaluateCvDocument recalculates score and clears missing portfolio gap when user edits CV', () => {
  const baseline = evaluateCvDocument(
    SAMPLE_PARSED_CV_SENIOR_ENG,
    'Staff Full-Stack Engineer'
  );
  assert.ok(
    baseline.missingInfo.some((item) => item.id === 'miss-portfolio'),
    'Baseline sample CV should flag missing portfolio link'
  );

  const updatedCv = {
    ...SAMPLE_PARSED_CV_SENIOR_ENG,
    personal: {
      ...SAMPLE_PARSED_CV_SENIOR_ENG.personal,
      portfolio: 'https://elenavance.dev',
    },
    skills: [
      ...SAMPLE_PARSED_CV_SENIOR_ENG.skills,
      { category: 'Platform', items: ['Kubernetes', 'Observability'] },
    ],
  };

  const improved = evaluateCvDocument(updatedCv, 'Staff Full-Stack Engineer');
  assert.equal(
    improved.missingInfo.some((item) => item.id === 'miss-portfolio'),
    false,
    'Missing portfolio gap should clear after edit'
  );
  assert.ok(
    improved.overallScore > baseline.overallScore,
    `Expected edited CV score (${improved.overallScore}) to exceed baseline (${baseline.overallScore})`
  );
});

test('generateAssistantReply grounds answers in active CV skills and target role', () => {
  const analysis = evaluateCvDocument(
    SAMPLE_PARSED_CV_SENIOR_ENG,
    'Staff Full-Stack Engineer'
  );

  const skillsReply = generateAssistantReply(
    'What are my strongest professional skills?',
    SAMPLE_PARSED_CV_SENIOR_ENG,
    analysis,
    'Staff Full-Stack Engineer'
  );
  assert.match(skillsReply.content, /Elena Vance/);
  assert.match(skillsReply.content, /TypeScript|React|AWS/);

  const summaryReply = generateAssistantReply(
    'Rewrite my professional summary.',
    SAMPLE_PARSED_CV_SENIOR_ENG,
    analysis,
    'Staff Full-Stack Engineer'
  );
  assert.match(summaryReply.content, /Staff Full-Stack Engineer/);
  assert.ok(summaryReply.suggestedFollowUps.length > 0);
});

test('every target role benchmarking option has dedicated ATS keywords and evaluates cleanly', () => {
  assert.ok(
    TARGET_ROLE_OPTIONS.length >= 20,
    `Expected at least 20 target roles, got ${TARGET_ROLE_OPTIONS.length}`
  );

  for (const role of TARGET_ROLE_OPTIONS) {
    const keywords = ROLE_KEYWORDS[role];
    assert.ok(
      Array.isArray(keywords) && keywords.length >= 8,
      `Expected >= 8 dedicated keywords for role "${role}"`
    );
    const result = evaluateCvDocument(SAMPLE_PARSED_CV_SENIOR_ENG, role);
    assert.ok(result.overallScore >= 40 && result.overallScore <= 98);
    assert.ok(result.atsScore >= 42 && result.atsScore <= 99);
  }
});

test('matchesKeyword enforces token boundaries and prevents short-word false positives', () => {
  assert.equal(matchesKeyword('good google algorithms and familiar workflows', 'Go'), false);
  assert.equal(matchesKeyword('familiar with enterprise teams', 'IAM'), false);
  assert.equal(matchesKeyword('built backend microservices in go and aws', 'Go'), true);
  assert.equal(matchesKeyword('managed aws iam policies and sso', 'IAM'), true);
  assert.equal(matchesKeyword('automated ci/cd pipelines with node.js', 'CI/CD'), true);
  assert.equal(matchesKeyword('automated ci/cd pipelines with node.js', 'Node.js'), true);
});

test('evaluateCvDocument uses domain-relevant qualified roles and flags empty experience dates', () => {
  const financeEval = evaluateCvDocument(SAMPLE_PARSED_CV_SENIOR_ENG, 'Financial Analyst');
  assert.equal(
    financeEval.qualifiedRoles.some((r) => /Full-Stack Engineer/i.test(r.title)),
    false,
    'Financial Analyst benchmark should not suggest Full-Stack Engineer'
  );
  assert.ok(
    financeEval.qualifiedRoles.some((r) => /Financial|FP&A/i.test(r.title)),
    'Financial Analyst benchmark should suggest finance-domain roles'
  );

  const emptyExpCv = {
    ...SAMPLE_PARSED_CV_EARLY_DRAFT,
    experience: [],
  };
  const singleDatedExpCv = {
    ...SAMPLE_PARSED_CV_EARLY_DRAFT,
    experience: SAMPLE_PARSED_CV_EARLY_DRAFT.experience.slice(0, 1),
  };
  const emptyExpEval = evaluateCvDocument(emptyExpCv, 'Staff Full-Stack Engineer');
  const singleDatedEval = evaluateCvDocument(singleDatedExpCv, 'Staff Full-Stack Engineer');
  const headingsCheck = emptyExpEval.atsChecks.find((c) => c.id === 'ats-headings');
  assert.ok(headingsCheck, 'Expected ats-headings check to exist');
  assert.equal(headingsCheck.passed, false, 'Empty experience list should fail standard headings ATS check');
  assert.ok(
    emptyExpEval.breakdown.structureClarity < singleDatedEval.breakdown.structureClarity,
    'Empty experience list should not receive consistent employment date credit'
  );
});

