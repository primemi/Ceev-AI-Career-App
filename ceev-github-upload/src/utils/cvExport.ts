import { jsPDF } from 'jspdf';
import type {
  CertificationItem,
  CvAnalysisResult,
  CvDocumentRecord,
  EducationItem,
  ParsedCv,
  ProjectItem,
  SkillGroup,
  WorkExperienceItem,
} from '../types/cv';
import { createSafeId } from './storageSafety';

export const MAX_JSON_BACKUP_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export interface ParsedCvJsonImportResult {
  ok: boolean;
  error?: string;
  data?: {
    fileName: string;
    fileFormat: 'PDF' | 'DOCX';
    targetRole: string;
    parsedCv: ParsedCv;
  };
}

export interface ParsedCvJsonBackup {
  schemaVersion: 1;
  exportedAt: string;
  source: 'ceev';
  document: {
    id: string;
    fileName: string;
    fileFormat: 'PDF' | 'DOCX';
    targetRole: string;
    version: number;
    updatedAt: string;
  };
  parsedCv: ParsedCv;
}

export function buildExportFileName(
  originalFileName: string,
  extension: 'pdf' | 'txt' | 'json'
): string {
  const baseName = originalFileName
    .replace(/\.(pdf|docx)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const safeBase = baseName || 'CV_Report';
  if (extension === 'json') {
    return `${safeBase}_parsed_cv.json`;
  }
  return `${safeBase}_analyzed.${extension}`;
}

export function buildParsedCvJson(doc: CvDocumentRecord): string {
  const payload: ParsedCvJsonBackup = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    source: 'ceev',
    document: {
      id: doc.id,
      fileName: doc.fileName,
      fileFormat: doc.fileFormat,
      targetRole: doc.targetRole,
      version: doc.version,
      updatedAt: doc.updatedAt,
    },
    parsedCv: doc.parsedCv,
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function buildAnalyzedCvPlainText(
  doc: CvDocumentRecord,
  analysis: CvAnalysisResult
): string {
  const { parsedCv } = doc;
  const divider = '------------------------------------------------------------';
  const lines: string[] = [];

  lines.push('CEEV — ANALYZED CV & CAREER INTELLIGENCE REPORT');
  lines.push(divider);
  lines.push(`Document:      ${doc.fileName}`);
  lines.push(`Target Role:   ${doc.targetRole}`);
  lines.push(`Version:       v${doc.version}`);
  lines.push(`Exported On:   ${new Date().toISOString().slice(0, 10)}`);
  lines.push('');

  // AI Analysis Overview
  lines.push('1. AI ANALYSIS SUMMARY');
  lines.push(divider);
  lines.push(`Overall CV Score:   ${analysis.overallScore}/100`);
  lines.push(`ATS Compatibility:  ${analysis.atsScore}% (${analysis.atsRating})`);
  lines.push('');
  lines.push('Score Breakdown:');
  lines.push(`  - Impact & Metrics:    ${analysis.breakdown.impactMetrics}%`);
  lines.push(`  - Keyword Alignment:   ${analysis.breakdown.keywordAlignment}%`);
  lines.push(`  - Structure & Clarity: ${analysis.breakdown.structureClarity}%`);
  lines.push(`  - Completeness:        ${analysis.breakdown.completeness}%`);
  lines.push('');

  lines.push('ATS Compatibility Checks:');
  analysis.atsChecks.forEach((check) => {
    lines.push(`  [${check.passed ? 'PASS' : 'REVIEW'}] ${check.label}`);
    lines.push(`           ${check.detail}`);
  });
  lines.push('');

  lines.push('Extracted Skills (Top Role Relevance):');
  analysis.extractedSkills.forEach((skill) => {
    lines.push(
      `  - ${skill.name} (${skill.category}): ${skill.relevanceScore}% (${skill.demandLevel})`
    );
  });
  lines.push('');

  lines.push('Key Strengths:');
  analysis.strengths.forEach((item) => lines.push(`  + ${item}`));
  lines.push('');

  if (analysis.weaknesses.length > 0) {
    lines.push('Areas to Strengthen:');
    analysis.weaknesses.forEach((item) => lines.push(`  - ${item}`));
    lines.push('');
  }

  if (analysis.missingInfo.length > 0) {
    lines.push('Missing Information:');
    analysis.missingInfo.forEach((gap) => {
      lines.push(`  * ${gap.title} [${gap.impact} impact] — ${gap.detail}`);
    });
    lines.push('');
  }

  lines.push('Suggestions for Improvement:');
  analysis.suggestions.forEach((sug, idx) => {
    const done = doc.completedSuggestionIds.includes(sug.id);
    lines.push(`  ${idx + 1}. [${done ? 'DONE' : sug.priority.toUpperCase()}] ${sug.title}`);
    lines.push(`     ${sug.rationale}`);
  });
  lines.push('');

  lines.push('Recommended Professional Summary:');
  lines.push(analysis.recommendedSummary);
  lines.push('');
  lines.push('');

  // Parsed CV Full Data
  lines.push('2. PARSED CV DETAILS');
  lines.push(divider);
  lines.push('Personal Information:');
  lines.push(`  Name:      ${parsedCv.personal.fullName}`);
  lines.push(`  Headline:  ${parsedCv.personal.headline}`);
  lines.push(`  Email:     ${parsedCv.personal.email || 'Not provided'}`);
  lines.push(`  Phone:     ${parsedCv.personal.phone || 'Not provided'}`);
  lines.push(`  Location:  ${parsedCv.personal.location || 'Not provided'}`);
  lines.push(`  LinkedIn:  ${parsedCv.personal.linkedin || 'Not provided'}`);
  lines.push(`  Portfolio: ${parsedCv.personal.portfolio || 'Not provided'}`);
  lines.push('');

  lines.push('Professional Summary:');
  lines.push(parsedCv.summary || 'Not provided');
  lines.push('');

  lines.push('Work Experience:');
  parsedCv.experience.forEach((exp) => {
    lines.push(`  ${exp.role} — ${exp.company} (${exp.startDate} – ${exp.endDate})`);
    lines.push(`  Location: ${exp.location}`);
    exp.highlights.forEach((bullet) => {
      lines.push(`    • ${bullet}`);
    });
    lines.push('');
  });

  lines.push('Education:');
  parsedCv.education.forEach((edu) => {
    lines.push(`  ${edu.degree}`);
    lines.push(`  ${edu.institution} · ${edu.location} (${edu.graduationYear})`);
    if (edu.honors) {
      lines.push(`  Honors: ${edu.honors}`);
    }
    lines.push('');
  });

  lines.push('Technical Skills:');
  parsedCv.skills.forEach((group) => {
    lines.push(`  ${group.category}: ${group.items.join(', ')}`);
  });
  lines.push('');

  lines.push('Certifications:');
  if (parsedCv.certifications.length === 0) {
    lines.push('  None listed');
  } else {
    parsedCv.certifications.forEach((cert) => {
      lines.push(`  - ${cert.name} — ${cert.issuer} (${cert.year})`);
    });
  }
  lines.push('');

  lines.push('Projects:');
  if (parsedCv.projects.length === 0) {
    lines.push('  None listed');
  } else {
    parsedCv.projects.forEach((proj) => {
      lines.push(`  ${proj.name} (${proj.role})`);
      lines.push(`  ${proj.description}`);
      if (proj.impact) {
        lines.push(`  Outcome: ${proj.impact}`);
      }
      if (proj.techStack.length > 0) {
        lines.push(`  Stack: ${proj.techStack.join(', ')}`);
      }
      lines.push('');
    });
  }

  return lines.join('\n').trim() + '\n';
}

export function buildAnalyzedCvPdfBytes(
  doc: CvDocumentRecord,
  analysis: CvAnalysisResult
): Uint8Array {
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const marginX = 48;
  const maxTextWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 54;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      pdf.addPage();
      y = 52;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(34);
    y += 10;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(35, 90, 132); // Muted slate-blue #235A84
    pdf.text(title, marginX, y);
    y += 6;
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.75);
    pdf.line(marginX, y, pageWidth - marginX, y);
    y += 14;
  };

  const addWrappedParagraph = (
    text: string,
    options?: { fontSize?: number; bold?: boolean; color?: [number, number, number]; indent?: number; gapAfter?: number }
  ) => {
    const fontSize = options?.fontSize ?? 9.5;
    const indent = options?.indent ?? 0;
    const [r, g, b] = options?.color ?? [51, 65, 85];
    pdf.setFont('helvetica', options?.bold ? 'bold' : 'normal');
    pdf.setFontSize(fontSize);
    pdf.setTextColor(r, g, b);

    const wrapped = pdf.splitTextToSize(text, maxTextWidth - indent) as string[];
    const lineHeight = fontSize * 1.45;
    wrapped.forEach((line) => {
      ensureSpace(lineHeight + 4);
      pdf.text(line, marginX + indent, y);
      y += lineHeight;
    });
    y += options?.gapAfter ?? 5;
  };

  // Document Header
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(35, 90, 132);
  pdf.text('CEEV · AI CAREER INTELLIGENCE REPORT', marginX, y);
  y += 20;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(15, 23, 42);
  pdf.text(doc.parsedCv.personal.fullName, marginX, y);
  y += 15;

  addWrappedParagraph(doc.parsedCv.personal.headline, {
    fontSize: 10.5,
    color: [71, 85, 105],
    gapAfter: 6,
  });

  addWrappedParagraph(
    `File: ${doc.fileName}  |  Target Role: ${doc.targetRole}  |  Version ${doc.version}`,
    { fontSize: 8.5, color: [100, 116, 139], gapAfter: 12 }
  );

  // Score Summary Box (clean matte neutral container)
  ensureSpace(74);
  pdf.setFillColor(248, 250, 252);
  pdf.setDrawColor(226, 232, 240);
  pdf.roundedRect(marginX, y, maxTextWidth, 62, 6, 6, 'FD');

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(100, 116, 139);
  pdf.text('OVERALL CV SCORE', marginX + 16, y + 20);
  pdf.text('ATS COMPATIBILITY', marginX + 160, y + 20);
  pdf.text('SCORE BREAKDOWN', marginX + 310, y + 20);

  pdf.setFontSize(18);
  pdf.setTextColor(15, 23, 42);
  pdf.text(`${analysis.overallScore}/100`, marginX + 16, y + 44);

  pdf.setTextColor(31, 122, 90);
  pdf.text(`${analysis.atsScore}%`, marginX + 160, y + 44);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(71, 85, 105);
  pdf.text(analysis.atsRating, marginX + 205, y + 43);

  pdf.setFontSize(8.5);
  pdf.text(
    `Impact ${analysis.breakdown.impactMetrics}% · Keywords ${analysis.breakdown.keywordAlignment}%`,
    marginX + 310,
    y + 34
  );
  pdf.text(
    `Structure ${analysis.breakdown.structureClarity}% · Completeness ${analysis.breakdown.completeness}%`,
    marginX + 310,
    y + 47
  );
  y += 76;

  // Recommended Summary
  addSectionTitle('Recommended Professional Summary');
  addWrappedParagraph(analysis.recommendedSummary, { gapAfter: 8 });

  // Strengths & Weaknesses
  addSectionTitle('Strengths & Areas to Strengthen');
  analysis.strengths.forEach((item) => {
    addWrappedParagraph(`+  ${item}`, { indent: 6, color: [22, 101, 52], gapAfter: 3 });
  });
  analysis.weaknesses.forEach((item) => {
    addWrappedParagraph(`-  ${item}`, { indent: 6, color: [146, 64, 14], gapAfter: 3 });
  });

  // Prioritised Suggestions
  addSectionTitle('Suggestions for Improvement');
  analysis.suggestions.forEach((sug, idx) => {
    addWrappedParagraph(`${idx + 1}. [${sug.priority} Priority] ${sug.title}`, {
      bold: true,
      color: [15, 23, 42],
      gapAfter: 2,
    });
    addWrappedParagraph(sug.rationale, { indent: 12, color: [71, 85, 105], gapAfter: 6 });
  });

  // ATS Checks
  addSectionTitle('ATS Compatibility Checklist');
  analysis.atsChecks.forEach((check) => {
    addWrappedParagraph(
      `[${check.passed ? 'PASS' : 'ATTN'}] ${check.label} — ${check.detail}`,
      { fontSize: 9, indent: 4, gapAfter: 4 }
    );
  });

  // Parsed CV Details
  addSectionTitle('Parsed CV — Personal Information & Summary');
  const p = doc.parsedCv.personal;
  addWrappedParagraph(
    [p.email, p.phone, p.location, p.linkedin, p.portfolio].filter(Boolean).join('  ·  '),
    { fontSize: 9, color: [71, 85, 105], gapAfter: 6 }
  );
  addWrappedParagraph(doc.parsedCv.summary || 'No summary provided.', { gapAfter: 8 });

  addSectionTitle('Parsed CV — Work Experience');
  doc.parsedCv.experience.forEach((exp) => {
    addWrappedParagraph(`${exp.role} · ${exp.company}`, {
      bold: true,
      fontSize: 10,
      color: [15, 23, 42],
      gapAfter: 1,
    });
    addWrappedParagraph(`${exp.location} · ${exp.startDate} – ${exp.endDate}`, {
      fontSize: 8.5,
      color: [100, 116, 139],
      gapAfter: 4,
    });
    exp.highlights.forEach((h) => {
      addWrappedParagraph(`•  ${h}`, { indent: 10, fontSize: 9, gapAfter: 3 });
    });
    y += 4;
  });

  addSectionTitle('Parsed CV — Education, Skills & Credentials');
  doc.parsedCv.education.forEach((edu) => {
    addWrappedParagraph(
      `${edu.degree} — ${edu.institution} (${edu.graduationYear})`,
      { bold: true, fontSize: 9.5, color: [15, 23, 42], gapAfter: 2 }
    );
    if (edu.honors) {
      addWrappedParagraph(edu.honors, { indent: 10, fontSize: 8.5, gapAfter: 4 });
    }
  });

  doc.parsedCv.skills.forEach((group) => {
    addWrappedParagraph(`${group.category}: ${group.items.join(', ')}`, {
      fontSize: 9,
      gapAfter: 3,
    });
  });

  if (doc.parsedCv.certifications.length > 0) {
    y += 4;
    doc.parsedCv.certifications.forEach((cert) => {
      addWrappedParagraph(`Certification: ${cert.name} (${cert.issuer}, ${cert.year})`, {
        fontSize: 9,
        gapAfter: 3,
      });
    });
  }

  if (doc.parsedCv.projects.length > 0) {
    addSectionTitle('Parsed CV — Projects');
    doc.parsedCv.projects.forEach((proj) => {
      addWrappedParagraph(`${proj.name} — ${proj.role}`, {
        bold: true,
        fontSize: 9.5,
        color: [15, 23, 42],
        gapAfter: 2,
      });
      addWrappedParagraph(proj.description, { indent: 8, fontSize: 9, gapAfter: 2 });
      if (proj.impact) {
        addWrappedParagraph(`Outcome: ${proj.impact}`, {
          indent: 8,
          fontSize: 8.5,
          color: [31, 122, 90],
          gapAfter: 4,
        });
      }
    });
  }

  // Subtle footer on every page
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    pdf.setPage(i);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(148, 163, 184);
    pdf.text('Generated by ceev · AI Career Intelligence', marginX, pageHeight - 24);
    pdf.text(`Page ${i} of ${totalPages}`, pageWidth - marginX - 48, pageHeight - 24);
  }

  const arrayBuffer = pdf.output('arraybuffer');
  return new Uint8Array(arrayBuffer);
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPlainTextReport(
  doc: CvDocumentRecord,
  analysis: CvAnalysisResult
): string {
  const textContent = buildAnalyzedCvPlainText(doc, analysis);
  const fileName = buildExportFileName(doc.fileName, 'txt');
  const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, fileName);
  return fileName;
}

export function downloadPdfReport(
  doc: CvDocumentRecord,
  analysis: CvAnalysisResult
): string {
  const pdfBytes = buildAnalyzedCvPdfBytes(doc, analysis);
  const fileName = buildExportFileName(doc.fileName, 'pdf');
  const arrayBuffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
  triggerBlobDownload(blob, fileName);
  return fileName;
}

export function downloadParsedCvJson(doc: CvDocumentRecord): string {
  const jsonContent = buildParsedCvJson(doc);
  const fileName = buildExportFileName(doc.fileName, 'json');
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, fileName);
  return fileName;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').map((s) => s.trim()).filter(Boolean);
}

export function parseImportedCvJson(
  rawText: string,
  fallbackFileName = 'Restored_CV.pdf'
): ParsedCvJsonImportResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'The selected JSON file is empty.' };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON syntax. Please choose a valid .json backup exported from ceev.',
    };
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {
      ok: false,
      error: 'Unrecognized backup format. Expected a JSON object containing parsed CV data.',
    };
  }

  const record = raw as Record<string, unknown>;
  const hasEnvelope = typeof record.parsedCv === 'object' && record.parsedCv !== null && !Array.isArray(record.parsedCv);
  const cvSource = (hasEnvelope ? record.parsedCv : record) as Record<string, unknown>;

  if (typeof cvSource.personal !== 'object' || cvSource.personal === null || Array.isArray(cvSource.personal)) {
    return {
      ok: false,
      error: 'This JSON file does not contain a valid parsed CV structure (missing personal section).',
    };
  }

  const personalRaw = cvSource.personal as Record<string, unknown>;
  const fullName = asString(personalRaw.fullName).trim();
  const headline = asString(personalRaw.headline).trim();
  const email = asString(personalRaw.email).trim();

  if (!fullName && !headline && !email) {
    return {
      ok: false,
      error: 'The personal section in this JSON backup is empty. Please choose a valid ceev backup.',
    };
  }

  const experience: WorkExperienceItem[] = Array.isArray(cvSource.experience)
    ? cvSource.experience
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item))
        .map((item) => ({
          id: asString(item.id).trim() || createSafeId('exp'),
          role: asString(item.role),
          company: asString(item.company),
          location: asString(item.location),
          startDate: asString(item.startDate),
          endDate: asString(item.endDate),
          highlights: asStringArray(item.highlights),
        }))
    : [];

  const education: EducationItem[] = Array.isArray(cvSource.education)
    ? cvSource.education
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item))
        .map((item) => {
          const honors = asString(item.honors).trim();
          return {
            id: asString(item.id).trim() || createSafeId('edu'),
            degree: asString(item.degree),
            institution: asString(item.institution),
            location: asString(item.location),
            graduationYear: asString(item.graduationYear),
            ...(honors ? { honors } : {}),
          };
        })
    : [];

  const skills: SkillGroup[] = Array.isArray(cvSource.skills)
    ? cvSource.skills
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item))
        .map((item) => ({
          category: asString(item.category) || 'Skills',
          items: asStringArray(item.items),
        }))
        .filter((group) => group.items.length > 0)
    : [];

  const certifications: CertificationItem[] = Array.isArray(cvSource.certifications)
    ? cvSource.certifications
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item))
        .map((item) => ({
          id: asString(item.id).trim() || createSafeId('cert'),
          name: asString(item.name),
          issuer: asString(item.issuer),
          year: asString(item.year),
        }))
    : [];

  const projects: ProjectItem[] = Array.isArray(cvSource.projects)
    ? cvSource.projects
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item))
        .map((item) => {
          const impact = asString(item.impact).trim();
          return {
            id: asString(item.id).trim() || createSafeId('proj'),
            name: asString(item.name),
            role: asString(item.role),
            description: asString(item.description),
            techStack: asStringArray(item.techStack),
            ...(impact ? { impact } : {}),
          };
        })
    : [];

  const parsedCv: ParsedCv = {
    personal: {
      fullName: fullName || 'Candidate',
      headline,
      email,
      phone: asString(personalRaw.phone),
      location: asString(personalRaw.location),
      linkedin: asString(personalRaw.linkedin),
      portfolio: asString(personalRaw.portfolio),
    },
    summary: asString(cvSource.summary),
    experience,
    education,
    skills,
    certifications,
    projects,
  };

  const docMeta =
    hasEnvelope && typeof record.document === 'object' && record.document !== null && !Array.isArray(record.document)
      ? (record.document as Record<string, unknown>)
      : null;

  const normalizedFallbackName = fallbackFileName
    .replace(/_parsed_cv\.json$/i, '.pdf')
    .replace(/\.json$/i, '.pdf');

  const resolvedFileName =
    (docMeta ? asString(docMeta.fileName).trim() : '') || normalizedFallbackName || 'Restored_CV.pdf';

  const rawFormat = docMeta ? asString(docMeta.fileFormat).toUpperCase() : '';
  const resolvedFormat: 'PDF' | 'DOCX' = rawFormat === 'DOCX' ? 'DOCX' : 'PDF';
  const resolvedTargetRole = (docMeta ? asString(docMeta.targetRole).trim() : '') || '';

  return {
    ok: true,
    data: {
      fileName: resolvedFileName,
      fileFormat: resolvedFormat,
      targetRole: resolvedTargetRole,
      parsedCv,
    },
  };
}
