import { useEffect, useMemo, useState } from 'react';
import { Sparkles, TrendingUp } from 'lucide-react';
import { TARGET_ROLE_GROUPS } from '../data/sampleCvs';
import { ROLE_KEYWORDS } from '../utils/cvAnalysisEngine';

interface MarketTrendsSectionProps {
  targetRole: string;
  onTargetRoleChange: (nextRole: string) => void;
}

export function MarketTrendsSection({
  targetRole,
  onTargetRoleChange,
}: MarketTrendsSectionProps) {
  const [selectedRole, setSelectedRole] = useState(targetRole);

  useEffect(() => {
    setSelectedRole(targetRole);
  }, [targetRole]);

  const roleInsight = useMemo(() => {
    const keywords = ROLE_KEYWORDS[selectedRole] ?? [
      'System Architecture',
      'Cross-Functional Delivery',
      'Automation',
      'Performance Optimization',
      'Stakeholder Communication',
      'Metrics & KPIs',
    ];
    const topSkills = keywords.slice(0, 6);

    return {
      overview: `Hiring teams reviewing ${selectedRole} applications prioritize clear scope ownership, measurable production impact, and direct alignment with ${topSkills.slice(0, 3).join(', ')}.`,
      demandSignal: 'Active hiring · Skills-first screening',
      salaryOutlook: 'Competitive · Banded by scope & impact',
      inDemandSkills: topSkills,
      trends: [
        {
          title: 'Quantified Outcomes Over Duties',
          detail: `Strong ${selectedRole} resumes pair core technical stack mentions with concrete latency, cost, reliability, or revenue metrics.`,
        },
        {
          title: 'Automated ATS Keyword Matching',
          detail: `Recruiters filter early pipelines for explicit terms like ${topSkills.slice(0, 2).join(' and ')} inside recent role bullets, not just a footer skills list.`,
        },
        {
          title: 'End-to-End Ownership',
          detail:
            'Candidates showing architecture decisions, cross-team collaboration, and production troubleshooting stand out in remote and hybrid loops.',
        },
      ],
      cvRecommendation: `Weave ${topSkills.slice(0, 3).join(', ')} directly into your top 2 experience roles with at least one quantified metric per bullet.`,
    };
  }, [selectedRole]);

  const handleRoleChange = (nextRole: string) => {
    setSelectedRole(nextRole);
    onTargetRoleChange(nextRole);
  };

  return (
    <section aria-label="Market Trends" className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Role Benchmarks</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Hiring signals, priority ATS skills, and positioning tips for your target track.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <label htmlFor="market-trends-role" className="sr-only">
            Target role for benchmarks
          </label>
          <select
            id="market-trends-role"
            value={selectedRole}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="select-matte px-3 py-2 rounded-lg text-xs font-medium text-slate-800 max-w-[240px] cursor-pointer"
          >
            {TARGET_ROLE_GROUPS.map((group) => (
              <optgroup key={group.category} label={group.category}>
                {group.roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      <div className="surface-matte rounded-2xl overflow-hidden">
        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-medium text-[#235A84]">
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>{selectedRole}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{roleInsight.overview}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:w-[340px] shrink-0">
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-3">
                <p className="text-[11px] text-slate-500">Demand Signal</p>
                <p className="text-xs font-semibold text-[#1F7A5A] mt-1 leading-snug">
                  {roleInsight.demandSignal}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 px-3.5 py-3">
                <p className="text-[11px] text-slate-500">Compensation</p>
                <p className="text-xs font-semibold text-slate-800 mt-1 leading-snug">
                  {roleInsight.salaryOutlook}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {roleInsight.trends.map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-white border border-slate-200/75 p-4 space-y-1.5"
              >
                <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-1">
            <div className="lg:col-span-6 space-y-2">
              <p className="text-xs font-medium text-slate-500">Priority ATS Keywords</p>
              <div className="flex flex-wrap gap-1.5">
                {roleInsight.inDemandSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl bg-[#235A84]/[0.04] border border-[#235A84]/15 px-4 py-3 flex items-start gap-2.5 h-full">
                <Sparkles className="w-4 h-4 text-[#235A84] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-900">CV Alignment Tip</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {roleInsight.cvRecommendation}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}