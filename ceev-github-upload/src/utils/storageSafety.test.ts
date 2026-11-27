import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_USER_PROFILE,
  INITIAL_ANALYSIS_HISTORY,
  INITIAL_CV_DOCUMENTS,
} from '../data/sampleCvs';
import {
  createSafeId,
  safeParseDocuments,
  safeParseHistory,
  safeParseUserProfile,
} from './storageSafety';

test('safeParseDocuments falls back safely on corrupted or non-array localStorage JSON', () => {
  assert.equal(safeParseDocuments('{broken json', INITIAL_CV_DOCUMENTS), INITIAL_CV_DOCUMENTS);
  assert.equal(safeParseDocuments('null', INITIAL_CV_DOCUMENTS), INITIAL_CV_DOCUMENTS);
  assert.equal(safeParseDocuments('{"id":"not-an-array"}', INITIAL_CV_DOCUMENTS), INITIAL_CV_DOCUMENTS);
  assert.deepEqual(safeParseDocuments('[]', INITIAL_CV_DOCUMENTS), []);
});

test('safeParseHistory filters corrupted entries and falls back cleanly', () => {
  assert.equal(safeParseHistory('{"bad":true}', INITIAL_ANALYSIS_HISTORY), INITIAL_ANALYSIS_HISTORY);
  assert.deepEqual(safeParseHistory('[]', INITIAL_ANALYSIS_HISTORY), []);
  const valid = safeParseHistory(JSON.stringify(INITIAL_ANALYSIS_HISTORY), []);
  assert.equal(valid.length, INITIAL_ANALYSIS_HISTORY.length);
});

test('safeParseUserProfile preserves valid fields and restores defaults on invalid enum values', () => {
  const corrupted = JSON.stringify({
    fullName: 'Jordan Lee',
    experienceLevel: 'UnknownTier',
    preferences: { scoringStrictness: 'InvalidMode' },
  });
  const hydrated = safeParseUserProfile(corrupted, DEFAULT_USER_PROFILE);
  assert.equal(hydrated.fullName, 'Jordan Lee');
  assert.equal(hydrated.experienceLevel, DEFAULT_USER_PROFILE.experienceLevel);
  assert.equal(
    hydrated.preferences.scoringStrictness,
    DEFAULT_USER_PROFILE.preferences.scoringStrictness
  );
});

test('createSafeId produces unique prefixed identifiers even when called consecutively', () => {
  const a = createSafeId('doc');
  const b = createSafeId('doc');
  assert.ok(a.startsWith('doc-'));
  assert.notEqual(a, b);
});
