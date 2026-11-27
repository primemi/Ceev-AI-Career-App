import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react';
import type { AnalysisHistoryEntry } from '../types/cv';
import { formatRelativeDate } from '../utils/cvValidation';

interface AnalysisHistoryViewProps {
  history: AnalysisHistoryEntry[];
  existingDocumentIds: string[];
  onOpenDocument: (documentId: string) => void;
}

export function AnalysisHistoryView({
  history,
  existingDocumentIds,
  onOpenDocument,
}: AnalysisHistoryViewProps) {
  const [selectedFile, setSelectedFile] = useState<string>('all');

  const uniqueFiles = useMemo(() => {
    return Array.from(new Set(history.map((item) => item.fileName)));
  }, [history]);

  useEffect(() => {
    if (selectedFile !== 'all' && !uniqueFiles.includes(selectedFile)) {
      setSelectedFile('all');
    }
  }, [selectedFile, uniqueFiles]);

  const existingDocSet = useMemo(() => new Set(existingDocumentIds), [existingDocumentIds]);

  const filteredHistory = useMemo(() => {
    if (selectedFile === 'all') return history;
    return history.filter((item) => item.fileName === selectedFile);
  }, [history, selectedFile]);

  // Chronological oldest -> newest for trend line
  const chartPoints = useMemo(() => {
    return [...filteredHistory].reverse();
  }, [filteredHistory]);

  const totalImprovement =
    chartPoints.length >= 2
      ? chartPoints[chartPoints.length - 1].overallScore - chartPoints[0].overallScore
      : 0;

  // Build crisp SVG polyline coordinates
  const svgWidth = 640;
  const svgHeight = 150;
  const padX = 28;
  const padY = 20;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const pointsWithCoords = chartPoints.map((entry, idx) => {
    const x =
      chartPoints.length === 1
        ? svgWidth / 2
        : padX + (idx / (chartPoints.length - 1)) * plotW;
    const clampedScore = Math.max(40, Math.min(100, entry.overallScore));
    const y = padY + ((100 - clampedScore) / 60) * plotH;
    return { entry, x, y };
  });

  const polylineStr = pointsWithCoords.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#235A84] mb-1.5">Progress Tracking</p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
            Analysis History
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Review past CV evaluations and track how edits strengthen your score and ATS alignment.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="history-file-filter" className="sr-only">
            Filter history by document
          </label>
          <select
            id="history-file-filter"
            value={selectedFile}
            onChange={(e) => setSelectedFile(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer"
          >
            <option value="all">All CV Documents ({history.length})</option>
            {uniqueFiles.map((fileName) => (
              <option key={fileName} value={fileName}>
                {fileName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Score Progression Chart Card */}
      <section className="bg-white rounded-xl border border-slate-200/80 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">CV Score Progression</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Overall score across chronological analysis snapshots
            </p>
          </div>
          {chartPoints.length >= 2 && (
            <div
              className={`inline-flex items-center gap-1.5 text-xs font-medium font-mono tabular-nums ${
                totalImprovement >= 0 ? 'text-[#1F7A5A]' : 'text-rose-700'
              }`}
            >
              {totalImprovement >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>
                {totalImprovement >= 0 ? `+${totalImprovement}` : totalImprovement} pts since first scan
              </span>
            </div>
          )}
        </div>

        {pointsWithCoords.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            {history.length === 0
              ? 'Upload and analyse your first CV to track score progression over time.'
              : 'No history entries match this filter yet.'}
          </p>
        ) : (
          <div className="mt-4">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              role="img"
              aria-label="CV score progression chart"
              className="w-full h-40 overflow-visible"
            >
              {/* Horizontal subtle reference lines */}
              {[100, 80, 60, 40].map((val) => {
                const y = padY + ((100 - val) / 60) * plotH;
                return (
                  <g key={val}>
                    <line
                      x1={padX}
                      x2={svgWidth - padX}
                      y1={y}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth="1"
                    />
                    <text
                      x={4}
                      y={y + 3}
                      fontSize="10"
                      fill="#94A3B8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {pointsWithCoords.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#235A84"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={polylineStr}
                />
              )}

              {pointsWithCoords.map(({ entry, x, y }) => (
                <g key={entry.id}>
                  <circle cx={x} cy={y} r="4.5" fill="#FFFFFF" stroke="#235A84" strokeWidth="2.2" />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    fill="#0F172A"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {entry.overallScore}
                  </text>
                  <text
                    x={x}
                    y={svgHeight - 2}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                  >
                    {formatRelativeDate(entry.analysedAt)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </section>

      {/* Historical Runs Table */}
      <section className="bg-white rounded-xl border border-slate-200/80 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">Saved Analysis Runs</h2>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredHistory.map((item) => (
            <div
              key={item.id}
              className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <p className="text-sm font-medium text-slate-900 truncate">{item.fileName}</p>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500 font-mono">{item.versionLabel}</span>
                </div>
                <p className="text-xs text-slate-600">{item.summaryNote}</p>
                <p className="text-xs text-slate-400">
                  {item.targetRole} · Analysed {formatRelativeDate(item.analysedAt)}
                </p>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-6 shrink-0">
                <div className="flex items-center gap-5 text-right font-mono tabular-nums">
                  <div>
                    <p className="text-[11px] font-sans text-slate-400">Overall</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {item.overallScore}/100
                      {item.scoreDelta !== null && (
                        <span
                          className={`ml-1.5 text-xs font-medium ${
                            item.scoreDelta >= 0 ? 'text-[#1F7A5A]' : 'text-rose-700'
                          }`}
                        >
                          ({item.scoreDelta >= 0 ? `+${item.scoreDelta}` : item.scoreDelta})
                        </span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-sans text-slate-400">ATS</p>
                    <p className="text-sm font-semibold text-[#235A84]">{item.atsScore}%</p>
                  </div>
                </div>

                {existingDocSet.has(item.documentId) ? (
                  <button
                    type="button"
                    onClick={() => onOpenDocument(item.documentId)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Report</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <span className="inline-flex items-center px-3 py-2 rounded-lg border border-slate-200/70 bg-slate-50 text-xs text-slate-400 whitespace-nowrap shrink-0">
                    Document removed
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
