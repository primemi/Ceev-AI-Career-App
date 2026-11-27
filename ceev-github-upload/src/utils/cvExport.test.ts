import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CV_DOCUMENTS } from '../data/sampleCvs';
import { evaluateCvDocument } from './cvAnalysisEngine';
import {
  buildAnalyzedCvPdfBytes,
  buildAnalyzedCvPlainText,
  buildExportFileName,
  buildParsedCvJson,
  parseImportedCvJson,
  type ParsedCvJsonBackup,
} from './cvExport';

test('buildExportFileName strips original extension and appends requested format safely', () => {
  assert.equal(
    buildExportFileName('Elena_Vance_Staff_Engineer_CV_2026.pdf', 'pdf'),
    'Elena_Vance_Staff_Engineer_CV_2026_analyzed.pdf'
  );
  assert.equal(
    buildExportFileName('Engineering Manager Resume.docx', 'txt'),
    'Engineering_Manager_Resume_analyzed.txt'
  );
  assert.equal(
    buildExportFileName('Engineering Manager Resume.docx', 'json'),
    'Engineering_Manager_Resume_parsed_cv.json'
  );
});

test('buildAnalyzedCvPlainText includes full parsed CV sections and AI analysis metrics', () => {
  const doc = INITIAL_CV_DOCUMENTS[0];
  const analysis = evaluateCvDocument(doc.parsedCv, doc.targetRole);
  const text = buildAnalyzedCvPlainText(doc, analysis);

  assert.match(text, /CEEV — ANALYZED CV & CAREER INTELLIGENCE REPORT/);
  assert.match(text, new RegExp(`Overall CV Score:\\s+${analysis.overallScore}/100`));
  assert.match(text, new RegExp(`ATS Compatibility:\\s+${analysis.atsScore}%`));
  assert.match(text, /Elena Vance/);
  assert.match(text, /Work Experience:/);
  assert.match(text, /Northbridge Analytics/);
  assert.match(text, /Education:/);
  assert.match(text, /Technical Skills:/);
  assert.match(text, /Certifications:/);
  assert.match(text, /Projects:/);
  assert.match(text, /Recommended Professional Summary:/);
});

test('buildAnalyzedCvPdfBytes generates a valid non-empty PDF document', () => {
  const doc = INITIAL_CV_DOCUMENTS[0];
  const analysis = evaluateCvDocument(doc.parsedCv, doc.targetRole);
  const pdfBytes = buildAnalyzedCvPdfBytes(doc, analysis);

  assert.ok(pdfBytes instanceof Uint8Array);
  assert.ok(pdfBytes.byteLength > 1500, 'Expected substantial multi-section PDF payload');

  const header = new TextDecoder('ascii').decode(pdfBytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});

test('buildParsedCvJson produces valid formatted JSON preserving all parsed CV sections and metadata', () => {
  const doc = INITIAL_CV_DOCUMENTS[0];
  const jsonText = buildParsedCvJson(doc);

  assert.ok(jsonText.endsWith('\n'), 'Expected trailing newline for clean file output');
  const parsed = JSON.parse(jsonText) as ParsedCvJsonBackup;

  assert.equal(parsed.schemaVersion, 1);
  assert.equal(parsed.source, 'ceev');
  assert.equal(Number.isNaN(Date.parse(parsed.exportedAt)), false);
  assert.equal(parsed.document.id, doc.id);
  assert.equal(parsed.document.fileName, doc.fileName);
  assert.equal(parsed.document.fileFormat, doc.fileFormat);
  assert.equal(parsed.document.targetRole, doc.targetRole);
  assert.equal(parsed.document.version, doc.version);
  assert.deepEqual(parsed.parsedCv, doc.parsedCv);
});

test('parseImportedCvJson round-trips exported backup JSON losslessly', () => {
  const doc = INITIAL_CV_DOCUMENTS[0];
  const exported = buildParsedCvJson(doc);
  const result = parseImportedCvJson(exported, 'backup.json');

  assert.equal(result.ok, true);
  assert.ok(result.data);
  assert.equal(result.data.fileName, doc.fileName);
  assert.equal(result.data.fileFormat, doc.fileFormat);
  assert.equal(result.data.targetRole, doc.targetRole);
  assert.deepEqual(result.data.parsedCv, doc.parsedCv);
});

test('parseImportedCvJson supports bare ParsedCv JSON and rejects malformed or unrelated files', () => {
  const doc = INITIAL_CV_DOCUMENTS[0];
  const bareResult = parseImportedCvJson(JSON.stringify(doc.parsedCv), 'My_CV_parsed_cv.json');
  assert.equal(bareResult.ok, true);
  assert.equal(bareResult.data?.fileName, 'My_CV.pdf');
  assert.deepEqual(bareResult.data?.parsedCv, doc.parsedCv);

  assert.equal(parseImportedCvJson('').ok, false);
  assert.equal(parseImportedCvJson('{not-valid-json').ok, false);
  assert.equal(parseImportedCvJson('[]').ok, false);
  assert.equal(parseImportedCvJson(JSON.stringify({ hello: 'world' })).ok, false);
  assert.equal(parseImportedCvJson(JSON.stringify({ personal: {} })).ok, false);
});
