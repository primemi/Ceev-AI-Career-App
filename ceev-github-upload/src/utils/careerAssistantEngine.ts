import type { CvAnalysisResult, ParsedCv } from '../types/cv';

export const QUICK_ASSISTANT_PROMPTS = [
  'What are my strongest professional skills?',
  'What jobs am I qualified for?',
  'What improvements should I make to my CV?',
  'Rewrite my professional summary.',
  'Identify missing skills for my desired role.',
  'Help me prepare for an interview.',
] as const;

export interface AssistantReply {
  content: string;
  suggestedFollowUps: string[];
}

/**
 * Frontend demonstration engine for the AI Career Assistant.
 * Uses the live parsed CV and deterministic analysis metrics to produce
 * structured, document-grounded responses. Designed with a clean interface so it
 * can later be replaced by an AWS Bedrock / API Gateway streaming service.
 */
export function generateAssistantReply(
  question: string,
  cv: ParsedCv,
  analysis: CvAnalysisResult,
  targetRole: string
): AssistantReply {
  const q = question.trim().toLowerCase();
  const topSkills = analysis.extractedSkills.slice(0, 5);
  const latestExp = cv.experience[0];
  const candidateName = cv.personal.fullName.split(' ')[0] || 'your profile';

  if (q.includes('strongest') || q.includes('strength') || q.includes('top skill')) {
    const skillLines = topSkills
      .map((s) => `• ${s.name} (${s.category}) — ${s.relevanceScore}% role relevance`)
      .join('\n');

    return {
      content: `Based on ${cv.personal.fullName}'s parsed CV, your strongest professional skills are anchored in ${topSkills[0]?.category || 'core engineering'} and proven production delivery:\n\n${skillLines}\n\nWhat stands out most is that these capabilities are backed by measurable work at ${latestExp?.company || 'recent employers'} rather than listed only in a skills inventory.`,
      suggestedFollowUps: [
        'Identify missing skills for my desired role.',
        'What jobs am I qualified for?',
      ],
    };
  }

  if (q.includes('job') || q.includes('qualified') || q.includes('role') && !q.includes('missing')) {
    const roleLines = analysis.qualifiedRoles
      .map((r) => `• ${r.title} (${r.matchPercent}% match) — ${r.rationale}`)
      .join('\n');

    return {
      content: `Given your overall CV score of ${analysis.overallScore}/100 and recent scope as ${latestExp?.role || cv.personal.headline}, you are well-qualified for the following positions:\n\n${roleLines}\n\nTo strengthen your competitiveness for ${targetRole} loops, emphasise system-level trade-offs and cross-functional impact in your top two roles.`,
      suggestedFollowUps: [
        'Help me prepare for an interview.',
        'What improvements should I make to my CV?',
      ],
    };
  }

  if (q.includes('rewrite') || q.includes('summary')) {
    return {
      content: `Here is a tighter, ATS-friendly rewrite of your professional summary tailored for ${targetRole}:\n\n"${analysis.recommendedSummary}"\n\nWhy this works better: it immediately establishes target seniority, highlights ${topSkills.slice(0, 3).map((s) => s.name).join(', ')}, and focuses on measurable business value. You can also click "Apply to CV" in the Analysis panel to insert it directly.`,
      suggestedFollowUps: [
        'What improvements should I make to my CV?',
        'Help me prepare for an interview.',
      ],
    };
  }

  if (q.includes('missing') || q.includes('gap') || q.includes('desired role')) {
    const keywordList =
      analysis.missingRoleKeywords.length > 0
        ? analysis.missingRoleKeywords.map((kw) => `• ${kw}`).join('\n')
        : '• All core target keywords are already represented in your CV.';

    const infoGaps =
      analysis.missingInfo.length > 0
        ? `\n\nProfile completeness items to consider:\n${analysis.missingInfo
            .map((m) => `• ${m.title}: ${m.detail}`)
            .join('\n')}`
        : '';

    return {
      content: `Comparing your parsed CV against benchmark profiles for ${targetRole}, here are the skills and keywords currently missing or under-emphasised:\n\n${keywordList}${infoGaps}\n\nOnly add technologies you can discuss confidently in technical interviews, and pair each with a concrete project outcome.`,
      suggestedFollowUps: [
        'What improvements should I make to my CV?',
        'Rewrite my professional summary.',
      ],
    };
  }

  if (q.includes('interview') || q.includes('prepare') || q.includes('question')) {
    const anchorProject = cv.projects[0]?.name || latestExp?.company || 'your most recent architecture work';
    return {
      content: `Here is a focused interview preparation checklist grounded in your CV for ${targetRole} interviews:\n\n1. Architecture & Scale Deep-Dive: Prepare a 3-minute narrative around "${anchorProject}" — cover constraints, alternatives rejected, and measurable results.\n2. Leadership & Influence: Expect behavioural questions based on your ${latestExp?.role || 'recent'} role at ${latestExp?.company || 'your current company'}. Frame answers using Situation, Decision, Trade-off, and Outcome.\n3. Technical Probing Areas: Be ready for follow-ups on ${topSkills.slice(0, 3).map((s) => s.name).join(', ')}${analysis.missingRoleKeywords[0] ? `, plus how you approach ${analysis.missingRoleKeywords[0]}` : ''}.\n\nWould you like me to draft 3 likely behavioural questions tailored to ${latestExp?.company || 'your background'}?`,
      suggestedFollowUps: [
        'What are my strongest professional skills?',
        'Identify missing skills for my desired role.',
      ],
    };
  }

  if (q.includes('improve') || q.includes('fix') || q.includes('ats') || q.includes('score')) {
    const topSuggestions = analysis.suggestions
      .slice(0, 4)
      .map((s, i) => `${i + 1}. [${s.priority} priority] ${s.title}\n   ${s.rationale}`)
      .join('\n\n');

    return {
      content: `Your CV currently scores ${analysis.overallScore}/100 overall with ${analysis.atsScore}% ATS compatibility (${analysis.atsRating}). Focusing on these edits will produce the highest immediate lift for ${candidateName}:\n\n${topSuggestions}`,
      suggestedFollowUps: [
        'Rewrite my professional summary.',
        'Identify missing skills for my desired role.',
      ],
    };
  }

  // Contextual fallback for custom freeform prompts
  return {
    content: `Looking at ${cv.personal.fullName}'s CV (currently targeting ${targetRole}, ${analysis.overallScore}/100 overall score):\n\n• Strongest signals: ${topSkills.slice(0, 3).map((s) => s.name).join(', ')} backed by ${cv.experience.length} documented roles.\n• Immediate opportunity: ${analysis.suggestions[0]?.title || 'Continue quantifying outcomes across recent roles'}.\n• ATS Readiness: ${analysis.atsScore}% (${analysis.atsRating}).\n\nAsk me to rewrite a specific section, compare your profile against another target role, or generate tailored interview questions.`,
    suggestedFollowUps: [
      'What improvements should I make to my CV?',
      'Rewrite my professional summary.',
      'Help me prepare for an interview.',
    ],
  };
}
