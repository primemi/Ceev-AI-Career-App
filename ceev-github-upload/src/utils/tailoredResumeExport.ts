import { jsPDF } from 'jspdf';
import {
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { ParsedCv } from '../types/cv';

export interface TailoredExperienceItem {
  role: string;
  company: string;
  dates: string;
  location?: string;
  bullets: string[];
}

export interface TailorInputData {
  jobTitle?: string;
  matchScore: number | null;
  matchedKeywords: string[];
  missingKeywords: string[];
  tailoredSummary: string | null;
  tailoredExperience: TailoredExperienceItem[];
  tailoredBullets: string[];
  suggestions: string[];
}

export interface FreshTailoredResume {
  fullName: string;
  headline: string;
  contactLine: string;
  summary: string;
  skills: string[];
  experience: {
    role: string;
    company: string;
    location: string;
    dates: string;
    bullets: string[];
  }[];
  projects: {
    name: string;
    role: string;
    techStack: string[];
    description: string;
  }[];
  education: {
    degree: string;
    institution: string;
    year: string;
  }[];
  certifications: string[];
}

export function buildFreshTailoredResume(
  parsedCv: ParsedCv,
  tailor: TailorInputData,
  targetRole: string
): FreshTailoredResume {
  const fullName = parsedCv?.personal?.fullName?.trim() || 'Candidate';
  const headline =
    (tailor.jobTitle && tailor.jobTitle !== 'Target Role' ? tailor.jobTitle.trim() : '') ||
    targetRole ||
    parsedCv?.personal?.headline ||
    '';

  const contactParts = [
    parsedCv?.personal?.email,
    parsedCv?.personal?.phone,
    parsedCv?.personal?.location,
    parsedCv?.personal?.linkedin,
    parsedCv?.personal?.portfolio,
  ]
    .map((s) => (s ?? '').trim())
    .filter(Boolean);

  const existingSkills = (parsedCv?.skills ?? []).flatMap((g) => g.items).filter(Boolean);
  const combinedSkills = Array.from(
    new Set([...tailor.matchedKeywords, ...existingSkills])
  );

  const summary =
    tailor.tailoredSummary?.trim() ||
    (parsedCv?.summary?.trim()
      ? `${parsedCv.summary.trim()} Aligned for ${headline} with core strengths in ${combinedSkills.slice(0, 5).join(', ')}.`
      : `Results-driven ${headline} with hands-on experience in ${combinedSkills.slice(0, 6).join(', ')}.`);

  const experience =
    tailor.tailoredExperience.length > 0
      ? tailor.tailoredExperience.map((exp, idx) => {
          const fallbackExp = (parsedCv?.experience ?? [])[idx];
          return {
            role: exp.role || fallbackExp?.role || headline,
            company: exp.company || fallbackExp?.company || '',
            location: exp.location || fallbackExp?.location || '',
            dates:
              exp.dates ||
              [fallbackExp?.startDate, fallbackExp?.endDate].filter(Boolean).join('  '),
            bullets: exp.bullets.length > 0 ? exp.bullets : (fallbackExp?.highlights ?? []),
          };
        })
      : (parsedCv?.experience ?? []).map((exp, idx) => {
          const baseBullets = (exp.highlights ?? []).filter(Boolean);
          const mergedBullets =
            idx === 0 && tailor.tailoredBullets.length > 0
              ? Array.from(new Set([...tailor.tailoredBullets, ...baseBullets]))
              : baseBullets;

          return {
            role: exp.role,
            company: exp.company,
            location: exp.location,
            dates: [exp.startDate, exp.endDate].filter(Boolean).join('  '),
            bullets: mergedBullets,
          };
        });

  const projects = (parsedCv?.projects ?? []).map((p) => ({
    name: p.name,
    role: p.role,
    techStack: p.techStack ?? [],
    description: p.impact ? `${p.description} Impact: ${p.impact}` : p.description,
  }));

  const education = (parsedCv?.education ?? []).map((e) => ({
    degree: e.degree,
    institution: e.institution,
    year: e.graduationYear,
  }));

  const certifications = (parsedCv?.certifications ?? [])
    .map((c) => [c.name, c.issuer, c.year].filter(Boolean).join('  '))
    .filter(Boolean);

  return {
    fullName,
    headline,
    contactLine: contactParts.join('  |  '),
    summary,
    skills: combinedSkills,
    experience,
    projects,
    education,
    certifications,
  };
}

function safeFilename(name: string, ext: 'pdf' | 'docx'): string {
  const slug = name
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return `${slug || 'Tailored_Resume'}_Tailored.${ext}`;
}

export function downloadTailoredResumePdf(resume: FreshTailoredResume): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 44) {
      doc.addPage();
      y = 48;
    }
  };

  const addSectionHeader = (title: string) => {
    ensureSpace(28);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(35, 90, 132);
    doc.text(title.toUpperCase(), margin, y);
    y += 4;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 13;
  };

  const addWrappedText = (text: string, size = 9.5, bold = false, indent = 0) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(30, 41, 59);
    const lines = doc.splitTextToSize(text, maxWidth - indent) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin + indent, y);
      y += size + 3.5;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(resume.fullName, margin, y);
  y += 18;

  if (resume.headline) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(35, 90, 132);
    doc.text(resume.headline, margin, y);
    y += 14;
  }

  if (resume.contactLine) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    const contactLines = doc.splitTextToSize(resume.contactLine, maxWidth) as string[];
    for (const line of contactLines) {
      doc.text(line, margin, y);
      y += 11;
    }
  }

  if (resume.summary) {
    addSectionHeader('Professional Summary');
    addWrappedText(resume.summary, 9.5, false);
  }

  if (resume.skills.length > 0) {
    addSectionHeader('Core Competencies & Skills');
    addWrappedText(resume.skills.join('    '), 9.2, false);
  }

  if (resume.experience.length > 0) {
    addSectionHeader('Professional Experience');
    for (const exp of resume.experience) {
      ensureSpace(32);
      const titleLine = [exp.role, exp.company].filter(Boolean).join('  ');
      addWrappedText(titleLine, 10, true);
      const meta = [exp.dates, exp.location].filter(Boolean).join('  |  ');
      if (meta) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(meta, margin, y);
        y += 12;
      }
      for (const bullet of exp.bullets) {
        addWrappedText(`  ${bullet}`, 9.2, false, 8);
      }
      y += 6;
    }
  }

  if (resume.projects.length > 0) {
    addSectionHeader('Key Projects');
    for (const proj of resume.projects) {
      ensureSpace(26);
      const heading = proj.role ? `${proj.name} (${proj.role})` : proj.name;
      addWrappedText(heading, 9.8, true);
      if (proj.techStack.length > 0) {
        addWrappedText(`Stack: ${proj.techStack.join(', ')}`, 8.8, false);
      }
      if (proj.description) {
        addWrappedText(proj.description, 9.2, false);
      }
      y += 4;
    }
  }

  if (resume.education.length > 0) {
    addSectionHeader('Education');
    for (const edu of resume.education) {
      addWrappedText(
        [edu.degree, edu.institution, edu.year].filter(Boolean).join('  '),
        9.5,
        false
      );
    }
  }

  if (resume.certifications.length > 0) {
    addSectionHeader('Certifications');
    for (const cert of resume.certifications) {
      addWrappedText(`  ${cert}`, 9.2, false, 6);
    }
  }

  doc.save(safeFilename(resume.fullName, 'pdf'));
}

export async function downloadTailoredResumeDocx(resume: FreshTailoredResume): Promise<void> {
  const children: Paragraph[] = [];

  const sectionHeading = (title: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 220, after: 100 },
      border: {
        bottom: { color: 'CBD5E1', space: 4, style: BorderStyle.SINGLE, size: 6 },
      },
      children: [
        new TextRun({
          text: title.toUpperCase(),
          bold: true,
          size: 21,
          color: '235A84',
          font: 'Calibri',
        }),
      ],
    });

  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: resume.fullName,
          bold: true,
          size: 34,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    })
  );

  if (resume.headline) {
    children.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({
            text: resume.headline,
            bold: true,
            size: 22,
            color: '235A84',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  if (resume.contactLine) {
    children.push(
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: resume.contactLine,
            size: 18,
            color: '64748B',
            font: 'Calibri',
          }),
        ],
      })
    );
  }

  if (resume.summary) {
    children.push(sectionHeading('Professional Summary'));
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [new TextRun({ text: resume.summary, size: 20, font: 'Calibri' })],
      })
    );
  }

  if (resume.skills.length > 0) {
    children.push(sectionHeading('Core Competencies & Skills'));
    children.push(
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({ text: resume.skills.join('    '), size: 20, font: 'Calibri' }),
        ],
      })
    );
  }

  if (resume.experience.length > 0) {
    children.push(sectionHeading('Professional Experience'));
    for (const exp of resume.experience) {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 40 },
          children: [
            new TextRun({
              text: [exp.role, exp.company].filter(Boolean).join('  '),
              bold: true,
              size: 21,
              font: 'Calibri',
            }),
          ],
        })
      );
      const meta = [exp.dates, exp.location].filter(Boolean).join('  |  ');
      if (meta) {
        children.push(
          new Paragraph({
            spacing: { after: 60 },
            children: [
              new TextRun({ text: meta, italics: true, size: 18, color: '64748B', font: 'Calibri' }),
            ],
          })
        );
      }
      for (const bullet of exp.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 50 },
            children: [new TextRun({ text: bullet, size: 20, font: 'Calibri' })],
          })
        );
      }
    }
  }

  if (resume.projects.length > 0) {
    children.push(sectionHeading('Key Projects'));
    for (const proj of resume.projects) {
      children.push(
        new Paragraph({
          spacing: { before: 100, after: 40 },
          children: [
            new TextRun({
              text: proj.role ? `${proj.name} (${proj.role})` : proj.name,
              bold: true,
              size: 20,
              font: 'Calibri',
            }),
          ],
        })
      );
      if (proj.techStack.length > 0) {
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: `Tech Stack: ${proj.techStack.join(', ')}`,
                italics: true,
                size: 18,
                color: '475569',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
      if (proj.description) {
        children.push(
          new Paragraph({
            spacing: { after: 80 },
            children: [new TextRun({ text: proj.description, size: 20, font: 'Calibri' })],
          })
        );
      }
    }
  }

  if (resume.education.length > 0) {
    children.push(sectionHeading('Education'));
    for (const edu of resume.education) {
      children.push(
        new Paragraph({
          spacing: { after: 60 },
          children: [
            new TextRun({
              text: [edu.degree, edu.institution, edu.year].filter(Boolean).join('  '),
              size: 20,
              font: 'Calibri',
            }),
          ],
        })
      );
    }
  }

  if (resume.certifications.length > 0) {
    children.push(sectionHeading('Certifications'));
    for (const cert of resume.certifications) {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { after: 40 },
          children: [new TextRun({ text: cert, size: 20, font: 'Calibri' })],
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeFilename(resume.fullName, 'docx');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
